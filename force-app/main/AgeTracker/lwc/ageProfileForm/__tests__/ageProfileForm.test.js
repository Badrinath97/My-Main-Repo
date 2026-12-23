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
    expect($(el, '[data-mode="me"]').getAttribute("aria-pressed")).toBe("true");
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
      "Choose male or female, to name the relation.",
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
    $(el, '[data-mode="other"]').click();
    await flush();
    type(el, "otherRelation", "Friend");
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
        gender: null,
        relationship: "Friend",
        birthDate: "1990-05-07",
        fatherId: null,
        motherId: null,
        spouseId: null,
        childIds: [],
        deceased: false,
        deathDate: null,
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
        gender: "Male",
        birthDate: "1997-10-11"
      }
    });
    await flush();
    submit(el);
    await flush();
    expect($(el, ".alert").textContent).toBe("Boom");
    expect($(el, '[data-id="save"]').disabled).toBe(false);
  });

  describe("family links", () => {
    const FAMILY = [
      {
        id: "me",
        name: "Badri",
        relationship: "Self",
        gender: "Male",
        birthDate: "1997-03-04",
        fatherId: "nanna"
      },
      {
        id: "nanna",
        name: "Nanna",
        relationship: "Father",
        gender: "Male",
        birthDate: "1962-01-01",
        fatherId: "thatha"
      },
      {
        id: "thatha",
        name: "Thatha",
        relationship: "Grandfather",
        gender: "Male",
        birthDate: "1935-01-01"
      },
      {
        id: "amma",
        name: "Amma",
        relationship: "Mother",
        gender: "Female",
        birthDate: "1966-01-01"
      }
    ];
    const WITH_UNCLE = [...RELATIONS, { label: "Uncle", value: "Uncle" }];

    it("starts in Family once someone is marked as Me", async () => {
      const el = mount({ people: FAMILY });
      await flush();
      expect($(el, '[data-mode="family"]').getAttribute("aria-pressed")).toBe(
        "true"
      );
    });

    it("only offers men as father and women as mother", async () => {
      const el = mount({ people: FAMILY });
      await flush();
      const names = (field) =>
        [...$(el, `[data-field="${field}"]`).querySelectorAll("option")]
          .map((o) => o.value)
          .filter(Boolean);
      expect(names("fatherId")).toEqual(["me", "nanna", "thatha"]);
      expect(names("motherId")).toEqual(["amma"]);
    });

    it("asks for a link before saving a family member", async () => {
      const el = mount({ people: FAMILY });
      await flush();
      submit(el);
      await flush();
      expect($(el, '[data-id="links-error"]').textContent).toBe(
        "Link at least one father, mother, spouse or child."
      );
    });

    it("works out the relation from the links and saves it", async () => {
      saveProfile.mockResolvedValue({ id: "new", name: "Chinna" });
      const el = mount({ people: FAMILY, relationships: WITH_UNCLE });
      await flush();
      type(el, "name", "Chinna");
      $(el, '[data-gender="Male"]').click();
      type(el, "fatherId", "thatha");
      type(el, "day", "1");
      type(el, "month", "1");
      type(el, "year", "1968");
      await flush();
      const preview = $(el, '[data-id="relation-preview"]');
      expect(preview.querySelector(".relation__title").textContent).toBe(
        "Babai"
      );
      expect(preview.querySelector(".relation__detail").textContent).toBe(
        "Father's younger brother"
      );
      submit(el);
      await flush();
      expect(saveProfile).toHaveBeenCalledWith({
        profile: expect.objectContaining({
          name: "Chinna",
          gender: "Male",
          relationship: "Uncle",
          fatherId: "thatha",
          motherId: null,
          childIds: []
        })
      });
    });

    it("links children from the parent with the chips", async () => {
      saveProfile.mockResolvedValue({ id: "thatha", name: "Thatha" });
      const el = mount({ people: FAMILY, record: FAMILY[2] });
      await flush();
      const chip = (id) => $(el, `.chip[data-id="${id}"]`);
      expect(chip("nanna").getAttribute("aria-pressed")).toBe("true");
      chip("amma").click();
      await flush();
      expect(chip("amma").getAttribute("aria-pressed")).toBe("true");
      submit(el);
      await flush();
      expect(saveProfile.mock.calls[0][0].profile.childIds).toEqual([
        "nanna",
        "amma"
      ]);
    });
  });

  describe("unknown date of birth", () => {
    it("saves without a date when 'Don't know it yet' is ticked", async () => {
      saveProfile.mockResolvedValue({ id: "new", name: "Ravi" });
      const el = mount();
      await flush();
      type(el, "name", "Ravi");
      $(el, '[data-mode="other"]').click();
      await flush();
      type(el, "otherRelation", "Friend");
      const box = $(el, '[data-id="dob-unknown"]');
      box.checked = true;
      box.dispatchEvent(new CustomEvent("change"));
      await flush();
      expect($(el, '[data-field="day"]')).toBeNull();
      expect($(el, '[data-id="preview-hint"]').textContent).toContain(
        "No date of birth yet"
      );
      submit(el);
      await flush();
      expect(saveProfile.mock.calls[0][0].profile.birthDate).toBeNull();
    });

    it("opens a saved person without a date with the box ticked", async () => {
      const el = mount({
        record: { id: "a02", name: "Babai", relationship: "Friend" }
      });
      await flush();
      expect($(el, '[data-id="dob-unknown"]').checked).toBe(true);
      const box = $(el, '[data-id="dob-unknown"]');
      box.checked = false;
      box.dispatchEvent(new CustomEvent("change"));
      await flush();
      submit(el);
      await flush();
      expect($(el, '[data-id="date-problem"]').textContent).toBe(
        "Enter the day, month and year of birth."
      );
    });
  });

  describe("passed away", () => {
    const tick = (el, id, on = true) => {
      const box = $(el, `[data-id="${id}"]`);
      box.checked = on;
      box.dispatchEvent(new CustomEvent("change"));
    };
    const RECORD = {
      id: "a03",
      name: "Thatha",
      relationship: "Friend",
      birthDate: "1930-05-01"
    };

    it("asks for the date of death and shows the age at passing", async () => {
      saveProfile.mockResolvedValue({ id: "a03", name: "Thatha" });
      const el = mount({ record: RECORD });
      await flush();
      expect($(el, '[data-id="death"]')).toBeNull();
      tick(el, "deceased");
      await flush();
      expect($(el, '[data-id="death"]')).not.toBeNull();
      type(el, "dDay", "4");
      type(el, "dMonth", "3");
      type(el, "dYear", "2010");
      await flush();
      expect($(el, ".preview__label").textContent).toBe("Age at passing");
      expect($(el, ".preview__years").textContent).toBe("79");
      submit(el);
      await flush();
      expect(saveProfile.mock.calls[0][0].profile).toMatchObject({
        deceased: true,
        deathDate: "2010-03-04"
      });
    });

    it("rejects a date of death before birth", async () => {
      const el = mount({ record: RECORD });
      await flush();
      tick(el, "deceased");
      await flush();
      type(el, "dDay", "1");
      type(el, "dMonth", "1");
      type(el, "dYear", "1920");
      await flush();
      expect($(el, '[data-id="death-problem"]').textContent).toBe(
        "Date of death cannot be before the date of birth."
      );
    });

    it("saves without a date of death when it is not known", async () => {
      saveProfile.mockResolvedValue({ id: "a03", name: "Thatha" });
      const el = mount({ record: RECORD });
      await flush();
      tick(el, "deceased");
      await flush();
      submit(el);
      await flush();
      expect(saveProfile).not.toHaveBeenCalled();
      tick(el, "death-unknown");
      await flush();
      expect($(el, '[data-field="dDay"]')).toBeNull();
      submit(el);
      await flush();
      expect(saveProfile.mock.calls[0][0].profile).toMatchObject({
        deceased: true,
        deathDate: null
      });
    });

    it("opens someone saved as passed away with no date with the box ticked", async () => {
      const el = mount({ record: { ...RECORD, deceased: true } });
      await flush();
      expect($(el, '[data-id="deceased"]').checked).toBe(true);
      expect($(el, '[data-id="death-unknown"]').checked).toBe(true);
    });
  });
});
