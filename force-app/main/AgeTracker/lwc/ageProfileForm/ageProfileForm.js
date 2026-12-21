import { api } from "lwc";
import LightningModal from "lightning/modal";
import saveProfile from "@salesforce/apex/AgeTrackerController.saveProfile";
import {
  MONTHS,
  calculateAge,
  compareDates,
  isValidDate,
  parseIsoDate,
  plural,
  reduceErrors,
  toIsoDate,
  todayParts
} from "c/ageTrackerUtils";

/**
 * Create / edit a person. Usage:
 *   const saved = await AgeProfileForm.open({ size: 'small', label, record, relationships });
 * Resolves with the saved AgeProfileData, or undefined if cancelled.
 *
 * The birth date is entered as separate Day / Month / Year fields rather than
 * a date picker: picking a year like 1955 in a calendar widget means dozens
 * of clicks, while typing it is instant. The three parts are checked
 * together (no 31 April, no 29 Feb in a non-leap year, not in the future)
 * and a live age preview confirms the entry before saving.
 */
export default class AgeProfileForm extends LightningModal {
  /** AgeProfileData to edit; omit to create. */
  @api record;
  /** [{ label, value }] Relationship__c choices. */
  @api relationships = [];

  draft = {};
  isSaving = false;
  error;

  connectedCallback() {
    const r = this.record || {};
    const birth = parseIsoDate(r.birthDate);
    this.draft = {
      id: r.id || null,
      name: r.name || "",
      relationship: r.relationship || "",
      day: birth ? String(birth.day) : "",
      month: birth ? String(birth.month) : "",
      year: birth ? String(birth.year) : "",
      notes: r.notes || ""
    };
  }

  get monthOptions() {
    return MONTHS.map((label, i) => ({ label, value: String(i + 1) }));
  }

  get currentYear() {
    return todayParts().year;
  }

  get saveLabel() {
    return this.isSaving ? "Saving..." : "Save";
  }

  /** The entered parts as numbers, or null while incomplete. */
  get birthParts() {
    const { day, month, year } = this.draft;
    if (day === "" || month === "" || year === "") {
      return null;
    }
    return { day: Number(day), month: Number(month), year: Number(year) };
  }

  /** '' when the date is fine (or not complete yet), otherwise the problem. */
  get dateProblem() {
    const parts = this.birthParts;
    if (!parts) {
      return "";
    }
    if (!isValidDate(parts)) {
      return `${MONTHS[parts.month - 1] || "That month"} ${parts.year} has no day ${parts.day}.`;
    }
    if (compareDates(parts, todayParts()) > 0) {
      return "Date of birth cannot be in the future.";
    }
    return "";
  }

  /** "Age today: 34 years, 7 months, 4 days" once a valid date is entered. */
  get agePreview() {
    const parts = this.birthParts;
    if (!parts || this.dateProblem) {
      return "";
    }
    const age = calculateAge(parts, todayParts());
    return `Age today: ${plural(age.years, "year")}, ${plural(age.months, "month")}, ${plural(age.days, "day")}`;
  }

  handleChange(event) {
    const field = event.target.dataset.field;
    this.draft = { ...this.draft, [field]: event.detail.value };
    this.error = undefined;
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
    if (!valid || !this.birthParts || this.dateProblem) {
      return;
    }
    this.isSaving = true;
    // Block X / Escape during the server call so its result is always seen.
    this.disableClose = true;
    this.error = undefined;
    try {
      const saved = await saveProfile({ profile: this.toPayload() });
      this.disableClose = false;
      this.close(saved);
    } catch (e) {
      this.error = reduceErrors(e);
      this.disableClose = false;
      this.isSaving = false;
    }
  }

  /** Shapes the draft as AgeProfileData. */
  toPayload() {
    const d = this.draft;
    return {
      id: d.id || null,
      name: d.name.trim(),
      relationship: d.relationship,
      birthDate: toIsoDate(this.birthParts),
      notes: d.notes.trim() || null
    };
  }
}
