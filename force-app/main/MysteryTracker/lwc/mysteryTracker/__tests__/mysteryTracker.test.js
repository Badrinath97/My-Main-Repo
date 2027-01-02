import { createElement } from "lwc";
import MysteryTracker from "c/mysteryTracker";
import MysteryDetail from "c/mysteryDetail";
import MysterySightingForm from "c/mysterySightingForm";
import { mapCalls } from "c/mysteryMap";
import { filterBeings } from "c/mysteryCatalog";
import { loadReports } from "c/mysteryReports";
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

// Stand-in for the canvas map (it has its own tests): records setPoints().
jest.mock("c/mysteryMap", () => {
  const { LightningElement, registerDecorators } = require("lwc");
  const calls = [];
  class MapStub extends LightningElement {
    setPoints(...args) {
      calls.push(args);
    }
  }
  registerDecorators(MapStub, { publicMethods: ["setPoints"] });
  return { __esModule: true, default: MapStub, mapCalls: calls };
});
jest.mock("c/mysteryReports", () => ({
  ...jest.requireActual("c/mysteryReports"),
  loadReports: jest.fn()
}));

const LINES = {
  bigfoot: [
    "19741020\tPike County, Ohio\t39.1\t-83.1\tA\tSeen by a hunter\t12",
    "\tCook County, Georgia\t\t\tB\t\t13"
  ],
  ghosts: ["\tAda, Michigan\t42.9\t-85.5\tAda Cemetery\tA misty figure"],
  aliens: ["19491010\tSan Marcos, TX, USA\t29.88\t-97.94\tcylinder\t45 minutes"]
};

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

// Longer than the delay before a search runs.
const pause = async () => {
  // eslint-disable-next-line @lwc/lwc/no-async-operation
  await new Promise((resolve) => setTimeout(resolve, 250));
  await flush();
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
    loadReports.mockImplementation(async (id) => LINES[id]);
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
    await pause();
    expect(all(el, ".card")).toHaveLength(0);

    await click(el, '[data-id="clear"]');
    expect(all(el, ".card")).toHaveLength(total);
  });

  it("orders the timeline from oldest to newest", async () => {
    const el = await create({ defaultView: "timeline" });
    const eras = all(el, ".era__title").map((h) => h.textContent);
    expect(eras[0]).toBe("Ancient world");
    expect(eras.slice(-2)).toEqual([
      "2000 to today",
      "Predicted for the future"
    ]);
  });

  describe("map", () => {
    /** How many points the map was last given. */
    const lastCount = () => mapCalls[mapCalls.length - 1][1].length;

    it("maps every account with a place, databases included", async () => {
      await create({ defaultView: "map" });
      const placed = filterBeings()
        .flatMap((b) => b.records)
        .filter((r) => r.lat !== undefined).length;
      // Three of the four database lines have coordinates.
      expect(lastCount()).toBe(placed + 3);
    });

    it("leaves the databases out when a filter rules them out", async () => {
      const el = await create({ defaultView: "map" });
      loadReports.mockClear();
      await click(el, '[data-origin="greek"]');
      expect(loadReports).not.toHaveBeenCalled();
      await click(el, '[data-origin="all"]');
      await click(el, '[data-status="reported"]');
      const notable = filterBeings({ status: "reported" })
        .flatMap((b) => b.records)
        .filter((r) => r.lat !== undefined).length;
      expect(lastCount()).toBe(notable + 3);
    });

    it("searches inside the databases and lists a clicked dot", async () => {
      const el = await create({ defaultView: "map" });
      const search = one(el, ".search");
      search.value = "pike ohio 1974";
      search.dispatchEvent(new CustomEvent("input"));
      await pause();
      expect(lastCount()).toBe(1);
      one(el, "c-mystery-map").dispatchEvent(
        new CustomEvent("pick", { detail: { indexes: [0], total: 1 } })
      );
      await flush();
      const [account] = one(el, "c-mystery-accounts").accounts;
      expect(account.title).toBe("Seen by a hunter");
      expect(account.beingName).toBe("Bigfoot");
    });

    it("still maps the rest when a database fails", async () => {
      loadReports.mockRejectedValue(new Error("offline"));
      const el = await create({ defaultView: "map" });
      expect(one(el, '[role="alert"]').textContent).toContain("not be loaded");
      expect(lastCount()).toBeGreaterThan(100);
    });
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
