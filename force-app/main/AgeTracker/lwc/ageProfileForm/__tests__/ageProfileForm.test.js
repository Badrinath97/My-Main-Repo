import { createElement } from "lwc";
import AgeProfileForm from "c/ageProfileForm";
import saveProfile from "@salesforce/apex/AgeTrackerController.saveProfile";

// lightning/modal has no Jest stub; see jest-mocks/lightning/modal.js.
jest.mock(
  "lightning/modal",
  () => require("../../../../../../jest-mocks/lightning/modal"),
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/AgeTrackerController.saveProfile",
  () => ({ default: jest.fn() }),
  { virtual: true }
);

const RELATIONS = [
  { label: "Self", value: "Self" },
  { label: "Friend", value: "Friend" }
];

// eslint-disable-next-line @lwc/lwc/no-async-operation
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function mount(props = {}) {
  const el = createElement("c-age-profile-form", { is: AgeProfileForm });
  Object.assign(el, { relationships: RELATIONS, ...props });
  document.body.appendChild(el);
  return el;
}

const $ = (el, selector) => el.shadowRoot.querySelector(selector);

function type(el, field, value) {
  const input = $(el, `[data-field="${field}"]`);
  input.value = value;
  const event = input.tagName === "SELECT" ? "change" : "input";
  input.dispatchEvent(new CustomEvent(event));
}

const submit = (el) =>
  $(el, "form").dispatchEvent(new CustomEvent("submit", { cancelable: true }));

describe("c-age-profile-form", () => {
  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ["setTimeout"] });
    jest.setSystemTime(new Date(2026, 11, 23, 10, 0, 0));
  });

  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
    jest.useRealTimers();
    jest.clearAllMocks();
  });

  it("fills the fields from the record being edited, year without a comma", async () => {
    const el = mount({
      label: "Edit Me",
      record: {
        id: "a01",
        name: "Me",
        relationship: "Self",
        birthDate: "1997-10-11"
      }
    });
    await flush();
    expect($(el, ".head__title").textContent).toBe("Edit Me");
    expect($(el, '[data-field="year"]').value).toBe("1997");
    expect($(el, '[data-field="day"]').value).toBe("11");
    // Only the saved choices are selected (a stray selected="false" would
    // select the last option instead).
    expect($(el, '[data-field="relationship"]').value).toBe("Self");
    expect($(el, '[data-field="month"]').value).toBe("10");
    const selected = [
      ...$(el, '[data-field="month"]').querySelectorAll("option[selected]")
    ].map((o) => o.value);
    expect(selected).toEqual(["10"]);
    expect($(el, ".preview__years").textContent).toBe("29");
    expect($(el, ".preview__rest").textContent).toBe("2 months12 days");
  });

  it("shows every missing field after Save and does not call Apex", async () => {
    const el = mount();
    await flush();
    submit(el);
    await flush();
    const errors = [...el.shadowRoot.querySelectorAll(".error")].map(
      (e) => e.textContent
    );
    expect(errors).toEqual([
      "Enter whose birthday this is.",
      "Choose how they are related to you.",
      "Enter the day, month and year of birth."
    ]);
    expect(saveProfile).not.toHaveBeenCalled();
  });

  it("keeps only digits in day and year", async () => {
    const el = mount();
    await flush();
    type(el, "year", "1,997x");
    type(el, "day", "3rd");
    await flush();
    expect($(el, '[data-field="year"]').value).toBe("1997");
    expect($(el, '[data-field="day"]').value).toBe("3");
  });

  it("flags impossible and future dates as soon as they are complete", async () => {
    const el = mount();
    await flush();
    type(el, "day", "31");
    type(el, "month", "4");
    type(el, "year", "2001");
    await flush();
    expect($(el, '[data-id="date-problem"]').textContent).toBe(
      "April 2001 has no day 31."
    );
    type(el, "day", "1");
    type(el, "year", "2030");
    await flush();
    expect($(el, '[data-id="date-problem"]').textContent).toBe(
      "Date of birth cannot be in the future."
    );
  });

  it("saves the trimmed values and closes with the result", async () => {
    saveProfile.mockResolvedValue({ id: "new", name: "Ravi" });
    const el = mount();
    const closed = jest.fn();
    el.addEventListener("close", closed);
    await flush();
    type(el, "name", "  Ravi ");
    type(el, "relationship", "Friend");
    type(el, "day", "7");
    type(el, "month", "5");
    type(el, "year", "1990");
    type(el, "notes", "  ");
    await flush();
    submit(el);
    await flush();
    expect(saveProfile).toHaveBeenCalledWith({
      profile: {
        id: null,
        name: "Ravi",
        relationship: "Friend",
        birthDate: "1990-05-07",
        notes: null
      }
    });
    expect(closed.mock.calls[0][0].detail).toEqual({ id: "new", name: "Ravi" });
  });

  it("shows the server error and stays open", async () => {
    saveProfile.mockRejectedValue({ body: { message: "Boom" } });
    const el = mount({
      record: {
        id: "a01",
        name: "Me",
        relationship: "Self",
        birthDate: "1997-10-11"
      }
    });
    await flush();
    submit(el);
    await flush();
    expect($(el, ".alert").textContent).toBe("Boom");
    expect($(el, '[data-id="save"]').disabled).toBe(false);
  });
});
