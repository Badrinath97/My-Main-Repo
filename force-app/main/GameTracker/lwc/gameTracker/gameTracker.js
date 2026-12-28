import { LightningElement, api, wire } from "lwc";
import { ShowToastEvent } from "lightning/platformShowToastEvent";
import LightningConfirm from "lightning/confirm";
import getGames from "@salesforce/apex/GameTrackerController.getGames";
import getPlatforms from "@salesforce/apex/GameTrackerController.getPlatforms";
import deleteGame from "@salesforce/apex/GameTrackerController.deleteGame";
import GameDetail from "c/gameDetail";
import GameForm from "c/gameForm";
import {
  countByPlatform,
  formatInr,
  isImageUrl,
  plural,
  reduceErrors,
  summarise,
  toAmount,
  toneStyle
} from "c/gameTrackerUtils";

const CLAIM_FILTERS = [
  { label: "All", value: "" },
  { label: "Claimed free", value: "free" },
  { label: "Not free", value: "other" }
];

const SORTS = [
  { label: "Last added", value: "added" },
  { label: "Name", value: "name" },
  { label: "Newest release", value: "year" },
  { label: "Highest cost", value: "cost" }
];

const byName = (a, b) => a.name.localeCompare(b.name);

/** "added" is missing: the server already returns that order. */
const COMPARATORS = {
  name: byName,
  year: (a, b) => b.releaseYear - a.releaseYear || byName(a, b),
  // Games without a cost come last, after any that cost 0.
  cost: (a, b) =>
    (toAmount(b.actualCost) ?? -1) - (toAmount(a.actualCost) ?? -1) ||
    byName(a, b)
};

/**
 * Game Tracker: every game you have on Epic Games, Amazon Luna, GOG,
 * Microsoft and Legacy Games in one list.
 *
 * - Stat tiles: how many games and platforms, and what the ones you claimed
 *   for free would have cost, at full price and at their lowest sale price.
 * - Platform chips, claimed free / not free, search and sort.
 * - One tile per game: its image (or, without one, its name) and release
 *   year. Clicking it opens the details window, with Edit and Delete.
 */
export default class GameTracker extends LightningElement {
  @api cardTitle = "Game Tracker";

  games = [];
  platforms = [];
  searchTerm = "";
  platformFilter = "";
  claimFilter = "";
  sortBy = "added";
  isLoading = false;
  error;
  /** Image links that failed to load; those tiles show the name instead. */
  brokenImages = {};

  @wire(getPlatforms)
  wiredPlatforms({ data, error }) {
    if (data) {
      this.platforms = data;
    } else if (error) {
      this.error = reduceErrors(error);
    }
  }

  connectedCallback() {
    this.loadGames();
  }

  async loadGames() {
    this.isLoading = true;
    try {
      this.games = (await getGames()) || [];
      this.error = undefined;
      this.brokenImages = {}; // links may have been fixed: try them again
      // The last game on the filtered platform may have been deleted or moved.
      if (!this.games.some((g) => g.platform === this.platformFilter)) {
        this.platformFilter = "";
      }
    } catch (e) {
      this.error = reduceErrors(e);
    } finally {
      this.isLoading = false;
    }
  }

  // ---------------------------------------------------------------- list

  get visibleGames() {
    const term = this.searchTerm.trim().toLowerCase();
    const list = this.games.filter(
      (g) =>
        (!this.platformFilter || g.platform === this.platformFilter) &&
        (!this.claimFilter ||
          g.claimedFree === (this.claimFilter === "free")) &&
        (!term ||
          g.name.toLowerCase().includes(term) ||
          String(g.releaseYear).includes(term))
    );
    const comparator = COMPARATORS[this.sortBy];
    if (comparator) {
      list.sort(comparator);
    }
    return list.map((g) => ({
      ...g,
      toneStyle: toneStyle(g.platform),
      showImage: isImageUrl(g.imageUrl) && !this.brokenImages[g.imageUrl],
      openLabel: `Open details for ${g.name}, ${g.releaseYear}`
    }));
  }

  get stats() {
    const s = summarise(this.games);
    const platforms = countByPlatform(this.games);
    const coverage = (count) => {
      return count > 0
        ? `${count} of ${plural(s.free, "free game")} priced`
        : "Add prices to see this";
    };
    return [
      {
        key: "total",
        label: "Games",
        value: String(s.total),
        detail: `${s.free} claimed for free`,
        glyph: "🎮",
        tileClass: "stat stat_violet"
      },
      {
        key: "platforms",
        label: "Platforms",
        value: String(platforms.length),
        detail: `Most on ${platforms[0].value} (${platforms[0].count})`,
        glyph: "☁️",
        tileClass: "stat stat_sky"
      },
      {
        key: "saved",
        label: "Saved",
        value: formatInr(s.saved),
        detail: `At actual cost · ${coverage(s.savedCount)}`,
        glyph: "🎁",
        tileClass: "stat stat_green"
      },
      {
        key: "lowest",
        label: "At lowest sale",
        value: formatInr(s.lowest),
        detail: coverage(s.lowestCount),
        glyph: "🏷️",
        tileClass: "stat stat_pink"
      }
    ];
  }

  /** "All" plus one chip per platform in use, most games first. */
  get platformChips() {
    const chip = (value, label, count) => {
      const active = this.platformFilter === value;
      return {
        key: value || "all",
        value,
        label,
        count,
        pressed: String(active),
        className: active ? "chip chip_selected" : "chip",
        toneStyle: value ? toneStyle(value) : ""
      };
    };
    return [
      chip("", "All", this.games.length),
      ...countByPlatform(this.games).map((p) => chip(p.value, p.value, p.count))
    ];
  }

  get claimButtons() {
    return segmented(CLAIM_FILTERS, this.claimFilter);
  }

  get sortButtons() {
    return segmented(SORTS, this.sortBy);
  }

  get subtitle() {
    return this.hasGames
      ? `${plural(this.games.length, "game")} in your library`
      : "Every game you claim, in one place";
  }

  get countLabel() {
    const shown = this.visibleGames.length;
    const all = plural(this.games.length, "game");
    return shown === this.games.length ? all : `${shown} of ${all}`;
  }

  get isFiltered() {
    return !!(
      this.searchTerm.trim() ||
      this.platformFilter ||
      this.claimFilter
    );
  }

  get hasGames() {
    return this.games.length > 0;
  }

  get hasVisibleGames() {
    return this.visibleGames.length > 0;
  }

  get showEmptyState() {
    return !this.isLoading && !this.error;
  }

  // -------------------------------------------------------------- events

  handleSearch(event) {
    this.searchTerm = event.target.value || "";
  }

  handlePlatformChip(event) {
    this.platformFilter = event.currentTarget.dataset.value || "";
  }

  handleClaimFilter(event) {
    this.claimFilter = event.currentTarget.dataset.value || "";
  }

  handleSort(event) {
    this.sortBy = event.currentTarget.dataset.value;
  }

  handleClearFilters() {
    this.searchTerm = "";
    this.platformFilter = "";
    this.claimFilter = "";
  }

  handleAdd() {
    this.openForm(undefined, "Add a game");
  }

  /** The details window; it resolves with what to do next. */
  async handleOpen(event) {
    const { id } = event.currentTarget.dataset;
    const record = this.games.find((g) => g.id === id);
    if (!record) {
      return;
    }
    const action = await GameDetail.open({
      size: "small",
      label: record.name,
      record
    });
    if (action === "edit") {
      await this.openForm(record, `Edit ${record.name}`);
    } else if (action === "delete") {
      await this.confirmDelete(record);
    }
  }

  handleImageError(event) {
    const { url } = event.currentTarget.dataset;
    this.brokenImages = { ...this.brokenImages, [url]: true };
  }

  async openForm(record, label) {
    const saved = await GameForm.open({
      size: "small",
      label,
      record,
      platforms: this.platforms
    });
    if (saved) {
      this.toast(`${saved.name} saved`, "success");
    }
    // Always reload: "Save and add another" then X returns nothing.
    await this.loadGames();
  }

  async confirmDelete(record) {
    const confirmed = await LightningConfirm.open({
      label: "Delete game",
      message: `Remove ${record.name} from your Game Tracker?`,
      theme: "warning"
    });
    if (!confirmed) {
      return;
    }
    try {
      await deleteGame({ recordId: record.id });
      this.toast(`${record.name} deleted`, "success");
      await this.loadGames();
    } catch (e) {
      this.toast(reduceErrors(e), "error");
    }
  }

  toast(title, variant) {
    this.dispatchEvent(new ShowToastEvent({ title, variant }));
  }
}

function segmented(options, value) {
  return options.map((o) => {
    const active = o.value === value;
    return {
      ...o,
      pressed: String(active),
      className: active
        ? "segmented__item segmented__item_on"
        : "segmented__item"
    };
  });
}
