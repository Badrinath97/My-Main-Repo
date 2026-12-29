import { createElement } from "lwc";
import CertificationForm from "c/certificationForm";
import saveCertification from "@salesforce/apex/CertificationTrackerController.saveCertification";

// lightning/modal has no Jest stub; see jest-mocks/lightning/modal.js.
jest.mock(
  "lightning/modal",
  () => require("../../../../../../jest-mocks/lightning/modal"),
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/CertificationTrackerController.saveCertification",
  () => ({ default: jest.fn() }),
  { virtual: true }
);

const OPTIONS = {
  platforms: [
    { label: "Salesforce", value: "Salesforce" },
    { label: "AWS", value: "AWS" }
  ],
  areas: [
    { label: "Development", value: "Development" },
    { label: "Agentforce", value: "Agentforce" }
  ],
  roles: [{ label: "Developer", value: "Developer" }],
  levels: [
    { label: "Associate", value: "Associate" },
    { label: "Professional", value: "Professional" }
  ]
};

const RECORD = {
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
};

// eslint-disable-next-line @lwc/lwc/no-async-operation
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function mount(props = {}) {
  const el = createElement("c-certification-form", { is: CertificationForm });
  Object.assign(el, { options: OPTIONS, ...props });
  document.body.appendChild(el);
  return el;
}

const $ = (el, selector) => el.shadowRoot.querySelector(selector);
const $$ = (el, selector) => [...el.shadowRoot.querySelectorAll(selector)];
const text = (el, selector) => ($(el, selector) || {}).textContent?.trim();
const errors = (el) => $$(el, ".error").map((e) => e.textContent.trim());

function type(el, field, value) {
  const input = $(el, `[data-field="${field}"]`);
  input.value = value;
  const event = input.tagName === "SELECT" ? "change" : "input";
  input.dispatchEvent(new CustomEvent(event));
}

const click = (el, selector) => $(el, selector).click();

const submit = (el) =>
  $(el, "form").dispatchEvent(new CustomEvent("submit", { cancelable: true }));

/** Fills every required field of a free certification. */
async function fillFree(el) {
  type(el, "name", "  Agentforce Specialist ");
  type(el, "platform", "Salesforce");
  type(el, "areaOfExpertise", "Agentforce");
  type(el, "role", "Developer");
  await flush();
  click(el, '[data-value="Associate"]');
  type(el, "day", "10");
  type(el, "month", "12");
  type(el, "year", "2026");
  await flush();
}

describe("c-certification-form", () => {
  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ["setTimeout"] });
    jest.setSystemTime(new Date(2026, 11, 24, 10, 0, 0)); // 24 Dec 2026
  });

  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
    jest.useRealTimers();
    jest.clearAllMocks();
  });

  it("fills the fields from the record being edited", async () => {
    const el = mount({ label: "Edit Platform Developer I", record: RECORD });
    await flush();
    expect(text(el, ".head__title")).toBe("Edit Platform Developer I");
    expect(text(el, '[data-id="subheading"]')).toBe(
      "Salesforce · Professional · Development"
    );
    expect($(el, '[data-field="name"]').value).toBe("Platform Developer I");
    expect($(el, '[data-field="platform"]').value).toBe("Salesforce");
    expect($(el, '[data-field="day"]').value).toBe("14");
    expect($(el, '[data-field="month"]').value).toBe("3");
    expect($(el, '[data-field="year"]').value).toBe("2025");
    // Only the saved choice is selected (a stray selected="false" would
    // select the last option instead).
    const selected = [
      ...$(el, '[data-field="platform"]').querySelectorAll("option[selected]")
    ].map((o) => o.value);
    expect(selected).toEqual(["Salesforce"]);
    expect(
      $(el, '[data-value="Professional"]').getAttribute("aria-pressed")
    ).toBe("true");
    expect($(el, '[data-field="costUsd"]').value).toBe("200");
    expect(text(el, '[data-id="rate"]')).toBe("You paid ₹85.75 per $1");
    expect(text(el, '[data-id="date-preview"]')).toBe(
      "14 Mar 2025 · 1 year 9 months ago"
    );
  });

  it("colours the header badge with the chosen platform", async () => {
    const el = mount();
    await flush();
    expect(text(el, ".medal__badge")).toBe("🎓");
    expect($(el, "form").getAttribute("style")).toBeNull();
    type(el, "platform", "AWS");
    await flush();
    expect(text(el, ".medal__badge")).toBe("AW");
    expect($(el, "form").getAttribute("style")).toContain("--tone:#ff9900");
  });

  it("shows errors only after Save, and does not save", async () => {
    const el = mount();
    await flush();
    expect(errors(el)).toEqual([]);
    submit(el);
    await flush();
    expect(errors(el)).toEqual([
      "Enter the certification name.",
      "Choose a platform.",
      "Choose an area of expertise.",
      "Choose a role.",
      "Choose a level.",
      "Enter the day, month and year you earned it."
    ]);
    expect($(el, '[data-field="name"]').getAttribute("aria-invalid")).toBe(
      "true"
    );
    expect(saveCertification).not.toHaveBeenCalled();
  });

  it("flags an impossible or future date straight away", async () => {
    const el = mount();
    await flush();
    type(el, "day", "31");
    type(el, "month", "4");
    type(el, "year", "2025");
    await flush();
    expect(text(el, '[data-id="date-problem"]')).toBe(
      "April 2025 has no day 31."
    );
    type(el, "day", "25");
    type(el, "month", "12");
    type(el, "year", "2026");
    await flush();
    expect(text(el, '[data-id="date-problem"]')).toBe(
      "The date you earned it cannot be in the future."
    );
    click(el, '[data-id="today"]');
    await flush();
    expect($(el, '[data-id="date-problem"]')).toBeNull();
    expect(text(el, '[data-id="date-preview"]')).toBe("24 Dec 2026 · Today");
  });

  it("saves a free certification with its regular price", async () => {
    saveCertification.mockResolvedValue({ id: "a02", name: "Saved" });
    const el = mount();
    const closed = jest.fn();
    el.addEventListener("close", closed);
    await flush();
    await fillFree(el);
    type(el, "regularPriceUsd", "$200");
    await flush();
    expect(text(el, '[data-id="free-hint"]')).toBe(
      "🎉 You saved $200 by taking it while it was free."
    );
    submit(el);
    await flush();
    expect(saveCertification).toHaveBeenCalledWith({
      certification: {
        id: null,
        name: "Agentforce Specialist",
        platform: "Salesforce",
        areaOfExpertise: "Agentforce",
        role: "Developer",
        level: "Associate",
        planned: false,
        earnedOn: "2026-12-10",
        targetDate: null,
        costType: "Free",
        costUsd: null,
        costInr: null,
        reimbursed: false,
        badgeImageUrl: null,
        regularPriceUsd: 200,
        // Sections were filled in, but no score typed: nothing to save.
        sections: [],
        timeTakenSeconds: null,
        examDurationMinutes: null
      }
    });
    expect(closed.mock.calls[0][0].detail).toEqual({
      id: "a02",
      name: "Saved"
    });
  });

  it("asks for both amounts when paid and accepts commas", async () => {
    saveCertification.mockResolvedValue({ id: "a03" });
    const el = mount();
    await flush();
    await fillFree(el);
    $$(el, '[data-id="cost-type"]')
      .find((b) => b.dataset.value === "Paid")
      .click();
    await flush();
    expect($(el, '[data-id="money"]')).not.toBeNull();
    submit(el);
    await flush();
    expect(errors(el)).toEqual([
      "Enter the cost in US dollars (more than 0).",
      "Enter the amount you spent in rupees (more than 0)."
    ]);
    expect(saveCertification).not.toHaveBeenCalled();

    type(el, "costUsd", "200");
    type(el, "costInr", "17,150");
    await flush();
    expect(text(el, '[data-id="rate"]')).toBe("You paid ₹85.75 per $1");
    const box = $(el, '[data-id="reimbursed"]');
    box.checked = true;
    box.dispatchEvent(new CustomEvent("change"));
    await flush();
    expect(text(el, '[data-id="reimburse-note"]')).toBe(
      "$200 / ₹17,150 stays on record, but counts as ₹0 / $0 in your totals."
    );
    submit(el);
    await flush();
    expect(saveCertification.mock.calls[0][0].certification).toEqual(
      expect.objectContaining({
        costType: "Paid",
        costUsd: 200,
        costInr: 17150,
        reimbursed: true,
        regularPriceUsd: null
      })
    );
  });

  it("rejects a badge link that is not https", async () => {
    const el = mount();
    await flush();
    await fillFree(el);
    type(el, "badgeImageUrl", "http://example.com/badge.png");
    submit(el);
    await flush();
    expect(errors(el)).toEqual([
      "The link must start with https:// and have no spaces."
    ]);
    expect(saveCertification).not.toHaveBeenCalled();
  });

  it("shows the server's message and stays open when saving fails", async () => {
    saveCertification.mockRejectedValue({
      body: { message: "Something went wrong." }
    });
    const el = mount();
    const closed = jest.fn();
    el.addEventListener("close", closed);
    await flush();
    await fillFree(el);
    submit(el);
    await flush();
    expect(text(el, ".alert")).toBe("Something went wrong.");
    expect(closed).not.toHaveBeenCalled();
    expect($(el, '[data-id="save"]').disabled).toBe(false);
  });

  it("closes without saving on Cancel", async () => {
    const el = mount();
    const closed = jest.fn();
    el.addEventListener("close", closed);
    await flush();
    click(el, '[data-id="cancel"]');
    expect(closed).toHaveBeenCalled();
    expect(closed.mock.calls[0][0].detail).toBeFalsy(); // nothing saved
  });

  describe("To-do list", () => {
    const tick = async (el) => {
      const box = $(el, '[data-id="planned"]');
      box.checked = true;
      box.dispatchEvent(new CustomEvent("change"));
      await flush();
    };

    it("turns the date into an optional target and the cost into an estimate", async () => {
      saveCertification.mockResolvedValue({ id: "a04", planned: true });
      const el = mount();
      await flush();
      expect(text(el, '[data-id="save"]')).toBe("Save");
      await tick(el);
      expect(text(el, '[data-id="planned-note"]')).toContain(
        "It goes on your To-do list"
      );
      expect(text(el, "legend.step__title")).toBe("3Target date");
      expect(text(el, '[data-id="target-label"]')).toContain(
        "Aim to take it by"
      );
      expect(text(el, '[data-id="save"]')).toBe("Add to To-do list");

      type(el, "name", "Data Cloud Consultant");
      type(el, "platform", "Salesforce");
      type(el, "areaOfExpertise", "Agentforce");
      type(el, "role", "Developer");
      await flush();
      click(el, '[data-value="Associate"]');
      // A future target date is fine, with a countdown.
      type(el, "day", "15");
      type(el, "month", "2");
      type(el, "year", "2027");
      $$(el, '[data-id="cost-type"]')
        .find((b) => b.dataset.value === "Paid")
        .click();
      await flush();
      expect(text(el, '[data-id="date-preview"]')).toBe(
        "15 Feb 2027 · in 8 weeks"
      );
      // Nothing is paid yet: no reimbursed box, rupees optional.
      expect($(el, '[data-id="reimbursed"]')).toBeNull();
      type(el, "costUsd", "200");
      await flush();
      submit(el);
      await flush();
      expect(errors(el)).toEqual([]);
      expect(saveCertification.mock.calls[0][0].certification).toEqual(
        expect.objectContaining({
          planned: true,
          earnedOn: null,
          targetDate: "2027-02-15",
          costType: "Paid",
          costUsd: 200,
          costInr: null,
          reimbursed: false
        })
      );
    });

    it("lets the target date stay empty, but not half filled", async () => {
      saveCertification.mockResolvedValue({ id: "a05", planned: true });
      const el = mount();
      await flush();
      await fillFree(el);
      await tick(el);
      type(el, "day", "");
      await flush();
      submit(el);
      await flush();
      expect(errors(el)).toEqual([
        "Enter the full target date, or leave it empty."
      ]);
      type(el, "month", "");
      type(el, "year", "");
      await flush();
      submit(el);
      await flush();
      expect(saveCertification.mock.calls[0][0].certification).toEqual(
        expect.objectContaining({
          planned: true,
          earnedOn: null,
          targetDate: null
        })
      );
    });

    it("opens a To-do record with its target date in the date fields", async () => {
      const el = mount({
        record: {
          ...RECORD,
          planned: true,
          earnedOn: null,
          targetDate: "2027-03-01"
        }
      });
      await flush();
      expect($(el, '[data-id="planned"]').checked).toBe(true);
      expect($(el, '[data-field="day"]').value).toBe("1");
      expect($(el, '[data-field="month"]').value).toBe("3");
      expect($(el, '[data-field="year"]').value).toBe("2027");
      expect(text(el, '[data-id="subheading"]')).toBe(
        "🎯 To-do · Salesforce · Professional · Development"
      );
    });
  });

  describe("exam score", () => {
    /** Types into a section row's name or score. */
    const typeSection = (el, index, part, value) => {
      const input = $(el, `[data-index="${index}"][data-part="${part}"]`);
      input.value = value;
      input.dispatchEvent(new CustomEvent("input"));
    };
    const sectionNames = (el) =>
      $$(el, '[data-part="name"]').map((i) => i.value);

    it("fills in the sections of a known Salesforce exam and saves the scores", async () => {
      saveCertification.mockResolvedValue({ id: "a05" });
      const el = mount();
      await flush();
      await fillFree(el);
      expect(sectionNames(el)).toEqual([
        "AI Agents",
        "Prompt Engineering",
        "Data Cloud for Agentforce",
        "Deployment Lifecycle",
        "Multi-Agent Interoperability"
      ]);
      expect($(el, '[data-field="examMinutes"]').value).toBe("105");

      ["81", "75", "92%", "100", "100"].forEach((v, i) =>
        typeSection(el, i, "score", v)
      );
      type(el, "timeMin", "11");
      type(el, "timeSec", "10");
      await flush();
      expect(text(el, '[data-id="overall-value"]')).toBe(
        "89.6% · average of 5 sections"
      );
      expect(text(el, '[data-id="time-preview"]')).toBe(
        "11 min 10 s of 105 min · 93 min 50 s to spare"
      );

      submit(el);
      await flush();
      const sent = saveCertification.mock.calls[0][0].certification;
      expect(sent.sections).toEqual([
        { name: "AI Agents", score: 81 },
        { name: "Prompt Engineering", score: 75 },
        { name: "Data Cloud for Agentforce", score: 92 },
        { name: "Deployment Lifecycle", score: 100 },
        { name: "Multi-Agent Interoperability", score: 100 }
      ]);
      expect(sent.timeTakenSeconds).toBe(670);
      expect(sent.examDurationMinutes).toBe(105);
    });

    it("asks for every score once one is typed, and lets a section go", async () => {
      const el = mount();
      await flush();
      await fillFree(el);
      typeSection(el, 0, "score", "81");
      submit(el);
      await flush();
      expect(saveCertification).not.toHaveBeenCalled();
      expect(errors(el)).toContain(
        "Enter a score from 0 to 100 for every section, or remove the ones you do not need."
      );
      typeSection(el, 1, "score", "120");
      await flush();
      expect($$(el, ".section_invalid").length).toBe(4);

      // Keep only the first section.
      for (let i = 0; i < 4; i++) {
        $$(el, '[data-id="remove-section"]')[1].click();
        // eslint-disable-next-line no-await-in-loop
        await flush();
      }
      expect(sectionNames(el)).toEqual(["AI Agents"]);
      click(el, '[data-id="add-section"]');
      await flush();
      typeSection(el, 1, "name", "ai agents");
      typeSection(el, 1, "score", "50");
      await flush();
      expect(errors(el)).toContain('"ai agents" is listed twice.');
    });

    it("checks the time against the exam length", async () => {
      const el = mount();
      await flush();
      await fillFree(el);
      type(el, "timeMin", "106");
      submit(el);
      await flush();
      expect(errors(el)).toContain(
        "The time you took cannot be longer than the exam length."
      );
      type(el, "timeMin", "10");
      type(el, "timeSec", "75");
      await flush();
      expect(errors(el)).toContain(
        "Enter the time you took as minutes and seconds (0 to 59), or leave both empty."
      );
    });

    it("is only offered for earned Salesforce certifications", async () => {
      const el = mount();
      await flush();
      expect($(el, '[data-id="score-step"]')).toBeNull(); // no platform yet
      await fillFree(el);
      expect($(el, '[data-id="score-step"]')).not.toBeNull();
      const box = $(el, '[data-id="planned"]');
      box.checked = true;
      box.dispatchEvent(new CustomEvent("change"));
      await flush();
      expect($(el, '[data-id="score-step"]')).toBeNull();
      box.checked = false;
      box.dispatchEvent(new CustomEvent("change"));
      type(el, "platform", "AWS");
      await flush();
      expect($(el, '[data-id="score-step"]')).toBeNull();
    });

    it("loads the saved scores instead of the outline", async () => {
      const el = mount({
        record: {
          ...RECORD,
          sections: [
            { name: "User Interface", score: 87 },
            { name: "Performance", score: 91 }
          ],
          timeTakenSeconds: 1381,
          examDurationMinutes: 120
        }
      });
      await flush();
      expect(sectionNames(el)).toEqual(["User Interface", "Performance"]);
      expect($(el, '[data-part="score"]').value).toBe("87");
      expect($(el, '[data-field="timeMin"]').value).toBe("23");
      expect($(el, '[data-field="timeSec"]').value).toBe("1");
      expect(text(el, '[data-id="overall-value"]')).toBe(
        "89% · average of 2 sections"
      );
    });

    it("changes the outline with the name until a score is typed", async () => {
      const el = mount();
      await flush();
      await fillFree(el);
      type(el, "name", "Salesforce Certified Platform Developer II");
      await flush();
      expect(sectionNames(el)).toHaveLength(5);
      expect(sectionNames(el)[4]).toBe("Performance");
      expect($(el, '[data-field="examMinutes"]').value).toBe("120");
      type(el, "name", "Salesforce Certified AI Associate");
      await flush();
      expect(sectionNames(el)).toEqual([]);
      expect($(el, '[data-field="examMinutes"]').value).toBe("");
    });
  });
});
