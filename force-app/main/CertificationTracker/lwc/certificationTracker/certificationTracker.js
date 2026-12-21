import { LightningElement, api, wire } from "lwc";
import { ShowToastEvent } from "lightning/platformShowToastEvent";
import LightningConfirm from "lightning/confirm";
import getCertifications from "@salesforce/apex/CertificationTrackerController.getCertifications";
import getFormOptions from "@salesforce/apex/CertificationTrackerController.getFormOptions";
import deleteCertification from "@salesforce/apex/CertificationTrackerController.deleteCertification";
import CertificationForm from "c/certificationForm";
import {
  FREE,
  PAID,
  countBy,
  daysBetween,
  formatDate,
  formatInr,
  formatUsd,
  initials,
  isImageUrl,
  isReimbursed,
  levelRank,
  MAX_LEVEL,
  outOfPocket,
  parseIsoDate,
  platformColour,
  plural,
  rateLabel,
  reduceErrors,
  summarise,
  timeAgo,
  toAmount,
  todayParts
} from "c/certificationTrackerUtils";

const SORTS = [
  { label: "Newest first", value: "newest" },
  { label: "Oldest first", value: "oldest" },
  { label: "Name", value: "name" },
  { label: "Most spent", value: "cost" }
];

/** Cost filter value for paid certifications that were paid back. */
const REIMBURSED = "Reimbursed";

const COST_FILTERS = [
  { label: "Free and paid", value: "" },
  { label: "Free only", value: FREE },
  { label: "Paid only", value: PAID },
  { label: "Reimbursed only", value: REIMBURSED }
];

const VIEWS = [
  { label: "Cards", value: "cards", icon: "utility:tile_card_list" },
  { label: "List", value: "list", icon: "utility:list" }
];

/** Remembers the chosen layout in this browser. */
const VIEW_KEY = "certificationTracker.view";

/** Earned within this many days shows a "New" ribbon. */
const NEW_FOR_DAYS = 30;

/**
 * Certification Tracker: every certification you have earned in one place.
 *
 * - Stat tiles: how many, how many this year, platforms, and what you have
 *   spent in rupees (and dollars).
 * - Platform chips double as a one-click filter; search, level, free / paid
 *   and sort refine further.
 * - One card per certification with its platform badge, area, role, level,
 *   when it was earned ("1 year 9 months ago") and its cost: Free, or the
 *   dollar price, the rupees spent and the effective rupees per dollar.
 *   A reimbursed one keeps showing those amounts, with a "Reimbursed · you
 *   paid ₹0" tag, and counts as zero in the totals and in "Most spent".
 * - Sorted by date, the cards are grouped by year, like a timeline.
 * - Cards or a compact list (the choice is remembered in this browser).
 *   Click a name to edit it; the ⋮ menu has Edit and Delete.
 */
export default class CertificationTracker extends LightningElement {
  @api cardTitle = "Certification Tracker";
  /** 'newest' | 'oldest' | 'name' | 'cost' */
  @api defaultSort = "newest";
  @api hideAddButton = false;
  /** 'cards' | 'list': the layout until the user picks one. */
  @api defaultView = "cards";

  certifications = [];
  options = { platforms: [], areas: [], roles: [], levels: [] };
  today = todayParts();
  searchTerm = "";
  platformFilter = "";
  levelFilter = "";
  costFilter = "";
  /** Ids whose badge image failed to load; they show the initials instead. */
  brokenImages = {};
  sortBy = "newest";
  view = "cards";
  isLoading = false;
  error;

  @wire(getFormOptions)
  wiredOptions({ data, error }) {
    if (data) {
      this.options = data;
    } else if (error) {
      this.error = reduceErrors(error);
    }
  }

  connectedCallback() {
    this.sortBy = SORTS.some((s) => s.value === this.defaultSort)
      ? this.defaultSort
      : "newest";
    const saved = readSavedView();
    this.view = isView(saved)
      ? saved
      : isView(this.defaultView)
        ? this.defaultView
        : "cards";
    this.loadCertifications();
  }

  // ---------------------------------------------------------------- data

  async loadCertifications() {
    this.isLoading = true;
    this.today = todayParts();
    try {
      this.certifications = (await getCertifications()) || [];
      this.brokenImages = {}; // links may have been fixed: try them again
      this.error = undefined;
    } catch (e) {
      this.error = reduceErrors(e);
    } finally {
      this.isLoading = false;
    }
  }

  /** Every certification with its display details, ready for the template. */
  get cards() {
    const today = this.today;
    return this.certifications.map((c) => {
      const earned = parseIsoDate(c.earnedOn);
      const paid = c.costType === PAID;
      const reimbursed = isReimbursed(c);
      const spent = outOfPocket(c);
      const colour = platformColour(c.platform);
      const rank = levelRank(c.level);
      const showImage = isImageUrl(c.badgeImageUrl) && !this.brokenImages[c.id];
      const isNew = !!earned && daysBetween(earned, today) <= NEW_FOR_DAYS;
      return {
        ...c,
        earned,
        paid,
        reimbursed,
        spentInr: spent.inr,
        spentUsd: spent.usd,
        isNew,
        year: earned ? earned.year : 0,
        sortTime: earned
          ? Date.UTC(earned.year, earned.month - 1, earned.day)
          : 0,
        badge: initials(c.platform),
        showImage,
        imageAlt: `${c.name} badge`,
        colourStyle: `background:${colour}`,
        earnedLabel: earned ? formatDate(earned) : "",
        agoLabel: earned ? timeAgo(earned, today) : "",
        levelDots: Array.from({ length: MAX_LEVEL }, (_, i) => ({
          key: i,
          className: i < rank ? "dot dot_on" : "dot"
        })),
        levelLabel: `Level: ${c.level}`,
        usdLabel: paid ? formatUsd(c.costUsd) : "",
        regularLabel:
          !paid && toAmount(c.regularPriceUsd) > 0
            ? `Regular price ${formatUsd(c.regularPriceUsd)} · saved`
            : "",
        inrLabel: paid ? formatInr(c.costInr) : "",
        paidBackLabel: reimbursed
          ? `Reimbursed · you paid ${formatInr(0)}`
          : "",
        amountsClass: reimbursed
          ? "cost__amounts cost__amounts_reimbursed"
          : "cost__amounts",
        rateLabel: paid ? rateLabel(c.costUsd, c.costInr) : "",
        ...listCost(c, paid, reimbursed),
        cardClass: isNew ? "cert cert_new" : "cert",
        editLabel: `Edit ${c.name}`,
        menuLabel: `Actions for ${c.name}`
      };
    });
  }

  get visibleCards() {
    const term = this.searchTerm.trim().toLowerCase();
    const matches = (c) =>
      !term ||
      [c.name, c.platform, c.areaOfExpertise, c.role, c.level].some((v) =>
        (v || "").toLowerCase().includes(term)
      );
    const list = this.cards.filter(
      (c) =>
        (!this.platformFilter || c.platform === this.platformFilter) &&
        (!this.levelFilter || c.level === this.levelFilter) &&
        this.matchesCostFilter(c) &&
        matches(c)
    );
    const byName = (a, b) => (a.name || "").localeCompare(b.name || "");
    const comparators = {
      newest: (a, b) => b.sortTime - a.sortTime || byName(a, b),
      oldest: (a, b) => a.sortTime - b.sortTime || byName(a, b),
      name: byName,
      // What you actually paid: reimbursed counts as zero.
      cost: (a, b) =>
        b.spentInr - a.spentInr ||
        b.spentUsd - a.spentUsd ||
        (Number(b.costInr) || 0) - (Number(a.costInr) || 0) ||
        byName(a, b)
    };
    return list.sort(comparators[this.sortBy] || comparators.newest);
  }

  /** Paid includes reimbursed; Reimbursed is only those paid back. */
  matchesCostFilter(card) {
    if (!this.costFilter) {
      return true;
    }
    if (this.costFilter === REIMBURSED) {
      return card.reimbursed;
    }
    return card.costType === this.costFilter;
  }

  /**
   * Cards in sections. Sorted by date: one section per year, like a
   * timeline. Otherwise a single section without a heading.
   */
  get groups() {
    const cards = this.visibleCards;
    if (this.sortBy !== "newest" && this.sortBy !== "oldest") {
      return [{ key: "all", hasHeading: false, cards }];
    }
    const groups = [];
    for (const card of cards) {
      let group = groups[groups.length - 1];
      if (!group || group.year !== card.year) {
        group = {
          key: `y${card.year}`,
          year: card.year,
          hasHeading: true,
          heading: String(card.year),
          cards: []
        };
        groups.push(group);
      }
      group.cards.push(card);
    }
    for (const g of groups) {
      g.countLabel = plural(g.cards.length, "certification");
    }
    return groups;
  }

  // --------------------------------------------------------------- tiles

  get summary() {
    return summarise(this.certifications, this.today);
  }

  get stats() {
    const s = this.summary;
    return [
      {
        key: "total",
        label: "Certifications",
        value: String(s.total),
        detail:
          s.thisYear > 0
            ? `${s.thisYear} earned in ${this.today.year}`
            : `None yet in ${this.today.year}`,
        note: "",
        icon: "utility:education"
      },
      {
        key: "platforms",
        label: "Platforms",
        value: String(s.platforms),
        detail: this.topPlatformLabel,
        note: "",
        icon: "utility:apps"
      },
      {
        key: "split",
        label: "Free / Paid",
        value: `${s.free} / ${s.paid}`,
        detail: this.freeDetail,
        note: this.savedNote,
        icon: "utility:success"
      },
      {
        key: "spent",
        label: "Total spent",
        value: formatInr(s.inr),
        detail: this.spentDetail,
        note: this.reimbursedNote,
        icon: "utility:moneybag"
      }
    ];
  }

  /** What you paid yourself, in dollars. */
  get spentDetail() {
    const s = this.summary;
    if (s.paid === 0) {
      return "Nothing spent so far";
    }
    return s.paid === s.reimbursed
      ? "All of it reimbursed"
      : `${formatUsd(s.usd)} out of your pocket`;
  }

  /** Reimbursed amounts are not in the total: say so on their own line. */
  get reimbursedNote() {
    const s = this.summary;
    return s.reimbursed > 0
      ? `${formatInr(s.reimbursedInr)} (${formatUsd(s.reimbursedUsd)}) reimbursed`
      : "";
  }

  get freeDetail() {
    const s = this.summary;
    if (s.total === 0) {
      return "No certifications yet";
    }
    return `${Math.round((s.free / s.total) * 100)}% earned for free`;
  }

  /** The saving, when regular prices of free certifications are known. */
  get savedNote() {
    const saved = this.summary.savedUsd;
    return saved > 0 ? `Saved ${formatUsd(saved)} on regular prices` : "";
  }

  get topPlatformLabel() {
    const [top] = countBy(this.certifications, "platform");
    return top ? `Most on ${top.value} (${top.count})` : "None yet";
  }

  // ------------------------------------------------------------- filters

  /** "All" plus one chip per platform in use, most certifications first. */
  get platformChips() {
    const chip = (value, label, count) => {
      const active = this.platformFilter === value;
      return {
        key: value || "all",
        value,
        label,
        count,
        pressed: String(active),
        className: active ? "chip chip_active" : "chip",
        dotStyle: value ? `background:${platformColour(value)}` : "",
        hasDot: !!value
      };
    };
    return [
      chip("", "All", this.certifications.length),
      ...countBy(this.certifications, "platform").map((p) =>
        chip(p.value, p.value, p.count)
      )
    ];
  }

  get levelFilterOptions() {
    const used = new Set(this.certifications.map((c) => c.level));
    return [
      { label: "All levels", value: "" },
      ...(this.options.levels || []).filter((l) => used.has(l.value))
    ];
  }

  get costFilterOptions() {
    return COST_FILTERS;
  }

  get sortOptions() {
    return SORTS;
  }

  get viewButtons() {
    return VIEWS.map((v) => {
      const active = this.view === v.value;
      return {
        ...v,
        pressed: String(active),
        className: active ? "views__btn views__btn_active" : "views__btn"
      };
    });
  }

  get isCardView() {
    return this.view !== "list";
  }

  get countLabel() {
    const shown = this.visibleCards.length;
    const total = this.certifications.length;
    return shown === total
      ? plural(total, "certification")
      : `${shown} of ${plural(total, "certification")}`;
  }

  get isFiltered() {
    return !!(
      this.searchTerm.trim() ||
      this.platformFilter ||
      this.levelFilter ||
      this.costFilter
    );
  }

  get hasCertifications() {
    return this.certifications.length > 0;
  }

  get hasVisibleCards() {
    return this.visibleCards.length > 0;
  }

  get showEmptyState() {
    return !this.isLoading && !this.error;
  }

  get showAddButton() {
    return !this.hideAddButton;
  }

  // -------------------------------------------------------------- events

  handleSearch(event) {
    this.searchTerm = event.detail.value || "";
  }

  handlePlatformChip(event) {
    this.platformFilter = event.currentTarget.dataset.value || "";
  }

  handleLevelFilter(event) {
    this.levelFilter = event.detail.value;
  }

  handleCostFilter(event) {
    this.costFilter = event.detail.value;
  }

  handleSort(event) {
    this.sortBy = event.detail.value;
  }

  handleView(event) {
    this.view = event.currentTarget.dataset.view;
    saveView(this.view);
  }

  handleClearFilters() {
    this.searchTerm = "";
    this.platformFilter = "";
    this.levelFilter = "";
    this.costFilter = "";
  }

  /** A badge image that cannot load falls back to the platform initials. */
  handleImageError(event) {
    const { id } = event.currentTarget.dataset;
    this.brokenImages = { ...this.brokenImages, [id]: true };
  }

  handleAdd() {
    this.openForm(undefined, "Add a certification");
  }

  handleEdit(event) {
    this.editById(event.currentTarget.dataset.id);
  }

  /** The ⋮ menu on a certification: Edit or Delete. */
  handleMenu(event) {
    const { id } = event.currentTarget.dataset;
    if (event.detail.value === "delete") {
      this.deleteById(id);
    } else {
      this.editById(id);
    }
  }

  editById(id) {
    const record = this.certifications.find((c) => c.id === id);
    if (record) {
      this.openForm(record, `Edit ${record.name}`);
    }
  }

  async openForm(record, label) {
    const saved = await CertificationForm.open({
      size: "small",
      label,
      record,
      options: this.options
    });
    if (saved) {
      this.toast(`${saved.name} saved`, "success");
      await this.loadCertifications();
    }
  }

  async deleteById(id) {
    const record = this.certifications.find((c) => c.id === id);
    if (!record) {
      return;
    }
    const confirmed = await LightningConfirm.open({
      label: "Delete certification",
      message: `Remove ${record.name} from your Certification Tracker?`,
      theme: "warning"
    });
    if (!confirmed) {
      return;
    }
    try {
      await deleteCertification({ recordId: id });
      this.toast(`${record.name} deleted`, "success");
      await this.loadCertifications();
    } catch (e) {
      this.toast(reduceErrors(e), "error");
    }
  }

  toast(title, variant) {
    this.dispatchEvent(new ShowToastEvent({ title, variant }));
  }
}

function isView(value) {
  return VIEWS.some((v) => v.value === value);
}

function readSavedView() {
  try {
    return window.localStorage.getItem(VIEW_KEY);
  } catch {
    return null; // storage blocked: use the default
  }
}

function saveView(view) {
  try {
    window.localStorage.setItem(VIEW_KEY, view);
  } catch {
    // storage blocked: the choice lasts until the page reloads
  }
}

/** The cost column of the list: a headline and a short detail. */
function listCost(c, paid, reimbursed) {
  if (!paid) {
    return {
      costHeadline: "Free",
      costDetail:
        toAmount(c.regularPriceUsd) > 0
          ? `was ${formatUsd(c.regularPriceUsd)}`
          : "",
      rowCostClass: "row__cost row__cost_free"
    };
  }
  return {
    costHeadline: formatInr(c.costInr),
    costDetail: reimbursed
      ? `${formatUsd(c.costUsd)} · reimbursed`
      : formatUsd(c.costUsd),
    rowCostClass: reimbursed ? "row__cost row__cost_reimbursed" : "row__cost"
  };
}
