import { api } from "lwc";
import LightningModal from "lightning/modal";
import saveGoal from "@salesforce/apex/SavingsTrackerController.saveGoal";
import {
  daysInMonth,
  formatMoney,
  monthLabel,
  parseIsoDate,
  reduceErrors
} from "c/savingsTrackerUtils";

const PRESETS = [1000, 2000, 5000, 10000, 20000];

/**
 * Set, change or remove the savings goal of one month. Usage:
 *   const saved = await SavingsGoalForm.open({
 *     size: 'small', label, monthStart, record, previousTarget, currencyCode });
 * Resolves with the saved SavingsMonthData, or undefined if cancelled.
 *
 * Styled to match the dark Age Tracker dialogs: only <lightning-modal-body>
 * is used, and the title, fields and buttons are plain HTML so the shared
 * glass theme (c/savingsTrackerStyles) applies. The goal is checked here:
 * a whole amount above zero.
 */
export default class SavingsGoalForm extends LightningModal {
  /** "YYYY-MM-01" of the month being planned. */
  @api monthStart;
  /** { id, target, remarks } of the month, if it already has a record. */
  @api record;
  /** The last goal you set, offered as "Same as before". */
  @api previousTarget;
  @api currencyCode = "INR";

  draft = { target: "", remarks: "" };
  isSaving = false;
  /** The amount error shows only after the first Save attempt. */
  submitted = false;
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

  get heading() {
    return this.hasExistingGoal ? "Change your goal" : "Set a savings goal";
  }

  /** "for December 2026" */
  get subheading() {
    const start = parseIsoDate(this.monthStart);
    return start ? `For ${monthLabel(start)}` : "";
  }

  get presets() {
    const current = Number(this.draft.target);
    const chip = (key, value, label) => {
      const on = value === current;
      return {
        key,
        value: String(value),
        label,
        pressed: on ? "true" : "false",
        buttonClass: on ? "glass glass_small glass_on" : "glass glass_small"
      };
    };
    const list = PRESETS.map((value) =>
      chip(`preset-${value}`, value, this.money(value))
    );
    if (this.previousTarget > 0 && !PRESETS.includes(this.previousTarget)) {
      list.unshift(
        chip(
          "previous",
          this.previousTarget,
          `Same as before (${this.money(this.previousTarget)})`
        )
      );
    }
    return list;
  }

  /** '' when the amount is fine, otherwise what is wrong. */
  get targetError() {
    const raw = String(this.draft.target ?? "").trim();
    if (raw === "") {
      return "Enter how much you want to save.";
    }
    if (!/^\d+$/.test(raw) || Number(raw) <= 0) {
      return "Enter a whole amount above zero.";
    }
    return "";
  }

  get showTargetError() {
    return this.submitted && !!this.targetError;
  }

  get targetInputClass() {
    return this.showTargetError
      ? "input input_money input_invalid"
      : "input input_money";
  }

  /** "That's about ₹323 a day, or ₹2,258 a week." */
  get paceHint() {
    const target = Number(this.draft.target);
    const start = parseIsoDate(this.monthStart);
    if (this.targetError || !start) {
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

  handleInput(event) {
    const field = event.target.dataset.field;
    this.draft = { ...this.draft, [field]: event.target.value ?? "" };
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

  /** Enter in any field saves. */
  handleSubmit(event) {
    event.preventDefault();
    this.submitted = true;
    if (!this.targetError) {
      this.save(Number(this.draft.target));
    }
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
