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
  boolAttr,
  countBy,
  daysBetween,
  formatDate,
  formatInr,
  formatUsd,
  initials,
  isImageUrl,
  isPlanned,
  isReimbursed,
  levelRank,
  MAX_LEVEL,
  outOfPocket,
  parseIsoDate,
  plural,
  rateLabel,
  reduceErrors,
  summarise,
  timeAgo,
  timeUntil,
  toIsoDate,
  toAmount,
  todayParts,
  toneStyle
} from "c/certificationTrackerUtils";

const SORTS = [
  { label: "Newest", value: "newest" },
  { label: "Oldest", value: "oldest" },
  { label: "Name", value: "name" },
  { label: "Most spent", value: "cost" }
];

/** The To-do list's own orders. */
const TODO_SORTS = [
  { label: "Soonest", value: "soonest" },
  { label: "Name", value: "name" },
  { label: "Priciest", value: "price" }
];

/** Earned certifications, or the ones you plan to take next. */
const TABS = [
  { label: "Earned", value: "earned", glyph: "🏆" },
  { label: "To-do", value: "todo", glyph: "🎯" }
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
  { label: "Cards", value: "cards", glyph: "▦" },
  { label: "List", value: "list", glyph: "☰" }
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
 * - Dark "glossy matte black" theme shared with the Age Tracker: each
 *   platform's colour tints its card, chip and badge.
 * - Earned / To-do switch: the To-do list holds certifications you plan to
 *   take next, soonest target date first, with their expected cost and a
 *   "Mark as earned" button. They never count in the earned totals.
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
  todoSort = "soonest";
  /** 'earned' | 'todo' */
  tab = "earned";
  view = "cards";
  _firstLoad = true;
  /** Id of the certification whose ⋮ menu is open. */
  openMenuId;
  isLoading = false;
  error;

  // Any click outside a menu closes it (the menu button stops propagation).
  _onDocumentClick = () => {
    this.openMenuId = undefined;
  };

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
    document.addEventListener("click", this._onDocumentClick);
    this.loadCertifications();
  }

  disconnectedCallback() {
    document.removeEventListener("click", this._onDocumentClick);
  }

  // ---------------------------------------------------------------- data

  async loadCertifications() {
    this.isLoading = true;
    this.today = todayParts();
    try {
      this.certifications = (await getCertifications()) || [];
      this.brokenImages = {}; // links may have been fixed: try them again
      this.error = undefined;
      // Nothing earned yet but a plan: open on the To-do list.
      if (this._firstLoad && this.earnedCount === 0 && this.todoCount > 0) {
        this.tab = "todo";
      }
      this._firstLoad = false;
    } catch (e) {
      this.error = reduceErrors(e);
    } finally {
      this.isLoading = false;
    }
  }

  get isTodoTab() {
    return this.tab === "todo";
  }

  /** The certifications on the current tab. */
  get tabCertifications() {
    const todo = this.isTodoTab;
    return this.certifications.filter((c) => isPlanned(c) === todo);
  }

  get earnedCount() {
    return this.certifications.filter((c) => !isPlanned(c)).length;
  }

  get todoCount() {
    return this.certifications.filter(isPlanned).length;
  }

  /** The current tab's certifications with their display details. */
  get cards() {
    const today = this.today;
    return this.tabCertifications.map((c) => {
      const planned = isPlanned(c);
      const earned = parseIsoDate(c.earnedOn);
      const target = planned ? parseIsoDate(c.targetDate) : null;
      const overdue = !!target && daysBetween(today, target) < 0;
      const paid = c.costType === PAID;
      const reimbursed = isReimbursed(c);
      const spent = outOfPocket(c);
      const rank = levelRank(c.level);
      const showImage = isImageUrl(c.badgeImageUrl) && !this.brokenImages[c.id];
      const isNew =
        !planned && !!earned && daysBetween(earned, today) <= NEW_FOR_DAYS;
      const menuOpen = c.id === this.openMenuId;
      return {
        ...c,
        earned,
        planned,
        paid,
        reimbursed,
        spentInr: spent.inr,
        spentUsd: spent.usd,
        isNew,
        year: earned ? earned.year : 0,
        sortTime: earned
          ? Date.UTC(earned.year, earned.month - 1, earned.day)
          : 0,
        // No target date sorts after every dated one.
        targetTime: target
          ? Date.UTC(target.year, target.month - 1, target.day)
          : Number.MAX_SAFE_INTEGER,
        priceUsd: paid ? toAmount(c.costUsd) || 0 : 0,
        badge: initials(c.platform),
        showImage,
        imageAlt: `${c.name} badge`,
        toneStyle: toneStyle(c.platform),
        // The date fact: when it was earned, or (To-do) the target date.
        dateFactLabel: planned ? "Target" : "Earned",
        earnedLabel: planned
          ? target
            ? formatDate(target)
            : "No date yet"
          : earned
            ? formatDate(earned)
            : "",
        agoLabel: planned
          ? target
            ? timeUntil(target, today)
            : "Whenever you are ready"
          : earned
            ? timeAgo(earned, today)
            : "",
        agoClass: overdue ? "earned__ago earned__ago_overdue" : "earned__ago",
        levelDots: Array.from({ length: MAX_LEVEL }, (_, i) => ({
          key: i,
          className: i < rank ? "dot dot_on" : "dot"
        })),
        levelLabel: `Level: ${c.level}`,
        usdLabel: paid ? formatUsd(c.costUsd) : "",
        // Earned free: what it saved. To-do: free for now, priced later.
        regularLabel:
          !paid && toAmount(c.regularPriceUsd) > 0
            ? `Regular price ${formatUsd(c.regularPriceUsd)}${planned ? "" : " · saved"}`
            : "",
        inrLabel: paid ? formatInr(c.costInr) : "",
        // Under the dollar price: what you spent, or (To-do) the estimate.
        inrText: inrText(c, paid, planned),
        paidBackLabel: reimbursed
          ? `Reimbursed · you paid ${formatInr(0)}`
          : "",
        amountsClass: reimbursed
          ? "cost__amounts cost__amounts_reimbursed"
          : "cost__amounts",
        rateLabel: paid && !planned ? rateLabel(c.costUsd, c.costInr) : "",
        ...listCost(c, paid, reimbursed, planned),
        cardClass: [
          "cert",
          isNew ? "cert_new" : "",
          planned ? "cert_todo" : "",
          overdue ? "cert_overdue" : "",
          menuOpen ? "cert_menu-open" : ""
        ]
          .filter(Boolean)
          .join(" "),
        rowClass: menuOpen ? "row row_menu-open" : "row",
        menuOpen,
        menuExpanded: String(menuOpen),
        editLabel: `Edit ${c.name}`,
        markEarnedLabel: `Mark ${c.name} as earned`,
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
    if (this.isTodoTab) {
      const todo = {
        soonest: (a, b) => a.targetTime - b.targetTime || byName(a, b),
        name: byName,
        price: (a, b) => b.priceUsd - a.priceUsd || byName(a, b)
      };
      return list.sort(todo[this.todoSort] || todo.soonest);
    }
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
    if (
      this.isTodoTab ||
      (this.sortBy !== "newest" && this.sortBy !== "oldest")
    ) {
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
    return this.isTodoTab ? this.todoStats : this.earnedStats;
  }

  /** To-do tiles: how many, what is next, what it will cost, platforms. */
  get todoStats() {
    const todo = this.certifications.filter(isPlanned);
    const cards = this.cards; // the To-do tab's cards
    const dated = cards
      .filter((c) => c.targetTime !== Number.MAX_SAFE_INTEGER)
      .sort((a, b) => a.targetTime - b.targetTime);
    const upcoming = dated.find((c) => !c.cardClass.includes("cert_overdue"));
    const overdue = dated.filter((c) =>
      c.cardClass.includes("cert_overdue")
    ).length;
    const paid = todo.filter((c) => c.costType === PAID);
    const usd = paid.reduce((sum, c) => sum + (toAmount(c.costUsd) || 0), 0);
    const [top] = countBy(todo, "platform");
    return [
      {
        key: "todo",
        label: "On your list",
        value: String(todo.length),
        detail:
          overdue > 0
            ? `${overdue} past the target date`
            : `${dated.length} with a target date`,
        note: "",
        glyph: "🎯",
        tileClass: "stat stat_gold"
      },
      {
        key: "next",
        label: "Up next",
        value: upcoming ? upcoming.agoLabel : "No date set",
        detail: upcoming ? upcoming.name : "Add a target date to plan ahead",
        note: "",
        glyph: "🗓️",
        tileClass: "stat stat_violet"
      },
      {
        key: "expected",
        label: "Expected cost",
        value: formatUsd(usd),
        detail: `${paid.length} paid · ${todo.length - paid.length} free`,
        note: "",
        glyph: "💳",
        tileClass: "stat stat_pink"
      },
      {
        key: "todo-platforms",
        label: "Platforms",
        value: String(new Set(todo.map((c) => c.platform)).size),
        detail: top ? `Most on ${top.value} (${top.count})` : "None yet",
        note: "",
        glyph: "🧭",
        tileClass: "stat stat_sky"
      }
    ];
  }

  get earnedStats() {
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
        glyph: "🎓",
        tileClass: "stat stat_violet"
      },
      {
        key: "platforms",
        label: "Platforms",
        value: String(s.platforms),
        detail: this.topPlatformLabel,
        note: "",
        glyph: "🧭",
        tileClass: "stat stat_sky"
      },
      {
        key: "split",
        label: "Free / Paid",
        value: `${s.free} / ${s.paid}`,
        detail: this.freeDetail,
        note: this.savedNote,
        glyph: "🎁",
        tileClass: "stat stat_green"
      },
      {
        key: "spent",
        label: "Total spent",
        value: formatInr(s.inr),
        detail: this.spentDetail,
        note: this.reimbursedNote,
        glyph: "💰",
        tileClass: "stat stat_pink"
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
    const [top] = countBy(
      this.certifications.filter((c) => !isPlanned(c)),
      "platform"
    );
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
        className: active ? "chip chip_selected" : "chip",
        toneStyle: value ? toneStyle(value) : ""
      };
    };
    const certs = this.tabCertifications;
    return [
      chip("", "All", certs.length),
      ...countBy(certs, "platform").map((p) => chip(p.value, p.value, p.count))
    ];
  }

  get levelFilterOptions() {
    const used = new Set(this.tabCertifications.map((c) => c.level));
    return withSelected(
      [
        { label: "All levels", value: "" },
        ...(this.options.levels || []).filter((l) => used.has(l.value))
      ],
      this.levelFilter
    );
  }

  get costFilterOptions() {
    return withSelected(COST_FILTERS, this.costFilter);
  }

  get sortButtons() {
    const todo = this.isTodoTab;
    const current = todo ? this.todoSort : this.sortBy;
    return (todo ? TODO_SORTS : SORTS).map((o) => {
      const active = current === o.value;
      return {
        ...o,
        pressed: String(active),
        className: active
          ? "segmented__item segmented__item_on"
          : "segmented__item"
      };
    });
  }

  get tabButtons() {
    return TABS.map((t) => {
      const active = this.tab === t.value;
      const count = t.value === "todo" ? this.todoCount : this.earnedCount;
      return {
        ...t,
        count,
        pressed: String(active),
        className: active ? `tab tab_on tab_${t.value}` : `tab tab_${t.value}`
      };
    });
  }

  get viewButtons() {
    return VIEWS.map((v) => {
      const active = this.view === v.value;
      return {
        ...v,
        pressed: String(active),
        className: active
          ? "segmented__item segmented__item_on"
          : "segmented__item"
      };
    });
  }

  get isCardView() {
    return this.view !== "list";
  }

  get hasTitle() {
    return !!(this.cardTitle && this.cardTitle.trim());
  }

  /** "12 certifications · 9 earned in 2026", under the title. */
  get subtitle() {
    const s = this.summary;
    if (s.total === 0) {
      return this.todoCount
        ? `${this.todoCount} on your To-do list · your first one is coming`
        : "Every certification you earn, in one place";
    }
    const earned =
      s.thisYear > 0
        ? `${s.thisYear} earned in ${this.today.year}`
        : `none yet in ${this.today.year}`;
    const todo = this.todoCount
      ? ` · ${this.todoCount} on your To-do list`
      : "";
    return `${plural(s.total, "certification")} · ${earned}${todo}`;
  }

  get countLabel() {
    const shown = this.visibleCards.length;
    const total = this.tabCertifications.length;
    const all = this.isTodoTab
      ? `${total} on your To-do list`
      : plural(total, "certification");
    return shown === total ? all : `${shown} of ${all}`;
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

  /** The current tab has nothing at all (not just nothing matching). */
  get isTabEmpty() {
    return this.hasCertifications && this.tabCertifications.length === 0;
  }

  get addLabel() {
    return this.isTodoTab ? "Plan a certification" : "Add certification";
  }

  get showEmptyState() {
    return !this.isLoading && !this.error;
  }

  get showAddButton() {
    return !this.hideAddButton;
  }

  // -------------------------------------------------------------- events

  handleSearch(event) {
    this.searchTerm = event.target.value || "";
  }

  handlePlatformChip(event) {
    this.platformFilter = event.currentTarget.dataset.value || "";
  }

  handleLevelFilter(event) {
    this.levelFilter = event.target.value;
  }

  handleCostFilter(event) {
    this.costFilter = event.target.value;
  }

  handleSort(event) {
    const { sort } = event.currentTarget.dataset;
    if (this.isTodoTab) {
      this.todoSort = sort;
    } else {
      this.sortBy = sort;
    }
  }

  /** Earned / To-do. Filters start fresh: each list has its own platforms. */
  handleTab(event) {
    this.tab = event.currentTarget.dataset.tab;
    this.openMenuId = undefined;
    this.handleClearFilters();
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
    if (this.isTodoTab) {
      this.openForm({ planned: true }, "Plan your next certification");
    } else {
      this.openForm(undefined, "Add a certification");
    }
  }

  /** "Mark as earned" on a To-do card: the form, unticked, dated today. */
  handleMarkEarned(event) {
    event.stopPropagation();
    this.openMenuId = undefined;
    const record = this.certifications.find(
      (c) => c.id === event.currentTarget.dataset.id
    );
    if (record) {
      this.openForm(
        {
          ...record,
          planned: false,
          targetDate: null,
          earnedOn: toIsoDate(this.today)
        },
        `Mark ${record.name} as earned`,
        true
      );
    }
  }

  handleEdit(event) {
    this.editById(event.currentTarget.dataset.id);
  }

  handleKeydown(event) {
    if (event.key === "Escape") {
      this.openMenuId = undefined;
    }
  }

  /** The ⋮ menu on a certification: Edit or Delete. */
  handleMenuToggle(event) {
    // Keep the document listener from closing the menu this click opens.
    event.stopPropagation();
    const { id } = event.currentTarget.dataset;
    this.openMenuId = this.openMenuId === id ? undefined : id;
  }

  handleMenuEdit(event) {
    event.stopPropagation();
    this.openMenuId = undefined;
    this.editById(event.currentTarget.dataset.id);
  }

  handleMenuDelete(event) {
    event.stopPropagation();
    this.openMenuId = undefined;
    this.deleteById(event.currentTarget.dataset.id);
  }

  editById(id) {
    const record = this.certifications.find((c) => c.id === id);
    if (record) {
      this.openForm(record, `Edit ${record.name}`);
    }
  }

  async openForm(record, label, markingEarned = false) {
    const saved = await CertificationForm.open({
      size: "small",
      label,
      record,
      options: this.options
    });
    if (saved) {
      let message = `${saved.name} saved`;
      if (saved.planned) {
        message = `${saved.name} is on your To-do list`;
      } else if (markingEarned) {
        message = `🎉 Congratulations on earning ${saved.name}!`;
      }
      this.toast(message, "success");
      // Show the list it now belongs to.
      const tab = saved.planned ? "todo" : "earned";
      if (tab !== this.tab) {
        this.tab = tab;
        this.handleClearFilters();
      }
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

/** Under a card's dollar price: "₹17,150 spent", or the To-do estimate. */
function inrText(c, paid, planned) {
  if (!paid) {
    return "";
  }
  if (!planned) {
    return `${formatInr(c.costInr)} spent`;
  }
  return toAmount(c.costInr) > 0
    ? `about ${formatInr(c.costInr)} · expected`
    : "expected price";
}

/** The cost column of the list: a headline and a short detail. */
function listCost(c, paid, reimbursed, planned) {
  if (paid && planned) {
    return {
      costHeadline: formatUsd(c.costUsd),
      costDetail: "expected",
      rowCostClass: "row__cost row__cost_expected"
    };
  }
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

/** Native <option>s: mark the chosen one, since <select value> is not bound. */
function withSelected(options, value) {
  return options.map((o) => ({
    ...o,
    selected: boolAttr(o.value === (value || ""))
  }));
}
