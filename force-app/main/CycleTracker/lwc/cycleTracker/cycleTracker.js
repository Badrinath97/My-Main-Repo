import { LightningElement, api } from "lwc";
import { ShowToastEvent } from "lightning/platformShowToastEvent";
import LightningConfirm from "lightning/confirm";
import getCycles from "@salesforce/apex/CycleTrackerController.getCycles";
import saveCycle from "@salesforce/apex/CycleTrackerController.saveCycle";
import deleteCycle from "@salesforce/apex/CycleTrackerController.deleteCycle";
import CycleEntryForm from "c/cycleEntryForm";
import {
  FLOWS,
  MONTHS,
  WEEKDAYS,
  addDays,
  buildModel,
  compareDates,
  daysBetween,
  formatDate,
  formatDayMonth,
  formatLongDate,
  formatRange,
  formatShortDate,
  markDays,
  monthGrid,
  msUntilMidnight,
  plural,
  reduceErrors,
  relativeDays,
  toIsoDate,
  todayParts
} from "c/cycleTrackerUtils";

// History rows shown before "Show all".
const HISTORY_COUNT = 6;
// A period this close is called out in the banner.
const SOON_DAYS = 2;

const MODEL_CACHE = new WeakMap();

const KIND_LABELS = {
  period: "Period",
  fertile: "Fertile window",
  ovulation: "Ovulation"
};

/**
 * Cycle Tracker: log each period's start and end, and see the current cycle
 * day, the predicted next period, ovulation day and fertile window, on a
 * month calendar and in a strip of the current cycle.
 *
 * Layout, top to bottom:
 *   header     title, "as of" date, Mark ended today, Log period
 *   hero       today's phase with the cycle strip; next period / ovulation /
 *              fertile window countdowns
 *   stats      average cycle and period length, range, periods logged
 *   calendar   one month at a time with period, fertile and ovulation days
 *   history    the logged periods, newest first
 *
 * Everything is worked out in the browser from the logged dates (see
 * cycleTrackerUtils.buildModel). `today` is component state, refreshed by a
 * timer at local midnight and whenever the tab becomes visible again, so a
 * page left open rolls over to the new day by itself.
 */
export default class CycleTracker extends LightningElement {
  @api cardTitle = "My Cycle";
  /** Cycle length used until two periods are logged. */
  @api defaultCycleLength = 28;
  /** Period length used until one period with an end date is logged. */
  @api defaultPeriodLength = 5;
  @api hideAddButton = false;

  records = [];
  today = todayParts();
  viewYear = this.today.year;
  viewMonth = this.today.month;
  showAllHistory = false;
  isLoading = false;
  isSaving = false;
  error;

  _midnightTimer;
  _onVisibilityChange = () => {
    if (document.visibilityState === "visible") {
      this.refreshToday();
    }
  };

  connectedCallback() {
    this.loadCycles();
    this.scheduleMidnight();
    document.addEventListener("visibilitychange", this._onVisibilityChange);
  }

  disconnectedCallback() {
    clearTimeout(this._midnightTimer);
    document.removeEventListener("visibilitychange", this._onVisibilityChange);
  }

  // ------------------------------------------------------------ day roll

  scheduleMidnight() {
    clearTimeout(this._midnightTimer);
    // eslint-disable-next-line @lwc/lwc/no-async-operation
    this._midnightTimer = setTimeout(() => {
      this.refreshToday();
      this.scheduleMidnight();
    }, msUntilMidnight());
  }

  /** Re-renders only when the calendar day actually changed. */
  refreshToday() {
    const now = todayParts();
    if (compareDates(now, this.today) !== 0) {
      this.today = now;
    }
  }

  // ---------------------------------------------------------------- data

  async loadCycles() {
    this.isLoading = true;
    try {
      this.records = (await getCycles()) || [];
      this.error = undefined;
    } catch (e) {
      this.error = reduceErrors(e);
    } finally {
      this.isLoading = false;
    }
  }

  /**
   * The worked-out cycles. Many getters read it in one render, so it is
   * built once per change of records, day or defaults (kept outside the
   * component so caching it does not trigger a re-render).
   */
  get model() {
    const key = [
      this.records,
      this.today,
      this.defaultCycleLength,
      this.defaultPeriodLength
    ];
    const hit = MODEL_CACHE.get(this);
    if (hit && hit.key.every((k, i) => k === key[i])) {
      return hit.model;
    }
    const model = buildModel(this.records, this.today, {
      cycleLength: Number(this.defaultCycleLength),
      periodLength: Number(this.defaultPeriodLength),
      // Far enough for the calendar to show predictions a year ahead.
      horizon: addDays(this.today, 400)
    });
    MODEL_CACHE.set(this, { key, model });
    return model;
  }

  get hasPeriods() {
    return this.records.length > 0;
  }

  get showEmptyState() {
    return !this.hasPeriods && !this.isLoading && !this.error;
  }

  get hasTitle() {
    return Boolean(this.cardTitle);
  }

  get showAddButton() {
    return !this.hideAddButton;
  }

  get todayLabel() {
    return formatLongDate(this.today);
  }

  // ---------------------------------------------------------------- hero

  get current() {
    return this.model.current;
  }

  get hasCurrent() {
    return Boolean(this.current);
  }

  /** "Mark ended today" shows while a period without an end is going on. */
  get showEndToday() {
    return Boolean(this.current?.ongoing) && this.showAddButton;
  }

  get phaseClass() {
    return `phase tone_${this.current.phase.key}`;
  }

  get cycleDayLabel() {
    return String(this.current.cycleDay);
  }

  get cycleOfLabel() {
    const c = this.current;
    if (c.stale) {
      return "days since your last logged period";
    }
    return `of ~${c.cycleLength} days`;
  }

  get lastPeriodLabel() {
    const p = this.current.period;
    return `Last period ${formatRange(p.start, p.shownEnd)} ${p.shownEnd.year}`;
  }

  /** One segment per day of the current cycle, coloured like the calendar. */
  get strip() {
    const c = this.current;
    if (!c || c.stale) {
      return [];
    }
    const first = c.period.start;
    const last = addDays(first, c.cycleLength - 1);
    const marks = markDays(this.model, first, last, this.today);
    const days = [];
    for (let i = 0; i < c.cycleLength; i++) {
      const day = addDays(first, i);
      const iso = toIsoDate(day);
      const mark = marks.get(iso);
      const isToday = compareDates(day, this.today) === 0;
      const classes = ["seg"];
      if (mark) {
        classes.push(`seg_${mark.kind}`);
        if (mark.predicted) {
          classes.push("seg_predicted");
        }
      }
      if (compareDates(day, this.today) < 0) {
        classes.push("seg_past");
      }
      if (isToday) {
        classes.push("seg_today");
      }
      days.push({
        key: iso,
        className: classes.join(" "),
        title: `Day ${i + 1} · ${formatShortDate(day)}${
          mark ? ` · ${KIND_LABELS[mark.kind]}` : ""
        }${isToday ? " · Today" : ""}`
      });
    }
    return days;
  }

  get hasStrip() {
    return this.strip.length > 0;
  }

  get stripEndLabel() {
    return `Day ${this.current.cycleLength}`;
  }

  get stripOvulationLabel() {
    const c = this.current;
    const day = daysBetween(c.period.start, c.ovulation) + 1;
    return day > 0 ? `Ovulation ~ day ${day}` : "";
  }

  /** Banner for the moments that matter: late, due very soon, ovulation today. */
  get banner() {
    const c = this.current;
    if (!c || c.stale) {
      return null;
    }
    if (c.late) {
      return {
        icon: "⏳",
        text: `Your period is ${plural(c.daysLate, "day")} late (expected ${formatShortDate(c.expectedNext)}).`
      };
    }
    if (c.phase.key === "ovulation") {
      return { icon: "✨", text: "Estimated ovulation day today." };
    }
    const until = this.model.nextPeriod
      ? daysBetween(this.today, this.model.nextPeriod)
      : null;
    if (!c.inPeriod && until !== null && until <= SOON_DAYS) {
      return {
        icon: "🩸",
        text: `Period expected ${relativeDays(until).toLowerCase()} (${formatShortDate(this.model.nextPeriod)}).`
      };
    }
    return null;
  }

  /** Countdown tiles: next period, ovulation and fertile window. */
  get upcoming() {
    const m = this.model;
    const c = this.current;
    const today = this.today;
    if (!c || c.stale) {
      return [];
    }
    const tiles = [];
    if (c.late) {
      tiles.push({
        key: "period",
        className: "tile tone_late",
        icon: "🩸",
        label: "Next period",
        date: `Expected ${formatShortDate(c.expectedNext)}`,
        value: String(c.daysLate),
        unit: c.daysLate === 1 ? "day late" : "days late"
      });
    } else if (m.nextPeriod) {
      tiles.push({
        key: "period",
        className: "tile tone_period",
        icon: "🩸",
        label: "Next period",
        date: formatShortDate(m.nextPeriod),
        ...countParts(daysBetween(today, m.nextPeriod))
      });
    }
    if (m.nextOvulation) {
      tiles.push({
        key: "ovulation",
        className: "tile tone_ovulation",
        icon: "✨",
        label: "Ovulation",
        date: `~ ${formatShortDate(m.nextOvulation)}`,
        ...countParts(daysBetween(today, m.nextOvulation))
      });
    }
    if (m.nextFertile) {
      const { start, end } = m.nextFertile;
      const started = compareDates(start, today) <= 0;
      const left = daysBetween(today, end);
      tiles.push({
        key: "fertile",
        className: `tile tone_fertile${started ? " tile_now" : ""}`,
        icon: "🌱",
        label: "Fertile window",
        date: formatRange(start, end),
        ...(started
          ? {
              value: "Now",
              unit: left === 0 ? "ends today" : `${plural(left, "day")} left`
            }
          : countParts(daysBetween(today, start)))
      });
    }
    return tiles;
  }

  get hasUpcoming() {
    return this.upcoming.length > 0;
  }

  // --------------------------------------------------------------- stats

  get stats() {
    const s = this.model.stats;
    const periods = this.model.periods;
    const first = periods[0];
    let range = "—";
    let rangeSub = "Needs 3 periods";
    if (s.measuredCycles >= 2) {
      range =
        s.minCycle === s.maxCycle
          ? `${s.minCycle}`
          : `${s.minCycle}–${s.maxCycle}`;
      rangeSub = s.regular ? "Regular cycles" : "Varies more than a week";
    } else if (s.measuredCycles === 1) {
      range = `${s.minCycle}`;
      rangeSub = "One cycle so far";
    }
    return [
      {
        key: "cycle",
        className: "stat tone_period",
        label: "Average cycle",
        value: String(s.avgCycle),
        unit: "days",
        sub: s.cycleIsEstimate
          ? "Default until 2 periods are logged"
          : `From the last ${plural(s.measuredCycles, "cycle")}`
      },
      {
        key: "period",
        className: "stat tone_period",
        label: "Average period",
        value: String(s.avgPeriod),
        unit: "days",
        sub: s.periodIsEstimate
          ? "Default until an end date is logged"
          : `From the last ${plural(s.measuredPeriods, "period")}`
      },
      {
        key: "range",
        className: `stat ${s.regular === false ? "tone_late" : "tone_fertile"}`,
        label: "Cycle range",
        value: range,
        unit: s.measuredCycles ? "days" : "",
        sub: rangeSub
      },
      {
        key: "logged",
        className: "stat tone_ovulation",
        label: "Periods logged",
        value: String(periods.length),
        unit: "",
        sub: first ? `Since ${formatDate(first.start)}` : ""
      }
    ];
  }

  // ------------------------------------------------------------ calendar

  get monthLabel() {
    return `${MONTHS[this.viewMonth - 1]} ${this.viewYear}`;
  }

  get weekdays() {
    return WEEKDAYS.map((w) => ({ key: w, short: w.slice(0, 3), full: w }));
  }

  get isCurrentMonth() {
    return (
      this.viewYear === this.today.year && this.viewMonth === this.today.month
    );
  }

  get weeks() {
    const grid = monthGrid(this.viewYear, this.viewMonth);
    const first = grid[0][0];
    const lastWeek = grid[grid.length - 1];
    const marks = markDays(
      this.model,
      first,
      lastWeek[lastWeek.length - 1],
      this.today
    );
    return grid.map((week, i) => ({
      key: `w${i}`,
      days: week.map((day) => this.dayCell(day, marks.get(toIsoDate(day))))
    }));
  }

  dayCell(day, mark) {
    const iso = toIsoDate(day);
    const isToday = compareDates(day, this.today) === 0;
    const isFuture = compareDates(day, this.today) > 0;
    const classes = ["day"];
    if (!day.inMonth) {
      classes.push("day_out");
    }
    if (mark) {
      classes.push(`day_${mark.kind}`);
      if (mark.predicted) {
        classes.push("day_predicted");
      }
    }
    if (isToday) {
      classes.push("day_today");
    }
    const parts = [formatLongDate(day)];
    if (mark) {
      parts.push(
        mark.predicted
          ? `${KIND_LABELS[mark.kind]} (predicted)`
          : KIND_LABELS[mark.kind]
      );
    }
    if (isToday) {
      parts.push("Today");
    }
    // A logged period day opens that period; a past day logs a period from it.
    const periodId = mark && !mark.predicted ? mark.periodId : undefined;
    let action = "";
    if (periodId) {
      action = "Click to edit this period";
    } else if (!isFuture && this.showAddButton) {
      action = "Click to log a period starting this day";
    }
    if (action) {
      parts.push(action);
    }
    return {
      key: iso,
      iso,
      day: day.day,
      periodId,
      className: classes.join(" "),
      title: parts.join(" · "),
      disabled: !action,
      isOvulation: mark?.kind === "ovulation"
    };
  }

  // ------------------------------------------------------------- history

  get history() {
    const list = [...this.model.periods].reverse();
    const shown = this.showAllHistory ? list : list.slice(0, HISTORY_COUNT);
    const current = this.current;
    return shown.map((p) => {
      const ongoing = current && current.ongoing && current.period.id === p.id;
      const flow = FLOWS.find((f) => f.value === p.flow);
      let lengthLabel = plural(p.lengthDays, "day");
      if (ongoing) {
        lengthLabel = `Ongoing · day ${current.periodDay}`;
      } else if (!p.endKnown) {
        lengthLabel = `~${plural(p.lengthDays, "day")} · end not logged`;
      }
      return {
        id: p.id,
        range: formatRange(p.start, p.shownEnd),
        year: String(p.shownEnd.year),
        lengthLabel,
        lengthClass: ongoing
          ? "pill tone_period pill_live"
          : "pill tone_period",
        flowLabel: flow ? `${flow.icon} ${flow.label}` : "",
        cycleLabel: p.cycleLength ? `Cycle ${p.cycleLength} days` : "",
        ovulationLabel: `Ovulation ${p.fertilityPredicted ? "~ " : ""}${formatDayMonth(p.ovulation)}`,
        fertileLabel: `Fertile ${formatRange(p.fertileStart, p.fertileEnd)}`,
        notes: p.notes,
        editLabel: `Edit period from ${formatDate(p.start)}`,
        deleteLabel: `Delete period from ${formatDate(p.start)}`
      };
    });
  }

  get hasMoreHistory() {
    return this.model.periods.length > HISTORY_COUNT;
  }

  get historyToggleLabel() {
    return this.showAllHistory
      ? "Show fewer"
      : `Show all ${this.model.periods.length}`;
  }

  // -------------------------------------------------------------- events

  handlePrevMonth() {
    this.shiftMonth(-1);
  }

  handleNextMonth() {
    this.shiftMonth(1);
  }

  handleThisMonth() {
    this.viewYear = this.today.year;
    this.viewMonth = this.today.month;
  }

  shiftMonth(delta) {
    const index = this.viewYear * 12 + (this.viewMonth - 1) + delta;
    this.viewYear = Math.floor(index / 12);
    this.viewMonth = (index % 12) + 1;
  }

  handleDay(event) {
    const { iso, periodId } = event.currentTarget.dataset;
    if (periodId) {
      this.editPeriod(periodId);
    } else if (this.showAddButton) {
      this.openForm(undefined, "Log a period", iso);
    }
  }

  handleAdd() {
    this.openForm(undefined, "Log a period");
  }

  handleEdit(event) {
    this.editPeriod(event.currentTarget.dataset.id);
  }

  handleDelete(event) {
    this.deletePeriod(event.currentTarget.dataset.id);
  }

  handleToggleHistory() {
    this.showAllHistory = !this.showAllHistory;
  }

  /** Sets today as the end of the period in progress. */
  async handleEndToday() {
    const p = this.current?.period;
    if (!p || this.isSaving) {
      return;
    }
    this.isSaving = true;
    try {
      await saveCycle({
        cycle: {
          id: p.id,
          startDate: p.startDate,
          endDate: toIsoDate(this.today),
          flow: p.flow || null,
          notes: p.notes || null
        }
      });
      this.toast("Period marked as ended today", "success");
      await this.loadCycles();
    } catch (e) {
      this.toast(reduceErrors(e), "error");
    } finally {
      this.isSaving = false;
    }
  }

  editPeriod(id) {
    const record = this.records.find((r) => r.id === id);
    if (record) {
      this.openForm(record, "Edit period");
    }
  }

  async openForm(record, label, defaultDate) {
    const saved = await CycleEntryForm.open({
      size: "small",
      label,
      record,
      periods: this.records,
      defaultDate,
      avgCycle: this.model.stats.avgCycle
    });
    if (saved) {
      this.toast(record ? "Period updated" : "Period logged", "success");
      await this.loadCycles();
      // Show the month the saved period starts in.
      const start = saved.startDate && saved.startDate.split("-").map(Number);
      if (start && start.length === 3) {
        this.viewYear = start[0];
        this.viewMonth = start[1];
      }
    }
  }

  async deletePeriod(id) {
    const record = this.records.find((r) => r.id === id);
    if (!record) {
      return;
    }
    const confirmed = await LightningConfirm.open({
      label: "Delete period",
      message:
        "Remove this period from your Cycle Tracker? Predictions are worked out again without it. This cannot be undone.",
      theme: "warning"
    });
    if (!confirmed) {
      return;
    }
    try {
      await deleteCycle({ recordId: id });
      this.toast("Period deleted", "success");
      await this.loadCycles();
    } catch (e) {
      this.toast(reduceErrors(e), "error");
    }
  }

  toast(title, variant) {
    this.dispatchEvent(new ShowToastEvent({ title, variant }));
  }
}

/** A countdown as a big value and a small unit: "12" "days", "Today". */
function countParts(days) {
  if (days === 0) {
    return { value: "Today", unit: "" };
  }
  return { value: String(days), unit: days === 1 ? "day to go" : "days to go" };
}
