import { createElement } from "lwc";
import GameForm from "c/gameForm";
import saveGame from "@salesforce/apex/GameTrackerController.saveGame";

// lightning/modal has no Jest stub; see jest-mocks/lightning/modal.js.
jest.mock(
  "lightning/modal",
  () => require("../../../../../../jest-mocks/lightning/modal"),
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/GameTrackerController.saveGame",
  () => ({ default: jest.fn() }),
  { virtual: true }
);

// eslint-disable-next-line @lwc/lwc/no-async-operation
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function mount(props = {}) {
  const el = createElement("c-game-form", { is: GameForm });
  Object.assign(el, { platforms: ["Epic Games", "GOG Games"], ...props });
  el.onClose = jest.fn();
  el.addEventListener("close", (e) => el.onClose(e.detail));
  document.body.appendChild(el);
  return el;
}

const $ = (el, selector) => el.shadowRoot.querySelector(selector);
const errors = (el) =>
  [...el.shadowRoot.querySelectorAll(".error")].map((e) => e.textContent);

function type(el, field, value) {
  const input = $(el, `[data-field="${field}"]`);
  input.value = value;
  input.dispatchEvent(new CustomEvent("input"));
}

const submit = (el) =>
  $(el, "form").dispatchEvent(new CustomEvent("submit", { cancelable: true }));

function fill(el) {
  type(el, "name", " Control ");
  $(el, '[data-value="Epic Games"]').click();
  type(el, "releaseYear", "2019");
}

describe("c-game-form", () => {
  beforeEach(() => {
    saveGame.mockImplementation(({ game }) =>
      Promise.resolve({ ...game, id: "a01" })
    );
  });

  afterEach(() => {
    document.body.replaceChildren();
    jest.clearAllMocks();
  });

  it("saves without prices, claimed for free by default", async () => {
    const el = mount();
    fill(el);
    submit(el);
    await flush();
    expect(saveGame).toHaveBeenCalledWith({
      game: {
        id: null,
        name: "Control",
        imageUrl: null,
        platform: "Epic Games",
        releaseYear: 2019,
        claimedFree: true,
        actualCost: null,
        regularSalePrice: null,
        lowestSalePrice: null
      }
    });
    expect(el.onClose).toHaveBeenCalledWith(
      expect.objectContaining({ id: "a01" })
    );
  });

  it("asks for the required fields", async () => {
    const el = mount();
    submit(el);
    await flush();
    expect(errors(el)).toEqual([
      "Enter the game name.",
      "Choose a platform.",
      expect.stringMatching(/^Enter a four-digit year from 1950/)
    ]);
    expect(saveGame).not.toHaveBeenCalled();
  });

  it("rejects a future year and prices out of order", async () => {
    const el = mount();
    fill(el);
    type(el, "releaseYear", String(new Date().getFullYear() + 1));
    type(el, "actualCost", "abc");
    type(el, "regularSalePrice", "300");
    type(el, "lowestSalePrice", "400");
    submit(el);
    await flush();
    expect(errors(el)).toEqual([
      expect.stringMatching(/^Enter a four-digit year/),
      "Enter an amount in rupees, or leave it empty.",
      "This is above the regular sale price."
    ]);
    expect(saveGame).not.toHaveBeenCalled();
  });

  it("previews the image, warns when it fails and still saves it", async () => {
    const el = mount();
    fill(el);
    type(el, "imageUrl", "http://example.com/a.jpg");
    submit(el);
    await flush();
    expect(errors(el)).toEqual([
      "The link must start with https:// and have no spaces."
    ]);

    type(el, "imageUrl", "https://example.com/a.jpg");
    await flush();
    const img = $(el, '[data-id="image-preview"]');
    expect(img.src).toBe("https://example.com/a.jpg");
    img.dispatchEvent(new CustomEvent("error"));
    await flush();
    expect($(el, '[data-id="image-failed"]')).not.toBeNull();
    submit(el);
    await flush();
    expect(saveGame.mock.calls[0][0].game.imageUrl).toBe(
      "https://example.com/a.jpg"
    );
  });

  it("saves and adds another, keeping the platform", async () => {
    const el = mount();
    fill(el);
    type(el, "actualCost", "1,999");
    $(el, '[data-id="save-new"]').click();
    await flush();
    expect(saveGame.mock.calls[0][0].game.actualCost).toBe(1999);
    expect(el.onClose).not.toHaveBeenCalled();
    expect($(el, '[data-id="saved-note"]').textContent).toBe("✓ Control saved");
    expect($(el, '[data-field="name"]').value).toBe("");
    expect($(el, '[data-field="actualCost"]').value).toBe("");
    expect($(el, ".pill_on").textContent).toBe("Epic Games");
    expect(errors(el)).toEqual([]);

    $(el, '[data-id="cancel"]').click();
    expect(el.onClose).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Control" })
    );
  });

  it("edits a game and shows a server error", async () => {
    saveGame.mockRejectedValue({ body: { message: "Not allowed" } });
    const el = mount({
      record: {
        id: "a09",
        name: "Celeste",
        platform: "GOG Games",
        releaseYear: 2018,
        claimedFree: false,
        actualCost: 0
      }
    });
    expect($(el, '[data-id="claimed-free"]').checked).toBe(false);
    expect($(el, '[data-field="actualCost"]').value).toBe("0");
    expect($(el, '[data-id="save-new"]')).toBeNull();
    submit(el);
    await flush();
    expect(saveGame.mock.calls[0][0].game.id).toBe("a09");
    expect($(el, ".alert").textContent).toBe("Not allowed");
    expect(el.onClose).not.toHaveBeenCalled();
  });
});
