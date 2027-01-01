import { createElement } from "lwc";
import MysterySightingForm from "c/mysterySightingForm";
import saveSighting from "@salesforce/apex/MysteryTrackerController.saveSighting";

jest.mock(
  "lightning/modal",
  () => require("../../../../../../jest-mocks/lightning/modal"),
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/MysteryTrackerController.saveSighting",
  () => ({ default: jest.fn() }),
  { virtual: true }
);

const FULL = {
  id: "a01",
  creature: "Glowing owl",
  title: "Owl",
  seenOn: "2026-05-13",
  place: "Hyderabad",
  evidence: "Seen by me",
  notes: ""
};

const flush = async () => {
  for (let i = 0; i < 5; i++) {
    // eslint-disable-next-line no-await-in-loop
    await Promise.resolve();
  }
};

async function create(sighting) {
  const el = createElement("c-mystery-sighting-form", {
    is: MysterySightingForm
  });
  el.label = "Log a sighting";
  el.sighting = sighting;
  el.evidenceOptions = ["Seen by me", "Sound"];
  const closed = jest.fn();
  el.addEventListener("close", closed);
  document.body.appendChild(el);
  await flush();
  return { el, closed };
}
async function submit(el) {
  el.shadowRoot
    .querySelector("form")
    .dispatchEvent(new CustomEvent("submit", { cancelable: true }));
  await flush();
}

describe("c-mystery-sighting-form", () => {
  afterEach(() => {
    document.body.replaceChildren();
    jest.resetAllMocks();
  });

  it("lists what is missing and does not save", async () => {
    const { el } = await create({ creature: "Yeti" });
    expect(el.shadowRoot.querySelector("#creature, select").value).toBe("Yeti");
    await submit(el);
    // Title, date, place and evidence; the creature was carried over.
    expect(el.shadowRoot.querySelectorAll(".error")).toHaveLength(4);
    expect(saveSighting).not.toHaveBeenCalled();
  });

  it("rejects a future date", async () => {
    const { el } = await create({ ...FULL, seenOn: "2999-01-01" });
    await submit(el);
    expect(el.shadowRoot.querySelector(".error").textContent).toContain(
      "future"
    );
  });

  it("keeps a name that is not in the catalogue, saves and closes", async () => {
    saveSighting.mockResolvedValue(FULL);
    const { el, closed } = await create(FULL);
    expect(el.shadowRoot.querySelector('[data-field="creature"]').value).toBe(
      "Glowing owl"
    );
    await submit(el);
    expect(saveSighting).toHaveBeenCalledWith({ sighting: FULL });
    expect(closed.mock.calls[0][0].detail).toEqual(FULL);
  });

  it("shows a server error and stays open", async () => {
    saveSighting.mockRejectedValue({ body: { message: "No access" } });
    const { el, closed } = await create(FULL);
    await submit(el);
    expect(el.shadowRoot.querySelector('[role="alert"]').textContent).toBe(
      "No access"
    );
    expect(closed).not.toHaveBeenCalled();
  });
});
