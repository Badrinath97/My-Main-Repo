import { createElement } from "lwc";
import AgeTracker from "c/ageTracker";
import getProfiles from "@salesforce/apex/AgeTrackerController.getProfiles";
import getRelationships from "@salesforce/apex/AgeTrackerController.getRelationships";
import deleteProfile from "@salesforce/apex/AgeTrackerController.deleteProfile";
import AgeProfileForm from "c/ageProfileForm";
import AgeCompareModal from "c/ageCompareModal";
import LightningConfirm from "lightning/confirm";

jest.mock(
  "@salesforce/apex/AgeTrackerController.getProfiles",
  () => ({ default: jest.fn() }),
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/AgeTrackerController.getRelationships",
  () => {
    const { createApexTestWireAdapter } = require("@salesforce/sfdx-lwc-jest");
    return { default: createApexTestWireAdapter(jest.fn()) };
  },
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/AgeTrackerController.deleteProfile",
  () => ({ default: jest.fn() }),
  { virtual: true }
);
// lightning/modal has no Jest stub; the form is exercised in the org.
jest.mock(
  "c/ageProfileForm",
  () => ({ __esModule: true, default: { open: jest.fn() } }),
  { virtual: true }
);
jest.mock(
  "c/ageCompareModal",
  () => ({ __esModule: true, default: { open: jest.fn() } }),
  { virtual: true }
);
jest.mock(
  "lightning/confirm",
  () => ({ __esModule: true, default: { open: jest.fn() } }),
  { virtual: true }
);

const PEOPLE = [
  {
    id: "a01000000000001",
    name: "Amma",
    birthDate: "1965-12-21",
    relationship: "Mother"
  },
  {
    id: "a01000000000002",
    name: "Ravi",
    birthDate: "1990-05-17",
    relationship: "Friend"
  }
];

// eslint-disable-next-line @lwc/lwc/no-async-operation
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function mount(props = {}) {
  const el = createElement("c-age-tracker", { is: AgeTracker });
  Object.assign(el, props);
  document.body.appendChild(el);
  return el;
}

const cards = (el) => [...el.shadowRoot.querySelectorAll("li.person")];
const viewer = (el) => el.shadowRoot.querySelector('[data-id="viewer"]');
// Opens a person's record window by clicking their card.
const openCard = async (el, index) => {
  cards(el)[index].click();
  await flush();
  return viewer(el);
};
const unit = (card, name) =>
  card.querySelector(`[data-unit="${name}"]`).textContent;

describe("c-age-tracker", () => {
  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ["setTimeout"] });
    jest.setSystemTime(new Date(2026, 11, 21, 10, 0, 0)); // 21 Dec 2026, local
    getProfiles.mockResolvedValue(PEOPLE);
  });

  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
    jest.useRealTimers();
    jest.clearAllMocks();
    window.localStorage.clear();
  });

  it("switches between the dark and light theme and remembers it", async () => {
    const el = mount();
    await flush();
    const $ = (s) => el.shadowRoot.querySelector(s);
    const theme = () => $('[data-id="theme"]');
    // Beside Compare ages, dark by default with a sun to switch to light.
    expect(theme().nextElementSibling.dataset.id).toBe("compare");
    expect($(".shell").className).not.toContain("theme_light");
    expect(theme().textContent).toBe("☀️");
    expect(theme().getAttribute("aria-label")).toBe("Switch to light theme");
    theme().click();
    await flush();
    expect($(".shell").className).toContain("theme_light");
    expect(theme().textContent).toBe("🌙");
    // The record window follows the theme.
    cards(el)[0].click();
    await flush();
    expect(viewer(el).className).toContain("theme_light");
    viewer(el).querySelector('[data-id="viewer-close"]').click();
    await flush();
    // Remembered next time.
    expect(window.localStorage.getItem("ageTracker.theme")).toBe("light");
    document.body.removeChild(el);
    const again = mount();
    await flush();
    expect(again.shadowRoot.querySelector(".shell").className).toContain(
      "theme_light"
    );
  });

  it("makes the records smaller, hides them and brings them back", async () => {
    const el = mount();
    await flush();
    const $ = (s) => el.shadowRoot.querySelector(s);
    const label = () => $('[data-id="view-label"]').textContent;
    expect(label()).toBe("Normal");
    expect($('[data-id="people"]').className).toContain("people_normal");
    $('[data-id="view-larger"]').click();
    await flush();
    expect(label()).toBe("Large");
    expect($('[data-id="people"]').className).toContain("people_large");
    expect($('[data-id="view-larger"]').disabled).toBe(true);
    for (let i = 0; i < 2; i++) {
      $('[data-id="view-smaller"]').click();
      // eslint-disable-next-line no-await-in-loop
      await flush();
    }
    expect(label()).toBe("Compact");
    expect($('[data-id="people"]').className).toContain("people_compact");
    $('[data-id="view-smaller"]').click();
    await flush();
    // Hidden: only the records go; the header, upcoming strip and search stay.
    expect(label()).toBe("Hidden");
    expect(cards(el)).toHaveLength(0);
    expect($('[data-id="records-hidden"]')).not.toBeNull();
    expect($(".upcoming__tile")).not.toBeNull();
    expect($('[data-id="search"]')).not.toBeNull();
    expect($('[data-id="view-smaller"]').disabled).toBe(true);
    expect(window.localStorage.getItem("ageTracker.viewSize")).toBe("hidden");
    $('[data-id="records-show"]').click();
    await flush();
    expect(label()).toBe("Normal");
    expect(cards(el)).toHaveLength(2);
    // An upcoming birthday brings hidden records back to show its card.
    $('[data-id="view-smaller"]').click();
    $('[data-id="view-smaller"]').click();
    await flush();
    $('[data-id="view-smaller"]')?.click();
    await flush();
    expect(cards(el)).toHaveLength(0);
    $(".upcoming__tile").click();
    await flush();
    expect(cards(el)).toHaveLength(2);
  });

  it("shows each person's age in years, months and days", async () => {
    const el = mount({ defaultSort: "name" });
    await flush();
    const [amma, ravi] = cards(el);
    expect(amma.querySelector(".person__name").textContent).toBe("Amma");
    expect([
      unit(amma, "years"),
      unit(amma, "months"),
      unit(amma, "days")
    ]).toEqual(["61", "0 months", "0 days"]);
    expect([
      unit(ravi, "years"),
      unit(ravi, "months"),
      unit(ravi, "days")
    ]).toEqual(["36", "7 months", "4 days"]);
    expect(ravi.querySelector(".relation").textContent).toBe("Friend");
    expect(ravi.classList).toContain("tone_friend");
    // The card stops at the age: the rest is in the record window.
    expect(ravi.querySelector(".next")).toBeNull();
    expect(ravi.querySelector(".meta")).toBeNull();
    expect(ravi.querySelector('[data-action="menu"]')).toBeNull();
  });

  it("opens the full record in a window when a card is clicked", async () => {
    const el = mount({ defaultSort: "name" });
    await flush();
    expect(viewer(el)).toBeNull();
    const win = await openCard(el, 1);
    expect(
      win.querySelector('[role="dialog"]').getAttribute("aria-label")
    ).toBe("Ravi");
    expect(
      win.querySelector('[data-id="viewer-name"]').textContent.trim()
    ).toBe("Ravi");
    expect(win.querySelector(".age__years-value").textContent).toBe("36");
    expect(win.querySelector(".next__label").textContent).toContain("Turns 37");
    expect(win.querySelector(".next__date").textContent).toBe(
      "Mon, 17 May 2027"
    );
    expect(win.querySelector(".next .count__value").textContent).toBe("147");
    expect(win.querySelector('[data-id="viewer-meta"]').textContent).toContain(
      "days lived"
    );
    // Actions are buttons in the window.
    for (const action of ["edit", "compare", "delete"]) {
      expect(win.querySelector(`[data-action="${action}"]`)).not.toBeNull();
    }
    expect(el.shadowRoot.activeElement?.dataset.id).toBe("viewer-close");

    // × closes it and focus goes back to the card.
    win.querySelector('[data-id="viewer-close"]').click();
    await flush();
    expect(viewer(el)).toBeNull();
    expect(el.shadowRoot.activeElement).toBe(cards(el)[1]);

    // The backdrop and Esc close it too; Enter on a card opens it.
    await openCard(el, 0);
    viewer(el).querySelector('[data-id="viewer-backdrop"]').click();
    await flush();
    expect(viewer(el)).toBeNull();
    cards(el)[0].dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    await flush();
    expect(viewer(el)).not.toBeNull();
    viewer(el).dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await flush();
    expect(viewer(el)).toBeNull();
  });

  it("edits from the record window", async () => {
    AgeProfileForm.open.mockResolvedValue(undefined);
    const el = mount({ defaultSort: "name" });
    await flush();
    const win = await openCard(el, 1);
    win.querySelector('[data-action="edit"]').click();
    await flush();
    expect(viewer(el)).toBeNull();
    expect(AgeProfileForm.open).toHaveBeenCalledWith(
      expect.objectContaining({ label: "Edit Ravi" })
    );
  });

  it("puts the next birthday first and celebrates birthdays today", async () => {
    const el = mount();
    await flush();
    expect(cards(el)[0].querySelector(".person__name").textContent).toBe(
      "Amma"
    );
    expect(cards(el)[0].classList).toContain("person_birthday");
    expect(
      el.shadowRoot.querySelector('[data-id="birthday-banner"]').textContent
    ).toContain("Amma celebrates their 61st birthday today!");
  });

  it("updates the ages when the day changes", async () => {
    const el = mount({ defaultSort: "name" });
    await flush();
    jest.setSystemTime(new Date(2026, 11, 22, 0, 0, 5));
    document.dispatchEvent(new CustomEvent("visibilitychange"));
    await flush();
    const ravi = cards(el)[1];
    expect(unit(ravi, "days")).toBe("5 days");
    expect(
      el.shadowRoot.querySelector('[data-id="today"]').textContent
    ).toContain("22 Dec 2026");
  });

  it("filters by search term", async () => {
    const el = mount();
    await flush();
    const search = el.shadowRoot.querySelector('[data-id="search"]');
    search.value = "friend";
    search.dispatchEvent(new CustomEvent("input"));
    await flush();
    expect(cards(el)).toHaveLength(1);
    expect(el.shadowRoot.querySelector('[data-id="count"]').textContent).toBe(
      "1 of 2 people"
    );
  });

  it("shows an empty state with no people", async () => {
    getProfiles.mockResolvedValue([]);
    const el = mount();
    await flush();
    expect(el.shadowRoot.querySelector('[data-id="empty"]')).not.toBeNull();
  });

  it("opens the form and reloads after a save", async () => {
    getRelationships.emit([{ label: "Friend", value: "Friend" }]);
    AgeProfileForm.open.mockResolvedValue({ id: "x", name: "New" });
    const el = mount();
    await flush();
    el.shadowRoot.querySelector('[data-id="add"]').click();
    await flush();
    expect(AgeProfileForm.open).toHaveBeenCalledWith(
      expect.objectContaining({ label: "Add a person", people: PEOPLE })
    );
    expect(getProfiles).toHaveBeenCalledTimes(2);
  });

  it("deletes from the record window after confirmation", async () => {
    LightningConfirm.open.mockResolvedValue(true);
    deleteProfile.mockResolvedValue();
    const el = mount({ defaultSort: "name" });
    await flush();
    const win = await openCard(el, 1);
    win.querySelector('[data-action="delete"]').click();
    await flush();
    expect(viewer(el)).toBeNull();
    expect(deleteProfile).toHaveBeenCalledWith({ recordId: "a01000000000002" });
  });

  it("lists upcoming birthdays and jumps to the card", async () => {
    const el = mount({ defaultSort: "name" });
    await flush();
    const tiles = [...el.shadowRoot.querySelectorAll(".upcoming__tile")];
    expect(
      tiles.map((t) => t.querySelector(".upcoming__name").textContent)
    ).toEqual(["Amma", "Ravi"]);
    expect(tiles[1].textContent).toContain("Turns 37");
    expect(tiles[1].textContent).toContain("Mon, 17 May");
    expect(tiles[1].querySelector(".count__value").textContent).toBe("147");
    tiles[1].click();
    await flush();
    expect(cards(el)[1].classList).toContain("person_highlight");
  });

  it("filters by relation from the dropdown beside Compare ages", async () => {
    const el = mount();
    await flush();
    const $ = (s) => el.shadowRoot.querySelector(s);
    const button = () => $('[data-id="filter"]');
    // All by default, closed, next to Compare ages.
    expect(button().textContent).toContain("All");
    expect(button().textContent).toContain("2");
    expect(button().getAttribute("aria-expanded")).toBe("false");
    expect($('[data-id="compare"]').nextElementSibling.className).toBe(
      "filter"
    );
    expect($(".chips")).toBeNull();
    expect($('[data-id="filter-list"]')).toBeNull();

    button().click();
    await flush();
    expect(button().getAttribute("aria-expanded")).toBe("true");
    const option = (value) =>
      [...el.shadowRoot.querySelectorAll(".filter__option")].find(
        (o) => o.dataset.value === value
      );
    expect(option("").getAttribute("aria-selected")).toBe("true");
    expect(option("Mother").textContent).toContain("1");
    option("Mother").click();
    await flush();
    expect($('[data-id="filter-list"]')).toBeNull();
    expect(cards(el)).toHaveLength(1);
    expect(button().textContent).toContain("Mother");
    expect(button().className).toContain("glass_filter_on");

    // Esc and a click elsewhere close the list; All shows everyone again.
    button().click();
    await flush();
    $(".shell").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await flush();
    expect($('[data-id="filter-list"]')).toBeNull();
    button().click();
    await flush();
    document.body.click();
    await flush();
    expect($('[data-id="filter-list"]')).toBeNull();
    button().click();
    await flush();
    option("").click();
    await flush();
    expect(cards(el)).toHaveLength(2);
    expect(button().textContent).toContain("All");
  });

  it("offers to clear filters when nothing matches", async () => {
    const el = mount();
    await flush();
    const search = el.shadowRoot.querySelector('[data-id="search"]');
    search.value = "zzz";
    search.dispatchEvent(new CustomEvent("input"));
    await flush();
    expect(el.shadowRoot.querySelector('[data-id="no-match"]')).not.toBeNull();
  });

  it("sorts with the segmented buttons", async () => {
    const el = mount();
    await flush();
    el.shadowRoot.querySelector('[data-sort="youngest"]').click();
    await flush();
    expect(cards(el)[0].querySelector(".person__name").textContent).toBe(
      "Ravi"
    );
    expect(
      el.shadowRoot
        .querySelector('[data-sort="youngest"]')
        .getAttribute("aria-pressed")
    ).toBe("true");
  });

  it("opens the comparison from the header and from a record window", async () => {
    const el = mount({ defaultSort: "name" });
    await flush();
    el.shadowRoot.querySelector('[data-id="compare"]').click();
    expect(AgeCompareModal.open).toHaveBeenCalledWith(
      expect.objectContaining({ firstId: undefined })
    );
    const passed = AgeCompareModal.open.mock.calls[0][0].people;
    expect(passed.map((p) => p.id)).toEqual(PEOPLE.map((p) => p.id));
    expect(passed[0].relationLabel).toBe("Amma · Mother");
    const win = await openCard(el, 1);
    win.querySelector('[data-action="compare"]').click();
    expect(AgeCompareModal.open).toHaveBeenLastCalledWith(
      expect.objectContaining({ firstId: "a01000000000002" })
    );
  });

  it("disables Compare with fewer than two people", async () => {
    getProfiles.mockResolvedValue([PEOPLE[0]]);
    const el = mount();
    await flush();
    expect(el.shadowRoot.querySelector('[data-id="compare"]').disabled).toBe(
      true
    );
  });

  it("shows the family chart in place of the cards until Done", async () => {
    const el = mount();
    await flush();
    const $ = (sel) => el.shadowRoot.querySelector(sel);
    expect($(".person")).not.toBeNull();
    $('[data-id="family-chart"]').click();
    await flush();
    // Birthdays, toolbar and cards are hidden; the tree gets everyone.
    expect($('[data-id="chart"]')).not.toBeNull();
    expect($(".person")).toBeNull();
    expect($(".upcoming")).toBeNull();
    expect($('[data-id="search"]')).toBeNull();
    expect($("c-age-family-tree").people).toEqual(PEOPLE);
    // The tree follows the tracker theme, and its own switch changes both.
    expect($("c-age-family-tree").theme).toBe("dark");
    $("c-age-family-tree").dispatchEvent(
      new CustomEvent("themechange", { detail: { theme: "light" } })
    );
    await flush();
    expect($(".shell").className).toContain("theme_light");
    expect($("c-age-family-tree").theme).toBe("light");
    expect($('[data-id="family-chart"]').getAttribute("aria-pressed")).toBe(
      "true"
    );
    expect(el.shadowRoot.activeElement).toBe($('[data-id="chart-done"]'));
    // The header stays: Add person still works from the chart.
    expect($('[data-id="add"]')).not.toBeNull();

    $('[data-id="chart-done"]').click();
    await flush();
    expect($('[data-id="chart"]')).toBeNull();
    expect($(".person")).not.toBeNull();
    expect(el.shadowRoot.activeElement).toBe($('[data-id="family-chart"]'));
  });

  it("shows worked-out relations in Telugu and English for linked family", async () => {
    getProfiles.mockResolvedValue([
      {
        id: "me",
        name: "Badri",
        birthDate: "1997-03-04",
        relationship: "Self",
        gender: "Male",
        fatherId: "nanna"
      },
      {
        id: "nanna",
        name: "Nanna",
        birthDate: "1962-01-01",
        relationship: "Father",
        gender: "Male",
        fatherId: "thatha"
      },
      {
        id: "thatha",
        name: "Thatha",
        birthDate: "1935-01-01",
        relationship: "Other",
        gender: "Male"
      },
      {
        id: "babai",
        name: "Babai",
        birthDate: "1968-01-01",
        relationship: "Other",
        gender: "Male",
        fatherId: "thatha"
      }
    ]);
    const el = mount({ defaultSort: "name" });
    await flush();
    const babai = cards(el).find((c) => c.dataset.id === "babai");
    expect(babai.querySelector(".relation").textContent).toBe("Babai");
    expect(babai.querySelector(".relation-detail").textContent).toBe(
      "Father's younger brother"
    );
    // Stored as "Other", but chips and tones use the worked-out category.
    expect(babai.className).toContain("tone_elder");
  });

  it("shows people without a date of birth last, with Add date in their window", async () => {
    const undated = {
      id: "a01000000000003",
      name: "Aaron",
      birthDate: null,
      relationship: "Uncle"
    };
    getProfiles.mockResolvedValue([...PEOPLE, undated]);
    AgeProfileForm.open.mockResolvedValue(undefined);
    const el = mount({ defaultSort: "oldest" });
    await flush();
    const all = cards(el);
    expect(all).toHaveLength(3);
    const last = all[2];
    expect(last.dataset.id).toBe(undated.id);
    expect(last.querySelector('[data-id="no-date"]')).not.toBeNull();
    expect(last.querySelector('[data-id="age"]')).toBeNull();
    // Not in the upcoming strip.
    expect(el.shadowRoot.querySelectorAll(".upcoming__tile")).toHaveLength(2);
    // A one-line status on the card; Add date is in the record window.
    expect(last.querySelector('[data-id="no-date"]').textContent).toContain(
      "Not known yet"
    );
    expect(last.querySelector('[data-action="add-date"]')).toBeNull();
    last.click();
    await flush();
    viewer(el).querySelector('[data-action="add-date"]').click();
    await flush();
    expect(viewer(el)).toBeNull();
    expect(AgeProfileForm.open).toHaveBeenCalledWith(
      expect.objectContaining({ record: undated })
    );
  });

  it("shows people who passed away in memory, without a countdown", async () => {
    const thatha = {
      id: "a01000000000004",
      name: "Thatha",
      birthDate: "1930-05-01",
      relationship: "Grandfather",
      deceased: true,
      deathDate: "2010-03-04"
    };
    const nanamma = {
      id: "a01000000000005",
      name: "Nanamma",
      birthDate: "1935-01-01",
      relationship: "Grandmother",
      deceased: true
    };
    getProfiles.mockResolvedValue([...PEOPLE, thatha, nanamma]);
    const el = mount({ defaultSort: "birthday" });
    await flush();
    const card = (id) => cards(el).find((c) => c.dataset.id === id);
    const t = card(thatha.id);
    expect(t.className).toContain("person_deceased");
    expect(t.querySelector(".age__caption").textContent).toBe("Age at passing");
    expect(unit(t, "years")).toBe("79");
    // Both dates known: the card shows the age; the window has the rest.
    expect(t.querySelector(".memorial")).toBeNull();
    expect(t.querySelector('[data-action="add-date"]')).toBeNull();
    t.click();
    await flush();
    expect(viewer(el).querySelector(".next")).toBeNull();
    expect(viewer(el).querySelector(".memorial__title").textContent).toBe(
      "Passed away Thursday, 4 Mar 2010"
    );
    viewer(el).querySelector('[data-id="viewer-close"]').click();
    await flush();
    // No date of death: a one-line status; Add date is in the window.
    const n = card(nanamma.id);
    expect(n.querySelector('[data-id="age"]')).toBeNull();
    expect(n.querySelector('[data-id="memorial"]').textContent).toContain(
      "In memory · Date not known"
    );
    expect(n.querySelector('[data-action="add-date"]')).toBeNull();
    n.click();
    await flush();
    expect(viewer(el).querySelector('[data-action="add-date"]')).not.toBeNull();
    viewer(el).querySelector('[data-id="viewer-close"]').click();
    await flush();
    // Out of the birthday strip, and last in the birthday order.
    expect(el.shadowRoot.querySelectorAll(".upcoming__tile")).toHaveLength(2);
    expect(
      cards(el)
        .slice(2)
        .map((c) => c.dataset.id)
        .sort()
    ).toEqual([thatha.id, nanamma.id].sort());
  });
});
