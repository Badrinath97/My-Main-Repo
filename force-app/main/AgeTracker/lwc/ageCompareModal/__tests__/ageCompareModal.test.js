import { createElement } from "lwc";
import AgeCompareModal from "c/ageCompareModal";

// lightning/modal has no Jest stub; see jest-mocks/lightning/modal.js.
jest.mock(
  "lightning/modal",
  () => require("../../../../../../jest-mocks/lightning/modal"),
  { virtual: true }
);

const PEOPLE = [
  { id: "1", name: "Amma", relationship: "Mother", birthDate: "1965-12-21" },
  { id: "2", name: "Ravi", relationship: "Friend", birthDate: "1990-05-17" },
  { id: "3", name: "Sharan", relationship: "Friend", birthDate: "1997-11-20" },
  { id: "4", name: "Twin", relationship: "Brother", birthDate: "1997-11-20" }
];

// eslint-disable-next-line @lwc/lwc/no-async-operation
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function mount(props = {}) {
  const el = createElement("c-age-compare-modal", { is: AgeCompareModal });
  Object.assign(el, { label: "Compare ages", people: PEOPLE, ...props });
  document.body.appendChild(el);
  return el;
}

const $ = (el, selector) => el.shadowRoot.querySelector(selector);

function choose(el, slot, id) {
  const select = $(el, `[data-id="person-${slot}"]`);
  select.value = id;
  select.dispatchEvent(new CustomEvent("change"));
}

describe("c-age-compare-modal", () => {
  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ["setTimeout"] });
    jest.setSystemTime(new Date(2026, 11, 23, 10, 0, 0));
  });

  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
    jest.useRealTimers();
  });

  it("asks for two people until both are chosen", async () => {
    const el = mount();
    await flush();
    expect($(el, '[data-id="hint"]').textContent).toContain(
      "Choose two people"
    );
    choose(el, "a", "1");
    await flush();
    expect($(el, '[data-id="hint"]').textContent).toBe(
      "Now choose the second person."
    );
  });

  it("shows who is older and the exact difference", async () => {
    const el = mount();
    await flush();
    choose(el, "a", "2");
    choose(el, "b", "1");
    await flush();
    expect($(el, '[data-id="headline"]').textContent).toBe(
      "Amma is older than Ravi by"
    );
    const unit = (u) => $(el, `[data-unit="${u}"]`).textContent;
    expect([unit("years"), unit("months"), unit("days")]).toEqual([
      "24",
      "4",
      "26"
    ]);
    expect($(el, '[data-id="facts"]').textContent).toBe(
      "8,913 days · 1,273 weeks · 292 months"
    );
    expect($(el, '[data-id="result"]').textContent).toContain(
      "When Ravi was born, Amma was already 24 years, 4 months and 26 days old."
    );
  });

  it("handles people born on the same day", async () => {
    const el = mount();
    await flush();
    choose(el, "a", "3");
    choose(el, "b", "4");
    await flush();
    expect($(el, '[data-id="result"]').textContent).toContain(
      "Sharan and Twin are exactly the same age"
    );
  });

  it("disables the other picker's person so the same one cannot be chosen twice", async () => {
    const el = mount({ firstId: "1" });
    await flush();
    const disabled = [
      ...$(el, '[data-id="person-b"]').querySelectorAll("option")
    ]
      .filter((o) => o.disabled)
      .map((o) => o.value);
    expect(disabled).toEqual(["", "1"]);
  });

  it("pre-selects the first person and swaps", async () => {
    const el = mount({ firstId: "1" });
    await flush();
    choose(el, "b", "2");
    await flush();
    $(el, '[data-id="swap"]').click();
    await flush();
    expect($(el, '[data-id="person-a"]').value).toBe("2");
    expect($(el, '[data-id="person-b"]').value).toBe("1");
    expect($(el, '[data-id="headline"]').textContent).toBe(
      "Amma is older than Ravi by"
    );
  });
});
