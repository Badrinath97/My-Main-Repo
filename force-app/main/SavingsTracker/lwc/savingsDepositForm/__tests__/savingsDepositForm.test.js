import { createElement } from "lwc";
import SavingsDepositForm from "c/savingsDepositForm";
import saveDeposit from "@salesforce/apex/SavingsTrackerController.saveDeposit";

jest.mock(
  "@salesforce/apex/SavingsTrackerController.saveDeposit",
  () => ({ default: jest.fn() }),
  { virtual: true }
);
// sfdx-lwc-jest stubs the modal's header/body/footer but not the base
// class, so stand in a plain element that records close().
jest.mock(
  "lightning/modal",
  () => {
    const { LightningElement } = require("lwc");
    class LightningModal extends LightningElement {
      close(value) {
        this.dispatchEvent(new CustomEvent("closed", { detail: value }));
      }
    }
    return { __esModule: true, default: LightningModal };
  },
  { virtual: true }
);

// eslint-disable-next-line @lwc/lwc/no-async-operation
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function mount(props = {}) {
  const el = createElement("c-savings-deposit-form", {
    is: SavingsDepositForm
  });
  Object.assign(el, {
    defaultDate: "2026-12-22",
    maxDate: "2026-12-22",
    currencyCode: "INR",
    ...props
  });
  document.body.appendChild(el);
  return el;
}

const $ = (el, sel) => el.shadowRoot.querySelector(sel);
const note = (el, key) => $(el, `button.banknote[data-key="${key}"]`);
const total = (el) =>
  $(el, '[data-id="total"]').textContent.replace(/\s+/g, " ").trim();
const save = (el) => $(el, '[data-id="save"]');
const saveText = (el) => save(el).textContent.replace(/\s+/g, " ").trim();

describe("c-savings-deposit-form", () => {
  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
    jest.clearAllMocks();
  });

  it("starts empty with a nudge and Save disabled", async () => {
    const el = mount();
    await flush();
    expect(total(el)).toContain("Tap a note to add it");
    expect(total(el)).toContain("on 22 Dec 2026");
    expect(save(el).disabled).toBe(true);
    expect(saveText(el)).toBe("✓ Save deposit");
    expect($(el, '[data-id="clear"]')).toBeNull();
  });

  it("adds a note each time the banknote is tapped", async () => {
    const el = mount();
    await flush();
    note(el, "notes500").click();
    note(el, "notes500").click();
    note(el, "notes100").click();
    await flush();
    expect(total(el)).toContain("3 notes");
    expect(total(el)).toContain("₹1,100");
    expect(note(el, "notes500").textContent).toContain("× 2");
    expect(saveText(el)).toBe("✓ Save ₹1,100");
    expect(save(el).disabled).toBe(false);
  });

  it("fills the notes from a round amount", async () => {
    const el = mount();
    await flush();
    $(el, '[data-id="split-toggle"]').click();
    await flush();
    const amount = $(el, '[data-id="split-amount"]');
    amount.value = "2780";
    amount.dispatchEvent(new CustomEvent("input"));
    await flush();
    $(el, '[data-id="split"]').click();
    await flush();
    expect(total(el)).toContain("₹2,780");
    expect(note(el, "notes500").textContent).toContain("× 5");
    expect($(el, '[data-id="split-amount"]')).toBeNull(); // box closes again
  });

  it("marks the chosen date shortcut and switches to yesterday", async () => {
    const el = mount();
    await flush();
    const [today, yesterday] = el.shadowRoot.querySelectorAll(".when button");
    expect(today.getAttribute("aria-pressed")).toBe("true");
    expect(yesterday.getAttribute("aria-pressed")).toBe("false");
    yesterday.click();
    await flush();
    expect(total(el)).toContain("on 21 Dec 2026");
  });

  it("shows what an edited deposit was before", async () => {
    const el = mount({
      record: {
        id: "a02000000000001",
        savedOn: "2026-12-01",
        notes500: 6,
        amount: 3000
      }
    });
    await flush();
    expect(total(el)).toContain("₹3,000");
    expect(total(el)).not.toContain("was");
    note(el, "notes500").click();
    await flush();
    expect(total(el)).toContain("₹3,500");
    expect(total(el)).toContain("was ₹3,000");
  });
  it("checks the date and note counts itself", async () => {
    const el = mount();
    await flush();
    note(el, "notes500").click();
    await flush();
    const date = $(el, '[data-field="savedOn"]');
    date.value = "2026-12-30"; // after maxDate
    date.dispatchEvent(new CustomEvent("change"));
    await flush();
    save(el).click();
    await flush();
    expect($(el, '[data-id="date-error"]').textContent).toBe(
      "The date cannot be in the future."
    );
    expect(saveDeposit).not.toHaveBeenCalled();

    date.value = "2026-12-20";
    date.dispatchEvent(new CustomEvent("change"));
    const coins = $(el, '[data-field="coins"]');
    coins.value = "-5";
    coins.dispatchEvent(new CustomEvent("input"));
    await flush();
    save(el).click();
    await flush();
    expect($(el, '[data-id="error"]').textContent).toContain("whole numbers");
    expect(coins.className).toContain("input_invalid");
    expect(saveDeposit).not.toHaveBeenCalled();
  });

  it("saves the counts and closes with the result", async () => {
    saveDeposit.mockResolvedValue({ id: "a02000000000009", amount: 520 });
    const el = mount();
    const closed = jest.fn();
    el.addEventListener("closed", closed);
    await flush();
    note(el, "notes500").click();
    note(el, "notes20").click();
    await flush();
    save(el).click();
    await flush();
    expect(saveDeposit).toHaveBeenCalledWith({
      deposit: expect.objectContaining({
        savedOn: "2026-12-22",
        notes500: 1,
        notes20: 1,
        notes100: 0,
        coins: 0
      })
    });
    expect(closed.mock.calls[0][0].detail).toEqual({
      id: "a02000000000009",
      amount: 520
    });
  });

  it("takes notes out of the jar, never more than it holds, and asks what for", async () => {
    saveDeposit.mockResolvedValue({ id: "w1", amount: 1000 });
    const el = mount({
      withdrawal: true,
      available: { notes500: 2, notes100: 0, coins: 10 }
    });
    await flush();
    expect($(el, ".head__title").textContent).toBe("Take money out");
    expect(note(el, "notes100").disabled).toBe(true);
    for (let i = 0; i < 3; i++) {
      note(el, "notes500").click();
      // eslint-disable-next-line no-await-in-loop
      await flush();
    }
    expect(note(el, "notes500").disabled).toBe(true); // both are out
    expect(total(el)).toContain("− ₹1,000");
    expect(total(el)).toContain("₹10 left in the jar after this");
    expect(saveText(el)).toBe("✓ Take out ₹1,000");

    save(el).click();
    await flush();
    expect($(el, '[data-id="category-error"]')).not.toBeNull();
    expect($(el, '[data-id="reason-error"]')).not.toBeNull();
    expect(saveDeposit).not.toHaveBeenCalled();

    $(el, '[data-value="Medical"]').click();
    const reason = $(el, '[data-field="remarks"]');
    reason.value = "Hospital bill";
    reason.dispatchEvent(new CustomEvent("input"));
    await flush();
    save(el).click();
    await flush();
    expect(saveDeposit).toHaveBeenCalledWith({
      deposit: expect.objectContaining({
        isWithdrawal: true,
        category: "Medical",
        remarks: "Hospital bill",
        notes500: 2
      })
    });
  });

  it("stops typed counts above what is in the jar", async () => {
    const el = mount({ withdrawal: true, available: { notes500: 1 } });
    await flush();
    const input = $(el, '[data-field="notes500"]');
    input.value = "4";
    input.dispatchEvent(new CustomEvent("input"));
    await flush();
    save(el).click();
    await flush();
    expect($(el, '[data-id="error"]').textContent).toBe(
      "The jar only has 1 × ₹500 notes."
    );
    expect(saveDeposit).not.toHaveBeenCalled();
  });
});
