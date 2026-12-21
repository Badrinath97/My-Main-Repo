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
    return options.map((o) => ({
      ...o,
      key: o.label,
      variant: o.value === this.draft.savedOn ? "brand" : "neutral"
    }));
  }

  // --------------------------------------------------------------- notes

  get tiles() {
    const counts = this.counts;
    return DENOMINATIONS.map((d) => {
      const count = counts[d.key];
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

  handleChange(event) {
    const field = event.target.dataset.field;
    this.draft = { ...this.draft, [field]: event.detail.value ?? "" };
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
    this.splitAmount = event.detail.value ?? "";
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

  async handleSave() {
    const valid = [...this.template.querySelectorAll("[data-field]")]
      .filter((input) => typeof input.reportValidity === "function")
      // Every input reports (so all errors show at once); only an explicit
      // false counts as invalid.
      .map((input) => input.reportValidity())
      .every((ok) => ok !== false);
    if (!valid) {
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
