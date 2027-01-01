import { createElement } from "lwc";
import ExpenseGuide from "c/expenseGuide";

// lightning/modal has no Jest stub; see jest-mocks/lightning/modal.js.
jest.mock(
  "lightning/modal",
  () => require("../../../../../../jest-mocks/lightning/modal"),
  { virtual: true }
);

const CONFIG = {
  transactionTypes: [
    { label: "Expense", value: "Expense", color: "#ef4444" },
    { label: "Income", value: "Income" },
    { label: "Transfer", value: "Transfer" }
  ],
  categories: [
    { label: "Transport", value: "Transport", appliesTo: ["Expense"] },
    { label: "Travel", value: "Travel", appliesTo: ["Expense"] },
    {
      label: "Home",
      value: "Home",
      appliesTo: ["Expense"],
      summaryTile: "Home-Salary"
    },
    { label: "Pets", value: "Pets", appliesTo: ["Expense"] },
    { label: "Salary", value: "Salary", appliesTo: ["Income"] },
    { label: "Card Payment", value: "Card Payment", appliesTo: ["Transfer"] }
  ]
};

// eslint-disable-next-line @lwc/lwc/no-async-operation
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function mount() {
  const el = createElement("c-expense-guide", { is: ExpenseGuide });
  el.config = CONFIG;
  document.body.appendChild(el);
  return el;
}

const names = (el) =>
  [...el.shadowRoot.querySelectorAll(".cat__name")].map((n) => n.textContent);

describe("c-expense-guide", () => {
  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
  });

  it("shows a tab per type plus Tips, starting on the first type", () => {
    const el = mount();
    const tabs = [...el.shadowRoot.querySelectorAll(".type")].map((t) =>
      t.textContent.trim()
    );
    expect(tabs).toEqual(["Expense", "Income", "Transfer", "Tips"]);
    expect(el.shadowRoot.querySelector(".intro__summary").textContent).toBe(
      "Money you spent and won't get back."
    );
    expect(names(el)).toEqual(["Transport", "Travel", "Home", "Pets"]);
  });

  it("describes each category, notes tile categories and covers unknown ones", () => {
    const el = mount();
    const card = (key) =>
      el.shadowRoot.querySelector(`[data-category="${key}"]`).textContent;
    expect(card("Travel")).toContain("trip away from home");
    expect(card("Home")).toContain("own Home-Salary tile");
    expect(card("Pets")).toContain("Use for pets entries.");
  });

  it("switches to another type's categories and to the tips", async () => {
    const el = mount();
    el.shadowRoot.querySelector('[data-key="Transfer"]').click();
    await flush();
    expect(names(el)).toEqual(["Card Payment"]);
    expect(el.shadowRoot.textContent).toContain("Pick both the From and To");

    el.shadowRoot.querySelector('[data-key="__tips"]').click();
    await flush();
    expect(el.shadowRoot.querySelectorAll(".tip").length).toBeGreaterThan(0);
    expect(el.shadowRoot.textContent).toContain("Paid by credit card");
  });

  it("closes on Got it", () => {
    const el = mount();
    const handler = jest.fn();
    el.addEventListener("close", handler);
    el.shadowRoot.querySelector('[data-id="close"]').click();
    expect(handler).toHaveBeenCalled();
  });

  it("explains Gold & Silver under Expense and points Gold to it from Investment", async () => {
    const el = createElement("c-expense-guide", { is: ExpenseGuide });
    el.config = {
      transactionTypes: [
        { label: "Expense", value: "Expense" },
        { label: "Investment", value: "Investment" }
      ],
      categories: [
        {
          label: "Gold & Silver",
          value: "Gold & Silver",
          appliesTo: ["Expense"]
        },
        { label: "Gold", value: "Gold", appliesTo: ["Investment"] }
      ]
    };
    document.body.appendChild(el);
    const card = (key) =>
      el.shadowRoot.querySelector(`[data-category="${key}"]`).textContent;

    expect(card("Gold & Silver")).toContain("bought to wear or use");
    el.shadowRoot.querySelector('[data-key="Investment"]').click();
    await flush();
    expect(card("Gold")).toContain("Expense → Gold & Silver");
  });
});
