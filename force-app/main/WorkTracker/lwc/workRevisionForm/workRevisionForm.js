import { api } from "lwc";
import LightningModal from "lightning/modal";
import saveRevision from "@salesforce/apex/WorkTrackerController.saveRevision";
import {
  compareDates,
  formatChange,
  formatInr,
  formatLpa,
  formatPercent,
  parseIsoDate,
  parseNumber,
  percentChange,
  reduceErrors,
  revisionProblem,
  roundTo2,
  stateBefore,
  toIsoDate,
  todayParts
} from "c/workTrackerUtils";

/**
 * Add or edit an appraisal or promotion. Usage:
 *   const saved = await WorkRevisionForm.open({ size: 'small', label, experience, record });
 * Resolves with the saved WorkRevisionData, or undefined if cancelled.
 *
 * Hike % and revised CTC fill each other in, against the CTC just before the
 * effective date. Only the CTC is saved; the percentage is always worked out.
 */
export default class WorkRevisionForm extends LightningModal {
  /** The WorkExperienceData it belongs to, with its revisions. */
  @api experience;
  /** WorkRevisionData to edit; omit to add one. */
  @api record;

  draft = {};
  submitted = false;
  isSaving = false;
  error;
  today = todayParts();
  _focused = false;

  connectedCallback() {
    const r = this.record || {};
    this.draft = {
      id: r.id || null,
      effectiveDate: r.effectiveDate || "",
      designation: r.designation || "",
      hike: "",
      annualCtc: r.annualCtc ? String(r.annualCtc) : "",
      monthlyTakeHome: r.monthlyTakeHome ? String(r.monthlyTakeHome) : "",
      notes: r.notes || ""
    };
    this.draft = { ...this.draft, hike: this.hikeFromCtc() };
  }

  renderedCallback() {
    if (!this._focused) {
      const first = this.template.querySelector('[data-field="effectiveDate"]');
      if (first) {
        first.focus();
        this._focused = true;
      }
    }
  }

  // ------------------------------------------------------------- parsed

  get date() {
    return parseIsoDate(this.draft.effectiveDate);
  }

  get ctc() {
    return parseNumber(this.draft.annualCtc);
  }

  get takeHome() {
    return parseNumber(this.draft.monthlyTakeHome);
  }

  /** Designation and salary just before this appraisal. */
  get before() {
    return stateBefore(this.experience, this.date, this.draft.id);
  }

  hikeFromCtc() {
    const percent = percentChange(this.before.ctc, this.ctc);
    return percent === null ? "" : String(roundTo2(percent));
  }

  // ------------------------------------------------------------ display

  get subheading() {
    const { designation, ctc } = this.before;
    return [this.experience.company, designation, ctc ? formatInr(ctc) : ""]
      .filter(Boolean)
      .join(" · ");
  }

  get maxDate() {
    const left = parseIsoDate(this.experience.relievingDate);
    return toIsoDate(
      left && compareDates(left, this.today) < 0 ? left : this.today
    );
  }

  get hikeDisabled() {
    return !this.before.ctc;
  }

  get hikeHint() {
    return this.before.ctc
      ? `On ${formatInr(this.before.ctc)}`
      : "Needs an earlier CTC";
  }

  get ctcHint() {
    return this.ctc > 0
      ? `${formatInr(this.ctc)} · ${formatLpa(this.ctc)}`
      : "";
  }

  get takeHomeHint() {
    const from = this.before.takeHome;
    const to = this.takeHome;
    if (from && to > 0 && to !== from) {
      return `${formatChange(to - from)} a month (${formatPercent(percentChange(from, to))})`;
    }
    return from ? `Currently ${formatInr(from)} a month` : "";
  }

  /** Old CTC -> new CTC with the hike amount and percentage. */
  get preview() {
    const from = this.before.ctc;
    const to = this.ctc;
    if (!from || !(to > 0) || from === to) {
      return null;
    }
    return {
      className: `preview ${to > from ? "tone_up" : "tone_down"}`,
      from: formatInr(from),
      to: formatInr(to),
      hike: `${formatChange(to - from)} (${formatPercent(percentChange(from, to))})`
    };
  }

  get problem() {
    if (Number.isNaN(parseNumber(this.draft.hike))) {
      return "Enter the hike as a number, e.g. 12.5.";
    }
    return revisionProblem(
      {
        id: this.draft.id,
        date: this.date,
        designation: this.draft.designation,
        ctc: this.ctc,
        takeHome: this.takeHome
      },
      this.experience,
      this.today
    );
  }

  get showProblem() {
    return this.submitted && Boolean(this.problem);
  }

  get saveLabel() {
    if (this.isSaving) {
      return "Saving...";
    }
    return this.draft.id ? "Save changes" : "Add appraisal";
  }

  // ------------------------------------------------------------- events

  handleInput(event) {
    const { field } = event.target.dataset;
    this.draft = { ...this.draft, [field]: event.target.value };
  }

  /** The salary before it may differ on the new date; the CTC typed stays. */
  handleDate(event) {
    this.handleInput(event);
    this.draft = { ...this.draft, hike: this.hikeFromCtc() };
  }

  handleCtc(event) {
    this.handleInput(event);
    this.draft = { ...this.draft, hike: this.hikeFromCtc() };
  }

  handleHike(event) {
    this.handleInput(event);
    const hike = parseNumber(this.draft.hike);
    // Half-typed text ("-") leaves the CTC blank rather than stale.
    const ctc =
      hike === null || Number.isNaN(hike)
        ? ""
        : String(Math.round(this.before.ctc * (1 + hike / 100)));
    this.draft = { ...this.draft, annualCtc: ctc };
  }

  handleCancel() {
    this.close();
  }

  async handleSubmit(event) {
    event.preventDefault();
    this.submitted = true;
    if (this.problem || this.isSaving) {
      return;
    }
    this.isSaving = true;
    // Block X / Escape during the server call so its result is always seen.
    this.disableClose = true;
    this.error = undefined;
    try {
      const saved = await saveRevision({ revision: this.toPayload() });
      this.disableClose = false;
      this.close(saved);
    } catch (e) {
      this.error = reduceErrors(e);
      this.disableClose = false;
      this.isSaving = false;
    }
  }

  /** Shapes the draft as WorkRevisionData. */
  toPayload() {
    return {
      id: this.draft.id,
      experienceId: this.experience.id,
      effectiveDate: this.draft.effectiveDate,
      designation: this.draft.designation.trim() || null,
      annualCtc: this.ctc,
      monthlyTakeHome: this.takeHome,
      notes: this.draft.notes.trim() || null
    };
  }
}
