import { LightningElement, api } from "lwc";
import { ShowToastEvent } from "lightning/platformShowToastEvent";
import getLeaves from "@salesforce/apex/LeaveTrackerController.getLeaves";
import LeaveEntryForm from "c/leaveEntryForm";
import LeaveInfoModal from "c/leaveInfoModal";
import LeaveDetailModal from "c/leaveDetailModal";
import {
  LEAVE_TYPES,
  carryTarget,
  compareDates,
  cycleBalances,
  cycleFor,
  cycleTotals,
  formatDate,
  formatDayShort,
  formatDays,
  formatMonth,
  formatNumber,
  fromSerial,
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
 *   header        title, "balances as of" date, Policies, Leave rules,
 *                 Add leave (all three open a modal over a blurred page)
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
  isLoading = false;
  error;

  _midnightTimer;
  _onVisibilityChange = () => {
    if (document.visibilityState === "visible") {
      this.refreshToday();
    }
  };

  connectedCallback() {
    this.loadLeaves();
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
      const total = t.entitlement + t.carriedIn;
      const pct = total ? Math.min(100, Math.round((t.used / total) * 100)) : 0;
      return {
        key: c.key,
        label: c.label,
        range: c.rangeLabel,
        policy: c.policy.name,
        usedText: `${formatNumber(t.used)} of ${formatNumber(total)} used`,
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
      const parts = ["Ended"];
      if (c.totals.carryOut) {
        parts.push(`${formatDays(c.totals.carryOut)} carried forward`);
      }
      if (c.totals.lapsed) {
        parts.push(`${formatDays(c.totals.lapsed)} lapsed`);
      }
      if (parts.length === 1) {
        parts.push("every day used");
      }
      return parts.join(" · ");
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
    const target = carryTarget(c);
    let last;
    if (past && target) {
      last = {
        key: "carried",
        label: "Carried forward",
        value: formatNumber(t.carryOut),
        hint: t.lapsed
          ? `To ${target.label} · ${formatDays(t.lapsed)} lapsed`
          : `To ${target.label}`,
        tone: "stat stat_carried"
      };
    } else if (past) {
      last = {
        key: "lapsed",
        label: "Lapsed",
        value: formatNumber(t.lapsed),
        hint: "Left unused when the year ended",
        tone: "stat stat_lapsed"
      };
    } else {
      last = {
        key: "available",
        label: "Available now",
        value: formatNumber(t.available),
        hint: t.available < 0 ? "Over the balance" : "Ready to use",
        tone: `stat stat_available${t.available < 0 ? " stat_over" : ""}`
      };
    }
    const forYear = `of ${formatNumber(t.entitlement)} for the year`;
    return [
      {
        key: "credited",
        label: past ? "Credited" : "Credited so far",
        value: formatNumber(t.credited),
        hint: t.carriedIn
          ? `${forYear} + ${formatNumber(t.carriedIn)} carried in`
          : forYear,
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
    const cycle = this.selectedCycle;
    const target = carryTarget(cycle);
    return cycle.balances.map((b) => {
      const over = b.available < 0;
      const base = b.carriedIn + (b.credited || b.entitlement);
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
        value: formatNumber(pastValue(b, past)),
        unit: pastUnit(b, past),
        creditedLabel: past
          ? `${formatNumber(b.entitlement)} credited`
          : `of ${formatNumber(b.credited)} credited`,
        carriedInLabel: b.carriedIn
          ? `+ ${formatNumber(b.carriedIn)} carried in`
          : "",
        yearLabel: `${formatNumber(b.entitlement)} a year`,
        takenLabel: `Taken ${formatNumber(b.taken)}`,
        bookedLabel: `Booked ${formatNumber(b.booked)}`,
        hasBooked: b.booked > 0,
        overLabel: over ? `${formatDays(-b.available)} over the balance` : "",
        next,
        hasNext: Boolean(next),
        ...yearEndParts(b, cycle, target, past),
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
    const tiles = c.credits.map((credit) => {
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
    return [...this.carryInTiles(c), ...tiles, ...this.yearEndTiles(c)];
  }

  /** "Carried in" tile at the start of a year that brought days forward. */
  carryInTiles(c) {
    const carried = c.balances.filter((b) => b.carriedIn > 0);
    if (!carried.length) {
      return [];
    }
    const previous = cycleFor(fromSerial(serial(c.start) - 1));
    return [
      {
        key: "carry-in",
        label: "↪ Carried in",
        date: formatDate(c.start),
        period: previous ? `From ${previous.label}` : "",
        tileClass: "credit credit_carry",
        status: "Brought forward",
        amounts: carried.map((b) => ({
          key: b.type,
          text: `+${formatNumber(b.carriedIn)} ${b.short}`,
          title: `${formatNumber(b.carriedIn)} ${b.label} carried in`,
          chipClass: `amount tone_${b.tone}`
        })),
        usedLabel: ""
      }
    ];
  }

  /**
   * "Year end" tile for a policy with carry forward: what moves to the
   * next leave year (or will, going by today's bookings) and what lapses.
   */
  yearEndTiles(c) {
    const target = carryTarget(c);
    if (!target) {
      return [];
    }
    const ended = this.stateOf(c) === "past";
    const lapsing = c.balances.filter((b) => !b.carries).map((b) => b.label);
    return [
      {
        key: "year-end",
        label: "Year end",
        date: formatDate(c.end),
        period: `Carries to ${target.label}`,
        tileClass: `credit credit_yearend${ended ? " credit_ended" : ""}`,
        status: ended ? "Carried forward" : "If unused",
        amounts: c.balances
          .filter((b) => b.carries)
          .map((b) => ({
            key: b.type,
            text: `→ ${formatNumber(b.carryOut)} ${b.short}`,
            title: `${formatNumber(b.carryOut)} ${b.label} ${
              ended ? "carried" : "would carry"
            } to ${target.label}`,
            chipClass: `amount tone_${b.tone}`
          })),
        usedLabel: lapsing.length
          ? `${lapsing.join(", ")} ${ended ? "lapsed" : "lapses"} if unused`
          : ""
      }
    ];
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
          openLabel: `${type.label} on ${formatDate(start)}, ${formatDays(
            days
          )}: open details`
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

  // -------------------------------------------------------------- events

  handleYear(event) {
    this.selectedKey = event.currentTarget.dataset.key;
    this.typeFilter = "";
  }

  /** Policies and Leave rules open in a modal, like Add leave. */
  handlePolicies() {
    this.openInfo("policies", "Leave policies");
  }

  handleRules() {
    this.openInfo("rules", "Leave rules");
  }

  openInfo(view, label) {
    LeaveInfoModal.open({
      size: "medium",
      label,
      view,
      today: toIsoDate(this.today)
    });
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

  /**
   * A leave card opens its details in a small modal, with Edit and Delete
   * there. Delete is confirmed and done inside that modal.
   */
  async handleOpenLeave(event) {
    const record = this.leaves.find(
      (l) => l.id === event.currentTarget.dataset.id
    );
    if (!record) {
      return;
    }
    const result = await LeaveDetailModal.open({
      size: "small",
      label: "Leave details",
      record,
      leaves: this.leaves,
      today: toIsoDate(this.today)
    });
    if (result?.action === "edit") {
      await this.openForm(record, "Edit leave");
    } else if (result?.action === "deleted") {
      this.toast("Leave deleted", "success");
      await this.loadLeaves();
    }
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

/** The big number on a balance card of an ended year: carried or lapsed. */
function pastValue(b, past) {
  if (!past) {
    return b.available;
  }
  return b.carries ? b.carryOut : b.lapsed;
}

function pastUnit(b, past) {
  if (!past) {
    return "days left";
  }
  return b.carries ? "carried forward" : "lapsed";
}

/**
 * What happens to a type at the end of a year whose policy carries leaves
 * forward: carries to the next year, or lapses. Nothing for other policies.
 */
function yearEndParts(b, cycle, target, past) {
  if (!target || past) {
    return { hasYearEnd: false };
  }
  return {
    hasYearEnd: true,
    yearEndLabel: b.carries ? "Carries forward" : "Lapses",
    yearEndText: b.carries
      ? `${formatDays(b.carryOut)} to ${target.label}`
      : `On ${formatDate(cycle.end)} if unused`,
    yearEndClass: `yearend${b.carries ? " yearend_carry" : " yearend_lapse"}`
  };
}
