import { api } from "lwc";
import LightningModal from "lightning/modal";
import saveCycle from "@salesforce/apex/CycleTrackerController.saveCycle";
import {
  DEFAULT_CYCLE_DAYS,
  DEFAULT_PERIOD_DAYS,
  FLOWS,
  MAX_PERIOD_DAYS,
  addDays,
  compareDates,
  fertilityFor,
  formatLongDate,
  formatRange,
  parseIsoDate,
  periodLength,
  periodProblem,
  plural,
  reduceErrors,
  toIsoDate,
  todayParts
} from "c/cycleTrackerUtils";

/**
 * Log or edit a period. Usage:
 *   const saved = await CycleEntryForm.open({ size: 'small', label, record, periods, defaultDate, avgCycle });
 * Resolves with the saved CycleData, or undefined if cancelled.
 *
 * The end date is optional: "Still on my period" leaves it blank, and the
 * tracker shows the average length until it is filled in. The preview shows
 * the period's length and the ovulation and fertile window it leads to.
 *
 * Styled to match the dark cycleTracker: only <lightning-modal-body> is used
 * and fields are plain inputs, so validation is done here (and again in Apex).
 */
export default class CycleEntryForm extends LightningModal {
  /** CycleData to edit; omit to log a new period. */
  @api record;
  /** Every CycleData, for the overlap check. */
  @api periods = [];
  /** "YYYY-MM-DD" a new period starts on (default today). */
  @api defaultDate;
  /** Average cycle length, for the preview. */
  @api avgCycle = DEFAULT_CYCLE_DAYS;

  draft = {};
  stillOn = false;
  submitted = false;
  isSaving = false;
  error;
  today = todayParts();
  _focused = false;

  connectedCallback() {
    const r = this.record || {};
    this.draft = {
      id: r.id || null,
      startDate: r.startDate || this.defaultDate || toIsoDate(this.today),
      endDate: r.endDate || "",
      flow: r.flow || "",
      notes: r.notes || ""
    };
    // A new period, or a saved one without an end, is still going on.
    this.stillOn = !r.endDate;
  }

  renderedCallback() {
    if (!this._focused) {
      const first = this.template.querySelector('[data-field="startDate"]');
      if (first) {
        first.focus();
        this._focused = true;
      }
    }
  }

  // ------------------------------------------------------------- parsed

  get start() {
    return parseIsoDate(this.draft.startDate);
  }

  get end() {
    return this.stillOn ? null : parseIsoDate(this.draft.endDate);
  }

  // ------------------------------------------------------------ display

  get isEdit() {
    return Boolean(this.draft.id);
  }

  get heading() {
    return this.label || (this.isEdit ? "Edit period" : "Log a period");
  }

  get subheading() {
    return this.start
      ? `Started ${formatLongDate(this.start)}`
      : "When did your period start?";
  }

  get maxStart() {
    return toIsoDate(this.today);
  }

  get minEnd() {
    return this.draft.startDate;
  }

  get maxEnd() {
    return this.start
      ? toIsoDate(addDays(this.start, MAX_PERIOD_DAYS - 1))
      : undefined;
  }

  get endDisabled() {
    return this.stillOn;
  }

  get flowButtons() {
    return FLOWS.map((f) => {
      const on = f.value === this.draft.flow;
      return {
        ...f,
        pressed: String(on),
        buttonClass: `flow${on ? " flow_on" : ""}`
      };
    });
  }

  get problem() {
    if (!this.stillOn && !this.end && this.draft.endDate) {
      return "Enter a valid end date.";
    }
    return periodProblem(
      { id: this.draft.id, start: this.start, end: this.end },
      this.periods,
      this.today
    );
  }

  get showProblem() {
    return Boolean(this.problem) && (this.submitted || Boolean(this.start));
  }

  /** Length of this period and the ovulation / fertile window it leads to. */
  get preview() {
    const { start, end } = this;
    if (!start || this.problem) {
      return null;
    }
    const cycle = Number(this.avgCycle) || DEFAULT_CYCLE_DAYS;
    const f = fertilityFor(addDays(start, cycle));
    return {
      title: end
        ? `${plural(periodLength(start, end), "day")} · ${formatRange(start, end)}`
        : `Ongoing since ${formatRange(start)}`,
      ovulation: formatRange(f.ovulation),
      fertile: formatRange(f.fertileStart, f.fertileEnd),
      nextPeriod: formatRange(addDays(start, cycle)),
      basis: `Based on a ${cycle}-day cycle`
    };
  }

  get saveLabel() {
    if (this.isSaving) {
      return "Saving...";
    }
    return this.isEdit ? "Save changes" : "Log period";
  }

  // ------------------------------------------------------------- events

  handleInput(event) {
    const { field } = event.target.dataset;
    const draft = { ...this.draft, [field]: event.target.value };
    if (field === "endDate" && event.target.value) {
      this.stillOn = false;
    }
    this.draft = draft;
  }

  handleStillOn(event) {
    this.stillOn = event.target.checked;
    if (!this.stillOn && !this.draft.endDate && this.start) {
      // Suggest a typical length, but never a day after today.
      const typical = addDays(this.start, DEFAULT_PERIOD_DAYS - 1);
      const end = compareDates(typical, this.today) > 0 ? this.today : typical;
      this.draft = { ...this.draft, endDate: toIsoDate(end) };
    }
  }

  handleFlow(event) {
    const { value } = event.currentTarget.dataset;
    // Clicking the chosen flow again clears it (flow is optional).
    this.draft = {
      ...this.draft,
      flow: this.draft.flow === value ? "" : value
    };
  }

  handleCancel() {
    this.close();
  }

  async handleSubmit(event) {
    event.preventDefault();
    this.submitted = true;
    if (this.problem) {
      return;
    }
    this.isSaving = true;
    // Block X / Escape during the server call so its result is always seen.
    this.disableClose = true;
    this.error = undefined;
    try {
      const saved = await saveCycle({ cycle: this.toPayload() });
      this.disableClose = false;
      this.close(saved);
    } catch (e) {
      this.error = reduceErrors(e);
      this.disableClose = false;
      this.isSaving = false;
    }
  }

  /** Shapes the draft as CycleData. */
  toPayload() {
    return {
      id: this.draft.id,
      startDate: this.draft.startDate,
      endDate: this.stillOn ? null : this.draft.endDate || null,
      flow: this.draft.flow || null,
      notes: (this.draft.notes || "").trim() || null
    };
  }
}
