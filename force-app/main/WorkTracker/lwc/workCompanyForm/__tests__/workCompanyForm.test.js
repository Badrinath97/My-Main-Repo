import { createElement } from "lwc";
import WorkCompanyForm from "c/workCompanyForm";
import saveExperience from "@salesforce/apex/WorkTrackerController.saveExperience";

// lightning/modal has no Jest stub; see jest-mocks/lightning/modal.js.
jest.mock(
  "lightning/modal",
  () => require("../../../../../../jest-mocks/lightning/modal"),
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/WorkTrackerController.saveExperience",
  () => ({ default: jest.fn() }),
  { virtual: true }
);

const flush = () => Promise.resolve().then(() => Promise.resolve());

async function mount(props = {}) {
  const el = createElement("c-work-company-form", { is: WorkCompanyForm });
  Object.assign(el, { label: "Company", ...props });
  document.body.appendChild(el);
  await flush();
  return el;
}

const $ = (el, s) => el.shadowRoot.querySelector(s);
const text = (node) => node.textContent.replace(/\s+/g, " ").trim();

async function setField(el, name, value) {
  const input = $(el, `[data-field="${name}"]`);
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

describe("c-work-company-form", () => {
  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
    jest.clearAllMocks();
  });

  it("saves the company you work for now", async () => {
    saveExperience.mockResolvedValue({ id: "new" });
    const el = await mount();
    await setField(el, "company", " Acme ");
    await setField(el, "designation", "Developer");
    await setField(el, "joiningDate", "2024-01-15");
    await setField(el, "annualCtc", "6,00,000");
    await setField(el, "monthlyTakeHome", "42000");
    expect(text($(el, '[data-id="ctc-hint"]'))).toBe("₹6,00,000 · 6 LPA");
    await submit(el);
    expect(saveExperience).toHaveBeenCalledWith({
      experience: {
        id: null,
        company: "Acme",
        designation: "Developer",
        joiningDate: "2024-01-15",
        relievingDate: null,
        annualCtc: 600000,
        monthlyTakeHome: 42000,
        notes: null
      }
    });
  });

  it("asks for the relieving date of a company you left", async () => {
    const el = await mount({
      record: {
        id: "a0E1",
        company: "Acme",
        designation: "Developer",
        joiningDate: "2020-01-01"
      }
    });
    $(el, '[data-id="still-here"]').click();
    await flush();
    await submit(el);
    expect(text($(el, '[data-id="problem"]'))).toMatch("relieving date");
    expect(saveExperience).not.toHaveBeenCalled();
    await setField(el, "relievingDate", "2020-12-31");
    expect(text($(el, '[data-id="subheading"]'))).toBe("1 yr at this company");
  });
});
