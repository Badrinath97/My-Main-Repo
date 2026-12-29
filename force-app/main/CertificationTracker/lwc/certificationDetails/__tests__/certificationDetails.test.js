import { createElement } from "lwc";
import CertificationDetails from "c/certificationDetails";

// lightning/modal has no Jest stub; see jest-mocks/lightning/modal.js.
jest.mock(
  "lightning/modal",
  () => require("../../../../../../jest-mocks/lightning/modal"),
  { virtual: true }
);

const PAID = {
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

function mount(record) {
  const el = createElement("c-certification-details", {
    is: CertificationDetails
  });
  el.record = record;
  document.body.appendChild(el);
  return el;
}

const $ = (el, selector) => el.shadowRoot.querySelector(selector);
const text = (el, selector) => ($(el, selector) || {}).textContent?.trim();
/** The cost rows as "Label: value". */
const rows = (el) =>
  [...el.shadowRoot.querySelectorAll(".cost__row")].map(
    (r) =>
      `${r.querySelector("dt").textContent}: ${r.querySelector("dd").textContent}`
  );

describe("c-certification-details", () => {
  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ["setTimeout"] });
    jest.setSystemTime(new Date(2026, 11, 21, 10, 0, 0)); // 21 Dec 2026
  });

  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
    jest.useRealTimers();
  });

  it("shows everything entered for an earned certification", async () => {
    const el = mount(PAID);
    await flush();
    expect(text(el, '[data-id="platform"]')).toBe("Salesforce");
    expect(text(el, '[data-id="name"]')).toBe("Platform Developer I");
    expect(text(el, '[data-id="status"]')).toBe("🏆 Earned");
    expect(text(el, '[data-id="area"]')).toBe("Development");
    expect(text(el, '[data-id="role"]')).toBe("Developer");
    expect(text(el, '[data-id="level"]')).toBe("Professional");
    expect(el.shadowRoot.querySelectorAll(".dot_on").length).toBe(4);
    expect(text(el, '[data-id="date"]')).toContain("14 Mar 2025");
    expect(text(el, '[data-id="date-note"]')).toBe("1 year 9 months ago");
    expect($(el, ".medal__badge").textContent).toBe("SA");
    expect($(el, '[data-id="badge-link"]')).toBeNull();
    expect($(el, '[data-action="mark-earned"]')).toBeNull();
  });

  it("shows the full cost of a paid certification", async () => {
    const el = mount(PAID);
    await flush();
    expect(text(el, '[data-id="headline"]')).toBe("$200");
    expect(text(el, '[data-id="caption"]')).toBe("Price in dollars");
    expect(rows(el)).toEqual([
      "Spent in rupees: ₹17,150",
      "Rate: ₹85.75 per $1",
      "Reimbursed: No",
      "Out of your pocket: ₹17,150"
    ]);
  });

  it("keeps the amounts of a reimbursed one and shows you paid nothing", async () => {
    const el = mount({ ...PAID, reimbursed: true });
    await flush();
    expect(text(el, '[data-id="headline"]')).toBe("$200");
    expect($(el, '[data-id="headline"]').className).toContain(
      "cost__headline_muted"
    );
    expect(rows(el)).toEqual([
      "Spent in rupees: ₹17,150",
      "Rate: ₹85.75 per $1",
      "Reimbursed: ✓ Yes",
      "Out of your pocket: ₹0"
    ]);
  });

  it("shows a free one with its regular price and the saving", async () => {
    const el = mount({
      ...PAID,
      costType: "Free",
      costUsd: null,
      costInr: null,
      regularPriceUsd: 150
    });
    await flush();
    expect(text(el, '[data-id="headline"]')).toBe("Free");
    expect(rows(el)).toEqual(["Regular price: $150", "You saved: $150"]);
  });

  it("shows a To-do certification with its target date and expected cost", async () => {
    const el = mount({
      ...PAID,
      earnedOn: null,
      planned: true,
      targetDate: "2027-02-15",
      costInr: null
    });
    await flush();
    expect(text(el, '[data-id="status"]')).toBe("🎯 On your To-do list");
    expect(text(el, '[data-id="date"]')).toContain("15 Feb 2027");
    expect(text(el, '[data-id="date-note"]')).toBe("in 8 weeks");
    expect(text(el, '[data-id="caption"]')).toBe("Expected price");
    expect(rows(el)).toEqual(["Expected in rupees: Not estimated yet"]);
    expect($(el, '[data-action="mark-earned"]')).not.toBeNull();
  });

  it("flags an overdue To-do certification", async () => {
    const el = mount({
      ...PAID,
      earnedOn: null,
      planned: true,
      targetDate: "2026-12-01",
      costType: "Free"
    });
    await flush();
    expect(text(el, '[data-id="status"]')).toBe("⏰ Overdue");
    expect($(el, '[data-id="date-note"]').className).toContain(
      "fact__note_overdue"
    );
  });

  it("shows the badge image, falling back to the initials", async () => {
    const url = "https://example.com/badge.png";
    const el = mount({ ...PAID, badgeImageUrl: url });
    await flush();
    expect($(el, ".medal__img").getAttribute("src")).toBe(url);
    expect($(el, '[data-id="badge-link"]').getAttribute("href")).toBe(url);
    $(el, ".medal__img").dispatchEvent(new CustomEvent("error"));
    await flush();
    expect($(el, ".medal__img")).toBeNull();
    expect($(el, ".medal__badge").textContent).toBe("SA");
  });

  it.each(["edit", "delete", "mark-earned"])(
    "closes with the %s action for the tracker",
    async (action) => {
      const el = mount({ ...PAID, planned: true, earnedOn: null });
      const onClose = jest.fn();
      el.addEventListener("close", onClose);
      await flush();
      $(el, `[data-action="${action}"]`).click();
      expect(onClose.mock.calls[0][0].detail).toBe(action);
    }
  );

  it("closes without an action on Close", async () => {
    const el = mount(PAID);
    const onClose = jest.fn();
    el.addEventListener("close", onClose);
    await flush();
    $(el, '[data-action="close"]').click();
    expect(onClose).toHaveBeenCalled();
    expect(onClose.mock.calls[0][0].detail).toBeFalsy();
  });
});
