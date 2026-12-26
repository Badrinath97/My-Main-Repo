import { createElement } from "lwc";
import WorkTracker from "c/workTracker";
import getExperiences from "@salesforce/apex/WorkTrackerController.getExperiences";
import deleteExperience from "@salesforce/apex/WorkTrackerController.deleteExperience";
import WorkCompanyForm from "c/workCompanyForm";
import WorkRevisionForm from "c/workRevisionForm";
import LightningConfirm from "lightning/confirm";

jest.mock(
  "@salesforce/apex/WorkTrackerController.getExperiences",
  () => ({ default: jest.fn() }),
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/WorkTrackerController.deleteExperience",
  () => ({ default: jest.fn() }),
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/WorkTrackerController.deleteRevision",
  () => ({ default: jest.fn() }),
  { virtual: true }
);
// lightning/modal has no Jest stub; the forms have their own tests.
jest.mock(
  "c/workCompanyForm",
  () => ({ __esModule: true, default: { open: jest.fn() } }),
  { virtual: true }
);
jest.mock(
  "c/workRevisionForm",
  () => ({ __esModule: true, default: { open: jest.fn() } }),
  { virtual: true }
);
jest.mock(
  "lightning/confirm",
  () => ({ __esModule: true, default: { open: jest.fn() } }),
  { virtual: true }
);

const EXPERIENCES = [
  {
    id: "a0E2",
    company: "Globex",
    designation: "Senior Developer",
    joiningDate: "2022-08-01",
    annualCtc: 1100000,
    monthlyTakeHome: 75000,
    revisions: [
      {
        id: "a0R2",
        effectiveDate: "2024-04-01",
        designation: "Tech Lead",
        annualCtc: 1320000,
        monthlyTakeHome: 88000,
        notes: "Rating 4/5"
      }
    ]
  },
  {
    id: "a0E1",
    company: "Acme",
    designation: "Trainee",
    joiningDate: "2019-07-01",
    relievingDate: "2022-06-30",
    annualCtc: 400000,
    monthlyTakeHome: 28000,
    revisions: [{ id: "a0R1", effectiveDate: "2020-07-01", annualCtc: 440000 }]
  }
];

// eslint-disable-next-line @lwc/lwc/no-async-operation
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

async function mount(props = {}) {
  const el = createElement("c-work-tracker", { is: WorkTracker });
  Object.assign(el, props);
  document.body.appendChild(el);
  await flush();
  return el;
}

const $ = (el, s) => el.shadowRoot.querySelector(s);
const $$ = (el, s) => [...el.shadowRoot.querySelectorAll(s)];
const text = (node) => node.textContent.replace(/\s+/g, " ").trim();

describe("c-work-tracker", () => {
  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ["setTimeout"] });
    jest.setSystemTime(new Date(2026, 11, 24, 10, 0, 0)); // 24 Dec 2026
    getExperiences.mockResolvedValue(EXPERIENCES);
  });

  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
    jest.useRealTimers();
    jest.clearAllMocks();
  });

  it("shows total experience, current salary and the last hike", async () => {
    const el = await mount();
    expect($$(el, ".total__num").map(text)).toEqual(["7", "4", "24"]);
    expect(text($(el, '[data-id="role"]'))).toBe("Tech Lead at Globex");
    expect($$(el, ".tile__value").map(text)).toEqual([
      "₹13,20,000",
      "₹88,000",
      "+20%"
    ]);
    expect($$(el, ".stat__value").map(text)).toEqual([
      "2",
      "1",
      "+15%",
      "+230%"
    ]);
    expect($$(el, ".seg")).toHaveLength(3);
  });

  it("lists the time at each company in the info popover", async () => {
    const el = await mount();
    const parts = (id) =>
      ["company", "dates", "time"].map((p) =>
        text($(el, `[data-tenure="${id}"] .tenure__${p}`))
      );
    expect($$(el, "[data-tenure]")).toHaveLength(2);
    expect(parts("a0E2")).toEqual([
      "Globex",
      "1 Aug 2022 – Present",
      "4 yrs 4 mos 24 days"
    ]);
    expect(parts("a0E1")).toEqual([
      "Acme",
      "1 Jul 2019 – 30 Jun 2022",
      "3 yrs"
    ]);
  });

  it("shows each company's dates, designations and salary history", async () => {
    const el = await mount();
    const card = $(el, '[data-company="a0E1"]');
    expect(text(card.querySelector('[data-id="duration"]'))).toBe("3 yrs");
    expect([...card.querySelectorAll("dd")].map(text)).toEqual([
      "1 Jul 2019",
      "30 Jun 2022",
      "Trainee",
      "Trainee",
      "₹4,40,000",
      "₹28,000"
    ]);
    const cells = (key) =>
      [...$(el, `[data-row="${key}"]`).querySelectorAll("td")].map(text);
    expect(cells("a0R2").slice(0, 7)).toEqual([
      "1 Apr 2024",
      "Tech LeadPromoted from Senior DeveloperRating 4/5",
      "₹11,00,000",
      "+20%",
      "+₹2,20,000",
      "₹13,20,000",
      "₹88,000+₹13,000 (+17.33%)"
    ]);
    // Joining a new company is compared with the last salary at the old one.
    expect(cells("joined-a0E2").slice(2, 6)).toEqual([
      "₹4,40,000",
      "+150%",
      "+₹6,60,000",
      "₹11,00,000"
    ]);
  });

  it("opens the forms and reloads after a save", async () => {
    WorkCompanyForm.open.mockResolvedValue({ id: "new" });
    const el = await mount();
    $(el, '[data-id="add"]').click();
    await flush();
    expect(getExperiences).toHaveBeenCalledTimes(2);

    $(el, '[data-action="edit-revision"]').click();
    expect(WorkRevisionForm.open).toHaveBeenCalledWith(
      expect.objectContaining({
        experience: EXPERIENCES[0],
        record: EXPERIENCES[0].revisions[0]
      })
    );
  });

  it("deletes a company only after confirming", async () => {
    const el = await mount();
    const button = $(el, '[data-action="delete"][data-id="a0E1"]');
    LightningConfirm.open.mockResolvedValue(false);
    button.click();
    await flush();
    expect(deleteExperience).not.toHaveBeenCalled();
    LightningConfirm.open.mockResolvedValue(true);
    button.click();
    await flush();
    expect(LightningConfirm.open.mock.calls[1][0].message).toBe(
      "Delete Acme and its 1 appraisal? This cannot be undone."
    );
    expect(deleteExperience).toHaveBeenCalledWith({ recordId: "a0E1" });
  });

  it("shows the empty state, load errors and the read-only view", async () => {
    getExperiences.mockResolvedValue([]);
    expect($(await mount(), '[data-id="empty"]')).not.toBeNull();
    getExperiences.mockRejectedValue({ body: { message: "No access" } });
    expect(text($(await mount(), ".alert"))).toBe("No access");
    getExperiences.mockResolvedValue(EXPERIENCES);
    expect(
      $$(await mount({ hideAddButton: true }), "button.glass")
    ).toHaveLength(0);
  });
});
