import { createElement } from "lwc";
import GameDetail from "c/gameDetail";

// lightning/modal has no Jest stub; see jest-mocks/lightning/modal.js.
jest.mock(
  "lightning/modal",
  () => require("../../../../../../jest-mocks/lightning/modal"),
  { virtual: true }
);

const RECORD = {
  id: "1",
  name: "Control",
  imageUrl: "https://example.com/control.jpg",
  platform: "Epic Games",
  releaseYear: 2019,
  claimedFree: true,
  actualCost: 2000,
  lowestSalePrice: 500
};

function mount() {
  const el = createElement("c-game-detail", { is: GameDetail });
  el.record = RECORD;
  document.body.appendChild(el);
  return el;
}

const $ = (el, selector) => el.shadowRoot.querySelector(selector);

describe("c-game-detail", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("shows everything entered, and what was not", () => {
    const el = mount();
    expect($(el, "h2").textContent).toBe("Control");
    expect($(el, "img").src).toBe(RECORD.imageUrl);
    const facts = [...el.shadowRoot.querySelectorAll(".fact")].map((f) => [
      f.querySelector("dt").textContent,
      f.querySelector("dd").textContent
    ]);
    expect(facts).toEqual([
      ["Platform", "Epic Games"],
      ["Released", "2019"],
      ["Claimed for free", "Yes"],
      ["Actual cost", "₹2,000"],
      ["Regular sale price", "Not entered"],
      ["Lowest sale price", "₹50075% off"]
    ]);
  });

  it("falls back when the image cannot load", async () => {
    const el = mount();
    $(el, "img").dispatchEvent(new CustomEvent("error"));
    await Promise.resolve();
    expect($(el, "img")).toBeNull();
  });

  it.each([
    ["edit", "edit"],
    ["delete", "delete"],
    ["close", undefined]
  ])("%s closes with its action", (button, action) => {
    const el = mount();
    const onClose = jest.fn();
    el.addEventListener("close", (e) => onClose(e.detail ?? undefined));
    $(el, `[data-id="${button}"]`).click();
    expect(onClose).toHaveBeenCalledWith(action);
  });
});
