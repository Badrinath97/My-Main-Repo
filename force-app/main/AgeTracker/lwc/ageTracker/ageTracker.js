import { LightningElement, api, wire } from "lwc";
import { ShowToastEvent } from "lightning/platformShowToastEvent";
import LightningConfirm from "lightning/confirm";
import getProfiles from "@salesforce/apex/AgeTrackerController.getProfiles";
import getRelationships from "@salesforce/apex/AgeTrackerController.getRelationships";
import deleteProfile from "@salesforce/apex/AgeTrackerController.deleteProfile";
import AgeProfileForm from "c/ageProfileForm";
import {
  calculateAge,
  countdownLabel,
  formatDate,
  formatNumber,
  msUntilMidnight,
  nextBirthday,
  ordinal,
  parseIsoDate,
  plural,
  reduceErrors,
  todayParts,
  weekdayOf
} from "c/ageTrackerUtils";

const SORTS = [
  { label: "Next birthday", value: "birthday" },
  { label: "Name", value: "name" },
  { label: "Oldest first", value: "oldest" },
  { label: "Youngest first", value: "youngest" }
];

// Avatar colours, picked from the name so a person keeps their colour.
const PALETTE = [
  "#db2777",
  "#7c3aed",
  "#2563eb",
  "#0891b2",
  "#059669",
  "#d97706",
  "#dc2626",
  "#4f46e5"
];

/**
 * Age Tracker: one card per person with their exact age in years, months
 * and days, how many days they have lived and a countdown to their next
 * birthday.
 *
 * The age is calculated in the browser from the stored date of birth
 * (see ageTrackerUtils.calculateAge). `today` is component state, refreshed
 * by a timer at local midnight and whenever the tab becomes visible again
 * (browsers pause timers in background tabs and sleeping laptops), so a page
 * left open rolls every card over to the new day by itself.
 */
export default class AgeTracker extends LightningElement {
  @api cardTitle = "Age Tracker";
  /** 'birthday' | 'name' | 'oldest' | 'youngest' */
  @api defaultSort = "birthday";
  @api hideAddButton = false;

  profiles = [];
  relationships = [];
  today = todayParts();
  searchTerm = "";
  relationFilter = "";
  sortBy = "birthday";
  isLoading = false;
  error;

  _midnightTimer;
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
    this.sortBy = SORTS.some((s) => s.value === this.defaultSort)
      ? this.defaultSort
      : "birthday";
    this.loadProfiles();
    this.scheduleMidnight();
    document.addEventListener("visibilitychange", this._onVisibilityChange);
  }

  disconnectedCallback() {
    clearTimeout(this._midnightTimer);
    document.removeEventListener("visibilitychange", this._onVisibilityChange);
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
    return this.profiles
      .map((p) => {
        const birth = parseIsoDate(p.birthDate);
        const age = birth ? calculateAge(birth, today) : null;
        if (!age) {
          return null;
        }
        const next = nextBirthday(birth, today);
        const initials = (p.name || "?")
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((w) => w[0].toUpperCase())
          .join("");
        return {
          ...p,
          birth,
          age,
          next,
          initials,
          avatarStyle: `background:${colourFor(p.name)}`,
          bornLabel: `${weekdayOf(birth)}, ${formatDate(birth)}`,
          totalDaysLabel: `${formatNumber(age.totalDays)} days`,
          totalMonthsLabel: `${formatNumber(age.totalMonths)} months`,
          ageSummary: `${plural(age.years, "year")}, ${plural(age.months, "month")}, ${plural(age.days, "day")}`,
          nextLabel: next.isToday
            ? `Turns ${next.turning} today`
            : `Turns ${next.turning} on ${formatDate(next.date)}`,
          countdown: countdownLabel(next.daysUntil),
          cardClass: next.isToday ? "person person_birthday" : "person",
          countdownClass:
            next.daysUntil <= 7 ? "countdown countdown_soon" : "countdown",
          editLabel: `Edit ${p.name}`,
          deleteLabel: `Delete ${p.name}`
        };
      })
      .filter(Boolean);
  }

  get visiblePeople() {
    const term = this.searchTerm.trim().toLowerCase();
    const list = this.people.filter(
      (p) =>
        (!this.relationFilter || p.relationship === this.relationFilter) &&
        (!term ||
          (p.name || "").toLowerCase().includes(term) ||
          (p.relationship || "").toLowerCase().includes(term))
    );
    const byName = (a, b) => (a.name || "").localeCompare(b.name || "");
    const comparators = {
      name: byName,
      birthday: (a, b) => a.next.daysUntil - b.next.daysUntil || byName(a, b),
      oldest: (a, b) => b.age.totalDays - a.age.totalDays || byName(a, b),
      youngest: (a, b) => a.age.totalDays - b.age.totalDays || byName(a, b)
    };
    return list.sort(comparators[this.sortBy] || byName);
  }

  /** People celebrating today, for the banner. */
  get birthdaysToday() {
    return this.people
      .filter((p) => p.next.isToday)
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

  get hasPeople() {
    return this.people.length > 0;
  }

  get showEmptyState() {
    return !this.isLoading && !this.error;
  }

  get hasVisiblePeople() {
    return this.visiblePeople.length > 0;
  }

  get showAddButton() {
    return !this.hideAddButton;
  }

  get sortOptions() {
    return SORTS;
  }

  /** Only relations that are in use, plus "All". */
  get relationFilterOptions() {
    const used = new Set(this.profiles.map((p) => p.relationship));
    return [
      { label: "All relations", value: "" },
      ...this.relationships.filter((r) => used.has(r.value))
    ];
  }

  // -------------------------------------------------------------- events

  handleSearch(event) {
    this.searchTerm = event.detail.value || "";
  }

  handleRelationFilter(event) {
    this.relationFilter = event.detail.value;
  }

  handleSort(event) {
    this.sortBy = event.detail.value;
  }

  handleAdd() {
    this.openForm(undefined, "Add a person");
  }

  handleEdit(event) {
    const record = this.profiles.find(
      (p) => p.id === event.currentTarget.dataset.id
    );
    if (record) {
      this.openForm(record, `Edit ${record.name}`);
    }
  }

  async openForm(record, label) {
    const saved = await AgeProfileForm.open({
      size: "small",
      label,
      record,
      relationships: this.relationships
    });
    if (saved) {
      this.toast(`${saved.name} saved`, "success");
      await this.loadProfiles();
    }
  }

  async handleDelete(event) {
    const { id } = event.currentTarget.dataset;
    const record = this.profiles.find((p) => p.id === id);
    if (!record) {
      return;
    }
    const confirmed = await LightningConfirm.open({
      label: "Delete person",
      message: `Remove ${record.name} from your Age Tracker?`,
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

function colourFor(name = "") {
  let hash = 0;
  for (const ch of name) {
    hash = (hash * 31 + ch.charCodeAt(0)) % 2147483647;
  }
  return PALETTE[hash % PALETTE.length];
}
