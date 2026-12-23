import { api } from "lwc";
import LightningModal from "lightning/modal";
import saveProfile from "@salesforce/apex/AgeTrackerController.saveProfile";
import {
  MONTHS,
  calculateAge,
  compareDates,
  countdownLabel,
  formatDate,
  initialsOf,
  isValidDate,
  nextBirthday,
  parseIsoDate,
  plural,
  reduceErrors,
  relationGroup,
  toIsoDate,
  todayParts,
  weekdayOf
} from "c/ageTrackerUtils";

/**
 * Create / edit a person. Usage:
 *   const saved = await AgeProfileForm.open({ size: 'small', label, record, relationships });
 * Resolves with the saved AgeProfileData, or undefined if cancelled.
 *
 * Styled to match the dark ageTracker. Two choices make that possible:
 *  - Only <lightning-modal-body> is used; the title and the buttons are our
 *    own markup inside it, because the standard modal header and footer
 *    render light-theme chrome that cannot be restyled.
 *  - Fields are plain <input>/<select> rather than lightning-input, for the
 *    same reason, so validation is done here (validate()) instead of by
 *    reportValidity().
 *
 * The birth date is entered as separate Day / Month / Year fields rather than
 * a date picker: picking a year like 1955 in a calendar widget means dozens
 * of clicks, while typing it is instant. A live preview shows the resulting
 * age before saving.
 */
export default class AgeProfileForm extends LightningModal {
  /** AgeProfileData to edit; omit to create. */
  @api record;
  /** [{ label, value }] Relationship__c choices. */
  @api relationships = [];

  draft = {};
  /** Field errors are only shown after the first Save attempt. */
  submitted = false;
  isSaving = false;
  error;
  _focused = false;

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

  // ------------------------------------------------------------ display

  get isEdit() {
    return Boolean(this.draft.id);
  }

  get heading() {
    return this.label || (this.isEdit ? "Edit person" : "Add a person");
  }

  get subheading() {
    return this.isEdit
      ? "Update their details. The age recalculates as you type."
      : "Their exact age appears below as soon as the date of birth is complete.";
  }

  get initials() {
    return initialsOf(this.draft.name);
  }

  get avatarClass() {
    return `avatar tone_${relationGroup(this.draft.relationship)}`;
  }

  get monthOptions() {
    return MONTHS.map((label, i) => {
      const value = String(i + 1);
      return { label, value, selected: boolAttr(value === this.draft.month) };
    });
  }

  get relationOptions() {
    return (this.relationships || []).map(({ label, value }) => ({
      label,
      value,
      selected: boolAttr(value === this.draft.relationship)
    }));
  }

  get noRelationSelected() {
    return boolAttr(!this.draft.relationship);
  }

  get noMonthSelected() {
    return boolAttr(!this.draft.month);
  }

  get currentYear() {
    return todayParts().year;
  }

  get saveLabel() {
    if (this.isSaving) {
      return "Saving...";
    }
    return this.isEdit ? "Save changes" : "Add person";
  }

  // ---------------------------------------------------------- the date

  /** The entered parts as numbers, or null while incomplete. */
  get birthParts() {
    const { day, month, year } = this.draft;
    if (day === "" || month === "" || year.length < 4) {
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
    if (parts.year < 1900) {
      return "Enter a year from 1900 onwards.";
    }
    if (!isValidDate(parts)) {
      return `${MONTHS[parts.month - 1] || "That month"} ${parts.year} has no day ${parts.day}.`;
    }
    if (compareDates(parts, todayParts()) > 0) {
      return "Date of birth cannot be in the future.";
    }
    return "";
  }

  /** The live age card, or null until a valid date is entered. */
  get preview() {
    const parts = this.birthParts;
    if (!parts || this.dateProblem) {
      return null;
    }
    const today = todayParts();
    const age = calculateAge(parts, today);
    const next = nextBirthday(parts, today);
    return {
      years: age.years,
      yearsUnit: age.years === 1 ? "year" : "years",
      months: plural(age.months, "month"),
      days: plural(age.days, "day"),
      born: `Born on a ${weekdayOf(parts)}, ${formatDate(parts)}`,
      next: next.isToday
        ? `🎉 Birthday today - turns ${next.turning}!`
        : `🎂 Turns ${next.turning} ${countdownLabel(next.daysUntil)}`
    };
  }

  // -------------------------------------------------------- validation

  /** Field -> message for everything that blocks saving. */
  get errors() {
    const d = this.draft;
    const errors = {};
    if (!d.name.trim()) {
      errors.name = "Enter whose birthday this is.";
    }
    if (!d.relationship) {
      errors.relationship = "Choose how they are related to you.";
    }
    if (d.day === "" || d.month === "" || d.year === "") {
      errors.date = "Enter the day, month and year of birth.";
    } else if (d.year.length < 4) {
      errors.date = "Enter the year as four digits, e.g. 1990.";
    } else if (this.dateProblem) {
      errors.date = this.dateProblem;
    }
    return errors;
  }

  /** Errors to show: after a Save attempt, or a date problem as soon as it is complete. */
  get shown() {
    if (this.submitted) {
      return this.errors;
    }
    return this.dateProblem ? { date: this.dateProblem } : {};
  }

  get nameError() {
    return this.shown.name;
  }

  get relationError() {
    return this.shown.relationship;
  }

  get dateError() {
    return this.shown.date;
  }

  get nameClass() {
    return this.nameError ? "field field_invalid" : "field";
  }

  get relationClass() {
    return this.relationError ? "field field_invalid" : "field";
  }

  get dateClass() {
    return this.dateError ? "date date_invalid" : "date";
  }

  get nameInvalid() {
    return String(Boolean(this.nameError));
  }

  get relationInvalid() {
    return String(Boolean(this.relationError));
  }

  get dateInvalid() {
    return String(Boolean(this.dateError));
  }

  // ------------------------------------------------------------ events

  handleInput(event) {
    const { field } = event.target.dataset;
    let { value } = event.target;
    // Day and year take digits only, so a pasted "1,997" or "12th" still works.
    if (field === "day" || field === "year") {
      value = value.replace(/\D/g, "").slice(0, field === "day" ? 2 : 4);
      event.target.value = value;
    }
    this.draft = { ...this.draft, [field]: value };
    this.error = undefined;
  }

  handleCancel() {
    this.close();
  }

  /** Submitting the form (Save button or Enter in a field). */
  async handleSubmit(event) {
    event.preventDefault();
    this.submitted = true;
    const firstInvalid = Object.keys(this.errors)[0];
    if (firstInvalid) {
      const selector =
        firstInvalid === "date"
          ? '[data-field="day"]'
          : `[data-field="${firstInvalid}"]`;
      this.template.querySelector(selector)?.focus();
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

/**
 * Value for a boolean attribute on a native <option>: true, or null to leave
 * it out. LWC writes false as the text "false", which the browser still
 * reads as present.
 */
function boolAttr(on) {
  return on ? true : null;
}
