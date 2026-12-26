import { api } from "lwc";
import LightningModal from "lightning/modal";
import saveActual from "@salesforce/apex/MetalRateTrackerController.saveActual";
import {
  GOLD,
  METALS,
  METAL_INFO,
  formatInr,
  formatPercent,
  parseNumber,
  reduceErrors,
  todayInIndia
} from "c/metalRateUtils";

/**
 * Enter the actual local rate for a day. Usage:
 *   const message = await MetalRateForm.open({ size: 'small', label, rates, metal, rateDate });
 * Resolves with a message once saved, or undefined if cancelled.
 */
export default class MetalRateForm extends LightningModal {
  /** All loaded MetalRateData, to show the estimate for the chosen day. */
  @api rates = [];
  @api metal = GOLD;
  /** "YYYY-MM-DD"; today when omitted. */
  @api rateDate;

  today = todayInIndia();
  draft = {};
  submitted = false;
  isSaving = false;
  error;

  connectedCallback() {
    this.draft = {
      metal: this.metal,
      rateDate: this.rateDate || this.today
    };
    this.showSavedRate();
  }

  // ------------------------------------------------------------- display

  /** What is already known for the chosen metal and day, if anything. */
  get current() {
    return this.rates.find(
      (r) => r.metal === this.draft.metal && r.rateDate === this.draft.rateDate
    );
  }

  get hasActual() {
    return Boolean(this.current?.actualPerGram);
  }

  get value() {
    return parseNumber(this.draft.ratePerGram);
  }

  get metalOptions() {
    return METALS.map((metal) => ({
      value: metal,
      label: metal,
      selected: metal === this.draft.metal
    }));
  }

  get avatarClass() {
    return `avatar ${METAL_INFO[this.draft.metal].tone}`;
  }

  get rateLabel() {
    return METAL_INFO[this.draft.metal].rateLabel;
  }

  get ratePlaceholder() {
    return METAL_INFO[this.draft.metal].example;
  }

  get hint() {
    const { current } = this;
    if (!current?.spotPerGram) {
      return "No global price saved for this day";
    }
    const spot = `Global price ${formatInr(current.spotPerGram)}`;
    if (this.value > 0) {
      const percent = (this.value / current.spotPerGram - 1) * 100;
      return `${spot} · local difference ${formatPercent(percent)}`;
    }
    return current.isEstimated
      ? `${spot} · estimated ${formatInr(current.ratePerGram)}`
      : spot;
  }

  get problem() {
    if (!this.draft.rateDate) {
      return "Enter the date of the rate.";
    }
    if (this.draft.rateDate > this.today) {
      return "The date cannot be in the future.";
    }
    return this.value > 0 ? "" : "Enter the rate as a number, e.g. 12,726.";
  }

  get showProblem() {
    return this.submitted && Boolean(this.problem);
  }

  get saveLabel() {
    return this.isSaving ? "Saving..." : "Save rate";
  }

  // -------------------------------------------------------------- events

  handleInput(event) {
    const { field } = event.target.dataset;
    this.draft = { ...this.draft, [field]: event.target.value };
  }

  /** Another metal or day: show what is saved there, not the old number. */
  handleDay(event) {
    this.handleInput(event);
    this.showSavedRate();
  }

  showSavedRate() {
    const saved = this.current?.actualPerGram;
    this.draft = { ...this.draft, ratePerGram: saved ? String(saved) : "" };
  }

  handleCancel() {
    this.close();
  }

  handleSubmit(event) {
    event.preventDefault();
    this.submitted = true;
    if (!this.problem) {
      this.save(this.value, "Actual rate saved");
    }
  }

  handleRemove() {
    this.save(null, "Actual rate removed");
  }

  async save(ratePerGram, message) {
    if (this.isSaving) {
      return;
    }
    this.isSaving = true;
    // Block X / Escape during the server call so its result is always seen.
    this.disableClose = true;
    this.error = undefined;
    try {
      const { metal, rateDate } = this.draft;
      await saveActual({ metal, rateDate, ratePerGram });
      this.disableClose = false;
      this.close(message);
    } catch (e) {
      this.error = reduceErrors(e);
      this.disableClose = false;
      this.isSaving = false;
    }
  }
}
