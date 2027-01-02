import { createElement } from "lwc";
import MysteryDetail from "c/mysteryDetail";
import { BEINGS } from "c/mysteryCatalog";
import { loadReports } from "c/mysteryReports";

jest.mock(
  "lightning/modal",
  () => require("../../../../../../jest-mocks/lightning/modal"),
  { virtual: true }
);
jest.mock("c/mysteryReports", () => ({
  ...jest.requireActual("c/mysteryReports"),
  loadReports: jest.fn()
}));

const LINES = [
  "\tCook County, Georgia\t\t\tB\t\t13",
  ...Array.from(
    { length: 120 },
    (_, i) =>
      `${1900 + i}0101\tPike County, Ohio\t39.1\t-83.1\tA\tSighting\t${i}`
  )
];

const flush = async () => {
  for (let i = 0; i < 8; i++) {
    // eslint-disable-next-line no-await-in-loop
    await Promise.resolve();
  }
};

async function create(id) {
  const el = createElement("c-mystery-detail", { is: MysteryDetail });
  el.being = BEINGS.find((b) => b.id === id);
  document.body.appendChild(el);
  await flush();
  return el;
}
const list = (el, section) =>
  el.shadowRoot.querySelector(`[data-id="${section}"] c-mystery-accounts`);

// The map draws on a canvas, which jsdom lacks; it has its own tests.
global.fetch = () => new Promise(() => {});
HTMLCanvasElement.prototype.getContext = () => null;

describe("c-mystery-detail", () => {
  beforeEach(() => {
    loadReports.mockResolvedValue(LINES);
  });
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("does not offer to log a sighting of a theory", async () => {
    const el = await create("illuminati");
    expect(el.shadowRoot.querySelector('[data-id="log"]')).toBeNull();
    expect(el.shadowRoot.querySelector('[data-id="close"]')).not.toBeNull();
  });

  it("lists every notable account, and can start a log", async () => {
    const el = await create("loch-ness-monster");
    const closed = jest.fn();
    el.addEventListener("close", closed);
    expect(list(el, "notable").accounts).toHaveLength(el.being.records.length);
    expect(el.shadowRoot.querySelector('[data-id="reports"]')).toBeNull();
    el.shadowRoot.querySelector('[data-id="log"]').click();
    expect(closed.mock.calls[0][0].detail).toBe("log");
  });

  it("pages through the public database, newest first", async () => {
    const el = await create("bigfoot");
    expect(list(el, "reports").accounts).toHaveLength(50);
    expect(list(el, "reports").accounts[0].when).toBe("1 January 2019");
    const more = () => el.shadowRoot.querySelector('[data-id="more"]');
    more().click();
    await flush();
    more().click();
    await flush();
    const all = list(el, "reports").accounts;
    expect(all).toHaveLength(121);
    expect(all[120].when).toBe("Date not given");
    expect(more()).toBeNull();
  });

  it("searches both lists", async () => {
    const el = await create("bigfoot");
    const input = el.shadowRoot.querySelector("input");
    input.value = "1967";
    input.dispatchEvent(new CustomEvent("input"));
    // eslint-disable-next-line @lwc/lwc/no-async-operation
    await new Promise((resolve) => setTimeout(resolve, 250));
    await flush();
    expect(list(el, "notable").accounts.map((a) => a.title)).toContain(
      "Patterson–Gimlin film"
    );
    expect(list(el, "reports").accounts).toHaveLength(1);
  });

  it("says so when the database cannot be loaded", async () => {
    loadReports.mockRejectedValue(new Error("Could not load reports (404)."));
    const el = await create("bigfoot");
    expect(el.shadowRoot.querySelector('[role="alert"]').textContent).toBe(
      "Could not load reports (404)."
    );
    expect(list(el, "notable").accounts.length).toBeGreaterThan(0);
  });
});
