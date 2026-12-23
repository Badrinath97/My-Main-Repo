import { api } from "lwc";
import LightningModal from "lightning/modal";
import {
  ageGap,
  calculateAge,
  formatDate,
  formatNumber,
  initialsOf,
  parseIsoDate,
  plural,
  relationGroup,
  todayParts
} from "c/ageTrackerUtils";

/**
 * Compare two people's ages. Usage:
 *   await AgeCompareModal.open({ size: 'small', label, people, firstId });
 * `people` are the AgeProfileData records already loaded by ageTracker (no
 * server call is needed); `firstId` optionally pre-selects Person 1, e.g.
 * when opened from a card's "Compare with..." menu item.
 *
 * The result updates as soon as two different people are chosen. The gap is
 * calculated by ageGap with the same month rules as the cards, so "older by
 * 1 month, 1 day" always agrees with the two ages shown.
 */
export default class AgeCompareModal extends LightningModal {
  /** AgeProfileData[] to choose from. */
  @api people = [];
  /** Optional Id to pre-select as Person 1. */
  @api firstId;

  aId = "";
  bId = "";
  today = todayParts();

  connectedCallback() {
    if (this.people.some((p) => p.id === this.firstId)) {
      this.aId = this.firstId;
    }
  }

  // ------------------------------------------------------------ choices

  /** People sorted by name, each with a ready-made label. */
  get sortedPeople() {
    return [...(this.people || [])]
      .filter((p) => parseIsoDate(p.birthDate))
      .sort((x, y) => (x.name || "").localeCompare(y.name || ""));
  }

  /** Options for one select; the person chosen in the other one is disabled. */
  optionsFor(selectedId, otherId) {
    return this.sortedPeople.map((p) => ({
      value: p.id,
      label:
        p.relationLabel || p.relationship
          ? `${p.name} · ${p.relationLabel || p.relationship}`
          : p.name,
      selected: boolAttr(p.id === selectedId),
      disabled: boolAttr(p.id === otherId)
    }));
  }

  get optionsA() {
    return this.optionsFor(this.aId, this.bId);
  }

  get optionsB() {
    return this.optionsFor(this.bId, this.aId);
  }

  get noneA() {
    return boolAttr(!this.aId);
  }

  get noneB() {
    return boolAttr(!this.bId);
  }

  get personA() {
    return this.describe(this.aId);
  }

  get personB() {
    return this.describe(this.bId);
  }

  /** A chosen person as shown in their slot: avatar, relation and age today. */
  describe(id) {
    const p = this.sortedPeople.find((x) => x.id === id);
    if (!p) {
      return null;
    }
    const birth = parseIsoDate(p.birthDate);
    const age = calculateAge(birth, this.today);
    return {
      ...p,
      birth,
      age,
      initials: initialsOf(p.name),
      cardClass: `who tone_${relationGroup(p.relationship)}`,
      bornLabel: `Born ${formatDate(birth)}`,
      ageLabel: age
        ? `${age.years}y ${age.months}m ${age.days}d old`
        : "Not born yet"
    };
  }

  /** Swapping needs at least one person chosen. */
  get swapDisabled() {
    return !(this.aId || this.bId);
  }

  get sameChosen() {
    return Boolean(this.aId) && this.aId === this.bId;
  }

  // ------------------------------------------------------------- result

  /** The comparison, or null until two different people are chosen. */
  get result() {
    const a = this.personA;
    const b = this.personB;
    if (!a || !b || this.sameChosen) {
      return null;
    }
    const gap = ageGap(a.birth, b.birth);
    if (!gap) {
      return null;
    }
    if (!gap.older) {
      return {
        same: true,
        headline: `${a.name} and ${b.name} are exactly the same age`,
        detail: `Both were born on ${formatDate(a.birth)}.`
      };
    }
    const [older, younger] = gap.older === "a" ? [a, b] : [b, a];
    const parts = [
      plural(gap.years, "year"),
      plural(gap.months, "month"),
      plural(gap.days, "day")
    ];
    const facts = [
      `${formatNumber(gap.totalDays)} days`,
      `${formatNumber(Math.floor(gap.totalDays / 7))} weeks`,
      `${formatNumber(gap.totalMonths)} months`
    ];
    // "2.1x as old" only makes sense once the younger person has had a day.
    const ratio =
      younger.age && younger.age.totalDays > 0
        ? older.age.totalDays / younger.age.totalDays
        : null;
    return {
      same: false,
      olderName: older.name,
      youngerName: younger.name,
      headline: `${older.name} is older than ${younger.name} by`,
      years: gap.years,
      months: gap.months,
      days: gap.days,
      yearsUnit: gap.years === 1 ? "year" : "years",
      monthsUnit: gap.months === 1 ? "month" : "months",
      daysUnit: gap.days === 1 ? "day" : "days",
      facts: facts.join(" · "),
      bornLine: `When ${younger.name} was born, ${older.name} was already ${parts[0]}, ${parts[1]} and ${parts[2]} old.`,
      ratioLine: ratio
        ? `Right now ${older.name} is ${ratio.toFixed(ratio < 10 ? 2 : 1)}× as old as ${younger.name}.`
        : null
    };
  }

  get hasResult() {
    return Boolean(this.result);
  }

  get hint() {
    if (this.sortedPeople.length < 2) {
      return "Add at least two people to compare their ages.";
    }
    if (!this.aId && !this.bId) {
      return "Choose two people to see who is older and by exactly how much.";
    }
    return "Now choose the second person.";
  }

  // ------------------------------------------------------------- events

  handleChoose(event) {
    const { slot } = event.target.dataset;
    const value = event.target.value;
    if (slot === "a") {
      this.aId = value;
    } else {
      this.bId = value;
    }
  }

  handleSwap() {
    [this.aId, this.bId] = [this.bId, this.aId];
  }

  handleClose() {
    this.close();
  }
}

/**
 * Value for a boolean attribute on a native <option>: true, or null to leave
 * it out. LWC writes false as the text "false", which the browser still
 * reads as present (every option would be disabled / selected).
 */
function boolAttr(on) {
  return on ? true : null;
}
