import { createElement } from "lwc";
import LeaveInfoModal from "c/leaveInfoModal";

// lightning/modal has no Jest stub; see jest-mocks/lightning/modal.js.
jest.mock(
  "lightning/modal",
  () => require("../../../../../../jest-mocks/lightning/modal"),
  { virtual: true }
);

async function mount(props) {
  const el = createElement("c-leave-info-modal", { is: LeaveInfoModal });
  Object.assign(el, props);
  document.body.appendChild(el);
  await Promise.resolve();
  return el;
}

const $ = (el, s) => el.shadowRoot.querySelector(s);
const $$ = (el, s) => [...el.shadowRoot.querySelectorAll(s)];
const text = (node) => node.textContent.replace(/\s+/g, " ").trim();

describe("c-leave-info-modal", () => {
  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
  });

  it("shows both policies with the one in force marked", async () => {
    const el = await mount({ view: "policies", today: "2026-12-24" });
    expect(text($(el, '[data-id="heading"]'))).toBe("Leave policies");
    expect($$(el, ".policy__name").map(text)).toEqual([
      "Quarterly policy",
      "Half-yearly policy"
    ]);
    expect($$(el, ".policy__foot strong").map(text)).toEqual([
      "18 leaves a year",
      "26 leaves a year"
    ]);
    expect(text($(el, ".policy_current .policy__name"))).toBe(
      "Half-yearly policy"
    );
    expect($(el, '[data-id="rules-panel"]')).toBeNull();
    expect($$(el, '[data-id="policy-carry"]').map(text)).toEqual([
      "↪Unused leaves lapse at the end of each leave year",
      "↪General Leave and Privilege Leave carry forward to the next year · My Day lapses"
    ]);
  });

  it("marks the quarterly policy as in force before April 2026", async () => {
    const el = await mount({ view: "policies", today: "2025-06-01" });
    expect(text($(el, ".policy_current .policy__name"))).toBe(
      "Quarterly policy"
    );
  });

  it("shows the leave rules", async () => {
    const el = await mount({ view: "rules", today: "2026-12-24" });
    expect(text($(el, '[data-id="heading"]'))).toBe("Leave rules");
    expect($(el, '[data-id="policy-panel"]')).toBeNull();
    expect($$(el, ".rule-group__title").map(text)).toEqual([
      "Applying for leave",
      "Notice period",
      "Encashment & carry forward"
    ]);
    expect($$(el, ".rule .rule__title").map(text)).toEqual([
      "Privilege Leave: at least 2 days at a time",
      "Only General Leave while serving notice"
    ]);
    expect(text($(el, ".rule-figure__value"))).toBe("60");
    const cell = (type, col) =>
      text($(el, `tr[data-type="${type}"] [data-col="${col}"]`));
    expect(cell("General", "encash")).toBe("✕No");
    expect(cell("General", "carry")).toBe("✓Yes");
    expect(cell("Privilege", "encash")).toBe("✓Yes");
    expect(cell("Privilege", "carry")).toBe("✓Yes");
    expect($$(el, '[data-id="carry-steps"] .rule__title').map(text)).toEqual([
      "Leave year ends on 31 Mar 2027",
      "General Leave and Privilege Leave carry forward",
      "My Day lapses",
      "Before Apr 2026: nothing carried"
    ]);
  });

  it("closes on Done", async () => {
    const el = await mount({ view: "rules" });
    const closed = jest.fn();
    el.addEventListener("close", closed);
    $(el, '[data-id="done"]').click();
    expect(closed).toHaveBeenCalled();
  });
});
