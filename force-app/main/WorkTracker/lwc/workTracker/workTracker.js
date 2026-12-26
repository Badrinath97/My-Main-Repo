import { LightningElement, api } from "lwc";
import { ShowToastEvent } from "lightning/platformShowToastEvent";
import LightningConfirm from "lightning/confirm";
import getExperiences from "@salesforce/apex/WorkTrackerController.getExperiences";
import deleteExperience from "@salesforce/apex/WorkTrackerController.deleteExperience";
import deleteRevision from "@salesforce/apex/WorkTrackerController.deleteRevision";
import WorkCompanyForm from "c/workCompanyForm";
import WorkRevisionForm from "c/workRevisionForm";
import {
  buildModel,
  careerSegments,
  compareDates,
  formatChange,
  formatDate,
  formatDuration,
  formatInr,
  formatLpa,
  formatPercent,
  msUntilMidnight,
  plural,
  reduceErrors,
  todayParts
} from "c/workTrackerUtils";

// Each company keeps its colour (oldest first) in the strip and on its card.
const COMPANY_TONES = 5;

const toneOf = (company) => `tone_c${company.index % COMPANY_TONES}`;
const hikeTone = (hike) => (hike.amount < 0 ? "tone_down" : "tone_up");

/**
 * Work Tracker: total experience, every company with its dates and
 * designations, and the salary history with the hike in each appraisal.
 *
 * Layout, top to bottom:
 *   header     title, "as of" date, Add company
 *   hero       total experience with a strip of companies; current CTC,
 *              take-home and last hike
 *   stats      companies, promotions, average hike, CTC growth
 *   companies  a card each: facts, then the salary and designation history
 *
 * Everything is worked out in the browser (workTrackerUtils.buildModel).
 * `today` is refreshed at local midnight and whenever the tab becomes visible
 * again, so a page left open keeps counting.
 */
export default class WorkTracker extends LightningElement {
  @api cardTitle = "My Work Experience";
  /** Read-only view: hides the add, edit and delete buttons. */
  @api hideAddButton = false;

  records = [];
  today = todayParts();
  model = buildModel([], this.today);
  isLoading = false;
  error;

  _midnightTimer;
  _onVisibilityChange = () => {
    if (document.visibilityState === "visible") {
      this.refreshToday();
    }
  };

  connectedCallback() {
    this.load();
    this.scheduleMidnight();
    document.addEventListener("visibilitychange", this._onVisibilityChange);
  }

  disconnectedCallback() {
    clearTimeout(this._midnightTimer);
    document.removeEventListener("visibilitychange", this._onVisibilityChange);
  }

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
      this.model = buildModel(this.records, now);
    }
  }

  async load() {
    this.isLoading = true;
    try {
      this.records = (await getExperiences()) || [];
      this.model = buildModel(this.records, this.today);
      this.error = undefined;
    } catch (e) {
      this.error = reduceErrors(e);
    } finally {
      this.isLoading = false;
    }
  }

  // ------------------------------------------------------------- display

  get canEdit() {
    return !this.hideAddButton;
  }

  get hasCompanies() {
    return this.model.companies.length > 0;
  }

  get showEmptyState() {
    return !this.hasCompanies && !this.isLoading && !this.error;
  }

  get todayLabel() {
    return formatDate(this.today);
  }

  get totalParts() {
    const { years, months, days } = this.model.total;
    return [
      { value: years, unit: years === 1 ? "year" : "years" },
      { value: months, unit: months === 1 ? "month" : "months" },
      { value: days, unit: days === 1 ? "day" : "days" }
    ];
  }

  /** Time at each company, newest first, for the info popover. */
  get tenures() {
    return this.model.companies.map((c) => ({
      id: c.id,
      className: `tenure ${toneOf(c)}`,
      company: c.company,
      dates: `${formatDate(c.start)} – ${c.isCurrent ? "Present" : formatDate(c.end)}`,
      duration: formatDuration(c.duration)
    }));
  }

  get roleLabel() {
    const { designation, company, isCurrent } = this.model.latest;
    return `${isCurrent ? "" : "Last: "}${designation} at ${company}`;
  }

  /** The career as coloured segments, as wide as the time spent. */
  get segments() {
    return careerSegments(this.model.companies).map((s, i) => ({
      key: `s${i}`,
      className: s.company ? `seg ${toneOf(s.company)}` : "seg seg_gap",
      style: `flex-grow: ${s.days}`,
      title: `${s.company ? s.company.company : "Gap"} · ${formatDate(s.start)} – ${formatDate(s.end)}`
    }));
  }

  get stripStart() {
    const { companies } = this.model;
    return formatDate(companies[companies.length - 1].start);
  }

  get tiles() {
    const { latest, lastHike } = this.model;
    const now = latest.isCurrent ? "Current" : "Last";
    return [
      {
        key: "ctc",
        className: "tile tone_company",
        icon: "💼",
        label: `${now} CTC`,
        sub: latest.ctc
          ? `${formatLpa(latest.ctc)} · per year`
          : "Not added yet",
        value: formatInr(latest.ctc)
      },
      {
        key: "take-home",
        className: "tile tone_pay",
        icon: "🏦",
        label: `${now} take-home`,
        sub: latest.takeHome ? "Per month, in hand" : "Not added yet",
        value: formatInr(latest.takeHome)
      },
      {
        key: "last-hike",
        className: `tile ${lastHike ? hikeTone(lastHike.hike) : "tone_up"}`,
        icon: "📈",
        label: "Last hike",
        sub: lastHike
          ? `${formatChange(lastHike.hike.amount)} · ${formatDate(lastHike.date)}`
          : "No appraisal yet",
        value: lastHike ? formatPercent(lastHike.hike.percent) : "—"
      }
    ];
  }

  get stats() {
    const m = this.model;
    return [
      {
        key: "companies",
        className: "stat tone_company",
        label: "Companies",
        value: String(m.companies.length),
        sub: `Since ${this.stripStart}`
      },
      {
        key: "promotions",
        className: "stat tone_pay",
        label: "Promotions",
        value: String(m.promotions),
        sub: "New designation in the same company"
      },
      {
        key: "average-hike",
        className: "stat tone_up",
        label: "Average hike",
        value: formatPercent(m.averageHike),
        sub: m.hikeCount
          ? `Over ${plural(m.hikeCount, "appraisal")}`
          : "No appraisal yet"
      },
      {
        key: "growth",
        className: "stat tone_up",
        label: "CTC growth",
        value: formatPercent(m.growth.percent),
        sub:
          m.growth.amount === null
            ? "Needs two salaries"
            : `From ${formatInr(m.firstCtc)}`
      }
    ];
  }

  get companies() {
    return this.model.companies.map((c) => ({
      id: c.id,
      company: c.company,
      designation: c.designation,
      notes: c.notes,
      isCurrent: c.isCurrent,
      currentLabel: c.leaving ? "Serving notice" : "Current",
      className: `company ${toneOf(c)}`,
      initial: c.company.trim().charAt(0).toUpperCase(),
      durationLabel: formatDuration(c.duration),
      facts: [
        { label: "Joining date", value: formatDate(c.start) },
        {
          label: "Relieving date",
          value: c.leaving ? formatDate(c.leaving) : "Present"
        },
        { label: "Joined as", value: c.joinedDesignation },
        {
          label: c.isCurrent ? "Current designation" : "Last designation",
          value: c.designation
        },
        {
          label: c.isCurrent ? "Current CTC" : "Last CTC",
          value: formatInr(c.ctc)
        },
        {
          label: c.isCurrent ? "Current take-home" : "Last take-home",
          value: formatInr(c.takeHome)
        }
      ],
      rows: [...c.events].reverse().map(revisionRow).concat(joinedRow(c)),
      editLabel: `Edit ${c.company}`,
      deleteLabel: `Delete ${c.company}`
    }));
  }

  // -------------------------------------------------------------- events

  findRecord(id) {
    return this.records.find((r) => r.id === id);
  }

  handleAddCompany() {
    this.openForm(WorkCompanyForm, { label: "Add company" }, "Company added");
  }

  handleEditCompany(event) {
    const record = this.findRecord(event.currentTarget.dataset.id);
    this.openForm(
      WorkCompanyForm,
      { label: "Edit company", record },
      "Company updated"
    );
  }

  handleAddRevision(event) {
    const experience = this.findRecord(event.currentTarget.dataset.id);
    this.openForm(
      WorkRevisionForm,
      { label: "Add appraisal / promotion", experience },
      "Appraisal added"
    );
  }

  handleEditRevision(event) {
    const { id, companyId } = event.currentTarget.dataset;
    const experience = this.findRecord(companyId);
    this.openForm(
      WorkRevisionForm,
      {
        label: "Edit appraisal / promotion",
        experience,
        record: experience.revisions.find((r) => r.id === id)
      },
      "Appraisal updated"
    );
  }

  handleDeleteCompany(event) {
    const { id, company, revisions } = this.findRecord(
      event.currentTarget.dataset.id
    );
    const count = revisions?.length || 0;
    const also = count ? ` and its ${plural(count, "appraisal")}` : "";
    this.confirmDelete(
      deleteExperience,
      id,
      "Delete company",
      `Delete ${company}${also}? This cannot be undone.`
    );
  }

  handleDeleteRevision(event) {
    this.confirmDelete(
      deleteRevision,
      event.currentTarget.dataset.id,
      "Delete appraisal",
      "Delete this appraisal? Later hikes are worked out again without it. This cannot be undone."
    );
  }

  async openForm(form, props, message) {
    const saved = await form.open({ size: "small", ...props });
    if (saved) {
      this.toast(message, "success");
      await this.load();
    }
  }

  async confirmDelete(remove, recordId, label, message) {
    const confirmed = await LightningConfirm.open({
      label,
      message,
      theme: "warning"
    });
    if (!confirmed) {
      return;
    }
    try {
      await remove({ recordId });
      this.toast("Deleted", "success");
      await this.load();
    } catch (e) {
      this.toast(reduceErrors(e), "error");
    }
  }

  toast(title, variant) {
    this.dispatchEvent(new ShowToastEvent({ title, variant }));
  }
}

function salaryCells({ prevCtc, ctc, hike }) {
  return {
    prevCtc: formatInr(prevCtc),
    ctc: formatInr(ctc),
    hike: formatPercent(hike.percent),
    difference: formatChange(hike.amount),
    hikeClass: hike.amount === null ? "" : `hike ${hikeTone(hike)}`
  };
}

function revisionRow(e) {
  const date = formatDate(e.date);
  return {
    key: e.id,
    id: e.id,
    date,
    designation: e.designation,
    tag: e.promoted ? `Promoted from ${e.prevDesignation}` : "",
    tagClass: "pill tone_pay",
    notes: e.notes,
    ...salaryCells(e),
    takeHome: formatInr(e.takeHome),
    takeHomeChange:
      e.takeHomeHike.amount === null
        ? ""
        : `${formatChange(e.takeHomeHike.amount)} (${formatPercent(e.takeHomeHike.percent)})`,
    editLabel: `Edit appraisal from ${date}`,
    deleteLabel: `Delete appraisal from ${date}`
  };
}

/** What you joined with, against the last salary at the previous company. */
function joinedRow(c) {
  return {
    key: `joined-${c.id}`,
    date: formatDate(c.start),
    designation: c.joined.designation,
    tag: "Joined",
    tagClass: "pill",
    ...salaryCells(c.joined),
    takeHome: formatInr(c.joined.takeHome)
  };
}
