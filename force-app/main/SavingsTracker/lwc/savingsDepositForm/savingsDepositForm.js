import { api } from "lwc";
import LightningModal from "lightning/modal";
import saveDeposit from "@salesforce/apex/SavingsTrackerController.saveDeposit";
import {
  COINS,
  DENOMINATIONS,
  depositTotal,
  formatMoney,
  noteCount,
  plural,
  reduceErrors,
  splitIntoNotes
} from "c/savingsTrackerUtils";

/**
 * Add / edit a deposit, note by note. Usage:
 *   const saved = await SavingsDepositForm.open({
 *     size: 'small', label, record, defaultDate, maxDate, currencyCode });
 * Resolves with the saved SavingsDepositData, or undefined if cancelled.
 *
 * Each denomination has a − / + stepper (you usually count notes one by
 * one) and a box to type a count. "Split into notes" fills the counts from
 * a round amount using the fewest notes. The total always comes from the
 * notes, so the rupees can never disagree with what is in the jar.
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

  get rows() {
    const counts = this.counts;
    return DENOMINATIONS.map((d) => ({
      ...d,
      count: this.draft[d.key],
      swatchStyle: `background:${d.colour}`,
      inputLabel: `Number of ${d.label} notes`,
      minusLabel: `One ${d.label} note less`,
      plusLabel: `One ${d.label} note more`,
      disableMinus: counts[d.key] <= 0,
      subtotal: this.money(counts[d.key] * d.value),
      rowClass: counts[d.key] > 0 ? "row row_active" : "row"
    }));
  }

  get coinsSwatchStyle() {
    return `background:${COINS.colour}`;
  }

  get coinsSubtotal() {
    return this.money(this.counts.coins);
  }

  get coinsRowClass() {
    return this.counts.coins > 0 ? "row row_active" : "row";
  }

  get total() {
    return depositTotal(this.counts);
  }

  get totalText() {
    return this.money(this.total);
  }

  get totalCaption() {
    const notes = noteCount(this.counts);
    const parts = [plural(notes, "note")];
    if (this.counts.coins > 0) {
      parts.push(`${this.money(this.counts.coins)} in coins`);
    }
    return parts.join(" + ");
  }

  get totalClass() {
    return this.total > 0 ? "total total_filled" : "total";
  }

  get disableSplit() {
    return !(Number(this.splitAmount) > 0);
  }

  get saveLabel() {
    return this.isSaving ? "Saving..." : "Save deposit";
  }

  // -------------------------------------------------------------- events

  handleChange(event) {
    const field = event.target.dataset.field;
    this.draft = { ...this.draft, [field]: event.detail.value ?? "" };
    this.error = undefined;
  }

  handleStep(event) {
    const { key, step } = event.currentTarget.dataset;
    const next = Math.max(0, this.counts[key] + Number(step));
    this.draft = { ...this.draft, [key]: next ? String(next) : "" };
    this.error = undefined;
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
      .map((input) => input.reportValidity())
      .every(Boolean);
    if (!valid) {
      return;
    }
    if (this.total <= 0) {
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
