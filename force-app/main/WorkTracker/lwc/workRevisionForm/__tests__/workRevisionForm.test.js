import { createElement } from "lwc";
import WorkRevisionForm from "c/workRevisionForm";
import saveRevision from "@salesforce/apex/WorkTrackerController.saveRevision";

// lightning/modal has no Jest stub; see jest-mocks/lightning/modal.js.
jest.mock(
  "lightning/modal",
  () => require("../../../../../../jest-mocks/lightning/modal"),
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/WorkTrackerController.saveRevision",
  () => ({ default: jest.fn() }),
  { virtual: true }
);

const EXPERIENCE = {
  id: "a0E1",
  company: "Acme",
  designation: "Developer",
  joiningDate: "2020-01-01",
  annualCtc: 600000,
  monthlyTakeHome: 42000,
  revisions: [
    { id: "a0R1", effectiveDate: "2021-04-01", annualCtc: 660000 },
    { id: "a0R2", effectiveDate: "2022-04-01", annualCtc: 792000 }
  ]
};

const flush = () => Promise.resolve().then(() => Promise.resolve());

async function mount(props = {}) {
  const el = createElement("c-work-revision-form", { is: WorkRevisionForm });
  Object.assign(el, { label: "Appraisal", experience: EXPERIENCE, ...props });
  document.body.appendChild(el);
  await flush();
  return el;
}

const $ = (el, s) => el.shadowRoot.querySelector(s);
const field = (el, name) => $(el, `[data-field="${name}"]`);
const text = (node) => node.textContent.replace(/\s+/g, " ").trim();

async function setField(el, name, value) {
  const input = field(el, name);
  input.value = value;
  input.dispatchEvent(
    new CustomEvent(input.type === "date" ? "change" : "input")
  );
  await flush();
}

async function submit(el) {
  $(el, "form").dispatchEvent(new CustomEvent("submit", { cancelable: true }));
  await flush();
}

describe("c-work-revision-form", () => {
  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
    jest.clearAllMocks();
  });

  it("fills the revised CTC from the hike and saves it", async () => {
    saveRevision.mockResolvedValue({ id: "new" });
    const el = await mount();
    await setField(el, "effectiveDate", "2023-04-01");
    await setField(el, "hike", "12.5");
    expect(field(el, "annualCtc").value).toBe("891000");
    expect(text($(el, '[data-id="preview-hike"]'))).toBe("+₹99,000 (+12.5%)");
    await setField(el, "designation", " Senior Developer ");
    await submit(el);
    expect(saveRevision).toHaveBeenCalledWith({
      revision: {
        id: null,
        experienceId: "a0E1",
        effectiveDate: "2023-04-01",
        designation: "Senior Developer",
        annualCtc: 891000,
        monthlyTakeHome: null,
        notes: null
      }
    });
  });

  it("fills the hike from the CTC, against the salary on that date", async () => {
    const el = await mount();
    await setField(el, "effectiveDate", "2021-10-01");
    await setField(el, "annualCtc", "7,26,000");
    expect(field(el, "hike").value).toBe("10");
    // Moving it past the 2022 appraisal compares with that salary instead.
    await setField(el, "effectiveDate", "2022-10-01");
    expect(field(el, "hike").value).toBe("-8.33");
    expect($(el, '[data-id="preview"]').className).toContain("tone_down");
  });

  it("shows the hike of the appraisal being edited", async () => {
    const el = await mount({ record: EXPERIENCE.revisions[1] });
    expect(field(el, "hike").value).toBe("20");
  });

  it("turns the hike off when there is no earlier CTC", async () => {
    const el = await mount({
      experience: { ...EXPERIENCE, annualCtc: null, revisions: [] }
    });
    expect(field(el, "hike").disabled).toBe(true);
  });

  it("explains what is missing instead of saving", async () => {
    const el = await mount();
    await submit(el);
    expect(text($(el, '[data-id="problem"]'))).toBe(
      "Enter the date it took effect."
    );
    expect(saveRevision).not.toHaveBeenCalled();
  });

  it("shows a server error", async () => {
    saveRevision.mockRejectedValue({ body: { message: "Server says no" } });
    const el = await mount({ record: EXPERIENCE.revisions[1] });
    await submit(el);
    await flush();
    expect(text($(el, ".alert"))).toBe("Server says no");
  });
});
