import { createElement } from "lwc";
import SavingsDatePicker, { toIso, toDisplay } from "c/savingsDatePicker";

function render(props = {}) {
  const element = createElement("c-savings-date-picker", {
    is: SavingsDatePicker
  });
  Object.assign(element, props);
  document.body.appendChild(element);
  return element;
}

const flush = () => Promise.resolve();
const $ = (el, sel) => el.shadowRoot.querySelector(sel);
const $$ = (el, sel) => [...el.shadowRoot.querySelectorAll(sel)];

function type(input, text) {
  input.value = text;
  input.dispatchEvent(new CustomEvent("input"));
}

describe("c-savings-date-picker", () => {
  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
  });

  it("converts between DD-MM-YYYY and ISO dates", () => {
    expect(toIso("22-12-2023")).toBe("2023-12-22");
    expect(toIso("1/2/2024")).toBe("2024-02-01");
    expect(toIso("31-02-2024")).toBeNull();
    expect(toIso("22-13-2023")).toBeNull();
    expect(toIso("22-12-1700")).toBeNull();
    expect(toDisplay("2023-12-22")).toBe("22-12-2023");
    expect(toDisplay(null)).toBe("");
  });

  it("shows the value and opens the calendar when the field is clicked", async () => {
    const element = render({ value: "2023-12-22", label: "Saved on" });
    const input = $(element, "input");
    expect(input.value).toBe("22-12-2023");
    expect(input.getAttribute("aria-label")).toBe("Saved on");
    expect($(element, ".dp__pop")).toBeNull();

    input.click();
    await flush();
    expect($(element, ".dp__pop")).not.toBeNull();
    expect($(element, '[data-id="title"]').textContent).toContain(
      "December 2023"
    );
    expect($(element, ".dp__day_selected").dataset.date).toBe("2023-12-22");
  });

  it("formats typed digits and fires change for a complete date", async () => {
    const element = render();
    const handler = jest.fn();
    element.addEventListener("change", handler);
    const input = $(element, "input");

    type(input, "2212");
    expect(input.value).toBe("22-12");
    expect(handler).not.toHaveBeenCalled();

    type(input, "22122023");
    expect(input.value).toBe("22-12-2023");
    expect(element.value).toBe("2023-12-22");
    expect(handler).toHaveBeenCalledTimes(1);

    type(input, "31022024");
    await flush();
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(element.value).toBe("2023-12-22");

    input.dispatchEvent(new CustomEvent("blur"));
    await flush();
    expect(input.value).toBe("22-12-2023");
  });

  it("jumps years and months through the title, then picks a day", async () => {
    const element = render({ value: "2023-12-22" });
    const handler = jest.fn();
    element.addEventListener("change", handler);
    $(element, "input").click();
    await flush();

    $(element, '[data-id="title"]').click(); // -> months
    await flush();
    $(element, '[data-id="title"]').click(); // -> years
    await flush();
    expect($(element, '[data-id="title"]').textContent).toContain(
      "2016 – 2027"
    );
    $(element, '.dp__nav[data-step="-1"]').click();
    await flush();
    expect($(element, '[data-id="title"]').textContent).toContain(
      "2004 – 2015"
    );

    $(element, '[data-year="2010"]').click();
    await flush();
    $(element, '[data-month="4"]').click(); // May
    await flush();
    expect($(element, '[data-id="title"]').textContent).toContain("May 2010");

    $(element, '[data-date="2010-05-14"]').click();
    await flush();
    expect(element.value).toBe("2010-05-14");
    expect(handler).toHaveBeenCalledTimes(1);
    expect($(element, ".dp__pop")).toBeNull();
    expect($(element, "input").value).toBe("14-05-2010");
  });

  it("disables days before min and clears with Clear", async () => {
    const element = render({ value: "2024-03-20", min: "2024-03-10" });
    const handler = jest.fn();
    element.addEventListener("change", handler);
    $(element, "input").click();
    await flush();

    expect($(element, '[data-date="2024-03-09"]').disabled).toBe(true);
    expect($(element, '[data-date="2024-03-10"]').disabled).toBe(false);
    expect($$(element, ".dp__day").length).toBe(42);

    $(element, '[data-id="clear"]').click();
    await flush();
    expect(element.value).toBeNull();
    expect(handler).toHaveBeenCalledTimes(1);
    expect($(element, "input").value).toBe("");
  });

  it("disables days, months, years and Today after max", async () => {
    const element = render({ value: "2024-03-10", max: "2024-03-15" });
    $(element, "input").click();
    await flush();

    expect($(element, '[data-date="2024-03-15"]').disabled).toBe(false);
    expect($(element, '[data-date="2024-03-16"]').disabled).toBe(true);
    // Today (the real date) is after 2024-03-15.
    expect($(element, '[data-id="today"]').disabled).toBe(true);

    $(element, '[data-id="title"]').click(); // -> months
    await flush();
    expect($(element, '[data-month="2"]').disabled).toBe(false);
    expect($(element, '[data-month="3"]').disabled).toBe(true);

    $(element, '[data-id="title"]').click(); // -> years
    await flush();
    expect($(element, '[data-year="2024"]').disabled).toBe(false);
    expect($(element, '[data-year="2025"]').disabled).toBe(true);
  });

  it("supports the keyboard: ArrowDown opens, Enter picks, Escape closes", async () => {
    const element = render({ value: "2024-01-30" });
    const input = $(element, "input");
    const key = (k) =>
      input.dispatchEvent(
        new KeyboardEvent("keydown", { key: k, cancelable: true })
      );

    key("ArrowDown");
    await flush();
    expect($(element, ".dp__pop")).not.toBeNull();
    key("ArrowDown"); // one week later, into February
    await flush();
    expect($(element, '[data-id="title"]').textContent).toContain(
      "February 2024"
    );
    key("Enter");
    await flush();
    expect(element.value).toBe("2024-02-06");

    key("ArrowDown");
    await flush();
    key("Escape");
    await flush();
    expect($(element, ".dp__pop")).toBeNull();
  });
});
