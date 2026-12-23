import { api } from "lwc";
import LightningModal from "lightning/modal";
import saveLeave from "@salesforce/apex/LeaveTrackerController.saveLeave";
import {
  LEAVE_TYPES,
  POLICIES,
  calendarDays,
  compareDates,
  cycleBalances,
  cycleFor,
  findOverlap,
  formatDate,
  formatDayShort,
  formatDays,
  formatNumber,
  leaveProblem,
  parseIsoDate,
  reduceErrors,
  toIsoDate,
  todayParts,
  workingDays
} from "c/leaveTrackerUtils";

/**
 * Add / edit a leave. Usage:
 *   const saved = await LeaveEntryForm.open({ size: 'small', label, record, leaves, defaultDate });
 * Resolves with the saved LeaveData, or undefined if cancelled.
 *
 * Dates come first because they decide the policy, and so which leave
 * types can be chosen: Planned / Sick up to Mar 2026, General / Privilege /
 * My Day from Apr 2026. Each type shows what is left of it, and the preview
 * shows the balance before and after this leave.
 *
 * Days are filled in with the working days (Mon - Fri) between the dates
 * and follow the dates until changed by hand (for a holiday in between).
 *
 * Styled to match the dark leaveTracker: only <lightning-modal-body> is
 * used and fields are plain inputs, so validation is done here.
 */
export default class LeaveEntryForm extends LightningModal {
  /** LeaveData to edit; omit to create. */
  @api record;
  /** Every LeaveData, for balances and the overlap check. */
  @api leaves = [];
  /** "YYYY-MM-DD" a new leave starts on (default today). */
  @api defaultDate;

  draft = {};
  /** True once Days was changed by hand; it then stops following the dates. */
  daysTouched = false;
  submitted = false;
  isSaving = false;
  error;
  today = todayParts();
  _focused = false;

  connectedCallback() {
    const r = this.record || {};
    const first = r.startDate || this.defaultDate || toIsoDate(this.today);
    const start = parseIsoDate(first);
    const days = r.id ? Number(r.days) : 1;
    this.draft = {
      id: r.id || null,
      startDate: first,
      endDate: r.endDate || first,
      leaveType:
        r.leaveType || (start && cycleFor(start)?.policy.types[0]) || "",
      days: formatNumber(days),
      notes: r.notes || ""
    };
    // An existing leave keeps its days; a new one follows the dates.
    this.daysTouched = Boolean(r.id);
    if (!r.id) {
      this.syncDays();
    }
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
    return parseIsoDate(this.draft.endDate);
  }

  get daysNumber() {
    return Number(this.draft.days);
  }

  get cycle() {
    return this.start ? cycleFor(this.start) : null;
  }

  get isSingleDay() {
    return Boolean(
      this.start && this.end && compareDates(this.start, this.end) === 0
    );
  }

  /** Working days between the dates (0 if the dates are not usable). */
  get autoDays() {
    const { start, end } = this;
    if (!start || !end || compareDates(end, start) < 0) {
      return 0;
    }
    return workingDays(start, end);
  }

  /** The other leaves (this one left out when editing). */
  get otherLeaves() {
    return (this.leaves || []).filter((l) => l.id !== this.draft.id);
  }

  /** Balances of the leave year, without this leave. */
  get balances() {
    return this.cycle
      ? cycleBalances(this.cycle, this.otherLeaves, this.today)
      : [];
  }

  // ------------------------------------------------------------ display

  get isEdit() {
    return Boolean(this.draft.id);
  }

  get heading() {
    return this.label || (this.isEdit ? "Edit leave" : "Add a leave");
  }

  get subheading() {
    const c = this.cycle;
    return c
      ? `Counts against ${c.label} (${c.rangeLabel}) · ${c.policy.name.toLowerCase()}`
      : `Pick a date from ${formatDate(POLICIES[0].from)} onwards.`;
  }

  get typeMeta() {
    return LEAVE_TYPES[this.draft.leaveType];
  }

  get badgeClass() {
    return `avatar tone_${this.typeMeta?.tone || "planned"}`;
  }

  get badgeIcon() {
    return this.typeMeta?.icon || "📅";
  }

  get minDate() {
    return toIsoDate(POLICIES[0].from);
  }

  /** One button per leave type of the policy, with what is left of it. */
  get typeButtons() {
    return this.balances.map((b) => {
      const on = b.type === this.draft.leaveType;
      return {
        value: b.type,
        label: b.label,
        left: `${formatNumber(b.available)} left`,
        pressed: String(on),
        buttonClass: `type tone_${b.tone}${on ? " type_on" : ""}${
          b.available <= 0 ? " type_empty" : ""
        }`
      };
    });
  }

  get hasTypes() {
    return this.typeButtons.length > 0;
  }

  get daysHint() {
    const { start, end } = this;
    if (!start || !end || compareDates(end, start) < 0) {
      return "";
    }
    const total = calendarDays(start, end);
    const auto = this.autoDays;
    const weekend = total - auto;
    const parts = [`${formatDays(auto)} Mon–Fri`];
    if (weekend) {
      parts.push(
        `${weekend} weekend ${weekend === 1 ? "day" : "days"} skipped`
      );
    }
    return parts.join(" · ");
  }

  get showResetDays() {
    return (
      this.daysTouched && this.daysNumber !== this.autoDays && this.autoDays > 0
    );
  }

  get halfDayChecked() {
    return this.isSingleDay && this.daysNumber === 0.5;
  }

  // ------------------------------------------------------------- checks

  get problem() {
    return leaveProblem({
      start: this.start,
      end: this.end,
      leaveType: this.draft.leaveType,
      days: this.daysNumber
    });
  }

  get typeMissing() {
    return !this.problem && !this.draft.leaveType;
  }

  get overlap() {
    const { start, end } = this;
    if (!start || !end || compareDates(end, start) < 0) {
      return null;
    }
    return findOverlap(
      { id: this.draft.id, start, end, days: this.daysNumber },
      this.otherLeaves
    );
  }

  get overlapMessage() {
    const o = this.overlap;
    if (!o) {
      return "";
    }
    const s = parseIsoDate(o.startDate);
    const e = parseIsoDate(o.endDate);
    const when =
      compareDates(s, e) === 0
        ? formatDate(s)
        : `${formatDate(s)} – ${formatDate(e)}`;
    return `This overlaps your ${LEAVE_TYPES[o.leaveType]?.label || "leave"} on ${when}.`;
  }

  /** The first thing stopping a save, or "". */
  get blocker() {
    if (this.problem) {
      return this.problem;
    }
    if (this.typeMissing) {
      return "Choose the leave type.";
    }
    return this.overlapMessage;
  }

  get showBlocker() {
    // Before the first Save, "nothing chosen yet" is not shown as an error.
    const missing = this.typeMissing || !(this.daysNumber > 0);
    return Boolean(this.blocker) && (this.submitted || !missing);
  }

  // ------------------------------------------------------------ preview

  get preview() {
    const b = this.balances.find((x) => x.type === this.draft.leaveType);
    const { start, end } = this;
    if (!b || !start || !end || this.problem) {
      return null;
    }
    const days = this.daysNumber;
    const after = Math.round((b.available - days) * 100) / 100;
    const range = this.isSingleDay
      ? `${formatDayShort(start)} ${start.year}`
      : `${formatDayShort(start)} → ${formatDayShort(end)} ${end.year}`;
    let warning = "";
    if (after < 0) {
      warning = `Goes ${formatDays(-after)} over the ${b.label} credited so far`;
      if (b.nextCredit) {
        warning += ` (next credit: +${formatNumber(b.nextCredit.amount)} on ${formatDate(b.nextCredit.date)})`;
      }
      warning += ".";
    }
    return {
      title: `${formatDays(days)} of ${b.label}`,
      range,
      before: formatNumber(b.available),
      after: formatNumber(after),
      warning,
      cardClass: `preview tone_${b.tone}${after < 0 ? " preview_over" : ""}`
    };
  }

  get saveLabel() {
    if (this.isSaving) {
      return "Saving...";
    }
    return this.isEdit ? "Save changes" : "Add leave";
  }

  // ------------------------------------------------------------- events

  handleInput(event) {
    const { field } = event.target.dataset;
    const value = event.target.value;
    const draft = { ...this.draft, [field]: value };
    if (field === "startDate") {
      const start = parseIsoDate(value);
      const end = parseIsoDate(draft.endDate);
      // Moving the first day past the last one moves the last one too.
      if (start && (!end || compareDates(end, start) < 0)) {
        draft.endDate = value;
      }
      // Keep the type only if the new date's policy has it.
      const types = start ? cycleFor(start)?.policy.types || [] : [];
      if (!types.includes(draft.leaveType)) {
        draft.leaveType = types[0] || "";
      }
    }
    if (field === "days") {
      this.daysTouched = true;
    }
    this.draft = draft;
    if (field === "startDate" || field === "endDate") {
      this.syncDays();
    }
  }

  handleType(event) {
    this.draft = {
      ...this.draft,
      leaveType: event.currentTarget.dataset.value
    };
  }

  handleHalfDay(event) {
    this.daysTouched = event.target.checked;
    this.draft = {
      ...this.draft,
      days: event.target.checked ? "0.5" : formatNumber(this.autoDays || 1)
    };
  }

  handleResetDays() {
    this.daysTouched = false;
    this.syncDays();
  }

  /** Days follow the dates until changed by hand. */
  syncDays() {
    if (this.daysTouched) {
      return;
    }
    this.draft = { ...this.draft, days: formatNumber(this.autoDays) };
  }

  handleCancel() {
    this.close();
  }

  async handleSubmit(event) {
    event.preventDefault();
    this.submitted = true;
    if (this.blocker) {
      return;
    }
    this.isSaving = true;
    // Block X / Escape during the server call so its result is always seen.
    this.disableClose = true;
    this.error = undefined;
    try {
      const saved = await saveLeave({ leave: this.toPayload() });
      this.disableClose = false;
      this.close(saved);
    } catch (e) {
      this.error = reduceErrors(e);
      this.disableClose = false;
      this.isSaving = false;
    }
  }

  /** Shapes the draft as LeaveData. */
  toPayload() {
    return {
      id: this.draft.id,
      leaveType: this.draft.leaveType,
      startDate: this.draft.startDate,
      endDate: this.draft.endDate,
      days: this.daysNumber,
      notes: (this.draft.notes || "").trim() || null
    };
  }
}
