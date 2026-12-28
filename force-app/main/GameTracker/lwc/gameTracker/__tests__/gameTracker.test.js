import { createElement } from "lwc";
import GameTracker from "c/gameTracker";
import getGames from "@salesforce/apex/GameTrackerController.getGames";
import getPlatforms from "@salesforce/apex/GameTrackerController.getPlatforms";
import deleteGame from "@salesforce/apex/GameTrackerController.deleteGame";
import GameDetail from "c/gameDetail";
import GameForm from "c/gameForm";
import LightningConfirm from "lightning/confirm";

jest.mock(
  "@salesforce/apex/GameTrackerController.getGames",
  () => ({ default: jest.fn() }),
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/GameTrackerController.getPlatforms",
  () => {
    const { createApexTestWireAdapter } = require("@salesforce/sfdx-lwc-jest");
    return { default: createApexTestWireAdapter(jest.fn()) };
  },
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/GameTrackerController.deleteGame",
  () => ({ default: jest.fn() }),
  { virtual: true }
);
jest.mock(
  "c/gameDetail",
  () => ({ __esModule: true, default: { open: jest.fn() } }),
  { virtual: true }
);
jest.mock(
  "c/gameForm",
  () => ({ __esModule: true, default: { open: jest.fn() } }),
  { virtual: true }
);
jest.mock(
  "lightning/confirm",
  () => ({ __esModule: true, default: { open: jest.fn() } }),
  { virtual: true }
);

const GAMES = [
  {
    id: "1",
    name: "Control",
    imageUrl: "https://example.com/control.jpg",
    platform: "Epic Games",
    releaseYear: 2019,
    claimedFree: true,
    actualCost: 2000,
    regularSalePrice: 800,
    lowestSalePrice: 500
  },
  {
    id: "2",
    name: "Celeste",
    platform: "Epic Games",
    releaseYear: 2018,
    claimedFree: true
  },
  {
    id: "3",
    name: "Myst",
    platform: "GOG Games",
    releaseYear: 2021,
    claimedFree: false,
    actualCost: 3000
  }
];

// eslint-disable-next-line @lwc/lwc/no-async-operation
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

async function mount(games = GAMES) {
  getGames.mockResolvedValue(games);
  const el = createElement("c-game-tracker", { is: GameTracker });
  document.body.appendChild(el);
  getPlatforms.emit(["Epic Games", "GOG Games"]);
  await flush();
  return el;
}

const $ = (el, selector) => el.shadowRoot.querySelector(selector);
const names = (el) =>
  [...el.shadowRoot.querySelectorAll(".game")].map((n) => n.title);

async function click(el, selector) {
  $(el, selector).click();
  await flush();
}

describe("c-game-tracker", () => {
  afterEach(() => {
    document.body.replaceChildren();
    jest.clearAllMocks();
  });

  it("shows the totals, and only an image and year per game", async () => {
    const el = await mount();
    const stat = (key) =>
      $(el, `[data-stat="${key}"] .stat__value`).textContent;
    expect(stat("total")).toBe("3");
    expect(stat("platforms")).toBe("2");
    expect(stat("saved")).toBe("₹2,000");
    expect(stat("lowest")).toBe("₹500");
    expect(names(el)).toEqual(["Control", "Celeste", "Myst"]);
    expect($(el, '.game[data-id="1"]').textContent).toBe("2019");
    expect($(el, '.game[data-id="1"] img').src).toBe(
      "https://example.com/control.jpg"
    );
    expect($(el, '.game[data-id="1"] img').getAttribute("referrerpolicy")).toBe(
      "no-referrer"
    );
    // Without an image the name stands in for it.
    expect($(el, '.game[data-id="2"]').textContent).toBe("🎮Celeste2018");
  });

  it("shows the name when an image cannot load", async () => {
    const el = await mount();
    $(el, '.game[data-id="1"] img').dispatchEvent(new CustomEvent("error"));
    await flush();
    expect($(el, '.game[data-id="1"]').textContent).toBe("🎮Control2019");
  });

  it("filters by platform, claim and search, and clears", async () => {
    const el = await mount();
    await click(el, '[data-id="platform-chip"][data-value="Epic Games"]');
    expect(names(el)).toEqual(["Control", "Celeste"]);
    await click(el, '[data-id="claim-filter"][data-value="other"]');
    expect($(el, '[data-id="no-match"]')).not.toBeNull();
    await click(el, '[data-id="clear-filters"]');
    expect(names(el)).toHaveLength(3);

    const search = $(el, '[data-id="search"]');
    search.value = "2021";
    search.dispatchEvent(new CustomEvent("input"));
    await flush();
    expect(names(el)).toEqual(["Myst"]);
    expect($(el, '[data-id="count"]').textContent).toBe("1 of 3 games");
  });

  it("sorts", async () => {
    const el = await mount();
    await click(el, '[data-id="sort"][data-value="name"]');
    expect(names(el)).toEqual(["Celeste", "Control", "Myst"]);
    await click(el, '[data-id="sort"][data-value="year"]');
    expect(names(el)).toEqual(["Myst", "Control", "Celeste"]);
    await click(el, '[data-id="sort"][data-value="cost"]');
    expect(names(el)).toEqual(["Myst", "Control", "Celeste"]);
  });

  it("reloads after the form closes, even without a result", async () => {
    const el = await mount([]);
    expect($(el, '[data-id="empty"]')).not.toBeNull();
    GameForm.open.mockResolvedValue(undefined);
    getGames.mockResolvedValue(GAMES);
    await click(el, '[data-id="add"]');
    expect(GameForm.open.mock.calls[0][0].platforms).toEqual([
      "Epic Games",
      "GOG Games"
    ]);
    expect(names(el)).toHaveLength(3);
  });

  it("opens the details, and does nothing more when they are closed", async () => {
    const el = await mount();
    GameDetail.open.mockResolvedValue(undefined);
    await click(el, '.game[data-id="2"]');
    expect(GameDetail.open.mock.calls[0][0].record.name).toBe("Celeste");
    expect(GameForm.open).not.toHaveBeenCalled();
    expect(LightningConfirm.open).not.toHaveBeenCalled();
  });

  it("edits from the details", async () => {
    const el = await mount();
    GameDetail.open.mockResolvedValue("edit");
    GameForm.open.mockResolvedValue(undefined);
    await click(el, '.game[data-id="2"]');
    expect(GameForm.open.mock.calls[0][0].record.name).toBe("Celeste");
  });

  it("deletes only after confirmation", async () => {
    const el = await mount();
    GameDetail.open.mockResolvedValue("delete");
    LightningConfirm.open.mockResolvedValue(false);
    await click(el, '.game[data-id="1"]');
    expect(deleteGame).not.toHaveBeenCalled();

    LightningConfirm.open.mockResolvedValue(true);
    deleteGame.mockResolvedValue(undefined);
    getGames.mockResolvedValue(GAMES.slice(1));
    await click(el, '.game[data-id="1"]');
    expect(deleteGame).toHaveBeenCalledWith({ recordId: "1" });
    expect(names(el)).toEqual(["Celeste", "Myst"]);
  });

  it("shows a load error instead of the empty state", async () => {
    getGames.mockRejectedValue({ body: { message: "No access" } });
    const el = createElement("c-game-tracker", { is: GameTracker });
    document.body.appendChild(el);
    await flush();
    expect($(el, ".alert").textContent).toBe("No access");
    expect($(el, '[data-id="empty"]')).toBeNull();
  });
});
