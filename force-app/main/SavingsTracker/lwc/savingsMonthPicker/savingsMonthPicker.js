import { LightningElement, api } from "lwc";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December"
];
const YEARS_PER_PAGE = 12;
const MIN_YEAR = 1900;

/**
 * Month-and-year switcher for the Savings Jar's month bar.
 *
 * The month on screen is a button: it opens a popover with the twelve months
 * of a year (no days - a month is the unit the jar is planned in). The year
 * title switches to a 12-year grid, so any month is at most three clicks away.
 * Months with money put aside or taken out carry a dot.
 *
 * - `value` / `max`: "YYYY-MM"; months after `max` can't be picked.
 * - `marked`: "YYYY-MM" keys that get a dot.
 * - `caption`: small line under the month ("This month", "Looking back").
 * - `legend`: text of the dot key in the footer (default "Has savings").
 *   Blank hides the key - for pages that mark no months (Expense Tracker).
 * - Fires `change` with detail { year, month } (month 1-12).
 *
 * Keyboard: Enter / Space / ArrowDown open it, Tab moves through the grid,
 * Escape closes it and returns focus to the button.
 */
export default class SavingsMonthPicker extends LightningElement {
  @api value;
  @api max;
  @api caption;
  @api marked = [];
  /** Dot key text in the footer and screen-reader suffix; "" hides the key. */
  @api legend = "Has savings";

  isOpen = false;
  /** 'months' | 'years' */
  view = "months";
  cursorYear;
  focusOnRender = false;
  /** Set by a mouse press inside the picker, read by the window listener. */
  pressInside = false;

  // ------------------------------------------------------------- getters

  get parts() {
    return toParts(this.value) || toParts(currentKey());
  }

  get maxParts() {
    return toParts(this.max);
  }

  get label() {
    const { year, month } = this.parts;
    return `${MONTHS[month - 1]} ${year}`;
  }

  get ariaExpanded() {
    return String(this.isOpen);
  }

  get triggerLabel() {
    return `${this.label}. Choose another month`;
  }

  get isMonthsView() {
    return this.view === "months";
  }

  get isYearsView() {
    return this.view === "years";
  }

  get title() {
    if (this.view === "months") {
      return String(this.cursorYear);
    }
    const start = this.yearPageStart;
    return `${start} – ${start + YEARS_PER_PAGE - 1}`;
  }

  get titleHint() {
    return this.view === "months" ? "Choose a year" : "";
  }

  get prevLabel() {
    return this.view === "months" ? "Previous year" : "Earlier years";
  }

  get nextLabel() {
    return this.view === "months" ? "Next year" : "Later years";
  }

  get prevDisabled() {
    return this.view === "months"
      ? this.cursorYear <= MIN_YEAR
      : this.yearPageStart <= MIN_YEAR;
  }

  get nextDisabled() {
    const maxYear = this.maxParts?.year;
    if (!maxYear) {
      return false;
    }
    return this.view === "months"
      ? this.cursorYear >= maxYear
      : this.yearPageStart + YEARS_PER_PAGE > maxYear;
  }

  get markedSet() {
    return new Set(Array.isArray(this.marked) ? this.marked : []);
  }

  get months() {
    const { year: selYear, month: selMonth } = this.parts;
    const now = toParts(currentKey());
    const marked = this.markedSet;
    const max = this.maxParts;
    return MONTHS.map((name, i) => {
      const month = i + 1;
      const key = toKey(this.cursorYear, month);
      const selected = selYear === this.cursorYear && selMonth === month;
      const hasSavings = marked.has(key);
      const classes = ["mp__cell"];
      if (selected) classes.push("mp__cell_selected");
      if (now.year === this.cursorYear && now.month === month) {
        classes.push("mp__cell_current");
      }
      return {
        key,
        month,
        label: name.slice(0, 3),
        hasSavings,
        className: classes.join(" "),
        pressed: String(selected),
        disabled:
          !!max && this.cursorYear * 12 + month > max.year * 12 + max.month,
        ariaLabel: `${name} ${this.cursorYear}${this.markSuffix(hasSavings)}`
      };
    });
  }

  get years() {
    const { year: selYear } = this.parts;
    const thisYear = new Date().getFullYear();
    const maxYear = this.maxParts?.year;
    const markedYears = new Set([...this.markedSet].map((k) => k.slice(0, 4)));
    const start = this.yearPageStart;
    const result = [];
    for (let year = start; year < start + YEARS_PER_PAGE; year++) {
      const classes = ["mp__cell"];
      if (year === selYear) classes.push("mp__cell_selected");
      if (year === thisYear) classes.push("mp__cell_current");
      const hasSavings = markedYears.has(String(year));
      result.push({
        key: String(year),
        year,
        hasSavings,
        className: classes.join(" "),
        pressed: String(year === selYear),
        disabled: year < MIN_YEAR || (!!maxYear && year > maxYear),
        ariaLabel: `${year}${this.markSuffix(hasSavings)}`
      });
    }
    return result;
  }

  /** ", has savings" for marked cells (from legend), read out after the name. */
  markSuffix(marked) {
    return marked && this.legend ? `, ${this.legend.toLowerCase()}` : "";
  }

  get yearPageStart() {
    return this.cursorYear - (this.cursorYear % YEARS_PER_PAGE);
  }

  // ------------------------------------------------------------- opening

  open() {
    this.cursorYear = this.parts.year;
    this.view = "months";
    this.isOpen = true;
    this.focusOnRender = true;
    window.addEventListener("mousedown", this.handleWindowMousedown);
  }

  close(returnFocus = false) {
    this.isOpen = false;
    window.removeEventListener("mousedown", this.handleWindowMousedown);
    if (returnFocus) {
      this.template.querySelector(".mp__trigger")?.focus();
    }
  }

  disconnectedCallback() {
    window.removeEventListener("mousedown", this.handleWindowMousedown);
  }

  /**
   * Outside clicks close the picker. A press inside the picker flags itself
   * first (the picker's own mousedown runs before the window's), so this
   * works whatever the page's shadow DOM does to event targets.
   */
  handleWindowMousedown = () => {
    if (this.pressInside) {
      this.pressInside = false;
      return;
    }
    if (this.isOpen) {
      this.close();
    }
  };

  handleMousedown() {
    this.pressInside = true;
  }

  renderedCallback() {
    if (this.focusOnRender && this.isOpen) {
      this.focusOnRender = false;
      const pop = this.template.querySelector(".mp__pop");
      (
        pop?.querySelector(".mp__cell_selected:not(:disabled)") ||
        pop?.querySelector(".mp__cell:not(:disabled)")
      )?.focus();
    }
  }

  handleTriggerClick() {
    if (this.isOpen) {
      this.close();
    } else {
      this.open();
    }
  }

  handleTriggerKeydown(event) {
    if (event.key === "ArrowDown" && !this.isOpen) {
      event.preventDefault();
      this.open();
    }
  }

  handleKeydown(event) {
    if (event.key === "Escape" && this.isOpen) {
      event.preventDefault();
      event.stopPropagation();
      this.close(true);
    }
  }

  /**
   * Closes when the keyboard takes focus to something else on the page (Tab
   * out). Focus going nowhere (relatedTarget null) is ignored: it happens
   * when the grid redraws and removes the focused button, e.g. on a year
   * change. Clicks outside are handled by handleWindowMousedown.
   */
  handleFocusOut(event) {
    const next = event.relatedTarget;
    if (!this.isOpen || !next) {
      return;
    }
    const inside =
      next === this.template.host ||
      [...this.template.querySelectorAll("button")].includes(next);
    if (!inside) {
      this.close();
    }
  }

  /** Mouse presses in the popover keep focus where it is (no blur, no redraw jump). */
  handlePopoverMousedown(event) {
    event.preventDefault();
  }

  // ---------------------------------------------------------------- grid

  handleStep(event) {
    const direction = Number(event.currentTarget.dataset.step);
    this.cursorYear +=
      this.view === "months" ? direction : direction * YEARS_PER_PAGE;
    this.focusOnRender = true; // the redraw removes the focused button
  }

  handleTitleClick() {
    if (this.view === "months") {
      this.view = "years";
      this.focusOnRender = true;
    }
  }

  handleYearPick(event) {
    this.cursorYear = Number(event.currentTarget.dataset.year);
    this.view = "months";
    this.focusOnRender = true;
  }

  handleMonthPick(event) {
    this.pick(this.cursorYear, Number(event.currentTarget.dataset.month));
  }

  handleThisMonth() {
    const { year, month } = toParts(currentKey());
    this.pick(year, month);
  }

  get thisMonthDisabled() {
    const max = this.maxParts;
    const now = toParts(currentKey());
    return !!max && now.year * 12 + now.month > max.year * 12 + max.month;
  }

  pick(year, month) {
    this.close(true);
    const { year: y, month: m } = this.parts;
    if (year !== y || month !== m) {
      this.dispatchEvent(
        new CustomEvent("change", { detail: { year, month } })
      );
    }
  }
}

// ------------------------------------------------------------------ helpers

function toKey(year, month) {
  return `${year}-${String(month).padStart(2, "0")}`;
}

function currentKey() {
  const now = new Date();
  return toKey(now.getFullYear(), now.getMonth() + 1);
}

/** "2026-12" -> { year: 2026, month: 12 }; null if it isn't one. */
function toParts(key) {
  const match = /^(\d{4})-(\d{2})$/.exec(String(key || ""));
  if (!match) {
    return null;
  }
  const month = Number(match[2]);
  return month >= 1 && month <= 12 ? { year: Number(match[1]), month } : null;
}
