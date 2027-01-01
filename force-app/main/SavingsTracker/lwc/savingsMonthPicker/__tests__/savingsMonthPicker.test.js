import { createElement } from "lwc";
import SavingsMonthPicker from "c/savingsMonthPicker";

// eslint-disable-next-line @lwc/lwc/no-async-operation
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function mount(props = {}) {
  const el = createElement("c-savings-month-picker", {
    is: SavingsMonthPicker
  });
  Object.assign(el, {
    value: "2026-12",
    max: "2027-12",
    caption: "This month",
    marked: ["2026-10", "2026-12", "2024-03"],
    ...props
  });
  document.body.appendChild(el);
  return el;
}

const q = (el, selector) => el.shadowRoot.querySelector(selector);
const byId = (el, id) => q(el, `[data-id="${id}"]`);

async function open(el) {
  byId(el, "trigger").click();
  await flush();
}

describe("c-savings-month-picker", () => {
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

  it("shows the month and caption, closed", () => {
    const el = mount();
    expect(byId(el, "label").textContent).toBe("December 2026");
    expect(el.shadowRoot.textContent).toContain("This month");
    expect(byId(el, "popover")).toBeNull();
    expect(byId(el, "trigger").getAttribute("aria-expanded")).toBe("false");
  });

  it("opens on the month's year with no days, and marks months with savings", async () => {
    const el = mount();
    await open(el);
    expect(byId(el, "title").textContent.trim()).toBe("2026");
    const cells = byId(el, "months").querySelectorAll("button");
    expect(cells).toHaveLength(12);
    const dec = q(el, '[data-key="2026-12"]');
    expect(dec.className).toContain("mp__cell_selected");
    expect(dec.getAttribute("aria-label")).toBe("December 2026, has savings");
    expect(q(el, '[data-key="2026-10"] .mp__dot')).not.toBeNull();
    expect(q(el, '[data-key="2026-11"] .mp__dot')).toBeNull();
  });

  it("fires change with the picked month and closes", async () => {
    const el = mount();
    const handler = jest.fn();
    el.addEventListener("change", handler);
    await open(el);
    q(el, '[data-key="2026-03"]').click();
    await flush();
    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler.mock.calls[0][0].detail).toEqual({ year: 2026, month: 3 });
    expect(byId(el, "popover")).toBeNull();
  });

  it("goes to another year with the arrows or the year grid", async () => {
    const el = mount();
    const handler = jest.fn();
    el.addEventListener("change", handler);
    await open(el);
    byId(el, "step-prev").click();
    await flush();
    expect(byId(el, "title").textContent.trim()).toBe("2025");

    byId(el, "title").click();
    await flush();
    expect(byId(el, "years").querySelectorAll("button")).toHaveLength(12);
    expect(q(el, '[data-year="2024"] .mp__dot')).not.toBeNull();
    q(el, '[data-year="2024"]').click();
    await flush();
    expect(byId(el, "title").textContent.trim()).toBe("2024");
    q(el, '[data-key="2024-03"]').click();
    await flush();
    expect(handler.mock.calls[0][0].detail).toEqual({ year: 2024, month: 3 });
  });

  it("does not go past the latest month allowed", async () => {
    const el = mount();
    await open(el);
    byId(el, "step-next").click();
    await flush();
    expect(byId(el, "title").textContent.trim()).toBe("2027");
    expect(byId(el, "step-next").disabled).toBe(true);
    expect(q(el, '[data-key="2027-12"]').disabled).toBe(false);

    const late = mount({ max: "2027-06" });
    await open(late);
    byId(late, "step-next").click();
    await flush();
    expect(q(late, '[data-key="2027-06"]').disabled).toBe(false);
    expect(q(late, '[data-key="2027-07"]').disabled).toBe(true);
  });

  it("jumps back to this month and closes on Escape", async () => {
    const el = mount({ value: "2024-03" });
    const handler = jest.fn();
    el.addEventListener("change", handler);
    await open(el);
    byId(el, "this-month").click();
    await flush();
    expect(handler.mock.calls[0][0].detail).toEqual({ year: 2026, month: 12 });

    await open(el);
    q(el, ".mp").dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
    );
    await flush();
    expect(byId(el, "popover")).toBeNull();
  });

  it("stays open when a redraw drops focus, so older years can be picked", async () => {
    const el = mount();
    const handler = jest.fn();
    el.addEventListener("change", handler);
    await open(el);
    const mp = q(el, ".mp");
    // A browser fires this when the focused button is removed by a redraw.
    const dropFocus = () =>
      mp.dispatchEvent(
        new FocusEvent("focusout", { bubbles: true, relatedTarget: null })
      );
    const press = (node) =>
      node.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));

    press(byId(el, "step-prev"));
    byId(el, "step-prev").click();
    dropFocus();
    await flush();
    press(byId(el, "title"));
    byId(el, "title").click();
    dropFocus();
    await flush();
    expect(byId(el, "years")).not.toBeNull();
    press(q(el, '[data-year="2016"]'));
    q(el, '[data-year="2016"]').click();
    dropFocus();
    await flush();
    expect(byId(el, "title").textContent.trim()).toBe("2016");
    press(q(el, '[data-key="2016-05"]'));
    q(el, '[data-key="2016-05"]').click();
    await flush();
    expect(handler.mock.calls[0][0].detail).toEqual({ year: 2016, month: 5 });
  });

  it("closes on a click outside, or when Tab leaves it", async () => {
    const el = mount();
    await open(el);
    document.body.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    await flush();
    expect(byId(el, "popover")).toBeNull();

    await open(el);
    const outside = document.createElement("button");
    document.body.appendChild(outside);
    q(el, ".mp").dispatchEvent(
      new FocusEvent("focusout", { bubbles: true, relatedTarget: outside })
    );
    await flush();
    expect(byId(el, "popover")).toBeNull();
  });

  it("does not fire change when the same month is picked", async () => {
    const el = mount();
    const handler = jest.fn();
    el.addEventListener("change", handler);
    await open(el);
    q(el, '[data-key="2026-12"]').click();
    await flush();
    expect(handler).not.toHaveBeenCalled();
    expect(byId(el, "popover")).toBeNull();
  });

  it("shows the Has savings key by default and hides it with a blank legend", async () => {
    const withKey = mount();
    await open(withKey);
    expect(withKey.shadowRoot.querySelector(".mp__key").textContent).toContain(
      "Has savings"
    );

    const noKey = mount({ legend: "", marked: [] });
    await open(noKey);
    expect(noKey.shadowRoot.querySelector(".mp__key")).toBeNull();
    expect(q(noKey, '[data-key="2026-12"]').getAttribute("aria-label")).toBe(
      "December 2026"
    );
    expect(byId(noKey, "this-month")).not.toBeNull();
  });
});
