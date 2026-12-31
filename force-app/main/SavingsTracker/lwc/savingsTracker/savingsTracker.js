import { LightningElement, api } from "lwc";
import { ShowToastEvent } from "lightning/platformShowToastEvent";
import LightningConfirm from "lightning/confirm";
import getSavings from "@salesforce/apex/SavingsTrackerController.getSavings";
import deleteDeposit from "@salesforce/apex/SavingsTrackerController.deleteDeposit";
import SavingsDepositForm from "c/savingsDepositForm";
import SavingsGoalForm from "c/savingsGoalForm";
import {
  addMonths,
  breakdown,
  categoryIcon,
  compareMonths,
  daysBetween,
  daysInMonth,
  depositTotal,
  formatDate,
  formatMoney,
  formatMoneyShort,
  goalStatus,
  goalStreak,
  jarBreakdown,
  jarCounts,
  monthKey,
  monthLabel,
  niceCeiling,
  noteCount,
  parseIsoDate,
  plural,
  progressPercent,
  reduceErrors,
  savingPace,
  shortMonth,
  toIsoDate,
  todayParts
} from "c/savingsTrackerUtils";

const RING_LENGTH = 2 * Math.PI * 52; // circumference of the r=52 ring
const MAX_MONTHS_AHEAD = 12; // how far ahead goals can be planned

const STATUS = {
  reached: { label: "Goal reached", glyph: "🎉" },
  ontrack: { label: "On track", glyph: "📈" },
  behind: { label: "A little behind", glyph: "⏳" },
  missed: { label: "Goal missed", glyph: "⚠️" },
  upcoming: { label: "Planned", glyph: "🗓️" },
  none: { label: "No goal yet", glyph: "🎯" }
};

/**
 * Savings Tracker ("Savings Jar"): set a goal for each month and record the
 * money you put aside, note by note.
 *
 * One month is shown at a time (this month by default): a progress ring
 * against the goal, the pace needed to reach it, the notes in the jar and
 * the month's deposits. Below, the year at a glance: one bar per month
 * with its goal marked, plus totals and the goal streak.
 *
 * All the maths is in savingsTrackerUtils; this class only shapes data for
 * the template. `today` refreshes when the tab becomes visible again so the
 * "days left" never goes stale on a page left open overnight.
 */
export default class SavingsTracker extends LightningElement {
  @api cardTitle = "Savings Jar";
  /** ISO currency for amounts; the notes are rupee notes, so INR by default. */
  @api currencyCode = "INR";

  months = [];
  today = todayParts();
  view = { year: this.today.year, month: this.today.month };
  isLoading = false;
  error;

  _onVisibilityChange = () => {
    if (document.visibilityState === "visible") {
      const now = todayParts();
      if (now.day !== this.today.day || now.month !== this.today.month) {
        this.today = now;
      }
    }
  };

  connectedCallback() {
    this.loadSavings();
    document.addEventListener("visibilitychange", this._onVisibilityChange);
  }

  disconnectedCallback() {
    document.removeEventListener("visibilitychange", this._onVisibilityChange);
  }

  async loadSavings() {
    this.isLoading = true;
    try {
      this.months = (await getSavings()) || [];
      this.error = undefined;
    } catch (e) {
      this.error = reduceErrors(e);
    } finally {
      this.isLoading = false;
    }
  }

  money(value) {
    return formatMoney(value, this.currencyCode);
  }

  // ---------------------------------------------------------------- data

  /** "YYYY-MM" -> month with numbers parsed and deposits attached. */
  get byKey() {
    const map = new Map();
    for (const m of this.months) {
      const start = parseIsoDate(m.monthStart);
      if (start && !map.has(monthKey(start))) {
        map.set(monthKey(start), {
          ...m,
          start,
          saved: Number(m.saved) || 0,
          withdrawn: Number(m.withdrawn) || 0,
          target:
            m.target === null || m.target === undefined
              ? null
              : Number(m.target),
          deposits: m.deposits || []
        });
      }
    }
    return map;
  }

  /** The month on screen; an empty one if nothing is recorded for it yet. */
  get selected() {
    return (
      this.byKey.get(monthKey(this.view)) || {
        saved: 0,
        withdrawn: 0,
        target: null,
        deposits: [],
        remarks: null
      }
    );
  }

  get hasTitle() {
    return !!this.cardTitle;
  }

  get addTitle() {
    return this.isFutureMonth
      ? "Deposits can be added once the month begins"
      : "Record money you put aside";
  }

  get viewWhen() {
    return compareMonths(this.view, this.today);
  }

  // ---------------------------------------------------------- month bar

  get viewLabel() {
    return monthLabel(this.view);
  }

  get isThisMonth() {
    return this.viewWhen === 0;
  }

  get isOtherMonth() {
    return this.viewWhen !== 0;
  }

  get isFutureMonth() {
    return this.viewWhen > 0;
  }

  get disableNext() {
    return (
      compareMonths(this.view, addMonths(this.today, MAX_MONTHS_AHEAD)) >= 0
    );
  }

  get viewKey() {
    return monthKey(this.view);
  }

  /** Furthest month a goal can be planned for. */
  get maxKey() {
    return monthKey(addMonths(this.today, MAX_MONTHS_AHEAD));
  }

  /** Months with money put aside or taken out, dotted in the month picker. */
  get markedMonths() {
    const keys = [];
    for (const [key, m] of this.byKey) {
      if (m.saved > 0 || m.withdrawn > 0) {
        keys.push(key);
      }
    }
    return keys;
  }

  get monthCaption() {
    if (this.isThisMonth) {
      return "This month";
    }
    return this.isFutureMonth ? "Planning ahead" : "Looking back";
  }

  // ---------------------------------------------------------------- hero

  get hasGoal() {
    return this.selected.target !== null && this.selected.target > 0;
  }

  get savedText() {
    return this.money(this.selected.saved);
  }

  get targetText() {
    return this.money(this.selected.target);
  }

  get savedCaption() {
    if (this.isThisMonth) {
      return "Saved this month";
    }
    return this.isFutureMonth ? "Saved so far" : `Saved in ${this.viewLabel}`;
  }

  get percent() {
    return progressPercent(this.selected.saved, this.selected.target);
  }

  /** Ring centre: "45%" of the goal, or the amount saved when there is no goal. */
  get percentLabel() {
    return this.hasGoal
      ? `${this.percent}%`
      : formatMoneyShort(this.selected.saved, this.currencyCode);
  }

  get ringCaption() {
    return this.hasGoal ? "of goal" : "saved";
  }

  /** Invitation shown in place of the goal line when the month has none. */
  get goalPromptText() {
    if (this.viewWhen < 0) {
      return "No goal was set for this month.";
    }
    return "Pick a target for the month: the ring fills as you save and shows how much to put aside each day.";
  }

  get ringLength() {
    return RING_LENGTH.toFixed(2);
  }

  /**
   * The ring in two arcs: what was kept (green) and what was taken out
   * (striped orange), end to end. The ring stands for the goal, or for the
   * month's savings once they pass the goal; a tick then marks the goal.
   * Without a goal the ring stays empty unless money was taken out.
   */
  get ringParts() {
    const { saved, target, withdrawn } = this.selected;
    const goal = this.hasGoal ? target : 0;
    const kept = Math.max(0, saved - withdrawn);
    const out = withdrawn || 0;
    const scale = Math.max(goal, saved, out);
    if (!scale || (!goal && !out)) {
      return { kept: 0, out: 0, goalAt: null };
    }
    return {
      kept: kept / scale,
      out: out / scale,
      goalAt: goal && goal < scale ? goal / scale : null
    };
  }

  /** Green arc: dash = kept share of the ring. */
  get ringKeptDash() {
    return `${(RING_LENGTH * this.ringParts.kept).toFixed(2)} ${this.ringLength}`;
  }

  get hasRingOut() {
    return this.ringParts.out > 0;
  }

  /** Orange arc, starting where the green one ends (2px gap between them). */
  get ringOutDash() {
    const { kept, out } = this.ringParts;
    const gap = kept > 0 && kept + out < 1 ? 2 : kept > 0 ? 4 : 0;
    const len = Math.max(0, RING_LENGTH * out - gap);
    return `${len.toFixed(2)} ${this.ringLength}`;
  }

  /** Short ticks along the orange arc: a texture, not just a colour. */
  get ringOutTicks() {
    const len = Number(this.ringOutDash.split(" ")[0]);
    const dashes = [];
    for (let at = 0; at + 1.5 <= len; at += 5) {
      dashes.push("1.5", "3.5");
    }
    if (!dashes.length) {
      return `0 ${this.ringLength}`;
    }
    dashes[dashes.length - 1] = this.ringLength; // nothing after the arc
    return dashes.join(" ");
  }

  get ringOutOffset() {
    const { kept } = this.ringParts;
    const gap = kept > 0 ? 2 : 0;
    return (-(RING_LENGTH * kept + gap)).toFixed(2);
  }

  /** Tick across the ring where the goal is, when savings went past it. */
  get goalTick() {
    const at = this.ringParts.goalAt;
    if (at === null) {
      return null;
    }
    const angle = 2 * Math.PI * at;
    const point = (r) => ({
      x: (60 + r * Math.cos(angle)).toFixed(2),
      y: (60 + r * Math.sin(angle)).toFixed(2)
    });
    const inner = point(43);
    const outer = point(61);
    return { x1: inner.x, y1: inner.y, x2: outer.x, y2: outer.y };
  }

  get ringAriaLabel() {
    const out = this.selected.withdrawn
      ? `, ${this.money(this.selected.withdrawn)} of it taken out`
      : "";
    return this.hasGoal
      ? `${this.percent}% of the ${this.targetText} goal saved${out}`
      : `No goal set for this month${out}`;
  }

  /** reached / ontrack / behind / missed / upcoming / none */
  get statusKey() {
    const status = goalStatus(this.selected, this.view, this.today);
    if (status !== "active") {
      return status;
    }
    // Where you would be if you saved evenly through the month.
    const { target, saved } = this.selected;
    const expected =
      (target * this.today.day) / daysInMonth(this.view.year, this.view.month);
    return saved >= expected ? "ontrack" : "behind";
  }

  get status() {
    return STATUS[this.statusKey];
  }

  get statusClass() {
    return `pill pill_${this.statusKey}`;
  }

  get ringClass() {
    return [
      "ring",
      this.statusKey === "reached" ? "ring_done" : "",
      this.hasRingOut ? "ring_split" : ""
    ]
      .filter(Boolean)
      .join(" ");
  }

  /** One or two short lines on what it takes to reach the goal. */
  get paceLines() {
    const { saved, target } = this.selected;
    const pace = savingPace(this.selected, this.view, this.today);
    const money = (v) => this.money(v);
    switch (this.statusKey) {
      case "reached":
        return saved > target
          ? [`🎉 ${money(saved - target)} more than you planned.`]
          : ["🎉 Right on target. Well done!"];
      case "missed":
        return [`Ended ${money(pace.remaining)} short of the goal.`];
      case "upcoming":
        return [
          `${money(pace.remaining)} to save in ${plural(pace.daysLeft, "day")}.`,
          `About ${money(pace.perWeek)} a week.`
        ];
      case "none":
        return []; // the "Set a savings goal" link says it all
      default:
        return [
          `${money(pace.remaining)} to go · ${plural(pace.daysLeft, "day")} left.`,
          `Put aside about ${money(pace.perDay)} a day (${money(pace.perWeek)} a week).`
        ];
    }
  }

  get paceItems() {
    return this.paceLines.map((text, i) => ({ key: `pace-${i}`, text }));
  }

  get hasPace() {
    return this.paceItems.length > 0;
  }

  /** No pill without a goal: the inline "Set a savings goal" link stands in. */
  get showStatus() {
    return this.statusKey !== "none";
  }

  get goalButtonLabel() {
    return this.hasGoal ? "Change goal" : "Set goal";
  }

  // ------------------------------------------- month in numbers (hero middle)

  /**
   * Four small facts about the month on screen: deposits, notes added,
   * the change from the month before, and the days left. Each has a tone
   * (up / down / plain) for its colour and an icon-free caption.
   */
  get monthFacts() {
    const deps = this.monthDepositsOnly;
    const notes = deps.reduce((sum, d) => sum + noteCount(d), 0);
    const rows = breakdown(deps).filter((r) => r.count !== null);
    const top = rows.reduce(
      (best, r) => (!best || r.count > best.count ? r : best),
      null
    );
    const last = deps
      .map((d) => d.savedOn)
      .filter(Boolean)
      .sort()
      .pop();

    // Compared with the month before.
    const prevParts = addMonths(this.view, -1);
    const prevSaved = this.byKey.get(monthKey(prevParts))?.saved || 0;
    const diff = this.selected.saved - prevSaved;
    let changeValue = "—";
    let changeTone = "plain";
    if (this.isFutureMonth) {
      changeValue = "—";
    } else if (prevSaved > 0 || this.selected.saved > 0) {
      const sign = diff > 0 ? "+" : diff < 0 ? "−" : "";
      changeValue = `${sign}${formatMoneyShort(Math.abs(diff), this.currencyCode)}`;
      changeTone = diff > 0 ? "up" : diff < 0 ? "down" : "plain";
    }

    // Time in the month.
    const total = daysInMonth(this.view.year, this.view.month);
    let daysValue;
    let daysCaption;
    if (this.isThisMonth) {
      // Today included, as in the pace line ("11 days left").
      const left = total - this.today.day + 1;
      daysValue = left === 1 ? "Last day" : String(left);
      daysCaption = left === 1 ? "of the month" : "days, today included";
    } else if (this.isFutureMonth) {
      const until = daysBetween(this.today, { ...this.view, day: 1 });
      daysValue = String(until);
      daysCaption =
        until === 1 ? "day until it starts" : "days until it starts";
    } else {
      daysValue = "Closed";
      daysCaption = `${total} days, all done`;
    }

    const facts = [
      {
        key: "deposits",
        icon: "🧾",
        label: "Deposits",
        value: String(deps.length),
        caption: last
          ? `last on ${formatDate(parseIsoDate(last))}`
          : "nothing added yet",
        className: "fact"
      },
      {
        key: "notes",
        icon: "💵",
        label: "Notes added",
        value: String(notes),
        caption: top ? `mostly ${top.label} notes` : "no notes yet",
        className: "fact"
      },
      {
        key: "change",
        icon: changeTone === "down" ? "📉" : "📊",
        label: `vs ${shortMonth(prevParts.month)}`,
        value: changeValue,
        caption: this.isFutureMonth
          ? "once the month begins"
          : prevSaved > 0
            ? `${this.money(prevSaved)} saved in ${monthLabel(prevParts)}`
            : `nothing saved in ${shortMonth(prevParts.month)}`,
        className: `fact fact_${changeTone}`
      },
      {
        key: "days",
        icon: "📅",
        label: this.isFutureMonth ? "Starts in" : "Days left",
        value: daysValue,
        caption: daysCaption,
        className: "fact"
      }
    ];
    return facts.map((f) => ({ ...f, dataId: `fact-${f.key}` }));
  }

  /** What is in the jar now: everything saved minus everything taken out. */
  get allTimeSaved() {
    return this.months.reduce(
      (sum, m) => sum + (Number(m.saved) || 0) - (Number(m.withdrawn) || 0),
      0
    );
  }

  // ---------------------------------------------------------- withdrawals

  /** The month's deposits, without its withdrawals. */
  get monthDepositsOnly() {
    return this.selected.deposits.filter((d) => !d.isWithdrawal);
  }

  get monthWithdrawals() {
    return this.selected.deposits.filter((d) => d.isWithdrawal);
  }

  get hasMonthOut() {
    return this.selected.withdrawn > 0;
  }

  /** Legend under the ring: what was kept and what was taken out. */
  get monthKeptText() {
    return this.money(
      Math.max(0, this.selected.saved - this.selected.withdrawn)
    );
  }

  get monthOutText() {
    const n = this.monthWithdrawals.length;
    return `${this.money(this.selected.withdrawn)}${n > 1 ? ` (${n} times)` : ""}`;
  }

  get allWithdrawn() {
    return this.months.reduce((sum, m) => sum + (Number(m.withdrawn) || 0), 0);
  }

  get hasJarOut() {
    return this.allWithdrawn > 0;
  }

  /** "₹12,000 saved · ₹2,000 taken out" under the jar total. */
  get jarOutText() {
    const saved = this.months.reduce(
      (sum, m) => sum + (Number(m.saved) || 0),
      0
    );
    return `${this.money(saved)} saved · ${this.money(this.allWithdrawn)} taken out`;
  }

  /** The jar's notes that can be taken out ({ notes500: 3, ..., coins: 20 }). */
  get jarNow() {
    return jarCounts(this.allDeposits);
  }

  get cannotTakeOut() {
    return this.isFutureMonth || this.allTimeSaved <= 0;
  }

  get takeOutTitle() {
    if (this.allTimeSaved <= 0) {
      return "The jar is empty";
    }
    return this.isFutureMonth
      ? "Money can be taken out once the month begins"
      : "Record money taken out of the jar, e.g. in an emergency";
  }

  /**
   * The next round total for the whole jar (₹11,050 -> ₹15,000), with a
   * bar showing how far along the jar is.
   */
  get milestone() {
    const saved = this.allTimeSaved;
    const power = 10 ** Math.floor(Math.log10(Math.max(saved, 1000)));
    const step = power / 2;
    const target = (Math.floor(saved / step) + 1) * step;
    const pct = Math.min(100, (saved / target) * 100);
    return {
      targetText: this.money(target),
      remainingText: `${this.money(target - saved)} to go`,
      pctText: `${Math.floor(pct)}%`,
      barStyle: `width:${Math.max(2, pct)}%`,
      ariaLabel: `${Math.floor(pct)}% of the way to ${this.money(target)} in the jar`
    };
  }

  // ------------------------------------------------- the whole jar (all time)

  /** Every deposit ever made, across all months. */
  get allDeposits() {
    return this.months.flatMap((m) => m.deposits || []);
  }

  /** All notes in the jar per denomination: "₹500 · 22 notes · ₹11,000". */
  get jarItems() {
    const rows = jarBreakdown(this.allDeposits);
    const total = rows.reduce((sum, r) => sum + r.amount, 0) || 1;
    return rows.map((row) => ({
      ...row,
      shareText: `${Math.round((row.amount / total) * 100)}%`,
      shareStyle: `width:${Math.max(2, (row.amount / total) * 100)}%;background:${row.colour}`,
      swatchStyle: `background:${row.colour}`,
      countText: row.count === null ? "loose" : plural(row.count, "note"),
      amountText: this.money(row.amount),
      ariaLabel:
        row.count === null
          ? `Coins worth ${this.money(row.amount)}`
          : `${plural(row.count, `${row.label} note`)}, worth ${this.money(row.amount)}`
    }));
  }

  get hasJarItems() {
    return this.jarItems.length > 0;
  }

  /** "41 notes in the jar · since October 2026" */
  get jarSummary() {
    const notes = noteCount(this.jarNow);
    const first = [...this.byKey.values()]
      .filter((m) => m.deposits.length > 0)
      .reduce(
        (min, m) => (!min || compareMonths(m.start, min) < 0 ? m.start : min),
        null
      );
    const since = first ? ` · since ${monthLabel(first)}` : "";
    return `${plural(notes, "note")} in the jar${since}`;
  }

  // --------------------------------------------- the selected month's notes

  /** Compact chips for the month's notes, shown in the Deposits header. */
  get monthNoteChips() {
    return breakdown(this.monthDepositsOnly).map((row) => ({
      key: row.key,
      swatchStyle: `background:${row.colour}`,
      text:
        row.count === null
          ? `${this.money(row.amount)} coins`
          : `${row.label} × ${row.count}`
    }));
  }

  /** With one deposit the summary would just repeat it. */
  get hasMonthNotes() {
    return this.monthDepositsOnly.length > 1;
  }

  // ------------------------------------------------------------ deposits

  get depositRows() {
    return this.selected.deposits.map((d) => {
      const date = parseIsoDate(d.savedOn);
      const amount = d.amount ?? depositTotal(d);
      const out = d.isWithdrawal === true;
      const kind = out ? "withdrawal" : "deposit";
      return {
        ...d,
        isWithdrawal: out,
        rowClass: out ? "deposit deposit_out" : "deposit",
        categoryIcon: categoryIcon(d.category),
        dateLabel: formatDate(date),
        dayLabel: date ? String(date.day) : "",
        monLabel: date ? shortMonth(date.month) : "",
        amountText: `${out ? "−" : "+"} ${this.money(amount)}`,
        chips: breakdown([d]).map((row) => ({
          key: row.key,
          swatchStyle: `background:${row.colour}`,
          text:
            row.count === null
              ? `${this.money(row.amount)} coins`
              : `${row.label} × ${row.count}`
        })),
        editLabel: `Edit ${kind} of ${formatDate(date)}`,
        deleteLabel: `Delete ${kind} of ${formatDate(date)}`
      };
    });
  }

  get hasDeposits() {
    return this.selected.deposits.length > 0;
  }

  get depositCountLabel() {
    const parts = [plural(this.monthDepositsOnly.length, "deposit")];
    if (this.monthWithdrawals.length) {
      parts.push(plural(this.monthWithdrawals.length, "withdrawal"));
    }
    return parts.join(" · ");
  }

  get ledgerTitle() {
    return this.monthWithdrawals.length ? "Deposits & withdrawals" : "Deposits";
  }

  get canAddDeposit() {
    return !this.isFutureMonth;
  }

  get cannotAddDeposit() {
    return this.isFutureMonth;
  }

  // ---------------------------------------------------------------- year

  get yearMonths() {
    const months = [];
    for (let m = 1; m <= 12; m++) {
      const parts = { year: this.view.year, month: m };
      months.push({ parts, rec: this.byKey.get(monthKey(parts)) });
    }
    return months;
  }

  /** Axis top: a round number above the year's biggest saving or goal. */
  get yearScale() {
    const peak = this.yearMonths.reduce(
      (max, { rec }) =>
        Math.max(max, rec?.saved || 0, rec?.target || 0, rec?.withdrawn || 0),
      0
    );
    return niceCeiling(peak);
  }

  get yearScaleLabel() {
    return formatMoneyShort(this.yearScale, this.currencyCode);
  }

  get yearBars() {
    const scale = this.yearScale || 1;
    const selectedKey = monthKey(this.view);
    return this.yearMonths.map(({ parts, rec }) => {
      const key = monthKey(parts);
      const saved = rec?.saved || 0;
      const target = rec?.target || 0;
      const withdrawn = rec?.withdrawn || 0;
      // Stacked: kept (green) at the bottom, taken out (striped orange) on
      // top, so the whole bar is still what was saved.
      const kept = Math.max(0, saved - withdrawn);
      const top = kept + withdrawn;
      const reached = target > 0 && saved >= target;
      const isSelected = key === selectedKey;
      const future = compareMonths(parts, this.today) > 0;
      const name = monthLabel(parts);
      const outText = withdrawn ? ` · ${this.money(withdrawn)} taken out` : "";
      const summary =
        (target > 0
          ? `${this.money(saved)} of ${this.money(target)}${reached ? " ✓" : ""}`
          : `${this.money(saved)} saved, no goal`) + outText;
      return {
        key,
        label: shortMonth(parts.month).charAt(0),
        name,
        summary,
        ariaLabel: `${name}: ${summary}. Show this month.`,
        hasBar: kept > 0,
        barStyle: `height:${(kept / scale) * 100}%`,
        barClass: withdrawn > 0 ? "bars__bar bars__bar_under" : "bars__bar",
        hasOut: withdrawn > 0,
        // Starts 2px above the kept part, so the two never touch.
        outStyle: `bottom:calc(${(kept / scale) * 100}% + ${kept > 0 ? 2 : 0}px);height:calc(${(withdrawn / scale) * 100}% - ${kept > 0 ? 2 : 0}px)`,
        hasTarget: target > 0,
        targetStyle: `bottom:${(target / scale) * 100}%`,
        // Direct label on the selected month only, to keep the chart calm.
        showValue: isSelected && top > 0,
        valueText: formatMoneyShort(saved, this.currencyCode),
        valueStyle: `bottom:${(top / scale) * 100}%`,
        columnClass: [
          "bars__col",
          isSelected ? "bars__col_selected" : "",
          reached ? "bars__col_reached" : "",
          future ? "bars__col_future" : ""
        ]
          .filter(Boolean)
          .join(" "),
        tableSaved: this.money(saved),
        tableOut: withdrawn ? this.money(withdrawn) : "—",
        tableTarget: target > 0 ? this.money(target) : "—"
      };
    });
  }

  /** Show "Taken out" in the chart key only when the year has any. */
  get yearHasOut() {
    return this.yearMonths.some(({ rec }) => rec?.withdrawn > 0);
  }

  get yearTitle() {
    return `${this.view.year} at a glance`;
  }

  get yearSaved() {
    return this.yearMonths.reduce((sum, { rec }) => sum + (rec?.saved || 0), 0);
  }

  /** Months of the year in which something was saved. */
  get yearSavingMonths() {
    return this.yearMonths.filter(({ rec }) => rec?.saved > 0).length;
  }

  get yearSavedText() {
    return this.money(this.yearSaved);
  }

  get yearSavedCaption() {
    return this.yearSavingMonths
      ? `across ${plural(this.yearSavingMonths, "month")}`
      : "nothing saved yet";
  }

  get averageText() {
    return this.yearSavingMonths
      ? this.money(Math.round(this.yearSaved / this.yearSavingMonths))
      : this.money(0);
  }

  get averageCaption() {
    return "in a month you saved";
  }

  get goalStats() {
    const withGoal = this.yearMonths.filter(
      ({ parts, rec }) =>
        rec?.target > 0 && compareMonths(parts, this.today) <= 0
    );
    const met = withGoal.filter(({ rec }) => rec.saved >= rec.target).length;
    return { met, total: withGoal.length };
  }

  get goalsMetText() {
    const { met, total } = this.goalStats;
    return total ? `${met} of ${total}` : "0";
  }

  get goalsMetCaption() {
    return this.goalStats.total
      ? "months with a goal"
      : "set a monthly goal to start";
  }

  get streak() {
    return goalStreak(this.byKey, this.today);
  }

  get streakText() {
    return this.streak ? `🔥 ${plural(this.streak, "month")}` : "0 months";
  }

  get streakCaption() {
    return this.streak
      ? "goals reached in a row"
      : "reach a goal to start a streak";
  }

  get yearMidLabel() {
    return formatMoneyShort(this.yearScale / 2, this.currencyCode);
  }

  get allTimeText() {
    return this.money(this.allTimeSaved);
  }

  get hasAnySavings() {
    return this.months.length > 0;
  }

  // -------------------------------------------------------------- events

  handlePrev() {
    this.view = addMonths(this.view, -1);
  }

  handleNext() {
    if (!this.disableNext) {
      this.view = addMonths(this.view, 1);
    }
  }

  handlePickMonth(event) {
    const { year, month } = event.detail;
    this.view = { year, month };
  }

  handleThisMonth() {
    this.view = { year: this.today.year, month: this.today.month };
  }

  handleSelectMonth(event) {
    const [year, month] = event.currentTarget.dataset.key
      .split("-")
      .map(Number);
    this.view = { year, month };
  }

  /** The most recent goal before the month on screen, to offer as a shortcut. */
  get previousTarget() {
    for (let i = 1; i <= 12; i++) {
      const rec = this.byKey.get(monthKey(addMonths(this.view, -i)));
      if (rec?.target > 0) {
        return rec.target;
      }
    }
    return null;
  }

  async handleSetGoal() {
    const { id, target, remarks } = this.selected;
    const saved = await SavingsGoalForm.open({
      size: "small",
      label: `Savings goal for ${this.viewLabel}`,
      monthStart: toIsoDate(this.view),
      record: { id, target, remarks },
      previousTarget: this.previousTarget,
      currencyCode: this.currencyCode
    });
    if (saved) {
      this.toast(
        saved.target > 0 ? `Goal set for ${this.viewLabel}` : "Goal removed",
        "success"
      );
      await this.loadSavings();
    }
  }

  handleAddDeposit() {
    // This month: today. A past month: its last day (any date can be picked).
    const defaultDate = this.isThisMonth
      ? this.today
      : {
          ...this.view,
          day: daysInMonth(this.view.year, this.view.month)
        };
    this.openDepositForm(undefined, "Add savings", toIsoDate(defaultDate));
  }

  /** Money taken out of the jar, e.g. in an emergency. */
  handleTakeOut() {
    const defaultDate = this.isThisMonth
      ? this.today
      : {
          ...this.view,
          day: daysInMonth(this.view.year, this.view.month)
        };
    this.openDepositForm(
      undefined,
      "Take money out",
      toIsoDate(defaultDate),
      true
    );
  }

  handleEditDeposit(event) {
    const record = this.selected.deposits.find(
      (d) => d.id === event.currentTarget.dataset.id
    );
    if (record) {
      this.openDepositForm(
        record,
        record.isWithdrawal ? "Edit withdrawal" : "Edit deposit",
        record.savedOn,
        record.isWithdrawal === true
      );
    }
  }

  async openDepositForm(record, label, defaultDate, withdrawal = false) {
    const saved = await SavingsDepositForm.open({
      size: "small",
      label,
      record,
      defaultDate,
      maxDate: toIsoDate(this.today),
      currencyCode: this.currencyCode,
      withdrawal,
      // What can be taken out: the jar without this record (when editing).
      available: withdrawal
        ? jarCounts(this.allDeposits, record?.id)
        : undefined
    });
    if (saved) {
      let message;
      if (record) {
        message = withdrawal ? "Withdrawal updated" : "Deposit updated";
      } else {
        message = withdrawal
          ? `${this.money(saved.amount)} taken out of your jar`
          : `${this.money(saved.amount)} added to your jar`;
      }
      this.toast(message, "success");
      // Follow the deposit to its month, in case the date moved it.
      const date = parseIsoDate(saved.savedOn);
      if (date) {
        this.view = { year: date.year, month: date.month };
      }
      await this.loadSavings();
    }
  }

  async handleDeleteDeposit(event) {
    const { id } = event.currentTarget.dataset;
    const record = this.selected.deposits.find((d) => d.id === id);
    if (!record) {
      return;
    }
    const amount = this.money(record.amount ?? depositTotal(record));
    const kind = record.isWithdrawal ? "withdrawal" : "deposit";
    const when = formatDate(parseIsoDate(record.savedOn));
    const confirmed = await LightningConfirm.open({
      label: `Delete ${kind}`,
      message: record.isWithdrawal
        ? `Remove the ${amount} withdrawal of ${when}? The notes go back into the jar.`
        : `Remove the ${amount} deposit of ${when}?`,
      theme: "warning"
    });
    if (!confirmed) {
      return;
    }
    try {
      await deleteDeposit({ recordId: id });
      this.toast(`${amount} ${kind} deleted`, "success");
      await this.loadSavings();
    } catch (e) {
      this.toast(reduceErrors(e), "error");
    }
  }

  toast(title, variant) {
    this.dispatchEvent(new ShowToastEvent({ title, variant }));
  }
}
