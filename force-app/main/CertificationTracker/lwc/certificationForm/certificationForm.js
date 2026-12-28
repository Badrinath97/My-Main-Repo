import { api } from "lwc";
import LightningModal from "lightning/modal";
import saveCertification from "@salesforce/apex/CertificationTrackerController.saveCertification";
import {
  FREE,
  MONTHS,
  PAID,
  boolAttr,
  compareDates,
  formatDate,
  formatInr,
  formatUsd,
  initials,
  isImageUrl,
  isValidDate,
  parseIsoDate,
  rateLabel,
  reduceErrors,
  timeAgo,
  timeUntil,
  toAmount,
  toIsoDate,
  todayParts,
  toneStyle
} from "c/certificationTrackerUtils";

const COST_TYPES = [
  { label: "Free", value: FREE, glyph: "🎁" },
  { label: "Paid", value: PAID, glyph: "💳" }
];

/** Fields checked on Save, in the order the form shows them. */
const FIELDS = [
  "name",
  "platform",
  "areaOfExpertise",
  "badgeImageUrl",
  "role",
  "level",
  "date",
  "costUsd",
  "costInr",
  "regularPriceUsd"
];

/** Where focus goes for each field's error. */
const FOCUS = {
  date: "day",
  level: null // the level pills: focus the first one
};

/**
 * Create / edit a certification. Usage:
 *   const saved = await CertificationForm.open({ size: 'small', label, record, options });
 * Resolves with the saved CertificationData, or undefined if cancelled.
 *
 * Styled to match the dark certificationTracker (and the Age Tracker's
 * dialogs): only <lightning-modal-body> is used, the title and buttons are
 * drawn here and fields are plain <input>/<select>, so validation is done
 * here (errors, shown after the first Save) rather than by reportValidity().
 *
 * Four numbered steps (certification, role and level, date earned, cost).
 * The header badge takes the chosen platform's colour, or the badge image
 * once its link loads. Level and Free / Paid are one-click pills. The dollar
 * and rupee amounts only appear for a paid certification, with the effective
 * rupees per dollar shown as you type. The date is typed as Day / Month /
 * Year (with a Today shortcut) and checked together: no 31 April, not in the
 * future.
 *
 * To-do: "Not taken yet? Add it to my To-do list" (step 3) turns the same
 * Day / Month / Year into an optional target date, which may be in the
 * future, and step 4 into the expected cost: dollars still needed for a
 * paid one, rupees optional, and no reimbursement (nothing is paid yet).
 * The tracker's "Mark as earned" opens this form with the box unticked and
 * today's date filled in.
 */
export default class CertificationForm extends LightningModal {
  /** CertificationData to edit; omit to create. */
  @api record;
  /** { platforms, areas, roles, levels }: [{ label, value }] each. */
  @api options = { platforms: [], areas: [], roles: [], levels: [] };

  draft = {};
  /** '' | 'loaded' | 'failed': how the preview image fared. */
  imageStatus = "";
  /** Field errors are only shown after the first Save attempt. */
  submitted = false;
  isSaving = false;
  error;
  _focused = false;

  connectedCallback() {
    const r = this.record || {};
    const planned = r.planned === true;
    // One set of date fields: the earned date, or the target date on the To-do list.
    const earned = parseIsoDate(planned ? r.targetDate : r.earnedOn);
    const amount = (v) => (toAmount(v) === null ? "" : String(v));
    this.draft = {
      id: r.id || null,
      name: r.name || "",
      platform: r.platform || "",
      areaOfExpertise: r.areaOfExpertise || "",
      role: r.role || "",
      level: r.level || "",
      planned,
      day: earned ? String(earned.day) : "",
      month: earned ? String(earned.month) : "",
      year: earned ? String(earned.year) : "",
      costType: r.costType || FREE,
      costUsd: amount(r.costUsd),
      costInr: amount(r.costInr),
      reimbursed: r.reimbursed === true,
      badgeImageUrl: r.badgeImageUrl || "",
      regularPriceUsd: amount(r.regularPriceUsd)
    };
  }

  renderedCallback() {
    // Put the cursor in the first field so typing can start straight away.
    if (!this._focused) {
      const first = this.template.querySelector('[data-field="name"]');
      if (first) {
        first.focus();
        this._focused = true;
      }
    }
  }

  // ------------------------------------------------------------ header

  get heading() {
    return (
      this.label ||
      (this.draft.id ? "Edit certification" : "Add a certification")
    );
  }

  /** Live summary of what has been chosen so far. */
  get subheading() {
    const d = this.draft;
    const parts = [
      d.planned ? "🎯 To-do" : "",
      d.platform,
      d.level,
      d.areaOfExpertise
    ].filter(Boolean);
    return parts.length
      ? parts.join(" · ")
      : "Four quick steps. Fields marked * are required.";
  }

  /** The chosen platform's colour, for the header badge and accents. */
  get toneStyle() {
    return this.draft.platform ? toneStyle(this.draft.platform) : "";
  }

  get headBadge() {
    return this.draft.platform ? initials(this.draft.platform) : "🎓";
  }

  get showHeadImage() {
    return this.imageStatus === "loaded" && isImageUrl(this.previewUrl);
  }

  // ----------------------------------------------------------- choices

  get platformOptions() {
    return withSelected(this.options?.platforms, this.draft.platform);
  }

  get areaOptions() {
    return withSelected(this.options?.areas, this.draft.areaOfExpertise);
  }

  get roleOptions() {
    return withSelected(this.options?.roles, this.draft.role);
  }

  get monthOptions() {
    return withSelected(
      MONTHS.map((label, i) => ({ label, value: String(i + 1) })),
      this.draft.month
    );
  }

  get noPlatform() {
    return boolAttr(!this.draft.platform);
  }

  get noArea() {
    return boolAttr(!this.draft.areaOfExpertise);
  }

  get noRole() {
    return boolAttr(!this.draft.role);
  }

  get noMonth() {
    return boolAttr(!this.draft.month);
  }

  /** Level pills, the chosen one lit. */
  get levelChoices() {
    return (this.options?.levels || []).map((l) => {
      const on = l.value === this.draft.level;
      return {
        ...l,
        pressed: String(on),
        className: on ? "pill pill_on" : "pill"
      };
    });
  }

  get costTypeButtons() {
    return COST_TYPES.map((c) => {
      const on = c.value === this.draft.costType;
      return {
        ...c,
        pressed: String(on),
        className: on ? "segmented__item segmented__item_on" : "segmented__item"
      };
    });
  }

  get isPaid() {
    return this.draft.costType === PAID;
  }

  get saveLabel() {
    if (this.isSaving) {
      return "Saving...";
    }
    return this.draft.planned && !this.draft.id ? "Add to To-do list" : "Save";
  }

  // ------------------------------------------------------------- to-do

  get todoClass() {
    return this.draft.planned ? "todo todo_on" : "todo";
  }

  get plannedNote() {
    return this.draft.planned
      ? "It goes on your To-do list, not in your earned totals. When you pass, choose Mark as earned on its card."
      : "Plan a certification you want to take next. Add a target date if you have one.";
  }

  get dateStepTitle() {
    return this.draft.planned ? "Target date" : "Date earned";
  }

  get costStepTitle() {
    return this.draft.planned ? "Expected cost" : "Cost";
  }

  get costQuestion() {
    return this.draft.planned ? "Is it free or paid?" : "Was it free or paid?";
  }

  get usdLabel() {
    return this.draft.planned
      ? "Price in US dollars ($)"
      : "Cost in US dollars ($)";
  }

  get inrLabel() {
    return this.draft.planned
      ? "Expected in rupees (₹)"
      : "Amount you spent in rupees (₹)";
  }

  get inrHelp() {
    return this.draft.planned
      ? "Your estimate, if you know it."
      : "Including conversion fees and GST.";
  }

  get showReimbursed() {
    return !this.draft.planned;
  }

  // -------------------------------------------------------------- date

  /** The entered date parts as numbers, or null while incomplete. */
  get earnedParts() {
    const { day, month, year } = this.draft;
    if (day === "" || month === "" || year === "") {
      return null;
    }
    return { day: Number(day), month: Number(month), year: Number(year) };
  }

  /** True when some, but not all, of Day / Month / Year are filled in. */
  get datePartial() {
    const { day, month, year } = this.draft;
    const filled = [day, month, year].filter((v) => v !== "").length;
    return filled > 0 && filled < 3;
  }

  /**
   * '' when the date is fine (or not complete yet), otherwise the problem.
   * A target date (To-do) may be in the future; an earned date may not.
   */
  get dateProblem() {
    const parts = this.earnedParts;
    if (!parts) {
      return "";
    }
    if (![parts.day, parts.year].every(Number.isInteger) || parts.year < 1900) {
      return "Enter the day and a four-digit year as numbers.";
    }
    if (!isValidDate(parts)) {
      return `${MONTHS[parts.month - 1] || "That month"} ${parts.year} has no day ${parts.day}.`;
    }
    if (!this.draft.planned && compareDates(parts, todayParts()) > 0) {
      return "The date you earned it cannot be in the future.";
    }
    return "";
  }

  /**
   * "14 Mar 2025 · 1 year 9 months ago" once a valid date is entered; for a
   * target date "15 Feb 2027 · in 7 weeks".
   */
  get datePreview() {
    const parts = this.earnedParts;
    if (!parts || this.dateProblem) {
      return "";
    }
    const when = this.draft.planned
      ? timeUntil(parts, todayParts())
      : timeAgo(parts, todayParts());
    return `${formatDate(parts)} · ${when}`;
  }

  // ------------------------------------------------------------- money

  get usd() {
    return parseMoney(this.draft.costUsd);
  }

  get inr() {
    return parseMoney(this.draft.costInr);
  }

  /** "You paid ₹85.75 per $1" once both amounts are entered. */
  get rateHint() {
    const label = rateLabel(this.usd, this.inr);
    if (!label) {
      return "";
    }
    return this.draft.planned ? `That is about ${label}` : `You paid ${label}`;
  }

  /** "You saved $200 by taking it while it was free." once a price is entered. */
  get freeHint() {
    const price = parseMoney(this.draft.regularPriceUsd);
    return price > 0
      ? `🎉 You saved ${formatUsd(price)} by taking it while it was free.`
      : "No cost to record. Nice one!";
  }

  get reimburseClass() {
    return this.draft.reimbursed ? "reimburse reimburse_on" : "reimburse";
  }

  /** Explains what ticking the box does, in the amounts just entered. */
  get reimburseNote() {
    if (!this.draft.reimbursed) {
      return "Tick this if your employer or someone else paid you back. The amounts stay on record but count as zero in your totals.";
    }
    const entered =
      this.usd > 0 && this.inr > 0
        ? `${formatUsd(this.usd)} / ${formatInr(this.inr)}`
        : "The cost";
    return `${entered} stays on record, but counts as ₹0 / $0 in your totals.`;
  }

  // ------------------------------------------------------------- image

  get previewUrl() {
    return (this.draft.badgeImageUrl || "").trim();
  }

  get showImagePreview() {
    return isImageUrl(this.previewUrl) && this.imageStatus !== "failed";
  }

  /** Feedback under the link: loaded or could not load. */
  get imageHint() {
    if (!isImageUrl(this.previewUrl)) {
      return "";
    }
    if (this.imageStatus === "failed") {
      return "Could not show an image from this link. You can still save it; check the link, or ask your admin to add its site as a Trusted URL for images.";
    }
    return this.imageStatus === "loaded" ? "✓ Looks good!" : "";
  }

  get imageHintClass() {
    return this.imageStatus === "loaded" ? "good" : "warn";
  }

  // -------------------------------------------------------- validation

  /** Every field's problem ('' when fine), whether or not it is shown yet. */
  get problems() {
    const d = this.draft;
    const name = d.name.trim();
    const url = this.previewUrl;
    const regular = d.regularPriceUsd.trim();
    return {
      name: !name
        ? "Enter the certification name."
        : name.length > 80
          ? "Keep the certification name to 80 characters or fewer."
          : "",
      platform: d.platform ? "" : "Choose a platform.",
      areaOfExpertise: d.areaOfExpertise ? "" : "Choose an area of expertise.",
      badgeImageUrl:
        !url || isImageUrl(url)
          ? ""
          : "The link must start with https:// and have no spaces.",
      role: d.role ? "" : "Choose a role.",
      level: d.level ? "" : "Choose a level.",
      date: this.dateRequirement,
      costUsd:
        this.isPaid && !(this.usd > 0)
          ? "Enter the cost in US dollars (more than 0)."
          : "",
      costInr: this.inrProblem,
      regularPriceUsd:
        !this.isPaid && regular && !(parseMoney(regular) > 0)
          ? "Enter a regular price above 0, or leave it empty."
          : ""
    };
  }

  /** The date is required once earned; on the To-do list it is optional. */
  get dateRequirement() {
    if (this.draft.planned) {
      return this.datePartial
        ? "Enter the full target date, or leave it empty."
        : this.dateProblem;
    }
    return this.earnedParts
      ? this.dateProblem
      : "Enter the day, month and year you earned it.";
  }

  /** Rupees are required once earned; on the To-do list an optional estimate. */
  get inrProblem() {
    if (!this.isPaid) {
      return "";
    }
    if (this.draft.planned) {
      return this.draft.costInr.trim() && !(this.inr > 0)
        ? "Enter the expected amount in rupees (more than 0), or leave it empty."
        : "";
    }
    return this.inr > 0
      ? ""
      : "Enter the amount you spent in rupees (more than 0).";
  }

  /** Problems shown to the user: after the first Save attempt. */
  get err() {
    const p = this.problems;
    const shown = {};
    for (const f of FIELDS) {
      // A wrong date is worth saying straight away; the rest wait for Save.
      shown[f] =
        this.submitted || (f === "date" && this.dateProblem) ? p[f] : "";
    }
    return shown;
  }

  /** "field" or "field field_invalid", per field. */
  get cls() {
    const e = this.err;
    const out = {};
    for (const f of FIELDS) {
      out[f] = e[f] ? "field field_invalid" : "field";
    }
    return out;
  }

  /** aria-invalid per field: "true", or null to leave it out. */
  get invalid() {
    const e = this.err;
    const out = {};
    for (const f of FIELDS) {
      out[f] = e[f] ? "true" : null;
    }
    return out;
  }

  // ------------------------------------------------------------ events

  /** Any plain input or select with a data-field. */
  handleInput(event) {
    const { field } = event.target.dataset;
    this.draft = { ...this.draft, [field]: event.target.value ?? "" };
    this.error = undefined;
  }

  /** "Not taken yet? Add it to my To-do list". */
  handlePlanned(event) {
    this.draft = { ...this.draft, planned: event.target.checked === true };
    this.error = undefined;
  }

  handleLevel(event) {
    this.draft = { ...this.draft, level: event.currentTarget.dataset.value };
    this.error = undefined;
  }

  handleCostType(event) {
    this.draft = { ...this.draft, costType: event.currentTarget.dataset.value };
    this.error = undefined;
  }

  handleImageUrl(event) {
    this.draft = { ...this.draft, badgeImageUrl: event.target.value ?? "" };
    this.imageStatus = "";
    this.error = undefined;
  }

  handleImageLoad() {
    this.imageStatus = "loaded";
  }

  handleImageError() {
    this.imageStatus = "failed";
  }

  handleReimbursed(event) {
    this.draft = { ...this.draft, reimbursed: event.target.checked === true };
    this.error = undefined;
  }

  handleToday() {
    const t = todayParts();
    this.draft = {
      ...this.draft,
      day: String(t.day),
      month: String(t.month),
      year: String(t.year)
    };
  }

  handleCancel() {
    this.close();
  }

  async handleSubmit(event) {
    event.preventDefault();
    this.submitted = true;
    const problems = this.problems;
    const first = FIELDS.find((f) => problems[f]);
    if (first) {
      this.focusField(first);
      return;
    }
    this.isSaving = true;
    // Block X / Escape during the server call so its result is always seen.
    this.disableClose = true;
    this.error = undefined;
    try {
      const saved = await saveCertification({
        certification: this.toPayload()
      });
      this.disableClose = false;
      this.close(saved);
    } catch (e) {
      this.error = reduceErrors(e);
      this.disableClose = false;
      this.isSaving = false;
    }
  }

  /** Moves the cursor to the first field that needs attention. */
  focusField(field) {
    const target = field in FOCUS ? FOCUS[field] : field;
    const node = target
      ? this.template.querySelector(`[data-field="${target}"]`)
      : this.template.querySelector('[data-id="level-group"] button');
    node?.focus?.();
  }

  /** Shapes the draft as CertificationData; a free one carries no amounts. */
  toPayload() {
    const d = this.draft;
    const paid = d.costType === PAID;
    return {
      id: d.id || null,
      name: d.name.trim(),
      platform: d.platform,
      areaOfExpertise: d.areaOfExpertise,
      role: d.role,
      level: d.level,
      planned: d.planned === true,
      earnedOn: d.planned ? null : toIsoDate(this.earnedParts),
      targetDate:
        d.planned && this.earnedParts ? toIsoDate(this.earnedParts) : null,
      costType: d.costType,
      costUsd: paid ? this.usd : null,
      costInr: paid ? this.inr : null,
      reimbursed: paid && !d.planned && d.reimbursed === true,
      badgeImageUrl: this.previewUrl || null,
      regularPriceUsd: paid ? null : parseMoney(d.regularPriceUsd)
    };
  }
}

/** "17,150", "₹ 17150" or "$200" -> a number; blank or invalid -> null. */
function parseMoney(value) {
  return toAmount(String(value ?? "").replace(/[,\s₹$]/g, ""));
}

/** Picklist options with the chosen one marked for a native <select>. */
function withSelected(options, value) {
  return (options || []).map((o) => ({
    ...o,
    selected: boolAttr(o.value === value)
  }));
}
