import { api } from "lwc";
import LightningModal from "lightning/modal";
import {
  LEAVE_RULES,
  LEAVE_TYPES,
  MONTHS_SHORT,
  POLICIES,
  cycleFor,
  formatDays,
  formatDate,
  formatMonth,
  formatNumber,
  fromSerial,
  parseIsoDate,
  serial,
  todayParts
} from "c/leaveTrackerUtils";

const VIEWS = {
  policies: {
    icon: "📜",
    tone: "planned",
    title: "Leave policies",
    sub: "How many leaves you get, and when they are credited."
  },
  rules: {
    icon: "📋",
    tone: "privilege",
    title: "Leave rules",
    sub: "What to keep in mind when applying for and using leaves."
  }
};

/**
 * Read-only modal for the Leave Tracker's Policies and Leave rules
 * buttons. Usage:
 *   LeaveInfoModal.open({ size: "medium", label, view: "policies" | "rules", today: "YYYY-MM-DD" });
 *
 * A modal (rather than a panel in the page) so the page behind is dimmed
 * and blurred, exactly as when adding a leave. Styled like leaveEntryForm:
 * only <lightning-modal-body> is used, on the shared dark dialog styles.
 */
export default class LeaveInfoModal extends LightningModal {
  /** "policies" or "rules". */
  @api view = "policies";
  /** "YYYY-MM-DD": decides which policy shows as in force. Default today. */
  @api today;

  get todayParts() {
    return parseIsoDate(this.today) || todayParts();
  }

  get meta() {
    return VIEWS[this.view] || VIEWS.policies;
  }

  get isPolicies() {
    return this.meta === VIEWS.policies;
  }

  get heading() {
    return this.meta.title;
  }

  get subheading() {
    return this.meta.sub;
  }

  get badgeIcon() {
    return this.meta.icon;
  }

  get badgeClass() {
    return `avatar tone_${this.meta.tone}`;
  }

  // ------------------------------------------------------------ policies

  get policyCards() {
    const current = cycleFor(this.todayParts)?.policy.id;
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
        ...carryParts(p),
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

  // ----------------------------------------------------------- leave rules

  /** The rules about using leaves, grouped for the Leave rules panel. */
  get ruleGroups() {
    const r = LEAVE_RULES;
    const name = (t) => LEAVE_TYPES[t].label;
    const list = (types) => types.map(name).join(" and ");
    const applying = Object.entries(r.minimumDays).map(([type, days]) => ({
      key: `min-${type}`,
      icon: "📏",
      title: `${name(type)}: at least ${formatDays(days)} at a time`,
      text: `${name(type)} cannot be applied for less than ${formatDays(days)} in one go.`,
      tagClass: `tag tone_${LEAVE_TYPES[type].tone}`,
      tag: LEAVE_TYPES[type].short
    }));
    return [
      {
        key: "applying",
        icon: "🗓️",
        title: "Applying for leave",
        groupClass: `rule-group tone_${
          LEAVE_TYPES[Object.keys(r.minimumDays)[0]]?.tone || "planned"
        }`,
        rules: applying
      },
      {
        key: "notice",
        icon: "⏳",
        title: "Notice period",
        groupClass: "rule-group tone_general",
        figure: String(r.noticePeriodDays),
        figureUnit: "days notice period",
        rules: [
          {
            key: "notice-types",
            icon: "🌿",
            title: `Only ${list(r.noticePeriodTypes)} while serving notice`,
            text: `During the ${r.noticePeriodDays}-day notice period, no other leave type can be used.`,
            tagClass: "tag tone_general",
            tag: r.noticePeriodTypes
              .map((t) => LEAVE_TYPES[t].short)
              .join(" · ")
          }
        ]
      }
    ];
  }

  /** Which leave types can be cashed out or carried forward. */
  /**
   * How carry forward works, step by step, for the policy that has it
   * (from FY 2026–27), plus what happened before it.
   */
  get carrySteps() {
    const policy = POLICIES.find((p) => p.carryForward?.length);
    if (!policy) {
      return [];
    }
    const first = cycleFor(policy.from);
    const second = cycleFor(fromSerial(serial(first.end) + 1));
    const carried = policy.carryForward.map((t) => LEAVE_TYPES[t].label);
    const lapsing = policy.types
      .filter((t) => !policy.carryForward.includes(t))
      .map((t) => LEAVE_TYPES[t].label);
    const earlier = POLICIES.filter((p) => !p.carryForward?.length);
    return [
      {
        key: "end",
        step: "1",
        title: `Leave year ends on ${formatDate(first.end)}`,
        text: `At the end of ${first.label} (and every April–March year after it), whatever is left is checked.`
      },
      {
        key: "carry",
        step: "2",
        title: `${carried.join(" and ")} carry forward`,
        text: `Unused days are added to ${second.label} on ${formatDate(
          second.start
        )}, on top of its own credits, and keep rolling on each year.`
      },
      ...(lapsing.length
        ? [
            {
              key: "lapse",
              step: "3",
              title: `${lapsing.join(" and ")} lapses`,
              text: `Unused ${lapsing.join(" and ")} does not move to the next year.`
            }
          ]
        : []),
      ...earlier.map((p) => ({
        key: `before-${p.id}`,
        step: "↺",
        title: `Before ${formatMonth(policy.from)}: nothing carried`,
        text: `Under the ${p.name.toLowerCase()} (${formatMonth(p.from)} – ${formatMonth(
          p.to
        )}), unused leaves lapsed every December and were credited again each January. ${cycleFor(policy.from).label} started fresh.`
      }))
    ];
  }

  get benefitRows() {
    const r = LEAVE_RULES;
    const mark = (yes) => ({
      symbol: yes ? "✓" : "✕",
      text: yes ? "Yes" : "No",
      markClass: `mark ${yes ? "mark_yes" : "mark_no"}`
    });
    return ["General", "Privilege"].map((type) => ({
      key: type,
      label: LEAVE_TYPES[type].label,
      icon: LEAVE_TYPES[type].icon,
      rowClass: `benefit tone_${LEAVE_TYPES[type].tone}`,
      encash: mark(r.encashable.includes(type)),
      carry: mark(r.carryForward.includes(type))
    }));
  }

  handleDone() {
    this.close();
  }
}

/** Policy card footer line about carry forward. */
function carryParts(p) {
  const carried = (p.carryForward || []).map((t) => LEAVE_TYPES[t].label);
  if (!carried.length) {
    return {
      carry: "Unused leaves lapse at the end of each leave year",
      carryClass: "policy__carry policy__carry_lapse"
    };
  }
  const lapsing = p.types
    .filter((t) => !p.carryForward.includes(t))
    .map((t) => LEAVE_TYPES[t].label);
  return {
    carry: `${carried.join(" and ")} carry forward to the next year${
      lapsing.length ? ` · ${lapsing.join(", ")} lapses` : ""
    }`,
    carryClass: "policy__carry"
  };
}
