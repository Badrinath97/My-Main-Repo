import { api } from "lwc";
import LightningModal from "lightning/modal";
import saveGoal from "@salesforce/apex/SavingsTrackerController.saveGoal";
import {
  daysInMonth,
  formatMoney,
  parseIsoDate,
  reduceErrors
} from "c/savingsTrackerUtils";

const PRESETS = [1000, 2000, 5000, 10000, 20000];

/**
 * Set, change or remove the savings goal of one month. Usage:
 *   const saved = await SavingsGoalForm.open({
 *     size: 'small', label, monthStart, record, previousTarget, currencyCode });
 * Resolves with the saved SavingsMonthData, or undefined if cancelled.
 */
export default class SavingsGoalForm extends LightningModal {
  /** "YYYY-MM-01" of the month being planned. */
  @api monthStart;
  /** { id, target, remarks } of the month, if it already has a record. */
  @api record;
  /** The last goal you set, offered as "Same as last time". */
  @api previousTarget;
  @api currencyCode = "INR";

  draft = { target: "", remarks: "" };
  isSaving = false;
  error;

  connectedCallback() {
    const r = this.record || {};
    this.draft = {
      target: r.target > 0 ? String(r.target) : "",
      remarks: r.remarks || ""
    };
  }

  money(value) {
    return formatMoney(value, this.currencyCode);
  }

  get presets() {
    const current = Number(this.draft.target);
    const list = PRESETS.map((value) => ({
      key: `preset-${value}`,
      value: String(value),
      label: this.money(value),
      variant: value === current ? "brand" : "neutral"
    }));
    if (this.previousTarget > 0 && !PRESETS.includes(this.previousTarget)) {
      list.unshift({
        key: "previous",
        value: String(this.previousTarget),
        label: `Same as before (${this.money(this.previousTarget)})`,
        variant: this.previousTarget === current ? "brand" : "neutral"
      });
    }
    return list;
  }

  /** "That's about ₹323 a day, ₹2,258 a week." */
  get paceHint() {
    const target = Number(this.draft.target);
    const start = parseIsoDate(this.monthStart);
    if (!(target > 0) || !start) {
      return "";
    }
    const days = daysInMonth(start.year, start.month);
    return `That's about ${this.money(Math.ceil(target / days))} a day, or ${this.money(Math.ceil((target / days) * 7))} a week.`;
  }

  get hasExistingGoal() {
    return this.record?.target > 0;
  }

  get saveLabel() {
    return this.isSaving ? "Saving..." : "Save goal";
  }

  handleChange(event) {
    const field = event.target.dataset.field;
    this.draft = { ...this.draft, [field]: event.detail.value ?? "" };
    this.error = undefined;
  }

  handlePreset(event) {
    this.draft = { ...this.draft, target: event.currentTarget.dataset.value };
    this.error = undefined;
  }

  handleCancel() {
    this.close();
  }

  handleRemove() {
    this.save(null);
  }

  handleSave() {
    const input = this.template.querySelector('[data-field="target"]');
    if (input && !input.reportValidity()) {
      return;
    }
    this.save(Number(this.draft.target));
  }

  async save(target) {
    this.isSaving = true;
    this.error = undefined;
    try {
      const saved = await saveGoal({
        goal: {
          id: this.record?.id || null,
          monthStart: this.monthStart,
          target,
          remarks: this.draft.remarks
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
