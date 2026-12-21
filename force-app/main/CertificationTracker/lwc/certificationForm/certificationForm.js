import { api } from "lwc";
import LightningModal from "lightning/modal";
import saveCertification from "@salesforce/apex/CertificationTrackerController.saveCertification";
import {
  FREE,
  MONTHS,
  PAID,
  compareDates,
  formatDate,
  formatInr,
  formatUsd,
  isImageUrl,
  isValidDate,
  parseIsoDate,
  rateLabel,
  reduceErrors,
  timeAgo,
  toAmount,
  toIsoDate,
  todayParts
} from "c/certificationTrackerUtils";

const COST_TYPES = [
  { label: "Free", value: FREE },
  { label: "Paid", value: PAID }
];

/**
 * Create / edit a certification. Usage:
 *   const saved = await CertificationForm.open({ size: 'small', label, record, options });
 * Resolves with the saved CertificationData, or undefined if cancelled.
 *
 * The form is split into four numbered steps (certification, role and level,
 * date earned, cost) so it reads top to bottom. Level and Free / Paid are
 * button groups: one click, every choice visible. The dollar and rupee
 * amounts only appear for a paid certification, with the effective rupees
 * per dollar shown as you type. The date is typed as Day / Month / Year
 * (with a Today shortcut) and checked together: no 31 April, not in the
 * future.
 */
export default class CertificationForm extends LightningModal {
  /** CertificationData to edit; omit to create. */
  @api record;
  /** { platforms, areas, roles, levels }: [{ label, value }] each. */
  @api options = { platforms: [], areas: [], roles: [], levels: [] };

  draft = {};
  /** '' | 'loaded' | 'failed': how the preview image fared. */
  imageStatus = "";
  /** Set when Save is pressed, so "Choose a level" shows only after trying. */
  triedToSave = false;
  isSaving = false;
  error;

  connectedCallback() {
    const r = this.record || {};
    const earned = parseIsoDate(r.earnedOn);
    const amount = (v) => (toAmount(v) === null ? "" : String(v));
    this.draft = {
      id: r.id || null,
      name: r.name || "",
      platform: r.platform || "",
      areaOfExpertise: r.areaOfExpertise || "",
      role: r.role || "",
      level: r.level || "",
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

  get monthOptions() {
    return MONTHS.map((label, i) => ({ label, value: String(i + 1) }));
  }

  get costTypeOptions() {
    return COST_TYPES;
  }

  get currentYear() {
    return todayParts().year;
  }

  get isPaid() {
    return this.draft.costType === PAID;
  }

  get saveLabel() {
    return this.isSaving ? "Saving..." : "Save";
  }

  /** The entered date parts as numbers, or null while incomplete. */
  get earnedParts() {
    const { day, month, year } = this.draft;
    if (day === "" || month === "" || year === "") {
      return null;
    }
    return { day: Number(day), month: Number(month), year: Number(year) };
  }

  /** '' when the date is fine (or not complete yet), otherwise the problem. */
  get dateProblem() {
    const parts = this.earnedParts;
    if (!parts) {
      return "";
    }
    if (!isValidDate(parts)) {
      return `${MONTHS[parts.month - 1] || "That month"} ${parts.year} has no day ${parts.day}.`;
    }
    if (compareDates(parts, todayParts()) > 0) {
      return "The date you earned it cannot be in the future.";
    }
    return "";
  }

  /** "14 Mar 2025 · 1 year 9 months ago" once a valid date is entered. */
  get datePreview() {
    const parts = this.earnedParts;
    if (!parts || this.dateProblem) {
      return "";
    }
    return `${formatDate(parts)} · ${timeAgo(parts, todayParts())}`;
  }

  /** "You paid ₹85.75 per $1" once both amounts are entered. */
  get rateHint() {
    const label = rateLabel(this.draft.costUsd, this.draft.costInr);
    return label ? `You paid ${label}` : "";
  }

  get previewUrl() {
    return (this.draft.badgeImageUrl || "").trim();
  }

  get showImagePreview() {
    return isImageUrl(this.previewUrl) && this.imageStatus !== "failed";
  }

  /** Feedback under the link: loaded, could not load, or not a valid link. */
  get imageHint() {
    const url = this.previewUrl;
    if (!url) {
      return "";
    }
    if (!isImageUrl(url)) {
      return "Paste a full link that starts with https://";
    }
    if (this.imageStatus === "failed") {
      return "Could not show an image from this link. You can still save it; check the link, or ask your admin to add its site as a Trusted URL for images.";
    }
    return this.imageStatus === "loaded" ? "Looks good!" : "";
  }

  get imageHintClass() {
    return this.imageStatus === "loaded" ? "hint" : "hint hint_warn";
  }

  /** Level buttons, the chosen one pressed. */
  get levelChoices() {
    return (this.options?.levels || []).map((l) => {
      const pressed = l.value === this.draft.level;
      return {
        ...l,
        pressed: String(pressed),
        className: pressed ? "level level_on" : "level"
      };
    });
  }

  get showLevelError() {
    return this.triedToSave && !this.draft.level;
  }

  /** "You saved $200 by taking it while it was free." once a price is entered. */
  get freeHint() {
    const price = toAmount(this.draft.regularPriceUsd);
    return price > 0
      ? `You saved ${formatUsd(price)} by taking it while it was free.`
      : "No cost to record. Nice one!";
  }

  get reimburseClass() {
    return this.draft.reimbursed ? "reimburse reimburse_on" : "reimburse";
  }

  /** Explains what ticking the box does, in the amounts just entered. */
  get reimburseNote() {
    const d = this.draft;
    if (!d.reimbursed) {
      return "Tick this if your employer or someone else paid you back. The amounts stay on record but count as zero in your totals.";
    }
    const usd = toAmount(d.costUsd);
    const inr = toAmount(d.costInr);
    const entered =
      usd > 0 && inr > 0 ? `${formatUsd(usd)} / ${formatInr(inr)}` : "The cost";
    return `${entered} stays on record, but counts as ₹0 / $0 in your totals.`;
  }

  handleChange(event) {
    const field = event.target.dataset.field;
    this.draft = { ...this.draft, [field]: event.detail.value ?? "" };
    this.error = undefined;
  }

  handleLevel(event) {
    this.draft = { ...this.draft, level: event.currentTarget.dataset.value };
    this.error = undefined;
  }

  handleImageUrl(event) {
    this.draft = { ...this.draft, badgeImageUrl: event.detail.value ?? "" };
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
    this.draft = { ...this.draft, reimbursed: event.detail.checked === true };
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

  async handleSave() {
    // The cross-field date check is attached to the Day input so its message
    // shows next to the date fields, like any other field error.
    const dayInput = this.template.querySelector('[data-field="day"]');
    dayInput?.setCustomValidity?.(this.dateProblem);
    const valid = [...this.template.querySelectorAll("[data-field]")]
      .filter((input) => typeof input.reportValidity === "function")
      .map((input) => input.reportValidity())
      .every(Boolean);
    this.triedToSave = true;
    if (!valid || !this.draft.level || !this.earnedParts || this.dateProblem) {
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
      earnedOn: toIsoDate(this.earnedParts),
      costType: d.costType,
      costUsd: paid ? toAmount(d.costUsd) : null,
      costInr: paid ? toAmount(d.costInr) : null,
      reimbursed: paid && d.reimbursed === true,
      badgeImageUrl: this.previewUrl || null,
      regularPriceUsd: paid ? null : toAmount(d.regularPriceUsd)
    };
  }
}
