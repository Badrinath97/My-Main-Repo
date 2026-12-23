import { LightningElement, api } from "lwc";
import { ShowToastEvent } from "lightning/platformShowToastEvent";
import LightningConfirm from "lightning/confirm";
import getLeaves from "@salesforce/apex/LeaveTrackerController.getLeaves";
import deleteLeave from "@salesforce/apex/LeaveTrackerController.deleteLeave";
import LeaveEntryForm from "c/leaveEntryForm";
import {
  LEAVE_TYPES,
  MONTHS_SHORT,
  POLICIES,
  compareDates,
  cycleBalances,
  cycleFor,
  cycleTotals,
  formatDate,
  formatDayShort,
  formatDays,
  formatMonth,
  formatNumber,
  leavesIn,
  listCycles,
  msUntilMidnight,
  parseIsoDate,
  reduceErrors,
  serial,
  toIsoDate,
  todayParts,
  weekdayShort
} from "c/leaveTrackerUtils";

/**
 * Leave Tracker: office leave balances for every leave year, worked out
 * from the leave policies (see leaveTrackerUtils.POLICIES) and the leaves
 * recorded.
 *
 * Layout, top to bottom:
 *   header        title, "balances as of" date, Policies, Add leave
 *   policies      the two policies explained (toggled by Policies)
 *   leave years   one tile per year since Jan 2023; pick one to see it
 *   balances      the chosen year: totals, a card per leave type, credits
 *   leaves        the leaves in that year: search, type chips, cards
 *
 * Balances depend on today (credits arrive at the start of each quarter
 * or half; a booked leave becomes taken on its first day), so `today` is
 * component state, refreshed at local midnight and when the tab is shown
 * again, as in the Age Tracker.
 */
export default class LeaveTracker extends LightningElement {
  @api cardTitle = "My Leaves";
  @api hideAddButton = false;

  leaves = [];
  today = todayParts();
  /** Key of the leave year being shown; defaults to the current one. */
  selectedKey;
  typeFilter = "";
  searchTerm = "";
  /** Id of the leave whose ⋮ menu is open. */
  openMenuId;
  showPolicies = false;
  isLoading = false;
  error;

  _midnightTimer;
  _onDocumentClick = () => {
    this.openMenuId = undefined;
  };
  _onVisibilityChange = () => {
    if (document.visibilityState === "visible") {
      this.refreshToday();
    }
  };

  connectedCallback() {
    this.loadLeaves();
    this.scheduleMidnight();
    document.addEventListener("visibilitychange", this._onVisibilityChange);
    document.addEventListener("click", this._onDocumentClick);
  }

  disconnectedCallback() {
    clearTimeout(this._midnightTimer);
    document.removeEventListener("visibilitychange", this._onVisibilityChange);
    document.removeEventListener("click", this._onDocumentClick);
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

  refreshToday() {
    const now = todayParts();
    if (compareDates(now, this.today) !== 0) {
      this.today = now;
    }
  }

  // ---------------------------------------------------------------- data

  async loadLeaves() {
    this.isLoading = true;
    try {
      this.leaves = (await getLeaves()) || [];
      this.error = undefined;
    } catch (e) {
      this.error = reduceErrors(e);
    } finally {
      this.isLoading = false;
    }
  }

  /** Every leave year with its balances, oldest first. */
  get cycles() {
    return listCycles(this.today, this.leaves).map((cycle) => {
      const balances = cycleBalances(cycle, this.leaves, this.today);
      return { ...cycle, balances, totals: cycleTotals(balances) };
    });
  }

  get currentKey() {
    return cycleFor(this.today)?.key;
  }

  get selectedCycle() {
    const cycles = this.cycles;
    return (
      cycles.find((c) => c.key === this.selectedKey) ||
      cycles.find((c) => c.key === this.currentKey) ||
      cycles[cycles.length - 1]
    );
  }

  get hasCycles() {
    return this.cycles.length > 0;
  }

  /** Where a leave year stands: 'past', 'current' or 'future'. */
  stateOf(cycle) {
    if (compareDates(this.today, cycle.end) > 0) {
      return "past";
    }
    return compareDates(this.today, cycle.start) < 0 ? "future" : "current";
  }

  // --------------------------------------------------------- leave years

  get cycleTiles() {
    const selected = this.selectedCycle;
    return this.cycles.map((c) => {
      const state = this.stateOf(c);
      const on = c.key === selected.key;
      const t = c.totals;
      const pct = t.entitlement
        ? Math.min(100, Math.round((t.used / t.entitlement) * 100))
        : 0;
      return {
        key: c.key,
        label: c.label,
        range: c.rangeLabel,
        policy: c.policy.name,
        usedText: `${formatNumber(t.used)} of ${formatNumber(t.entitlement)} used`,
        badge: { past: "Ended", current: "Now", future: "Ahead" }[state],
        badgeClass: `year__badge year__badge_${state}`,
        tileClass: `year year_${c.policy.id}${on ? " year_on" : ""}`,
        pressed: String(on),
        barStyle: `width:${pct}%`,
        title: `Show ${c.label} (${c.rangeLabel})`
      };
    });
  }

  // ------------------------------------------------------------ the year

  get yearHeading() {
    return this.selectedCycle.label;
  }

  get yearRange() {
    const c = this.selectedCycle;
    return `${formatDate(c.start)} – ${formatDate(c.end)}`;
  }

  get yearPolicy() {
    const p = this.selectedCycle.policy;
    return `${p.name} · ${p.cadence.toLowerCase()}`;
  }

  get yearStatus() {
    const c = this.selectedCycle;
    const state = this.stateOf(c);
    if (state === "past") {
      return c.totals.lapsed
        ? `Ended · ${formatDays(c.totals.lapsed)} lapsed`
        : "Ended · every day used";
    }
    if (state === "future") {
      return `Starts ${formatDate(c.start)}`;
    }
    const left = serial(c.end) - serial(this.today);
    return left === 0
      ? "Last day of this leave year"
      : `${left} ${left === 1 ? "day" : "days"} left in this leave year`;
  }

  get yearStatusClass() {
    return `pill pill_${this.stateOf(this.selectedCycle)}`;
  }

  get isPastYear() {
    return this.stateOf(this.selectedCycle) === "past";
  }

  /** The four headline numbers of the chosen year. */
  get stats() {
    const c = this.selectedCycle;
    const t = c.totals;
    const past = this.isPastYear;
    const last = past
      ? {
          key: "lapsed",
          label: "Lapsed",
          value: formatNumber(t.lapsed),
          hint: "Left unused when the year ended",
          tone: "stat stat_lapsed"
        }
      : {
          key: "available",
          label: "Available now",
          value: formatNumber(t.available),
          hint: t.available < 0 ? "Over the balance" : "Ready to use",
          tone: `stat stat_available${t.available < 0 ? " stat_over" : ""}`
        };
    return [
      {
        key: "credited",
        label: past ? "Credited" : "Credited so far",
        value: formatNumber(t.credited),
        hint: `of ${formatNumber(t.entitlement)} for the year`,
        tone: "stat"
      },
      {
        key: "taken",
        label: "Taken",
        value: formatNumber(t.taken),
        hint: "Leaves that have started",
        tone: "stat"
      },
      {
        key: "booked",
        label: "Booked ahead",
        value: formatNumber(t.booked),
        hint: "Leaves still to come",
        tone: "stat"
      },
      last
    ];
  }

  /** One card per leave type of the chosen year. */
  get balanceCards() {
    const past = this.isPastYear;
    return this.selectedCycle.balances.map((b) => {
      const over = b.available < 0;
      const base = b.credited || b.entitlement;
      const pct = base ? Math.min(100, Math.round((b.used / base) * 100)) : 0;
      let next = "";
      if (b.nextCredit) {
        next = `+${formatNumber(b.nextCredit.amount)} on ${formatDate(b.nextCredit.date)}`;
      } else if (!past) {
        next = "Fully credited for the year";
      }
      return {
        key: b.type,
        icon: b.icon,
        label: b.label,
        short: b.short,
        cardClass: `balance tone_${b.tone}${over ? " balance_over" : ""}`,
        value: formatNumber(past ? b.lapsed : b.available),
        unit: past ? "lapsed" : "days left",
        creditedLabel: past
          ? `${formatNumber(b.entitlement)} credited`
          : `of ${formatNumber(b.credited)} credited`,
        yearLabel: `${formatNumber(b.entitlement)} a year`,
        takenLabel: `Taken ${formatNumber(b.taken)}`,
        bookedLabel: `Booked ${formatNumber(b.booked)}`,
        hasBooked: b.booked > 0,
        overLabel: over ? `${formatDays(-b.available)} over the balance` : "",
        next,
        hasNext: Boolean(next),
        barStyle: `width:${pct}%`,
        barLabel: `${formatNumber(b.used)} of ${formatNumber(base)} used`
      };
    });
  }

  /** The credits of the chosen year, with what was used in each period. */
  get creditTiles() {
    const c = this.selectedCycle;
    const mine = leavesIn(c, this.leaves);
    let nextFound = false;
    return c.credits.map((credit) => {
      const arrived = compareDates(credit.date, this.today) <= 0;
      let state = "done";
      if (!arrived) {
        state = nextFound ? "later" : "next";
        nextFound = true;
      }
      const used = mine
        .filter((l) => {
          const s = parseIsoDate(l.startDate);
          return (
            compareDates(s, credit.date) >= 0 &&
            compareDates(s, credit.periodEnd) <= 0
          );
        })
        .reduce((t, l) => t + (Number(l.days) || 0), 0);
      return {
        key: toIsoDate(credit.date),
        label: credit.label,
        date: formatDate(credit.date),
        period: `${formatMonth(credit.date).slice(0, 3)} – ${formatMonth(
          credit.periodEnd
        )}`,
        tileClass: `credit credit_${state}`,
        status: { done: "Credited", next: "Next", later: "Upcoming" }[state],
        amounts: Object.entries(credit.amounts).map(([type, amount]) => ({
          key: type,
          text: `+${formatNumber(amount)} ${LEAVE_TYPES[type].short}`,
          title: `${formatNumber(amount)} ${LEAVE_TYPES[type].label}`,
          chipClass: `amount tone_${LEAVE_TYPES[type].tone}`
        })),
        usedLabel: used ? `${formatDays(used)} used in this period` : ""
      };
    });
  }

  // -------------------------------------------------------------- leaves

  /** The chosen year's leaves as cards, newest first. */
  get yearLeaves() {
    const today = this.today;
    return leavesIn(this.selectedCycle, this.leaves)
      .map((l) => {
        const start = parseIsoDate(l.startDate);
        const end = parseIsoDate(l.endDate) || start;
        const type = LEAVE_TYPES[l.leaveType] || {
          label: l.leaveType,
          short: "",
          tone: "planned",
          icon: "📅"
        };
        const single = compareDates(start, end) === 0;
        const days = Number(l.days) || 0;
        const status = statusOf(start, end, today);
        return {
          ...l,
          start,
          typeLabel: type.label,
          icon: type.icon,
          cardClass: `leave tone_${type.tone} leave_${status.key}`,
          dayNumber: String(start.day),
          monthLabel: formatMonth(start).slice(0, 3),
          weekday: weekdayShort(start),
          title: single
            ? `${formatDayShort(start)} ${start.year}`
            : `${formatDayShort(start)} → ${formatDayShort(end)} ${end.year}`,
          daysValue: formatNumber(days),
          daysUnit: days === 0.5 ? "half day" : days <= 1 ? "day" : "days",
          status: status.label,
          statusClass: `pill pill_${status.key}`,
          menuOpen: l.id === this.openMenuId,
          menuExpanded: String(l.id === this.openMenuId),
          menuLabel: `Actions for the leave on ${formatDate(start)}`
        };
      })
      .sort((a, b) => compareDates(b.start, a.start));
  }

  get visibleLeaves() {
    const term = this.searchTerm.trim().toLowerCase();
    return this.yearLeaves.filter(
      (l) =>
        (!this.typeFilter || l.leaveType === this.typeFilter) &&
        (!term ||
          (l.notes || "").toLowerCase().includes(term) ||
          l.typeLabel.toLowerCase().includes(term) ||
          l.title.toLowerCase().includes(term) ||
          (l.name || "").toLowerCase().includes(term))
    );
  }

  get hasYearLeaves() {
    return this.yearLeaves.length > 0;
  }

  get hasVisibleLeaves() {
    return this.visibleLeaves.length > 0;
  }

  get leavesHeading() {
    return `Leaves in ${this.selectedCycle.label}`;
  }

  get countLabel() {
    const sum = (list) => list.reduce((t, l) => t + (Number(l.days) || 0), 0);
    const all = this.yearLeaves;
    const shown = this.visibleLeaves;
    const leaves = (n) => (n === 1 ? "1 leave" : `${n} leaves`);
    return shown.length === all.length
      ? `${leaves(all.length)} · ${formatDays(sum(all))}`
      : `${shown.length} of ${leaves(all.length)} · ${formatDays(sum(shown))}`;
  }

  /** "All" plus one chip per leave type of the year, with counts. */
  get typeChips() {
    const counts = new Map();
    for (const l of this.yearLeaves) {
      counts.set(l.leaveType, (counts.get(l.leaveType) || 0) + 1);
    }
    const chip = (value, label, count, tone) => {
      const selected = this.typeFilter === value;
      return {
        key: value || "__all",
        value,
        label,
        count,
        pressed: String(selected),
        chipClass: `chip tone_${tone}${selected ? " chip_selected" : ""}`
      };
    };
    return [
      chip("", "All", this.yearLeaves.length, "all"),
      ...this.selectedCycle.policy.types.map((t) =>
        chip(t, LEAVE_TYPES[t].label, counts.get(t) || 0, LEAVE_TYPES[t].tone)
      )
    ];
  }

  // ------------------------------------------------------------ policies

  get policyCards() {
    const current = cycleFor(this.today)?.policy.id;
    return POLICIES.map((p) => {
      const perYear = {};
      for (const c of p.credits) {
        for (const [type, amount] of Object.entries(c.amounts)) {
          perYear[type] = (perYear[type] || 0) + amount;
        }
      }
      const total = Object.values(perYear).reduce((t, n) => t + n, 0);
      const first = p.credits[0].amounts;
      return {
        key: p.id,
        name: p.name,
        isCurrent: p.id === current,
        cardClass: `policy${p.id === current ? " policy_current" : ""}`,
        when: p.to
          ? `${formatMonth(p.from)} – ${formatMonth(p.to)}`
          : `From ${formatMonth(p.from)}`,
        cycle:
          p.yearStartMonth === 1
            ? "Leave year: January – December"
            : "Leave year: April – March",
        cadence: `${p.cadence}: ${p.credits
          .map((c) => MONTHS_SHORT[(p.yearStartMonth - 1 + c.month) % 12])
          .join(", ")}`,
        total: `${formatNumber(total)} leaves a year`,
        rows: p.types.map((t) => ({
          key: t,
          label: LEAVE_TYPES[t].label,
          tone: `policy__row tone_${LEAVE_TYPES[t].tone}`,
          perYear: formatNumber(perYear[t]),
          perCredit: p.credits.every((c) => c.amounts[t] === first[t])
            ? `${formatNumber(first[t])} each ${p.periodPrefix === "Q" ? "quarter" : "half"}`
            : `${formatNumber(first[t])} at the start of the year`
        }))
      };
    });
  }

  // ---------------------------------------------------------- display misc

  get hasTitle() {
    return Boolean(this.cardTitle);
  }

  get todayLabel() {
    return `${weekdayShort(this.today)}, ${formatDate(this.today)}`;
  }

  get showAddButton() {
    return !this.hideAddButton;
  }

  get policiesPressed() {
    return String(this.showPolicies);
  }

  get policiesButtonLabel() {
    return this.showPolicies ? "Hide policies" : "Policies";
  }

  // -------------------------------------------------------------- events

  handleYear(event) {
    this.selectedKey = event.currentTarget.dataset.key;
    this.typeFilter = "";
    this.openMenuId = undefined;
  }

  handlePolicies() {
    this.showPolicies = !this.showPolicies;
  }

  handleSearch(event) {
    this.searchTerm = event.target.value || "";
  }

  handleChip(event) {
    const { value } = event.currentTarget.dataset;
    this.typeFilter = this.typeFilter === value ? "" : value;
  }

  handleClearFilters() {
    this.searchTerm = "";
    this.typeFilter = "";
  }

  handleKeydown(event) {
    if (event.key === "Escape") {
      this.openMenuId = undefined;
    }
  }

  handleMenuToggle(event) {
    event.stopPropagation();
    const { id } = event.currentTarget.dataset;
    this.openMenuId = this.openMenuId === id ? undefined : id;
  }

  /** New leaves start on today, or on the first day of the year being viewed. */
  handleAdd() {
    const c = this.selectedCycle;
    const inYear =
      c &&
      compareDates(this.today, c.start) >= 0 &&
      compareDates(this.today, c.end) <= 0;
    const day = !c || inYear ? this.today : c.start;
    this.openForm(undefined, "Add a leave", toIsoDate(day));
  }

  handleEdit(event) {
    event.stopPropagation();
    this.openMenuId = undefined;
    const record = this.leaves.find(
      (l) => l.id === event.currentTarget.dataset.id
    );
    if (record) {
      this.openForm(record, "Edit leave");
    }
  }

  handleDelete(event) {
    event.stopPropagation();
    this.openMenuId = undefined;
    this.removeLeave(event.currentTarget.dataset.id);
  }

  async openForm(record, label, defaultDate) {
    const saved = await LeaveEntryForm.open({
      size: "small",
      label,
      record,
      leaves: this.leaves,
      defaultDate
    });
    if (saved) {
      this.toast(
        `${LEAVE_TYPES[saved.leaveType]?.label || "Leave"} saved`,
        "success"
      );
      await this.loadLeaves();
      // Show the year the leave was saved in.
      const start = parseIsoDate(saved.startDate);
      const cycle = start && cycleFor(start);
      if (cycle) {
        this.selectedKey = cycle.key;
      }
    }
  }

  async removeLeave(id) {
    const record = this.leaves.find((l) => l.id === id);
    if (!record) {
      return;
    }
    const start = parseIsoDate(record.startDate);
    const confirmed = await LightningConfirm.open({
      label: "Delete leave",
      message: `Remove the ${LEAVE_TYPES[record.leaveType]?.label || "leave"} on ${formatDate(
        start
      )} (${formatDays(Number(record.days) || 0)})? Its days go back to the balance.`,
      theme: "warning"
    });
    if (!confirmed) {
      return;
    }
    try {
      await deleteLeave({ recordId: id });
      this.toast("Leave deleted", "success");
      await this.loadLeaves();
    } catch (e) {
      this.toast(reduceErrors(e), "error");
    }
  }

  toast(title, variant) {
    this.dispatchEvent(new ShowToastEvent({ title, variant }));
  }
}

/** Taken, on leave today, or still ahead ("Tomorrow", "In 12 days"). */
function statusOf(start, end, today) {
  if (compareDates(today, end) > 0) {
    return { key: "taken", label: "Taken" };
  }
  if (compareDates(today, start) >= 0) {
    return { key: "today", label: "On leave today" };
  }
  const days = serial(start) - serial(today);
  return {
    key: "upcoming",
    label: days === 1 ? "Tomorrow" : `In ${days} days`
  };
}
