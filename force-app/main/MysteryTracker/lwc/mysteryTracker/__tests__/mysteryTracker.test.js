import { createElement } from "lwc";
import MysteryTracker from "c/mysteryTracker";
import MysteryDetail from "c/mysteryDetail";
import MysterySightingForm from "c/mysterySightingForm";
import LightningConfirm from "lightning/confirm";
import getSightings from "@salesforce/apex/MysteryTrackerController.getSightings";
import deleteSighting from "@salesforce/apex/MysteryTrackerController.deleteSighting";

jest.mock(
  "@salesforce/apex/MysteryTrackerController.getEvidenceOptions",
  () => {
    const { createApexTestWireAdapter } = require("@salesforce/sfdx-lwc-jest");
    return { default: createApexTestWireAdapter(jest.fn()) };
  },
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/MysteryTrackerController.getSightings",
  () => ({ default: jest.fn() }),
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/MysteryTrackerController.deleteSighting",
  () => ({ default: jest.fn() }),
  { virtual: true }
);
jest.mock(
  "lightning/confirm",
  () => ({ __esModule: true, default: { open: jest.fn() } }),
  { virtual: true }
);
jest.mock(
  "c/mysteryDetail",
  () => ({ __esModule: true, default: { open: jest.fn() } }),
  { virtual: true }
);
jest.mock(
  "c/mysterySightingForm",
  () => ({ __esModule: true, default: { open: jest.fn() } }),
  { virtual: true }
);

const MINE = {
  id: "a01",
  title: "Lights",
  creature: "Aliens",
  seenOn: "2026-05-13",
  place: "Hyderabad",
  evidence: "Seen by me"
};

const flush = async () => {
  for (let i = 0; i < 5; i++) {
    // eslint-disable-next-line no-await-in-loop
    await Promise.resolve();
  }
};

async function create(props = {}) {
  const el = createElement("c-mystery-tracker", { is: MysteryTracker });
  Object.assign(el, props);
  document.body.appendChild(el);
  await flush();
  return el;
}
const one = (el, sel) => el.shadowRoot.querySelector(sel);
const all = (el, sel) => [...el.shadowRoot.querySelectorAll(sel)];
async function click(el, sel) {
  one(el, sel).click();
  await flush();
}

describe("c-mystery-tracker", () => {
  beforeEach(() => {
    getSightings.mockResolvedValue([MINE]);
  });
  afterEach(() => {
    document.body.replaceChildren();
    jest.resetAllMocks();
  });

  it("shows every being and narrows by tradition, verdict and search", async () => {
    const el = await create();
    const total = all(el, ".card").length;
    expect(total).toBeGreaterThan(60);

    await click(el, '[data-origin="norse"]');
    const norse = all(el, ".card").length;
    expect(norse).toBeLessThan(total);

    await click(el, '[data-status="explained"]');
    expect(all(el, ".card").length).toBeLessThan(norse);

    const search = one(el, ".search");
    search.value = "no such thing";
    search.dispatchEvent(new CustomEvent("input"));
    await flush();
    expect(all(el, ".card")).toHaveLength(0);

    await click(el, '[data-id="clear"]');
    expect(all(el, ".card")).toHaveLength(total);
  });

  it("orders the timeline from oldest to newest", async () => {
    const el = await create({ defaultView: "timeline" });
    const eras = all(el, ".era__title").map((h) => h.textContent);
    expect(eras[0]).toBe("Ancient world");
    expect(eras[eras.length - 1]).toBe("2000 to today");
  });

  it("never gives the map more than 100 markers, and says so", async () => {
    const el = await create({ defaultView: "map" });
    expect(one(el, "lightning-map").mapMarkers).toHaveLength(100);
    expect(el.shadowRoot.textContent).toContain("100 most recent");
    await click(el, '[data-origin="greek"]');
    expect(one(el, "lightning-map").mapMarkers.length).toBeLessThan(100);
  });

  it("opens a being and carries its name into the form", async () => {
    MysteryDetail.open.mockResolvedValue("log");
    const el = await create();
    await click(el, '[data-being="yeti"]');
    expect(MysteryDetail.open.mock.calls[0][0].being.name).toBe("Yeti");
    expect(MysterySightingForm.open.mock.calls[0][0].sighting).toEqual({
      creature: "Yeti"
    });
  });

  it("shows the log after saving", async () => {
    MysterySightingForm.open.mockResolvedValue(MINE);
    const el = await create();
    await click(el, '[data-id="add"]');
    expect(one(el, '[data-sighting="a01"]').textContent).toContain(
      "13 May 2026"
    );
    expect(getSightings).toHaveBeenCalledTimes(2);
  });

  it("deletes only after confirmation", async () => {
    const el = await create({ defaultView: "log" });
    LightningConfirm.open.mockResolvedValue(false);
    await click(el, '[data-action="delete"]');
    expect(deleteSighting).not.toHaveBeenCalled();
    LightningConfirm.open.mockResolvedValue(true);
    await click(el, '[data-action="delete"]');
    expect(deleteSighting).toHaveBeenCalledWith({ recordId: "a01" });
  });

  it("keeps the catalogue working when the log fails to load", async () => {
    getSightings.mockRejectedValue({ body: { message: "No access" } });
    const el = await create();
    expect(all(el, ".card").length).toBeGreaterThan(60);
    await click(el, '[data-view="log"]');
    expect(one(el, '[role="alert"]').textContent).toBe("No access");
  });
});
