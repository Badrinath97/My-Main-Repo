import { api } from "lwc";
import LightningModal from "lightning/modal";
import saveExperience from "@salesforce/apex/WorkTrackerController.saveExperience";
import {
  durationBetween,
  experienceProblem,
  formatDuration,
  formatInr,
  formatLpa,
  parseIsoDate,
  parseNumber,
  reduceErrors,
  toIsoDate,
  todayParts
} from "c/workTrackerUtils";

/**
 * Add or edit a company. Usage:
 *   const saved = await WorkCompanyForm.open({ size: 'small', label, record });
 * Resolves with the saved WorkExperienceData, or undefined if cancelled.
 *
 * Holds what you joined with; later designations and salaries are added as
 * appraisals (workRevisionForm). Validated here and again in Apex.
 */
export default class WorkCompanyForm extends LightningModal {
  /** WorkExperienceData to edit; omit to add a company. */
  @api record;

  draft = {};
  stillHere = true;
  submitted = false;
  isSaving = false;
  error;
  today = todayParts();
  _focused = false;

  connectedCallback() {
    const r = this.record || {};
    this.draft = {
      id: r.id || null,
      company: r.company || "",
      designation: r.designation || "",
      joiningDate: r.joiningDate || "",
      relievingDate: r.relievingDate || "",
      annualCtc: r.annualCtc ? String(r.annualCtc) : "",
      monthlyTakeHome: r.monthlyTakeHome ? String(r.monthlyTakeHome) : "",
      notes: r.notes || ""
    };
    this.stillHere = !r.relievingDate;
  }

  renderedCallback() {
    if (!this._focused) {
      const first = this.template.querySelector('[data-field="company"]');
      if (first) {
        first.focus();
        this._focused = true;
      }
    }
  }

  // ------------------------------------------------------------- parsed

  get start() {
    return parseIsoDate(this.draft.joiningDate);
  }

  get end() {
    return this.stillHere ? null : parseIsoDate(this.draft.relievingDate);
  }

  get ctc() {
    return parseNumber(this.draft.annualCtc);
  }

  get takeHome() {
    return parseNumber(this.draft.monthlyTakeHome);
  }

  // ------------------------------------------------------------ display

  get subheading() {
    if (!this.start) {
      return "When you joined, and what you joined with";
    }
    const time = formatDuration(
      durationBetween(this.start, this.end || this.today)
    );
    return this.end ? `${time} at this company` : `${time} so far`;
  }

  get maxJoining() {
    return toIsoDate(this.today);
  }

  get ctcHint() {
    return this.ctc > 0
      ? `${formatInr(this.ctc)} · ${formatLpa(this.ctc)}`
      : "";
  }

  /** The yearly figure makes a monthly / yearly mix-up easy to spot. */
  get takeHomeHint() {
    return this.takeHome > 0 ? `${formatInr(this.takeHome * 12)} a year` : "";
  }

  get problem() {
    if (!this.stillHere && !this.end) {
      return "Enter your relieving date, or tick that you currently work here.";
    }
    return experienceProblem(
      {
        company: this.draft.company,
        designation: this.draft.designation,
        start: this.start,
        end: this.end,
        ctc: this.ctc,
        takeHome: this.takeHome
      },
      this.record?.revisions,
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
    return this.draft.id ? "Save changes" : "Add company";
  }

  // ------------------------------------------------------------- events

  handleInput(event) {
    const { field } = event.target.dataset;
    this.draft = { ...this.draft, [field]: event.target.value };
  }

  handleStillHere(event) {
    this.stillHere = event.target.checked;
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
      const saved = await saveExperience({ experience: this.toPayload() });
      this.disableClose = false;
      this.close(saved);
    } catch (e) {
      this.error = reduceErrors(e);
      this.disableClose = false;
      this.isSaving = false;
    }
  }

  /** Shapes the draft as WorkExperienceData. */
  toPayload() {
    return {
      id: this.draft.id,
      company: this.draft.company.trim(),
      designation: this.draft.designation.trim(),
      joiningDate: this.draft.joiningDate,
      relievingDate: this.stillHere ? null : this.draft.relievingDate,
      annualCtc: this.ctc,
      monthlyTakeHome: this.takeHome,
      notes: this.draft.notes.trim() || null
    };
  }
}
