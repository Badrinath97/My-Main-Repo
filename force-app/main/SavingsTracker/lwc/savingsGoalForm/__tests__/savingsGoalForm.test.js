import { createElement } from "lwc";
import SavingsGoalForm from "c/savingsGoalForm";
import saveGoal from "@salesforce/apex/SavingsTrackerController.saveGoal";

jest.mock(
  "@salesforce/apex/SavingsTrackerController.saveGoal",
  () => ({ default: jest.fn() }),
  { virtual: true }
);
// sfdx-lwc-jest does not stub the lightning/modal base class.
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
  const el = createElement("c-savings-goal-form", { is: SavingsGoalForm });
  Object.assign(el, {
    monthStart: "2026-12-01",
    currencyCode: "INR",
    ...props
  });
  document.body.appendChild(el);
  return el;
}

const $ = (el, sel) => el.shadowRoot.querySelector(sel);
const submit = (el) => $(el, '[data-id="save"]').click();

describe("c-savings-goal-form", () => {
  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
    jest.clearAllMocks();
  });

  it("asks for an amount before saving", async () => {
    const el = mount();
    await flush();
    expect($(el, ".head__title").textContent).toBe("Set a savings goal");
    expect($(el, ".head__sub").textContent).toBe("For December 2026");
    submit(el);
    await flush();
    expect($(el, '[data-id="target-error"]').textContent).toBe(
      "Enter how much you want to save."
    );
    expect(saveGoal).not.toHaveBeenCalled();
  });

  it("fills the amount from a quick pick and shows the pace", async () => {
    const el = mount({ previousTarget: 7500 });
    await flush();
    const chips = [...el.shadowRoot.querySelectorAll(".presets button")];
    expect(chips[0].textContent.trim()).toBe("Same as before (₹7,500)");
    chips[0].click();
    await flush();
    expect($(el, '[data-field="target"]').value).toBe("7500");
    expect(chips[0].getAttribute("aria-pressed")).toBe("true");
    // 7,500 over December's 31 days.
    expect($(el, '[data-id="pace-hint"]').textContent).toContain(
      "about ₹242 a day, or ₹1,694 a week"
    );
  });

  it("saves the goal, or removes an existing one", async () => {
    saveGoal.mockResolvedValue({ id: "a01000000000012", target: 10000 });
    const el = mount({
      record: { id: "a01000000000012", target: 8000, remarks: "Trip" }
    });
    const closed = jest.fn();
    el.addEventListener("closed", closed);
    await flush();
    expect($(el, ".head__title").textContent).toBe("Change your goal");
    const input = $(el, '[data-field="target"]');
    input.value = "10000";
    input.dispatchEvent(new CustomEvent("input"));
    await flush();
    submit(el);
    await flush();
    expect(saveGoal).toHaveBeenCalledWith({
      goal: {
        id: "a01000000000012",
        monthStart: "2026-12-01",
        target: 10000,
        remarks: "Trip"
      }
    });
    expect(closed).toHaveBeenCalled();

    $(el, '[data-id="remove"]').click();
    await flush();
    expect(saveGoal).toHaveBeenLastCalledWith({
      goal: expect.objectContaining({ target: null })
    });
  });
});
