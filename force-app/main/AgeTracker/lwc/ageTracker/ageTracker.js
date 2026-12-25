import { LightningElement, api, wire } from "lwc";
import { ShowToastEvent } from "lightning/platformShowToastEvent";
import LightningConfirm from "lightning/confirm";
import getProfiles from "@salesforce/apex/AgeTrackerController.getProfiles";
import getRelationships from "@salesforce/apex/AgeTrackerController.getRelationships";
import deleteProfile from "@salesforce/apex/AgeTrackerController.deleteProfile";
import AgeProfileForm from "c/ageProfileForm";
import AgeCompareModal from "c/ageCompareModal";
import { computeKinship, relationOf } from "c/ageKinship";
import {
  birthdayProgress,
  calculateAge,
  formatDate,
  formatNumber,
  formatShortDate,
  initialsOf,
  msUntilMidnight,
  nextBirthday,
  ordinal,
  parseIsoDate,
  plural,
  reduceErrors,
  relationGroup,
  todayParts,
  weekdayOf
} from "c/ageTrackerUtils";

const SORTS = [
  { label: "Birthday", value: "birthday" },
  { label: "Name", value: "name" },
  { label: "Oldest", value: "oldest" },
  { label: "Youngest", value: "youngest" }
];

// How many birthdays the "Upcoming" strip shows.
const UPCOMING_COUNT = 4;
// A birthday this close counts as "soon": highlighted card and countdown.
const SOON_DAYS = 7;
// Records view sizes, smallest first: "−" steps down (to hidden), "+" steps up.
const VIEW_SIZES = [
  { value: "hidden", label: "Hidden" },
  { value: "compact", label: "Compact" },
  { value: "normal", label: "Normal" },
  { value: "large", label: "Large" }
];
// Remembered in this browser between visits.
const THEME_KEY = "ageTracker.theme";
const VIEW_KEY = "ageTracker.viewSize";

function readSetting(key) {
  try {
    return window.localStorage.getItem(key);
    // eslint-disable-next-line no-unused-vars
  } catch (e) {
    return null;
  }
}

function saveSetting(key, value) {
  try {
    window.localStorage.setItem(key, value);
    // eslint-disable-next-line no-unused-vars
  } catch (e) {
    // Storage blocked: the choice simply lasts until the page reloads.
  }
}
// How long a card stays highlighted after jumping to it from the strip.
const HIGHLIGHT_MS = 2000;

/**
 * Age Tracker: one card per person with their exact age in years, months
 * and days, and a countdown to their next birthday.
 *
 * Layout, top to bottom:
 *   header        title, "ages as of" date, Add person
 *   upcoming      the next few birthdays; click one to jump to the card
 *   header        relation filter dropdown (with counts) beside Compare ages
 *   toolbar       search, sort
 *   cards         the people
 *
 * The age is calculated in the browser from the stored date of birth
 * (see ageTrackerUtils.calculateAge). `today` is component state, refreshed
 * by a timer at local midnight and whenever the tab becomes visible again
 * (browsers pause timers in background tabs and sleeping laptops), so a page
 * left open rolls every card over to the new day by itself.
 */
export default class AgeTracker extends LightningElement {
  @api cardTitle = "My People";
  /** 'birthday' | 'name' | 'oldest' | 'youngest' */
  @api defaultSort = "birthday";
  @api hideAddButton = false;

  profiles = [];
  /** id -> worked-out relation to Me (see ageKinship.computeKinship). */
  kinship = new Map();
  relationships = [];
  today = todayParts();
  searchTerm = "";
  relationFilter = "";
  sortBy = "birthday";
  highlightId;
  /** Id of the person whose record window is open. */
  viewId;
  /** True while the relation filter dropdown is open. */
  filterOpen = false;
  /** "dark" (default) or "light". */
  theme = "dark";
  /** How big the record cards are: hidden, compact, normal or large. */
  viewSize = "normal";
  isLoading = false;
  error;
  /** True while the family chart replaces the upcoming birthdays and the cards. */
  showChart = false;

  _midnightTimer;
  _highlightTimer;
  _scrollToId;
  // Where focus goes after the chart opens or closes (Done / Family chart button).
  _focusSelector;
  // Any click outside the filter closes it (its buttons stop propagation).
  _onDocumentClick = () => {
    this.filterOpen = false;
  };
  _onVisibilityChange = () => {
    if (document.visibilityState === "visible") {
      this.refreshToday();
    }
  };

  @wire(getRelationships)
  wiredRelationships({ data, error }) {
    if (data) {
      this.relationships = data;
    } else if (error) {
      this.error = reduceErrors(error);
    }
  }

  connectedCallback() {
    this.theme = readSetting(THEME_KEY) === "light" ? "light" : "dark";
    const size = readSetting(VIEW_KEY);
    this.viewSize = VIEW_SIZES.some((v) => v.value === size) ? size : "normal";
    this.sortBy = SORTS.some((s) => s.value === this.defaultSort)
      ? this.defaultSort
      : "birthday";
    this.loadProfiles();
    this.scheduleMidnight();
    document.addEventListener("visibilitychange", this._onVisibilityChange);
    document.addEventListener("click", this._onDocumentClick);
  }

  disconnectedCallback() {
    document.removeEventListener("click", this._onDocumentClick);
    clearTimeout(this._midnightTimer);
    clearTimeout(this._highlightTimer);
    document.removeEventListener("visibilitychange", this._onVisibilityChange);
  }

  renderedCallback() {
    // Scroll after the render that shows the card (filters may just have been cleared).
    if (this._scrollToId) {
      const card = this.template.querySelector(
        `li[data-id="${this._scrollToId}"]`
      );
      this._scrollToId = undefined;
      card?.scrollIntoView?.({ behavior: "smooth", block: "center" });
    }
    if (this._focusSelector) {
      const target = this.template.querySelector(this._focusSelector);
      this._focusSelector = undefined;
      target?.focus?.();
    }
  }

  // ------------------------------------------------------------ day roll

  scheduleMidnight() {
    clearTimeout(this._midnightTimer);
    // eslint-disable-next-line @lwc/lwc/no-async-operation
    this._midnightTimer = setTimeout(() => {
      this.refreshToday();
      this.scheduleMidnight();
    }, msUntilMidnight());
  }

  /** Re-renders every age only when the calendar day actually changed. */
  refreshToday() {
    const now = todayParts();
    const t = this.today;
    if (now.year !== t.year || now.month !== t.month || now.day !== t.day) {
      this.today = now;
    }
  }

  // ---------------------------------------------------------------- data

  async loadProfiles() {
    this.isLoading = true;
    try {
      this.profiles = (await getProfiles()) || [];
      this.kinship = computeKinship(this.profiles);
      this.error = undefined;
    } catch (e) {
      this.error = reduceErrors(e);
    } finally {
      this.isLoading = false;
    }
  }

  /** Every person with today's age and birthday details, ready for the template. */
  get people() {
    const today = this.today;
    return this.profiles.map((p) => {
      // Linked family get their worked-out relation; others keep the stored one.
      const rel = this.relationFor(p);
      const group = relationGroup(rel.category);
      const birth = parseIsoDate(p.birthDate);
      const age = birth && !p.deceased ? calculateAge(birth, today) : null;
      const highlight = p.id === this.highlightId ? " person_highlight" : "";
      const shared = {
        ...p,
        relationship: rel.category,
        relationLabel: rel.pill,
        relationDetail: rel.detail,
        hasRelationDetail: Boolean(rel.detail),
        relationTitle: rel.title,
        initials: initialsOf(p.name),
        openLabel: `Open ${p.name}`,
        hasBirth: Boolean(birth),
        bornLabel: birth
          ? `Born ${weekdayOf(birth)}, ${formatDate(birth)}`
          : "",
        isDeceased: false,
        showNoDate: false,
        hasNext: false
      };
      if (p.deceased) {
        return {
          ...shared,
          ...memorialParts(p, birth, today),
          memorialOnCard: !(birth && parseIsoDate(p.deathDate)),
          cardClass: `person person_deceased tone_${group}${highlight}`,
          showCompare: Boolean(birth) && this.canCompare
        };
      }
      if (!age) {
        // Family added before their date of birth is known.
        return {
          ...shared,
          hasAge: false,
          showNoDate: true,
          age: null,
          next: null,
          isSoon: false,
          showCompare: false,
          cardClass: `person person_nodate tone_${group}${highlight}`,
          ageSummary: `Date of birth not known yet for ${p.name}`,
          addDateLabel: `Add date of birth for ${p.name}`
        };
      }
      const next = nextBirthday(birth, today);
      const isSoon = !next.isToday && next.daysUntil <= SOON_DAYS;
      const progress = birthdayProgress(birth, today);
      const cardClasses = ["person", `tone_${group}`];
      if (next.isToday) {
        cardClasses.push("person_birthday");
      } else if (isSoon) {
        cardClasses.push("person_soon");
      }
      if (p.id === this.highlightId) {
        cardClasses.push("person_highlight");
      }
      return {
        ...shared,
        hasAge: true,
        hasNext: true,
        age,
        next,
        isSoon,
        showCompare: this.canCompare,
        cardClass: cardClasses.join(" "),
        yearsUnit: age.years === 1 ? "year" : "years",
        monthsLabel: plural(age.months, "month"),
        daysLabel: plural(age.days, "day"),
        ageSummary: `${p.name} is ${plural(age.years, "year")}, ${plural(age.months, "month")} and ${plural(age.days, "day")} old`,
        livedLabel: `${formatNumber(age.totalDays)} days lived`,
        nextLabel: next.isToday
          ? `${ordinal(next.turning)} birthday!`
          : `Turns ${next.turning}`,
        nextDate: next.isToday
          ? "Today - wish them!"
          : `${formatShortDate(next.date)} ${next.date.year}`,
        ...countParts(next),
        progressStyle: `width:${progress}%`,
        progressLabel: `${progress}% of the way to the next birthday`
      };
    });
  }

  get visiblePeople() {
    const term = this.searchTerm.trim().toLowerCase();
    const list = this.people.filter(
      (p) =>
        (!this.relationFilter || p.relationship === this.relationFilter) &&
        (!term ||
          (p.name || "").toLowerCase().includes(term) ||
          (p.relationship || "").toLowerCase().includes(term) ||
          (p.relationTitle || "").toLowerCase().includes(term) ||
          (p.notes || "").toLowerCase().includes(term))
    );
    const byName = (a, b) => (a.name || "").localeCompare(b.name || "");
    // People the order cannot place (no birthday countdown for those who
    // passed away, no date of birth) go last, by name.
    const lastUnless = (has, by) => (a, b) => {
      if (has(a) !== has(b)) {
        return has(a) ? -1 : 1;
      }
      return (has(a) ? by(a, b) : 0) || byName(a, b);
    };
    const born = (p) => p.birthDate || "";
    const comparators = {
      name: byName,
      birthday: lastUnless(
        (p) => p.hasNext,
        (a, b) => a.next.daysUntil - b.next.daysUntil
      ),
      // By date of birth, so people who passed away keep their place too.
      oldest: lastUnless(
        (p) => p.hasBirth,
        (a, b) => born(a).localeCompare(born(b))
      ),
      youngest: lastUnless(
        (p) => p.hasBirth,
        (a, b) => born(b).localeCompare(born(a))
      )
    };
    return list.sort(comparators[this.sortBy] || byName);
  }

  /** The next few birthdays across everyone, regardless of filters. */
  get upcoming() {
    return this.people
      .filter((p) => p.hasNext)
      .sort(
        (a, b) =>
          a.next.daysUntil - b.next.daysUntil ||
          (a.name || "").localeCompare(b.name || "")
      )
      .slice(0, UPCOMING_COUNT)
      .map((p) => ({
        id: p.id,
        name: p.name,
        initials: p.initials,
        tileClass: `upcoming__tile tone_${relationGroup(p.relationship)}${
          p.next.isToday ? " upcoming__tile_today" : ""
        }`,
        when: p.next.isToday ? "Today" : formatShortDate(p.next.date),
        turning: `Turns ${p.next.turning}`,
        countValue: p.countValue,
        countUnit: p.countUnit,
        title: `Show ${p.name}`
      }));
  }

  get hasUpcoming() {
    return this.upcoming.length > 0;
  }

  /** People celebrating today, for the banner. */
  get birthdaysToday() {
    return this.people
      .filter((p) => p.hasNext && p.next.isToday)
      .map((p) => ({
        id: p.id,
        text: `${p.name} celebrates their ${ordinal(p.next.turning)} birthday today!`
      }));
  }

  get hasBirthdaysToday() {
    return this.birthdaysToday.length > 0;
  }

  get todayLabel() {
    return `${weekdayOf(this.today)}, ${formatDate(this.today)}`;
  }

  get countLabel() {
    const shown = this.visiblePeople.length;
    const total = this.people.length;
    const people = total === 1 ? "1 person" : `${total} people`;
    return shown === total ? people : `${shown} of ${people}`;
  }

  get hasTitle() {
    return Boolean(this.cardTitle);
  }

  get hasPeople() {
    return this.people.length > 0;
  }

  get showEmptyState() {
    return !this.isLoading && !this.error;
  }

  get hasVisiblePeople() {
    return this.visiblePeople.length > 0;
  }

  get isFiltered() {
    return Boolean(this.searchTerm.trim() || this.relationFilter);
  }

  /** Comparing needs at least two people. */
  get canCompare() {
    return this.profiles.filter((p) => parseIsoDate(p.birthDate)).length >= 2;
  }

  /** The chart needs at least one person; it explains what to link when it is empty. */
  get chartDisabled() {
    return !this.hasPeople;
  }

  get compareDisabled() {
    return !this.canCompare;
  }

  get compareTitle() {
    return this.canCompare
      ? "Compare the ages of two people"
      : "Add at least two people with a date of birth to compare their ages";
  }

  get showAddButton() {
    return !this.hideAddButton;
  }

  get sortButtons() {
    return SORTS.map((s) => ({
      ...s,
      pressed: String(this.sortBy === s.value),
      buttonClass: `segmented__item${this.sortBy === s.value ? " segmented__item_on" : ""}`
    }));
  }

  /** "All" plus one option per relation in use, in picklist order, with counts. */
  get relationChips() {
    const counts = new Map();
    for (const p of this.people) {
      counts.set(p.relationship, (counts.get(p.relationship) || 0) + 1);
    }
    const order = this.relationships.map((r) => r.value);
    const used = [...counts.keys()].sort(
      (a, b) =>
        (order.indexOf(a) + 1 || 999) - (order.indexOf(b) + 1 || 999) ||
        String(a).localeCompare(String(b))
    );
    const chip = (value, label, count) => {
      const selected = this.relationFilter === value;
      return {
        key: value || "__all",
        value,
        label,
        count,
        pressed: String(selected),
        selected,
        optionClass: `filter__option tone_${value ? relationGroup(value) : "all"}${
          selected ? " filter__option_on" : ""
        }`
      };
    };
    return [
      chip("", "All", this.people.length),
      ...used.map((r) => chip(r, r, counts.get(r)))
    ];
  }

  /** The relation filter: shown once there are two or more relations, and not over the chart. */
  get showFilter() {
    return this.relationChips.length > 2 && !this.showChart;
  }

  /** The option shown on the dropdown button ("All" by default). */
  get selectedChip() {
    const chips = this.relationChips;
    return chips.find((c) => c.selected) || chips[0];
  }

  get filterButtonClass() {
    const value = this.selectedChip.value;
    return `glass glass_filter tone_${value ? relationGroup(value) : "all"}${
      value ? " glass_filter_on" : ""
    }`;
  }

  get filterExpanded() {
    return String(this.filterOpen);
  }

  // -------------------------------------------------------------- events

  handleSearch(event) {
    this.searchTerm = event.target.value || "";
  }

  handleFilterToggle(event) {
    // Keep the document listener from closing the list this click opens.
    event.stopPropagation();
    this.filterOpen = !this.filterOpen;
  }

  handleFilterPick(event) {
    event.stopPropagation();
    this.relationFilter = event.currentTarget.dataset.value || "";
    this.filterOpen = false;
    this._focusSelector = '[data-id="filter"]';
  }

  handleSort(event) {
    this.sortBy = event.currentTarget.dataset.sort;
  }

  handleKeydown(event) {
    if (event.key === "Escape") {
      if (this.filterOpen) {
        this.filterOpen = false;
        this._focusSelector = '[data-id="filter"]';
      }
    }
  }

  handleClearFilters() {
    this.searchTerm = "";
    this.relationFilter = "";
  }

  /** Jump from the Upcoming strip to the person's card and highlight it. */
  handleUpcoming(event) {
    const { id } = event.currentTarget.dataset;
    if (!this.visiblePeople.some((p) => p.id === id)) {
      this.handleClearFilters();
    }
    // Records hidden: bring them back so the card can be shown.
    if (this.viewSize === "hidden") {
      this.setViewSize("normal");
    }
    this.highlightId = id;
    this._scrollToId = id;
    clearTimeout(this._highlightTimer);
    // eslint-disable-next-line @lwc/lwc/no-async-operation
    this._highlightTimer = setTimeout(() => {
      this.highlightId = undefined;
    }, HIGHLIGHT_MS);
  }

  handleAdd() {
    this.openForm(undefined, "Add a person");
  }

  // ---------------------------------------------------- theme and size

  get isLight() {
    return this.theme === "light";
  }

  get shellClass() {
    return this.isLight ? "shell theme_light" : "shell";
  }

  get viewerShellClass() {
    return this.isLight ? "viewer theme_light" : "viewer";
  }

  /** Sun in the dark theme (switch to light), moon in the light theme. */
  get themeGlyph() {
    return this.isLight ? "🌙" : "☀️";
  }

  get themeLabel() {
    return this.isLight ? "Switch to dark theme" : "Switch to light theme";
  }

  handleThemeToggle() {
    this.theme = this.isLight ? "dark" : "light";
    saveSetting(THEME_KEY, this.theme);
  }

  /** The theme switch inside the Family chart switches the whole tracker. */
  handleTreeTheme(event) {
    this.theme = event.detail.theme === "light" ? "light" : "dark";
    saveSetting(THEME_KEY, this.theme);
  }

  get viewIndex() {
    return VIEW_SIZES.findIndex((v) => v.value === this.viewSize);
  }

  get viewLabel() {
    return VIEW_SIZES[this.viewIndex].label;
  }

  get viewSmallerDisabled() {
    return this.viewIndex <= 0;
  }

  get viewLargerDisabled() {
    return this.viewIndex >= VIEW_SIZES.length - 1;
  }

  get recordsHidden() {
    return this.viewSize === "hidden";
  }

  get peopleClass() {
    return `people people_${this.viewSize}`;
  }

  handleViewSmaller() {
    this.setViewSize(VIEW_SIZES[Math.max(0, this.viewIndex - 1)].value);
  }

  handleViewLarger() {
    this.setViewSize(
      VIEW_SIZES[Math.min(VIEW_SIZES.length - 1, this.viewIndex + 1)].value
    );
  }

  handleShowRecords() {
    this.setViewSize("normal");
  }

  setViewSize(value) {
    this.viewSize = value;
    saveSetting(VIEW_KEY, value);
  }

  // ------------------------------------------------------- record window

  /** The person whose record window is open, or null. */
  get viewPerson() {
    if (!this.viewId) {
      return null;
    }
    const person = this.people.find((p) => p.id === this.viewId);
    if (!person) {
      return null;
    }
    return {
      ...person,
      viewerClass: `${person.cardClass.replace(" person_highlight", "")} viewer__panel`
    };
  }

  /** A click on a card opens its full record (its own buttons stop propagation). */
  handleCardOpen(event) {
    this.openViewer(event.currentTarget.dataset.id);
  }

  handleCardKey(event) {
    if (event.target !== event.currentTarget) {
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      this.openViewer(event.currentTarget.dataset.id);
    }
  }

  openViewer(id) {
    this.viewId = id;
    this.filterOpen = false;
    this._focusSelector = '[data-id="viewer-close"]';
  }

  handleViewerClose() {
    this.closeViewer(true);
  }

  /** Esc closes the window (and not anything behind it). */
  handleViewerKey(event) {
    if (event.key === "Escape") {
      event.stopPropagation();
      this.closeViewer(true);
    }
  }

  /** Closes the window; focus goes back to the card unless an action takes over. */
  closeViewer(restoreFocus) {
    const id = this.viewId;
    this.viewId = undefined;
    if (restoreFocus && id) {
      this._focusSelector = `li[data-id="${id}"]`;
    }
  }

  handleEdit(event) {
    event.stopPropagation();
    this.closeViewer(false);
    this.editPerson(event.currentTarget.dataset.id);
  }

  handleDelete(event) {
    event.stopPropagation();
    this.closeViewer(false);
    this.deletePerson(event.currentTarget.dataset.id);
  }

  handleCompare() {
    this.openCompare();
  }

  /** From a record window: open the comparison with that person already chosen. */
  handleCompareWith(event) {
    event.stopPropagation();
    this.closeViewer(false);
    this.openCompare(event.currentTarget.dataset.id);
  }

  /**
   * Family chart: shown in place of the upcoming birthdays and the cards,
   * until Done brings them back.
   */
  handleFamilyChart() {
    this.showChart = true;
    this.filterOpen = false;
    this._focusSelector = '[data-id="chart-done"]';
  }

  handleChartDone() {
    this.showChart = false;
    this._focusSelector = '[data-id="family-chart"]';
  }

  get chartPressed() {
    return this.showChart ? "true" : "false";
  }

  /**
   * What a card shows for the relation: Telugu term in the pill with the
   * English underneath ("Babai" / "Father’s younger brother"), or just the
   * English when there is no Telugu term.
   */
  relationFor(person) {
    const rel = relationOf(person, this.kinship.get(person.id));
    const telugu = rel.telugu && rel.telugu !== rel.english ? rel.telugu : "";
    return {
      category: rel.category,
      english: rel.english,
      pill: telugu || rel.english,
      detail: telugu ? rel.english : "",
      title: telugu ? `${telugu} · ${rel.english}` : rel.english
    };
  }

  openCompare(firstId) {
    AgeCompareModal.open({
      size: "small",
      label: "Compare ages",
      people: this.profiles.map((p) => ({
        ...p,
        relationLabel: this.relationFor(p).title
      })),
      firstId
    });
  }

  editPerson(id) {
    const record = this.profiles.find((p) => p.id === id);
    if (record) {
      this.openForm(record, `Edit ${record.name}`);
    }
  }

  async openForm(record, label) {
    const saved = await AgeProfileForm.open({
      size: "small",
      label,
      record,
      relationships: this.relationships,
      people: this.profiles
    });
    if (saved) {
      this.toast(`${saved.name} saved`, "success");
      await this.loadProfiles();
    }
  }

  async deletePerson(id) {
    const record = this.profiles.find((p) => p.id === id);
    if (!record) {
      return;
    }
    const confirmed = await LightningConfirm.open({
      label: "Delete person",
      message: `Remove ${record.name} from your Age Tracker? This cannot be undone.`,
      theme: "warning"
    });
    if (!confirmed) {
      return;
    }
    try {
      await deleteProfile({ recordId: id });
      this.toast(`${record.name} deleted`, "success");
      await this.loadProfiles();
    } catch (e) {
      this.toast(reduceErrors(e), "error");
    }
  }

  toast(title, variant) {
    this.dispatchEvent(new ShowToastEvent({ title, variant }));
  }
}

/**
 * Card details for someone who has passed away: the age they reached (when
 * both dates are known) and an "In memory" line instead of the countdown.
 */
function memorialParts(p, birth, today) {
  const death = parseIsoDate(p.deathDate);
  const age = birth && death ? calculateAge(birth, death) : null;
  const parts = {
    isDeceased: true,
    hasAge: Boolean(age),
    age,
    next: null,
    isSoon: false,
    needsDate: !birth || !death,
    addDateLabel: `Add dates for ${p.name}`,
    memorialTitle: death
      ? `Passed away ${weekdayOf(death)}, ${formatDate(death)}`
      : "Passed away",
    memorialDetail: death ? sinceLabel(death, today) : "Date not known",
    ageSummary: age
      ? `${p.name} passed away aged ${plural(age.years, "year")}, ${plural(age.months, "month")} and ${plural(age.days, "day")}`
      : `${p.name} has passed away`
  };
  if (age) {
    Object.assign(parts, {
      ageCaption: "Age at passing",
      yearsUnit: age.years === 1 ? "year" : "years",
      monthsLabel: plural(age.months, "month"),
      daysLabel: plural(age.days, "day"),
      livedLabel: `${formatNumber(age.totalDays)} days lived`
    });
  }
  return parts;
}

/** "12 years ago", "3 months ago", "This month". */
function sinceLabel(date, today) {
  const since = calculateAge(date, today);
  if (!since) {
    return "";
  }
  if (since.years) {
    return `${plural(since.years, "year")} ago`;
  }
  return since.months ? `${plural(since.months, "month")} ago` : "This month";
}

/** The countdown as a big value and a small unit: "108" "days", "1" "day", "🎉" "today". */
function countParts(next) {
  if (next.isToday) {
    return { countValue: "🎉", countUnit: "today" };
  }
  return {
    countValue: String(next.daysUntil),
    countUnit: next.daysUntil === 1 ? "day to go" : "days to go"
  };
}
