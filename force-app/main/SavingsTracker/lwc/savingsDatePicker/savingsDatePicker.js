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
const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const YEARS_PER_PAGE = 12;
const MIN_YEAR = 1800;
const MAX_YEAR = 2200;

/**
 * Date field styled for the dark Savings Jar, replacing <input type="date">
 * (whose browser-drawn calendar can't be styled and scrolls slowly
 * through years).
 *
 * - Click or focus the field to open the calendar; type the date as
 *   DD-MM-YYYY (the dashes are added for you).
 * - The calendar title switches between days, months and a 12-year grid,
 *   so moving to another year takes two clicks.
 * - Keyboard: ArrowDown opens / moves a week, ArrowUp moves back a week,
 *   PageUp / PageDown change month, Enter picks, Escape closes.
 *
 * Works like a native input for the parent: it has a public `value`
 * ("YYYY-MM-DD" or null) and fires `change` when the date changes, so
 * handlers reading event.target.value and event.target.dataset keep working.
 *
 * Adapted from the Media Tracker's mediaDatePicker (emerald instead of
 * violet, plus `max` so future days can't be picked).
 */
export default class SavingsDatePicker extends LightningElement {
  /** Accessible name, e.g. "Aired date". */
  @api label;
  /** Earliest pickable day in the calendar ("YYYY-MM-DD"); typing is not limited. */
  @api min;
  /** Latest pickable day in the calendar ("YYYY-MM-DD"); typing is not limited. */
  @api max;
  @api placeholder = "DD-MM-YYYY";
  /** Marks the field invalid (red border), e.g. when the form has an error for it. */
  @api invalid = false;

  isOpen = false;
  /** 'days' | 'months' | 'years' */
  view = "days";
  /** Month shown in the calendar. */
  cursorYear;
  cursorMonth; // 0-11
  /** Day highlighted for keyboard use ("YYYY-MM-DD"). */
  activeDate;
  text = "";
  typingInvalid = false;

  _value = null;

  @api
  get value() {
    return this._value;
  }
  set value(v) {
    this._value = isIsoDate(v) ? v : null;
    this.text = toDisplay(this._value);
    this.typingInvalid = false;
  }

  // -------------------------------------------------------------- getters

  get inputClass() {
    return `input dp__input${this.typingInvalid ? " dp__input_invalid" : ""}`;
  }

  get ariaInvalid() {
    return String(this.typingInvalid || this.invalid === true);
  }

  get ariaExpanded() {
    return String(this.isOpen);
  }

  get isDaysView() {
    return this.view === "days";
  }

  get isMonthsView() {
    return this.view === "months";
  }

  get isYearsView() {
    return this.view === "years";
  }

  get title() {
    if (this.view === "days") {
      return `${MONTHS[this.cursorMonth]} ${this.cursorYear}`;
    }
    if (this.view === "months") {
      return String(this.cursorYear);
    }
    const start = this.yearPageStart;
    return `${start} – ${start + YEARS_PER_PAGE - 1}`;
  }

  get titleHint() {
    return this.view === "days"
      ? "Choose month and year"
      : this.view === "months"
        ? "Choose year"
        : "";
  }

  get prevLabel() {
    return (
      { days: "Previous month", months: "Previous year" }[this.view] ||
      "Previous years"
    );
  }

  get nextLabel() {
    return (
      { days: "Next month", months: "Next year" }[this.view] || "Next years"
    );
  }

  get weekdays() {
    return WEEKDAYS.map((label) => ({ key: label, label }));
  }

  get days() {
    const year = this.cursorYear;
    const month = this.cursorMonth;
    const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay();
    const today = todayIso();
    const cells = [];
    for (let i = 0; i < 42; i++) {
      const date = new Date(Date.UTC(year, month, 1 + i - firstWeekday));
      const iso = date.toISOString().slice(0, 10);
      const outside = date.getUTCMonth() !== month;
      const disabled = this.isOutOfRange(iso);
      const classes = ["dp__day"];
      if (outside) classes.push("dp__day_outside");
      if (iso === today) classes.push("dp__day_today");
      if (iso === this._value) classes.push("dp__day_selected");
      if (iso === this.activeDate) classes.push("dp__day_active");
      cells.push({
        iso,
        label: date.getUTCDate(),
        className: classes.join(" "),
        disabled,
        pressed: String(iso === this._value),
        ariaLabel: `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`
      });
    }
    return cells;
  }

  get months() {
    const [selYear, selMonth] = this.selectedParts;
    const now = new Date();
    return MONTHS.map((name, index) => {
      const classes = ["dp__cell"];
      if (selYear === this.cursorYear && selMonth === index) {
        classes.push("dp__cell_selected");
      }
      if (now.getFullYear() === this.cursorYear && now.getMonth() === index) {
        classes.push("dp__cell_current");
      }
      const first = `${this.cursorYear}-${pad(index + 1)}-01`;
      const last = `${this.cursorYear}-${pad(index + 1)}-31`;
      return {
        key: name,
        index,
        disabled:
          (Boolean(this.max) && first > this.max) ||
          (Boolean(this.min) && last < this.min),
        label: name.slice(0, 3),
        ariaLabel: `${name} ${this.cursorYear}`,
        className: classes.join(" ")
      };
    });
  }

  get years() {
    const [selYear] = this.selectedParts;
    const thisYear = new Date().getFullYear();
    const start = this.yearPageStart;
    const result = [];
    for (let year = start; year < start + YEARS_PER_PAGE; year++) {
      const classes = ["dp__cell"];
      if (year === selYear) classes.push("dp__cell_selected");
      if (year === thisYear) classes.push("dp__cell_current");
      result.push({
        key: year,
        label: year,
        className: classes.join(" "),
        disabled:
          year < MIN_YEAR ||
          year > MAX_YEAR ||
          (Boolean(this.max) && year > Number(this.max.slice(0, 4))) ||
          (Boolean(this.min) && year < Number(this.min.slice(0, 4)))
      });
    }
    return result;
  }

  /** Today can't be picked when it's outside min / max. */
  get todayDisabled() {
    return this.isOutOfRange(todayIso());
  }

  isOutOfRange(iso) {
    return (
      (Boolean(this.min) && iso < this.min) ||
      (Boolean(this.max) && iso > this.max)
    );
  }

  get yearPageStart() {
    return (
      this.cursorYear -
      (((this.cursorYear % YEARS_PER_PAGE) + YEARS_PER_PAGE) % YEARS_PER_PAGE)
    );
  }

  get selectedParts() {
    if (!this._value) {
      return [null, null];
    }
    const [y, m] = this._value.split("-").map(Number);
    return [y, m - 1];
  }

  // ------------------------------------------------------------- opening

  open() {
    if (this.isOpen) {
      return;
    }
    const base = this._value || todayIso();
    const [y, m] = base.split("-").map(Number);
    this.cursorYear = y;
    this.cursorMonth = m - 1;
    this.activeDate = this._value;
    this.view = "days";
    this.isOpen = true;
  }

  close() {
    this.isOpen = false;
  }

  handleInputClick() {
    this.open();
  }

  handleIconClick() {
    if (this.isOpen) {
      this.close();
    } else {
      this.open();
    }
    this.template.querySelector("input")?.focus();
  }

  /** Clicks inside the calendar must not take focus away from the field. */
  handlePopoverMousedown(event) {
    event.preventDefault();
  }

  handleBlur() {
    // A half-typed or impossible date falls back to the last good value.
    if (this.typingInvalid || (this.text && toIso(this.text) === null)) {
      this.text = toDisplay(this._value);
      this.typingInvalid = false;
    }
    this.close();
  }

  // ------------------------------------------------------------- typing

  handleInput(event) {
    const digits = event.target.value.replace(/\D/g, "").slice(0, 8);
    let text = digits;
    if (digits.length > 4) {
      text = `${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4)}`;
    } else if (digits.length > 2) {
      text = `${digits.slice(0, 2)}-${digits.slice(2)}`;
    }
    this.text = text;
    event.target.value = text;

    if (!digits) {
      this.typingInvalid = false;
      this.commit(null);
      return;
    }
    if (digits.length < 8) {
      this.typingInvalid = false; // still typing
      return;
    }
    const iso = toIso(text);
    this.typingInvalid = iso === null;
    if (iso) {
      this.commit(iso, false);
      const [y, m] = iso.split("-").map(Number);
      this.cursorYear = y;
      this.cursorMonth = m - 1;
      this.activeDate = iso;
      this.view = "days";
    }
  }

  handleKeydown(event) {
    switch (event.key) {
      case "Escape":
        if (this.isOpen) {
          event.preventDefault();
          event.stopPropagation(); // don't close the modal
          this.close();
        }
        break;
      case "ArrowDown":
        event.preventDefault();
        if (!this.isOpen) {
          this.open();
        } else {
          this.moveActive(7);
        }
        break;
      case "ArrowUp":
        if (this.isOpen) {
          event.preventDefault();
          this.moveActive(-7);
        }
        break;
      case "PageDown":
      case "PageUp":
        if (this.isOpen) {
          event.preventDefault();
          this.step(event.key === "PageDown" ? 1 : -1);
        }
        break;
      case "Enter":
        if (
          this.isOpen &&
          this.view === "days" &&
          this.activeDate &&
          !this.isOutOfRange(this.activeDate)
        ) {
          event.preventDefault(); // don't submit the form
          this.pick(this.activeDate);
        }
        break;
      default:
    }
  }

  moveActive(days) {
    this.view = "days";
    const base = this.activeDate || this._value || todayIso();
    const [y, m, d] = base.split("-").map(Number);
    const next = new Date(Date.UTC(y, m - 1, d + days));
    this.activeDate = next.toISOString().slice(0, 10);
    this.cursorYear = next.getUTCFullYear();
    this.cursorMonth = next.getUTCMonth();
  }

  // ----------------------------------------------------------- calendar

  handleStep(event) {
    this.step(Number(event.currentTarget.dataset.step));
  }

  step(direction) {
    if (this.view === "days") {
      const next = new Date(
        Date.UTC(this.cursorYear, this.cursorMonth + direction, 1)
      );
      this.cursorYear = next.getUTCFullYear();
      this.cursorMonth = next.getUTCMonth();
    } else if (this.view === "months") {
      this.cursorYear += direction;
    } else {
      this.cursorYear += direction * YEARS_PER_PAGE;
    }
  }

  handleTitleClick() {
    if (this.view === "days") {
      this.view = "months";
    } else if (this.view === "months") {
      this.view = "years";
    }
  }

  handleYearPick(event) {
    this.cursorYear = Number(event.currentTarget.dataset.year);
    this.view = "months";
  }

  handleMonthPick(event) {
    this.cursorMonth = Number(event.currentTarget.dataset.month);
    this.view = "days";
  }

  handleDayPick(event) {
    this.pick(event.currentTarget.dataset.date);
  }

  handleToday() {
    this.pick(todayIso());
  }

  handleClear() {
    this.commit(null);
    this.close();
  }

  pick(iso) {
    this.commit(iso);
    this.close();
  }

  /** Stores the date and tells the parent, like a native input's change event. */
  commit(iso, updateText = true) {
    const changed = iso !== this._value;
    this._value = iso;
    if (updateText) {
      this.text = toDisplay(iso);
      this.typingInvalid = false;
    }
    if (changed) {
      this.dispatchEvent(new CustomEvent("change"));
    }
  }
}

// ------------------------------------------------------------------ helpers

function pad(n) {
  return String(n).padStart(2, "0");
}

function todayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function isIsoDate(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

/** "2023-12-22" -> "22-12-2023" */
export function toDisplay(iso) {
  if (!isIsoDate(iso)) {
    return "";
  }
  const [y, m, d] = iso.split("-");
  return `${d}-${m}-${y}`;
}

/** "22-12-2023" (or 22/12/2023, 22.12.2023) -> "2023-12-22"; null if not a real date. */
export function toIso(text) {
  const match = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(
    String(text || "").trim()
  );
  if (!match) {
    return null;
  }
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  if (year < MIN_YEAR || year > MAX_YEAR || month < 1 || month > 12) {
    return null;
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCDate() !== day || date.getUTCMonth() !== month - 1) {
    return null; // e.g. 31-02-2024
  }
  return `${year}-${pad(month)}-${pad(day)}`;
}
