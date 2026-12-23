import { api } from "lwc";
import LightningModal from "lightning/modal";
import saveDeposit from "@salesforce/apex/SavingsTrackerController.saveDeposit";
import {
  COINS,
  DENOMINATIONS,
  depositTotal,
  formatDate,
  formatMoney,
  noteCount,
  parseIsoDate,
  plural,
  reduceErrors,
  splitIntoNotes,
  toIsoDate
} from "c/savingsTrackerUtils";

/**
 * Add / edit a deposit, note by note. Usage:
 *   const saved = await SavingsDepositForm.open({
 *     size: 'small', label, record, defaultDate, maxDate, currencyCode });
 * Resolves with the saved SavingsDepositData, or undefined if cancelled.
 *
 * The notes are a grid of banknote tiles: tap a note to add one, use − / +
 * or type the count. The live total stays pinned to the bottom of the
 * dialog, and the Save button names the amount, so you always know what
 * you are about to save. "Split an amount into notes" is a tucked-away
 * shortcut for round amounts. The total always comes from the notes, so
 * the rupees can never disagree with what is in the jar.
 *
 * Styled to match the dark Age Tracker dialogs: only <lightning-modal-body>
 * is used, and the title, fields and buttons are plain HTML so the shared
 * glass theme (c/savingsTrackerStyles) applies. Plain inputs mean the
 * checks are done here: the date is required and not in the future, and
 * note counts must be whole numbers.
 */
export default class SavingsDepositForm extends LightningModal {
  /** SavingsDepositData to edit; omit to create. */
  @api record;
  /** "YYYY-MM-DD" preselected for a new deposit. */
  @api defaultDate;
  /** "YYYY-MM-DD": today; a deposit cannot be in the future. */
  @api maxDate;
  @api currencyCode = "INR";

  draft = {};
  splitAmount = "";
  showSplit = false;
  isSaving = false;
  /** Field errors show only after the first Save attempt. */
  submitted = false;
  error;

  connectedCallback() {
    const r = this.record || {};
    const draft = {
      id: r.id || null,
      savedOn: r.savedOn || this.defaultDate || this.maxDate || "",
      remarks: r.remarks || "",
      coins: r.coins ? String(r.coins) : ""
    };
    for (const d of DENOMINATIONS) {
      draft[d.key] = r[d.key] ? String(r[d.key]) : "";
    }
    this.draft = draft;
  }

  /** The draft's counts as whole numbers (blank = 0). */
  get counts() {
    const result = {};
    for (const key of [...DENOMINATIONS.map((d) => d.key), COINS.key]) {
      const n = Number(this.draft[key]);
      result[key] = Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
    }
    return result;
  }

  money(value) {
    return formatMoney(value, this.currencyCode);
  }

  get heading() {
    return this.label || (this.record ? "Edit deposit" : "Add savings");
  }

  get subheading() {
    return this.record
      ? "Change the date, the notes or the remark."
      : "Count the notes you are putting aside.";
  }

  // ---------------------------------------------------------- validation

  /** '' when the date is fine, otherwise what is wrong. */
  get dateError() {
    const date = parseIsoDate(this.draft.savedOn);
    if (!date) {
      return "Choose the date you saved this money.";
    }
    if (this.maxDate && this.draft.savedOn > this.maxDate) {
      return "The date cannot be in the future.";
    }
    return "";
  }

  get showDateError() {
    return this.submitted && !!this.dateError;
  }

  get dateInputClass() {
    return this.showDateError ? "input input_invalid" : "input";
  }

  /** Keys whose typed value is not a whole number of 0 or more. */
  get invalidKeys() {
    return [...DENOMINATIONS.map((d) => d.key), COINS.key].filter((key) => {
      const raw = String(this.draft[key] ?? "").trim();
      return raw !== "" && !/^\d+$/.test(raw);
    });
  }

  // ---------------------------------------------------------------- date

  /** "Today" / "Yesterday" shortcuts, each marked when it is the chosen date. */
  get dateShortcuts() {
    const today = parseIsoDate(this.maxDate);
    if (!today) {
      return [];
    }
    const yesterday = new Date(
      Date.UTC(today.year, today.month - 1, today.day - 1)
    );
    const options = [
      { label: "Today", value: toIsoDate(today) },
      {
        label: "Yesterday",
        value: toIsoDate({
          year: yesterday.getUTCFullYear(),
          month: yesterday.getUTCMonth() + 1,
          day: yesterday.getUTCDate()
        })
      }
    ];
    return options.map((o) => {
      const on = o.value === this.draft.savedOn;
      return {
        ...o,
        key: o.label,
        pressed: on ? "true" : "false",
        buttonClass: on ? "glass glass_small glass_on" : "glass glass_small"
      };
    });
  }

  // --------------------------------------------------------------- notes

  get tiles() {
    const counts = this.counts;
    const invalid = new Set(this.invalidKeys);
    return DENOMINATIONS.map((d) => {
      const count = counts[d.key];
      const bad = invalid.has(d.key);
      return {
        ...d,
        count: this.draft[d.key],
        noteStyle: `background:${d.colour}`,
        addLabel: `Add one ${d.label} note`,
        inputLabel: `Number of ${d.label} notes`,
        minusLabel: `One ${d.label} note less`,
        plusLabel: `One ${d.label} note more`,
        disableMinus: count <= 0,
        hasCount: count > 0,
        badge: `× ${count}`,
        subtotal: this.money(count * d.value),
        inputClass: bad
          ? "input input_center stepper__input input_invalid"
          : "input input_center stepper__input",
        tileClass: count > 0 ? "tile tile_active" : "tile"
      };
    });
  }

  get coinStyle() {
    return `background:${COINS.colour}`;
  }

  get hasCoins() {
    return this.counts.coins > 0;
  }

  get coinsSubtotal() {
    return this.money(this.counts.coins);
  }

  get coinsInputClass() {
    return this.invalidKeys.includes(COINS.key)
      ? "input coins__input input_invalid"
      : "input coins__input";
  }

  get coinsTileClass() {
    return this.hasCoins ? "tile tile_coins tile_active" : "tile tile_coins";
  }

  // --------------------------------------------------------------- total

  get total() {
    return depositTotal(this.counts);
  }

  get hasTotal() {
    return this.total > 0;
  }

  get totalText() {
    return this.money(this.total);
  }

  /** "6 notes + ₹25 in coins", or a nudge while nothing is chosen. */
  get totalCaption() {
    if (!this.hasTotal) {
      return "Tap a note to add it";
    }
    const parts = [plural(noteCount(this.counts), "note")];
    if (this.counts.coins > 0) {
      parts.push(`${this.money(this.counts.coins)} in coins`);
    }
    return parts.join(" + ");
  }

  /** When editing: what the deposit was before, if the total changed. */
  get previousTotalText() {
    if (!this.record) {
      return "";
    }
    const before = this.record.amount ?? depositTotal(this.record);
    return before !== this.total ? `was ${this.money(before)}` : "";
  }

  get dateCaption() {
    const date = parseIsoDate(this.draft.savedOn);
    return date ? `on ${formatDate(date)}` : "";
  }

  get totalClass() {
    return this.hasTotal ? "total total_filled" : "total";
  }

  // ---------------------------------------------------------- split box

  get splitToggleLabel() {
    return this.showSplit ? "Hide" : "Split a round amount into notes";
  }

  get splitExpanded() {
    return this.showSplit ? "true" : "false";
  }

  get disableSplit() {
    return !(Number(this.splitAmount) > 0);
  }

  // -------------------------------------------------------------- footer

  get saveLabel() {
    if (this.isSaving) {
      return "Saving...";
    }
    return this.hasTotal ? `Save ${this.totalText}` : "Save deposit";
  }

  get disableSave() {
    return this.isSaving || !this.hasTotal;
  }

  // -------------------------------------------------------------- events

  handleInput(event) {
    const field = event.target.dataset.field;
    this.draft = { ...this.draft, [field]: event.target.value ?? "" };
    this.error = undefined;
  }

  handleDateShortcut(event) {
    this.draft = { ...this.draft, savedOn: event.currentTarget.dataset.value };
    this.error = undefined;
  }

  /** − / + buttons, and tapping a note (which adds one). */
  handleStep(event) {
    const { key, step } = event.currentTarget.dataset;
    const next = Math.max(0, this.counts[key] + Number(step));
    this.draft = { ...this.draft, [key]: next ? String(next) : "" };
    this.error = undefined;
  }

  handleToggleSplit() {
    this.showSplit = !this.showSplit;
  }

  handleSplitAmount(event) {
    this.splitAmount = event.target.value ?? "";
  }

  handleSplit() {
    const split = splitIntoNotes(this.splitAmount);
    const draft = { ...this.draft };
    for (const [key, value] of Object.entries(split)) {
      draft[key] = value ? String(value) : "";
    }
    this.draft = draft;
    this.splitAmount = "";
    this.showSplit = false;
    this.error = undefined;
  }

  handleClearNotes() {
    const draft = { ...this.draft, coins: "" };
    for (const d of DENOMINATIONS) {
      draft[d.key] = "";
    }
    this.draft = draft;
  }

  handleCancel() {
    this.close();
  }

  /** Enter in any field saves, like the Age Tracker form. */
  handleSubmit(event) {
    event.preventDefault();
    this.handleSave();
  }

  async handleSave() {
    this.submitted = true;
    if (this.dateError) {
      return;
    }
    if (this.invalidKeys.length) {
      this.error = "Note counts and coins must be whole numbers, 0 or more.";
      return;
    }
    if (!this.hasTotal) {
      this.error = "Add at least one note or some coins.";
      return;
    }
    this.isSaving = true;
    this.error = undefined;
    try {
      const saved = await saveDeposit({
        deposit: {
          id: this.draft.id,
          savedOn: this.draft.savedOn,
          remarks: this.draft.remarks,
          ...this.counts
        }
      });
      this.close(saved);
    } catch (e) {
      this.error = reduceErrors(e);
    } finally {
      this.isSaving = false;
    }
  }
}
