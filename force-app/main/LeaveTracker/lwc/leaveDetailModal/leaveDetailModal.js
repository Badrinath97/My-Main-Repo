import { api } from "lwc";
import LightningModal from "lightning/modal";
import deleteLeave from "@salesforce/apex/LeaveTrackerController.deleteLeave";
import {
  LEAVE_TYPES,
  calendarDays,
  compareDates,
  cycleBalances,
  cycleFor,
  formatDate,
  formatDayShort,
  formatDays,
  formatNumber,
  parseIsoDate,
  reduceErrors,
  serial,
  todayParts,
  workingDays
} from "c/leaveTrackerUtils";

/**
 * Details of one leave, opened by clicking its card in the leaveTracker.
 * Usage:
 *   const result = await LeaveDetailModal.open({ size: "small", label, record, leaves, today });
 * Resolves with { action: "edit" } (the tracker then opens the form),
 * { action: "deleted" } (deleted here, after an in-dialog confirmation),
 * or undefined when closed.
 *
 * Delete is confirmed inside this dialog rather than with lightning/confirm,
 * so it stays in the dark theme and one dialog is never stacked on another.
 */
export default class LeaveDetailModal extends LightningModal {
  /** The LeaveData to show. */
  @api record;
  /** Every LeaveData, for the balance of the leave's type. */
  @api leaves = [];
  /** "YYYY-MM-DD"; default today. */
  @api today;

  confirmingDelete = false;
  isDeleting = false;
  error;

  get todayParts() {
    return parseIsoDate(this.today) || todayParts();
  }

  get start() {
    return parseIsoDate(this.record?.startDate);
  }

  get end() {
    return parseIsoDate(this.record?.endDate) || this.start;
  }

  get days() {
    return Number(this.record?.days) || 0;
  }

  get type() {
    return (
      LEAVE_TYPES[this.record?.leaveType] || {
        label: this.record?.leaveType || "Leave",
        short: "",
        tone: "planned",
        icon: "📅"
      }
    );
  }

  get cycle() {
    return this.start ? cycleFor(this.start) : null;
  }

  get isSingleDay() {
    return compareDates(this.start, this.end) === 0;
  }

  // ------------------------------------------------------------ display

  get badgeClass() {
    return `avatar tone_${this.type.tone}`;
  }

  get panelClass() {
    return `panel tone_${this.type.tone}`;
  }

  get heading() {
    return this.type.label;
  }

  get subheading() {
    return this.record?.name ? `Leave ${this.record.name}` : "Leave";
  }

  get dateTitle() {
    const { start, end } = this;
    return this.isSingleDay
      ? `${formatDayShort(start)} ${start.year}`
      : `${formatDayShort(start)} → ${formatDayShort(end)} ${end.year}`;
  }

  get daysValue() {
    return formatNumber(this.days);
  }

  get daysUnit() {
    if (this.days === 0.5) {
      return "half day";
    }
    return this.days <= 1 ? "day" : "days";
  }

  get status() {
    const { start, end } = this;
    const today = this.todayParts;
    if (compareDates(today, end) > 0) {
      return { key: "taken", label: "Taken" };
    }
    if (compareDates(today, start) >= 0) {
      return { key: "today", label: "On leave today" };
    }
    const n = serial(start) - serial(today);
    return { key: "upcoming", label: n === 1 ? "Tomorrow" : `In ${n} days` };
  }

  get statusClass() {
    return `pill pill_${this.status.key}`;
  }

  /** The facts, one row each. */
  get rows() {
    const { start, end, cycle } = this;
    const total = calendarDays(start, end);
    const working = workingDays(start, end);
    const rows = [
      {
        key: "dates",
        label: "Dates",
        value: this.isSingleDay
          ? formatDate(start)
          : `${formatDate(start)} – ${formatDate(end)}`
      },
      {
        key: "span",
        label: "Span",
        value: `${formatDays(total)} on the calendar · ${formatDays(
          working
        )} Mon–Fri`
      },
      {
        key: "counted",
        label: "Counted as",
        value: `${formatDays(this.days)} of ${this.type.label}`
      }
    ];
    if (cycle) {
      rows.push({
        key: "year",
        label: "Leave year",
        value: `${cycle.label} · ${cycle.policy.name.toLowerCase()}`
      });
      const balance = cycleBalances(
        cycle,
        this.leaves || [],
        this.todayParts
      ).find((b) => b.type === this.record.leaveType);
      if (balance) {
        rows.push({
          key: "left",
          label: `${this.type.label} left`,
          value: `${formatNumber(balance.available)} in ${cycle.label}`
        });
      }
    }
    return rows;
  }

  get notes() {
    return this.record?.notes || "";
  }

  get deleteMessage() {
    return `Delete this ${this.type.label} (${formatDays(this.days)})? Its days go back to the balance. This cannot be undone.`;
  }

  get deleteLabel() {
    return this.isDeleting ? "Deleting..." : "Yes, delete";
  }

  // ------------------------------------------------------------- events

  handleEdit() {
    this.close({ action: "edit" });
  }

  handleAskDelete() {
    this.error = undefined;
    this.confirmingDelete = true;
  }

  handleKeepLeave() {
    this.confirmingDelete = false;
  }

  async handleConfirmDelete() {
    this.isDeleting = true;
    // Block X / Escape during the server call so its result is always seen.
    this.disableClose = true;
    this.error = undefined;
    try {
      await deleteLeave({ recordId: this.record.id });
      this.disableClose = false;
      this.close({ action: "deleted" });
    } catch (e) {
      this.error = reduceErrors(e);
      this.disableClose = false;
      this.isDeleting = false;
    }
  }

  handleClose() {
    this.close();
  }
}
