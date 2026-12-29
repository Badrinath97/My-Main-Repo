import { createElement } from "lwc";
import CertificationTracker from "c/certificationTracker";
import getCertifications from "@salesforce/apex/CertificationTrackerController.getCertifications";
import getFormOptions from "@salesforce/apex/CertificationTrackerController.getFormOptions";
import deleteCertification from "@salesforce/apex/CertificationTrackerController.deleteCertification";
import CertificationForm from "c/certificationForm";
import CertificationDetails from "c/certificationDetails";
import LightningConfirm from "lightning/confirm";

jest.mock(
  "@salesforce/apex/CertificationTrackerController.getCertifications",
  () => ({ default: jest.fn() }),
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/CertificationTrackerController.getFormOptions",
  () => {
    const { createApexTestWireAdapter } = require("@salesforce/sfdx-lwc-jest");
    return { default: createApexTestWireAdapter(jest.fn()) };
  },
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/CertificationTrackerController.deleteCertification",
  () => ({ default: jest.fn() }),
  { virtual: true }
);
// lightning/modal has no Jest stub; the form is exercised in the org.
jest.mock(
  "c/certificationForm",
  () => ({ __esModule: true, default: { open: jest.fn() } }),
  { virtual: true }
);
jest.mock(
  "c/certificationDetails",
  () => ({ __esModule: true, default: { open: jest.fn() } }),
  { virtual: true }
);
jest.mock(
  "lightning/confirm",
  () => ({ __esModule: true, default: { open: jest.fn() } }),
  { virtual: true }
);

const OPTIONS = {
  platforms: [
    { label: "Salesforce", value: "Salesforce" },
    { label: "AWS", value: "AWS" }
  ],
  areas: [{ label: "Development", value: "Development" }],
  roles: [{ label: "Developer", value: "Developer" }],
  levels: [
    { label: "Foundational", value: "Foundational" },
    { label: "Associate", value: "Associate" },
    { label: "Professional", value: "Professional" }
  ]
};

const CERTS = [
  {
    id: "a01000000000001",
    name: "Platform Developer I",
    platform: "Salesforce",
    areaOfExpertise: "Development",
    role: "Developer",
    level: "Professional",
    earnedOn: "2025-03-14",
    costType: "Paid",
    costUsd: 200,
    costInr: 17150
  },
  {
    id: "a01000000000002",
    name: "AI Associate",
    platform: "Salesforce",
    areaOfExpertise: "AI & Machine Learning",
    role: "Consultant",
    level: "Associate",
    earnedOn: "2026-12-10",
    costType: "Free"
  },
  {
    id: "a01000000000003",
    name: "Cloud Practitioner",
    platform: "AWS",
    areaOfExpertise: "Cloud & Infrastructure",
    role: "Architect",
    level: "Foundational",
    earnedOn: "2026-02-01",
    costType: "Paid",
    costUsd: 100,
    costInr: 8800.5
  }
];

// eslint-disable-next-line @lwc/lwc/no-async-operation
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function mount(props = {}) {
  const el = createElement("c-certification-tracker", {
    is: CertificationTracker
  });
  Object.assign(el, props);
  document.body.appendChild(el);
  getFormOptions.emit(OPTIONS);
  return el;
}

const $ = (el, sel) => el.shadowRoot.querySelector(sel);
const $$ = (el, sel) => [...el.shadowRoot.querySelectorAll(sel)];
const names = (el) => $$(el, ".cert__name").map((n) => n.textContent);
const stat = (el, key) =>
  $(el, `[data-stat="${key}"] .stat__value`).textContent;
const statText = (el, key, part) => {
  const node = $(el, `[data-stat="${key}"] .stat__${part}`);
  return node ? node.textContent.trim() : null;
};
/** Opens a certification's details window and picks an action in it. */
const chooseInDetails = async (el, id, action) => {
  CertificationDetails.open.mockResolvedValueOnce(action);
  $(el, `li[data-id="${id}"]`).click();
  await flush();
};
/** Native controls: set the value, then fire the event the component listens to. */
/** The Free / Paid / Reimbursed pill on a card. */
const price = (el, id) =>
  $(el, `li[data-id="${id}"] [data-id="price"]`).textContent.trim();
const setValue = (node, value, type) => {
  node.value = value;
  node.dispatchEvent(new CustomEvent(type));
};

describe("c-certification-tracker", () => {
  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ["setTimeout"] });
    jest.setSystemTime(new Date(2026, 11, 21, 10, 0, 0)); // 21 Dec 2026, local
    getCertifications.mockResolvedValue(CERTS);
  });

  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
    jest.useRealTimers();
    jest.clearAllMocks();
    window.localStorage.clear();
  });

  it("shows the totals at a glance", async () => {
    const el = mount();
    await flush();
    expect(stat(el, "total")).toBe("3");
    expect(stat(el, "platforms")).toBe("2");
    expect(stat(el, "split")).toBe("1 / 2");
    expect(stat(el, "spent")).toBe("₹25,950.50");
    expect(statText(el, "spent", "detail")).toBe("$300 out of your pocket");
    expect(statText(el, "spent", "note")).toBeNull();
    expect($(el, '[data-stat="total"] .stat__detail').textContent).toBe(
      "2 earned in 2026"
    );
  });

  it("lists newest first, grouped by year", async () => {
    const el = mount();
    await flush();
    expect(names(el)).toEqual([
      "AI Associate",
      "Cloud Practitioner",
      "Platform Developer I"
    ]);
    expect($$(el, ".group__year").map((y) => y.textContent)).toEqual([
      "2026",
      "2025"
    ]);
  });

  it("shows level, when it was earned and only Free or Paid", async () => {
    const el = mount();
    await flush();
    const pd1 = $(el, 'li[data-id="a01000000000001"]');
    expect(price(el, "a01000000000001")).toBe("Paid");
    // The amounts are in the details window, not on the card.
    expect(pd1.querySelector('[data-id="cost"]').textContent.trim()).toBe(
      "Paid"
    );
    expect(pd1.querySelector(".earned").textContent).toContain(
      "1 year 9 months ago"
    );
    expect(pd1.querySelectorAll(".dot").length).toBe(6);
    expect(pd1.querySelectorAll(".dot_on").length).toBe(4); // Professional

    const ai = $(el, 'li[data-id="a01000000000002"]');
    expect(price(el, "a01000000000002")).toBe("Free");
    expect(ai.querySelector('[data-id="new"]')).not.toBeNull();
    expect(pd1.querySelector('[data-id="new"]')).toBeNull();
  });

  it("filters by platform chip, search and cost", async () => {
    const el = mount();
    await flush();
    const chips = $$(el, '[data-id="platform-chip"]');
    const chipText = (c) =>
      `${c.querySelector(".chip__label").textContent} (${c.querySelector(".chip__count").textContent})`;
    expect(chips.map(chipText)).toEqual([
      "All (3)",
      "Salesforce (2)",
      "AWS (1)"
    ]);

    chips[2].click();
    await flush();
    expect(names(el)).toEqual(["Cloud Practitioner"]);
    expect($(el, '[data-id="count"]').textContent).toBe(
      "1 of 3 certifications"
    );

    $$(el, '[data-id="platform-chip"]')[0].click();
    const cost = $(el, '[data-id="cost-filter"]');
    setValue(cost, "Free", "change");
    await flush();
    expect(names(el)).toEqual(["AI Associate"]);

    const search = $(el, '[data-id="search"]');
    setValue(search, "aws", "input");
    await flush();
    expect($(el, '[data-id="no-match"]')).not.toBeNull();
    $(el, '[data-id="clear"]').click();
    await flush();
    expect(names(el).length).toBe(3);
  });

  describe("year tabs", () => {
    const yearTabs = (el) =>
      $$(el, '[data-id="year-tab"]').map(
        (t) =>
          `${t.querySelector(".year__label").textContent} (${t.querySelector(".year__count").textContent})`
      );
    const pickYear = async (el, year) => {
      $$(el, '[data-id="year-tab"]')
        .find((t) => t.dataset.year === year)
        .click();
      await flush();
    };

    it("offers All and one tab per year, newest first", async () => {
      const el = mount();
      await flush();
      expect(yearTabs(el)).toEqual(["All (3)", "2026 (2)", "2025 (1)"]);
      const all = $(el, '[data-id="year-tab"]');
      expect(all.getAttribute("aria-pressed")).toBe("true");
      // All: every year, grouped by year as before.
      expect($$(el, ".group__year").length).toBe(2);
    });

    it("shows only the chosen year, without a heading", async () => {
      const el = mount();
      await flush();
      await pickYear(el, "2025");
      expect(names(el)).toEqual(["Platform Developer I"]);
      expect($(el, ".group__year")).toBeNull();
      expect($(el, '[data-id="count"]').textContent).toBe(
        "1 of 3 certifications"
      );
      await pickYear(el, "2026");
      expect(names(el)).toEqual(["AI Associate", "Cloud Practitioner"]);
      await pickYear(el, "");
      expect(names(el)).toHaveLength(3);
    });

    it("counts what the filters leave and keeps the year through a sort", async () => {
      const el = mount();
      await flush();
      setValue($(el, '[data-id="cost-filter"]'), "Paid", "change");
      await flush();
      expect(yearTabs(el)).toEqual(["All (2)", "2026 (1)", "2025 (1)"]);
      await pickYear(el, "2026");
      $$(el, '[data-id="sort"]')
        .find((b) => b.dataset.sort === "oldest")
        .click();
      await flush();
      expect(yearTabs(el)).toEqual(["All (2)", "2025 (1)", "2026 (1)"]);
      expect(names(el)).toEqual(["Cloud Practitioner"]);
    });

    it("is hidden on the To-do list and with a single year", async () => {
      const el = mount();
      await flush();
      await pickYear(el, "2025");
      $$(el, '[data-id="tab"]')
        .find((b) => b.dataset.tab === "todo")
        .click();
      await flush();
      expect($(el, '[data-id="years"]')).toBeNull();
      $$(el, '[data-id="tab"]')
        .find((b) => b.dataset.tab === "earned")
        .click();
      await flush();
      expect(names(el)).toHaveLength(3); // back to All

      getCertifications.mockResolvedValue([CERTS[1], CERTS[2]]);
      const single = mount();
      await flush();
      expect($(single, '[data-id="years"]')).toBeNull();
    });
  });

  it("sorts by highest cost without year headings", async () => {
    const el = mount({ defaultSort: "cost" });
    await flush();
    expect(names(el)).toEqual([
      "Platform Developer I",
      "Cloud Practitioner",
      "AI Associate"
    ]);
    expect($(el, ".group__year")).toBeNull();
  });

  describe("free certifications with a regular price", () => {
    beforeEach(() => {
      getCertifications.mockResolvedValue(
        CERTS.map((c) => {
          return c.costType === "Free" ? { ...c, regularPriceUsd: 200 } : c;
        })
      );
    });

    it("still shows just Free on the card", async () => {
      const el = mount();
      await flush();
      const ai = $(el, 'li[data-id="a01000000000002"] [data-id="cost"]');
      expect(ai.textContent.trim()).toBe("Free");
    });

    it("adds the saving to the Free / Paid tile, not to the spend", async () => {
      const el = mount();
      await flush();
      expect(statText(el, "split", "detail")).toBe("33% earned for free");
      expect(statText(el, "split", "note")).toBe(
        "Saved $200 on regular prices"
      );
      expect(stat(el, "spent")).toBe("₹25,950.50");
    });
  });

  describe("reimbursed certifications", () => {
    const REFUNDED = {
      id: "a01000000000004",
      name: "Azure Developer",
      platform: "Microsoft",
      areaOfExpertise: "Development",
      role: "Developer",
      level: "Associate",
      earnedOn: "2026-06-01",
      costType: "Paid",
      costUsd: 165,
      costInr: 14200,
      reimbursed: true
    };

    beforeEach(() => {
      getCertifications.mockResolvedValue([...CERTS, REFUNDED]);
    });

    it("is tagged Reimbursed on the card", async () => {
      const el = mount();
      await flush();
      expect(price(el, "a01000000000004")).toBe("Reimbursed");
      expect(price(el, "a01000000000001")).toBe("Paid");
    });

    it("leaves it out of the total spent", async () => {
      const el = mount();
      await flush();
      expect(stat(el, "spent")).toBe("₹25,950.50");
      expect(statText(el, "spent", "detail")).toBe("$300 out of your pocket");
      expect(statText(el, "spent", "note")).toBe("₹14,200 ($165) reimbursed");
    });

    it("sorts it as zero under Most spent", async () => {
      const el = mount({ defaultSort: "cost" });
      await flush();
      expect(names(el)).toEqual([
        "Platform Developer I",
        "Cloud Practitioner",
        "Azure Developer",
        "AI Associate"
      ]);
    });

    it("can be filtered on", async () => {
      const el = mount();
      await flush();
      setValue($(el, '[data-id="cost-filter"]'), "Reimbursed", "change");
      await flush();
      expect(names(el)).toEqual(["Azure Developer"]);
    });
  });

  describe("badge images", () => {
    const BADGE =
      "https://drm.my.salesforce.com/servlet/servlet.ImageServer?id=015Rf00000MAGlB&oid=00DF0000000gZsu&lastMod=17467806380000";

    beforeEach(() => {
      getCertifications.mockResolvedValue(
        CERTS.map((c) => {
          return c.id === "a01000000000001"
            ? { ...c, badgeImageUrl: BADGE }
            : c;
        })
      );
    });

    it("shows the badge image instead of the platform initials", async () => {
      const el = mount();
      await flush();
      const card = $(el, 'li[data-id="a01000000000001"]');
      const img = card.querySelector("img.badge-img");
      expect(img.getAttribute("src")).toBe(BADGE);
      expect(img.getAttribute("alt")).toBe("Platform Developer I badge");
      expect(card.querySelector(".badge")).toBeNull();

      const other = $(el, 'li[data-id="a01000000000003"]');
      expect(other.querySelector("img")).toBeNull();
      expect(other.querySelector(".badge").textContent).toBe("AW");
    });

    it("falls back to the initials when the image cannot load", async () => {
      const el = mount();
      await flush();
      $(el, 'li[data-id="a01000000000001"] img.badge-img').dispatchEvent(
        new CustomEvent("error")
      );
      await flush();
      const card = $(el, 'li[data-id="a01000000000001"]');
      expect(card.querySelector("img")).toBeNull();
      expect(card.querySelector(".badge").textContent).toBe("SA");
    });
  });

  it("shows a welcome state when there are no certifications", async () => {
    getCertifications.mockResolvedValue([]);
    const el = mount();
    await flush();
    expect($(el, '[data-id="empty"]')).not.toBeNull();
    expect($(el, '[data-id="stats"]')).toBeNull();
  });

  it("opens the form with the options and reloads after a save", async () => {
    CertificationForm.open.mockResolvedValue({ name: "New Cert" });
    const el = mount();
    await flush();
    $(el, '[data-id="add"]').click();
    await flush();
    expect(CertificationForm.open).toHaveBeenCalledWith(
      expect.objectContaining({
        label: "Add a certification",
        options: OPTIONS
      })
    );
    expect(getCertifications).toHaveBeenCalledTimes(2);
  });

  it("deletes after confirmation", async () => {
    LightningConfirm.open.mockResolvedValue(true);
    deleteCertification.mockResolvedValue();
    const el = mount();
    await flush();
    await chooseInDetails(el, "a01000000000003", "delete");
    await flush();
    expect(deleteCertification).toHaveBeenCalledWith({
      recordId: "a01000000000003"
    });
  });

  it("does not delete when the user cancels", async () => {
    LightningConfirm.open.mockResolvedValue(false);
    const el = mount();
    await flush();
    await chooseInDetails(el, "a01000000000003", "delete");
    await flush();
    expect(deleteCertification).not.toHaveBeenCalled();
  });

  it("opens the details window on a click anywhere on a card", async () => {
    CertificationDetails.open.mockResolvedValue(undefined);
    const el = mount();
    await flush();
    $(el, 'li[data-id="a01000000000001"] .facts').click();
    await flush();
    expect(CertificationDetails.open).toHaveBeenCalledWith(
      expect.objectContaining({
        label: "Platform Developer I",
        record: expect.objectContaining({ id: "a01000000000001" })
      })
    );
    // The name is a button: the keyboard opens it too.
    $(el, 'li[data-id="a01000000000003"] .cert__open').click();
    await flush();
    expect(CertificationDetails.open).toHaveBeenLastCalledWith(
      expect.objectContaining({ label: "Cloud Practitioner" })
    );
    expect(CertificationForm.open).not.toHaveBeenCalled();
  });

  it("has no ⋮ menu: the actions are in the details window", async () => {
    const el = mount();
    await flush();
    expect($(el, '[data-action="menu"]')).toBeNull();
    $$(el, '[data-id="view"]')
      .find((b) => b.dataset.view === "list")
      .click();
    await flush();
    expect($(el, '[data-action="menu"]')).toBeNull();
  });

  it("shows the overall exam score on a card", async () => {
    getCertifications.mockResolvedValue(
      CERTS.map((c) => {
        if (c.id !== "a01000000000001") {
          return c;
        }
        return {
          ...c,
          overallScore: 85.5,
          sections: [
            { name: "Developer Fundamentals", score: 75 },
            { name: "User Interface", score: 96 }
          ]
        };
      })
    );
    const el = mount();
    await flush();
    const chip = $(el, 'li[data-id="a01000000000001"] [data-id="score"]');
    expect(chip.textContent).toContain("85.5%");
    expect(chip.getAttribute("title")).toBe(
      "Overall exam score: average of 2 sections"
    );
    expect($(el, 'li[data-id="a01000000000003"] [data-id="score"]')).toBeNull();
  });

  it("carries out Edit and Delete chosen in the details window", async () => {
    CertificationForm.open.mockResolvedValue(undefined);
    LightningConfirm.open.mockResolvedValue(true);
    deleteCertification.mockResolvedValue();
    const el = mount();
    await flush();
    CertificationDetails.open.mockResolvedValueOnce("edit");
    $(el, 'li[data-id="a01000000000001"]').click();
    await flush();
    expect(CertificationForm.open).toHaveBeenCalledWith(
      expect.objectContaining({ label: "Edit Platform Developer I" })
    );

    CertificationDetails.open.mockResolvedValueOnce("delete");
    $(el, 'li[data-id="a01000000000003"]').click();
    await flush();
    await flush();
    expect(deleteCertification).toHaveBeenCalledWith({
      recordId: "a01000000000003"
    });
  });

  it("offers Clear filters next to the count while filtering", async () => {
    const el = mount();
    await flush();
    expect($(el, '[data-id="clear-filters"]')).toBeNull();
    $$(el, '[data-id="platform-chip"]')[2].click();
    await flush();
    $(el, '[data-id="clear-filters"]').click();
    await flush();
    expect(names(el).length).toBe(3);
  });

  it("switches to a compact list and remembers the choice", async () => {
    const el = mount();
    await flush();
    expect($(el, '[data-id="list"]')).toBeNull();
    const list = $$(el, '[data-id="view"]').find(
      (b) => b.dataset.view === "list"
    );
    list.click();
    await flush();
    expect(list.getAttribute("aria-pressed")).toBe("true");
    expect($(el, ".certs")).toBeNull();
    expect(names(el)).toEqual([
      "AI Associate",
      "Cloud Practitioner",
      "Platform Developer I"
    ]);
    const cost = (id) =>
      $(el, `li[data-id="${id}"] [data-id="row-cost"]`).textContent.trim();
    expect(cost("a01000000000001")).toBe("Paid");
    expect(cost("a01000000000002")).toBe("Free");
    CertificationDetails.open.mockResolvedValue(undefined);
    $(el, 'li[data-id="a01000000000002"]').click();
    await flush();
    expect(CertificationDetails.open).toHaveBeenCalledWith(
      expect.objectContaining({ label: "AI Associate" })
    );

    const again = mount();
    await flush();
    expect($(again, '[data-id="list"]')).not.toBeNull();
  });

  it("can start in the list layout", async () => {
    const el = mount({ defaultView: "list" });
    await flush();
    expect($(el, '[data-id="list"]')).not.toBeNull();
  });

  it("sorts from the segmented control and shows the title and summary", async () => {
    const el = mount();
    await flush();
    expect($(el, ".header__title").textContent).toBe("Certification Tracker");
    expect($(el, '[data-id="subtitle"]').textContent.trim()).toBe(
      "3 certifications · 2 earned in 2026"
    );
    const byName = $$(el, '[data-id="sort"]').find(
      (b) => b.dataset.sort === "name"
    );
    byName.click();
    await flush();
    expect(byName.getAttribute("aria-pressed")).toBe("true");
    expect(names(el)).toEqual([
      "AI Associate",
      "Cloud Practitioner",
      "Platform Developer I"
    ]);
    expect($(el, ".group__year")).toBeNull();
  });

  it("tints each card with its platform colour", async () => {
    const el = mount();
    await flush();
    const style = $(el, 'li[data-id="a01000000000003"]').getAttribute("style");
    expect(style).toContain("--tone:#ff9900");
    expect(style).toContain("--tone-rgb:255, 153, 0");
  });

  it("marks only the chosen filter option as selected", async () => {
    const el = mount();
    await flush();
    const cost = $(el, '[data-id="cost-filter"]');
    setValue(cost, "Paid", "change");
    await flush();
    const selected = [...cost.querySelectorAll("option[selected]")].map(
      (o) => o.value
    );
    expect(selected).toEqual(["Paid"]);
  });

  describe("To-do list", () => {
    const PLANNED = [
      {
        id: "a01000000000010",
        name: "Data Cloud Consultant",
        platform: "Salesforce",
        areaOfExpertise: "Data 360",
        role: "Consultant",
        level: "Professional",
        planned: true,
        targetDate: "2027-02-15",
        costType: "Paid",
        costUsd: 200
      },
      {
        id: "a01000000000011",
        name: "Solutions Architect",
        platform: "AWS",
        areaOfExpertise: "Cloud & Infrastructure",
        role: "Architect",
        level: "Associate",
        planned: true,
        costType: "Free"
      },
      {
        id: "a01000000000012",
        name: "Overdue One",
        platform: "AWS",
        areaOfExpertise: "Cloud & Infrastructure",
        role: "Architect",
        level: "Associate",
        planned: true,
        targetDate: "2026-12-01",
        costType: "Free"
      }
    ];
    const showTodo = async (el) => {
      $$(el, '[data-id="tab"]')
        .find((b) => b.dataset.tab === "todo")
        .click();
      await flush();
    };

    beforeEach(() => {
      getCertifications.mockResolvedValue([...CERTS, ...PLANNED]);
    });

    it("keeps To-do certifications out of the earned list and totals", async () => {
      const el = mount();
      await flush();
      const tabs = $$(el, '[data-id="tab"]').map((t) =>
        [t.dataset.tab, t.querySelector(".tab__count").textContent].join(":")
      );
      expect(tabs).toEqual(["earned:3", "todo:3"]);
      expect(names(el)).toEqual([
        "AI Associate",
        "Cloud Practitioner",
        "Platform Developer I"
      ]);
      expect(stat(el, "total")).toBe("3");
      expect(stat(el, "spent")).toBe("₹25,950.50");
      expect($(el, '[data-id="subtitle"]').textContent.trim()).toBe(
        "3 certifications · 2 earned in 2026 · 3 on your To-do list"
      );
    });

    it("lists the To-do certifications, soonest target first", async () => {
      const el = mount();
      await flush();
      await showTodo(el);
      expect(names(el)).toEqual([
        "Overdue One",
        "Data Cloud Consultant",
        "Solutions Architect"
      ]);
      expect($(el, '[data-id="count"]').textContent).toBe(
        "3 on your To-do list"
      );
      expect($(el, ".group__year")).toBeNull();
      expect(stat(el, "todo")).toBe("3");
      expect(stat(el, "next")).toBe("in 8 weeks");
      expect(stat(el, "expected")).toBe("$200");
      expect($(el, '[data-id="add"]').textContent.trim()).toBe(
        "Plan a certification"
      );

      const dc = $(el, 'li[data-id="a01000000000010"]');
      expect(dc.querySelector(".fact__label:last-of-type")).not.toBeNull();
      expect(dc.querySelector(".earned").textContent).toContain("15 Feb 2027");
      expect(price(el, "a01000000000010")).toBe("Paid");
      const overdue = $(el, 'li[data-id="a01000000000012"]');
      expect(overdue.querySelector(".earned__ago_overdue").textContent).toBe(
        "3 weeks overdue"
      );
      const free = $(el, 'li[data-id="a01000000000011"]');
      expect(free.querySelector(".earned").textContent).toContain(
        "No date yet"
      );
    });

    it("marks a To-do certification as earned from the details window", async () => {
      CertificationDetails.open.mockResolvedValue("mark-earned");
      CertificationForm.open.mockResolvedValue(undefined);
      const el = mount();
      await flush();
      await showTodo(el);
      $(el, 'li[data-id="a01000000000010"]').click();
      await flush();
      expect(CertificationForm.open).toHaveBeenCalledWith(
        expect.objectContaining({
          label: "Mark Data Cloud Consultant as earned"
        })
      );
    });

    it("marks a To-do certification as earned through the form", async () => {
      CertificationForm.open.mockResolvedValue({
        id: "a01000000000010",
        name: "Data Cloud Consultant",
        planned: false
      });
      const el = mount();
      await flush();
      await showTodo(el);
      await chooseInDetails(el, "a01000000000010", "mark-earned");
      await flush();
      expect(CertificationForm.open).toHaveBeenCalledWith(
        expect.objectContaining({
          label: "Mark Data Cloud Consultant as earned",
          record: expect.objectContaining({
            id: "a01000000000010",
            planned: false,
            earnedOn: "2026-12-21",
            targetDate: null
          })
        })
      );
      // Back on the Earned tab, where it now belongs.
      const earnedTab = $$(el, '[data-id="tab"]').find(
        (b) => b.dataset.tab === "earned"
      );
      expect(earnedTab.getAttribute("aria-pressed")).toBe("true");
    });

    it("plans a new one with the box already ticked", async () => {
      CertificationForm.open.mockResolvedValue(undefined);
      const el = mount();
      await flush();
      await showTodo(el);
      $(el, '[data-id="add"]').click();
      await flush();
      expect(CertificationForm.open).toHaveBeenCalledWith(
        expect.objectContaining({
          label: "Plan your next certification",
          record: { planned: true }
        })
      );
    });

    it("opens on the To-do list when nothing is earned yet", async () => {
      getCertifications.mockResolvedValue(PLANNED);
      const el = mount();
      await flush();
      expect(names(el)).toContain("Data Cloud Consultant");
      const todoTab = $$(el, '[data-id="tab"]').find(
        (b) => b.dataset.tab === "todo"
      );
      expect(todoTab.getAttribute("aria-pressed")).toBe("true");
    });

    it("invites you to plan one when the To-do list is empty", async () => {
      getCertifications.mockResolvedValue(CERTS);
      const el = mount();
      await flush();
      await showTodo(el);
      expect($(el, '[data-id="todo-empty"]')).not.toBeNull();
      expect($(el, '[data-id="plan-first"]')).not.toBeNull();
    });
  });
});
