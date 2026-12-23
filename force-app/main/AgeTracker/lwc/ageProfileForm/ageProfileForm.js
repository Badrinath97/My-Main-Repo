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
import {
  DRAFT_ID,
  FEMALE,
  MALE,
  NOT_FAMILY,
  SELF,
  childIdsOf,
  computeKinship,
  withDraft
} from "c/ageKinship";

const MODES = [
  { value: "me", label: "Me" },
  { value: "family", label: "Family" },
  { value: "other", label: "Not family" }
];

const GENDERS = [
  { value: MALE, label: "Male" },
  { value: FEMALE, label: "Female" }
];

/**
 * Create / edit a person. Usage:
 *   const saved = await AgeProfileForm.open({ size: 'small', label, record, relationships, people });
 * Resolves with the saved AgeProfileData, or undefined if cancelled.
 *
 * "Who are they to you?" decides what is asked:
 *   Me          gender, and optionally my father / mother / spouse / children
 *   Family      gender and at least one link (father, mother, spouse or
 *               children) to someone already in the tracker; the relation
 *               to me is worked out live by ageKinship and never typed
 *   Not family  a simple label: Friend, Colleague, Pet or Other
 *
 * Styled to match the dark ageTracker: only <lightning-modal-body> is used
 * and fields are plain <input>/<select>, so validation is done here
 * (errors) rather than by reportValidity().
 *
 * The birth date is entered as separate Day / Month / Year fields: typing a
 * year like 1955 is much faster than paging back through a date picker.
 */
export default class AgeProfileForm extends LightningModal {
  /** AgeProfileData to edit; omit to create. */
  @api record;
  /** [{ label, value }] Relationship__c choices. */
  @api relationships = [];
  /** Every AgeProfileData, to link to and to work out the relation. */
  @api people = [];

  draft = {};
  /** Field errors are only shown after the first Save attempt. */
  submitted = false;
  isSaving = false;
  error;
  _focused = false;

  connectedCallback() {
    const r = this.record || {};
    const birth = parseIsoDate(r.birthDate);
    const death = parseIsoDate(r.deathDate);
    const children = childIdsOf(this.people, r.id);
    this.draft = {
      id: r.id || null,
      name: r.name || "",
      mode: initialMode(r, children, this.people),
      gender: r.gender || "",
      fatherId: r.fatherId || "",
      motherId: r.motherId || "",
      spouseId: r.spouseId || "",
      childIds: children,
      otherRelation: NOT_FAMILY.includes(r.relationship) ? r.relationship : "",
      // Saved without a date: it was not known yet.
      dobUnknown: Boolean(r.id) && !r.birthDate,
      day: birth ? String(birth.day) : "",
      month: birth ? String(birth.month) : "",
      year: birth ? String(birth.year) : "",
      notes: r.notes || "",
      deceased: Boolean(r.deceased),
      // Passed away, date of death not known.
      deathUnknown: Boolean(r.deceased) && !death,
      dDay: death ? String(death.day) : "",
      dMonth: death ? String(death.month) : "",
      dYear: death ? String(death.year) : ""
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
      ? "Update their details. Age and relation update as you type."
      : "Link them to your family and their relation to you is worked out for you.";
  }

  get initials() {
    return initialsOf(this.draft.name);
  }

  get avatarClass() {
    return `avatar tone_${relationGroup(this.relationCategory)}`;
  }

  get saveLabel() {
    if (this.isSaving) {
      return "Saving...";
    }
    return this.isEdit ? "Save changes" : "Add person";
  }

  get isMe() {
    return this.draft.mode === "me";
  }

  get isFamily() {
    return this.draft.mode === "family";
  }

  get isOther() {
    return this.draft.mode === "other";
  }

  /** Gender and links are asked for me and for family. */
  get showLinks() {
    return !this.isOther;
  }

  get modeButtons() {
    return MODES.map((m) => segment(m, m.value === this.draft.mode));
  }

  get genderButtons() {
    return GENDERS.map((g) => segment(g, g.value === this.draft.gender));
  }

  get monthOptions() {
    return MONTHS.map((label, i) => {
      const value = String(i + 1);
      return { label, value, selected: boolAttr(value === this.draft.month) };
    });
  }

  get deathMonthOptions() {
    return MONTHS.map((label, i) => {
      const value = String(i + 1);
      return { label, value, selected: boolAttr(value === this.draft.dMonth) };
    });
  }

  get noDeathMonthSelected() {
    return boolAttr(!this.draft.dMonth);
  }

  get noMonthSelected() {
    return boolAttr(!this.draft.month);
  }

  /** Friend, Colleague, Pet, Other - as configured in the picklist. */
  get otherOptions() {
    const configured = (this.relationships || []).filter((r) =>
      NOT_FAMILY.includes(r.value)
    );
    const list = configured.length
      ? configured
      : NOT_FAMILY.map((value) => ({ label: value, value }));
    return list.map(({ label, value }) => ({
      label,
      value,
      selected: boolAttr(value === this.draft.otherRelation)
    }));
  }

  get noOtherSelected() {
    return boolAttr(!this.draft.otherRelation);
  }

  // --------------------------------------------------------------- links

  /** Everyone except the person being edited, by name. */
  get others() {
    return [...(this.people || [])]
      .filter((p) => p.id !== this.draft.id)
      .sort((a, b) => (a.name || "").localeCompare(b.name || ""));
  }

  /** Options for a link picker; people of the wrong gender are left out. */
  linkOptions(field, excludeGender) {
    const selected = this.draft[field];
    return this.others
      .filter((p) => p.gender !== excludeGender || p.id === selected)
      .map((p) => ({
        value: p.id,
        label: p.name,
        selected: boolAttr(p.id === selected)
      }));
  }

  get fatherOptions() {
    return this.linkOptions("fatherId", FEMALE);
  }

  get motherOptions() {
    return this.linkOptions("motherId", MALE);
  }

  get spouseOptions() {
    return this.linkOptions("spouseId", null);
  }

  get noFather() {
    return boolAttr(!this.draft.fatherId);
  }

  get noMother() {
    return boolAttr(!this.draft.motherId);
  }

  get noSpouse() {
    return boolAttr(!this.draft.spouseId);
  }

  /** Children as toggle chips; parents and spouse cannot also be children. */
  get childChips() {
    const blocked = new Set([
      this.draft.fatherId,
      this.draft.motherId,
      this.draft.spouseId
    ]);
    return this.others
      .filter((p) => !blocked.has(p.id))
      .map((p) => {
        const on = this.draft.childIds.includes(p.id);
        return {
          id: p.id,
          name: p.name,
          pressed: String(on),
          chipClass: on ? "chip chip_on" : "chip"
        };
      });
  }

  get hasChildChoices() {
    return this.childChips.length > 0;
  }

  get hasOthers() {
    return this.others.length > 0;
  }

  get hasAnyLink() {
    const d = this.draft;
    return Boolean(d.fatherId || d.motherId || d.spouseId || d.childIds.length);
  }

  // ------------------------------------------------------------ relation

  /** The draft shaped like AgeProfileData, as it would be saved. */
  get draftData() {
    const d = this.draft;
    const linked = this.showLinks;
    return {
      id: d.id || null,
      name: d.name.trim(),
      gender: d.gender || null,
      relationship: this.isMe ? SELF : this.isOther ? d.otherRelation : "Other",
      birthDate:
        !d.dobUnknown && this.birthParts ? toIsoDate(this.birthParts) : null,
      deceased: d.deceased,
      deathDate: this.deathParts ? toIsoDate(this.deathParts) : null,
      fatherId: linked ? d.fatherId || null : null,
      motherId: linked ? d.motherId || null : null,
      spouseId: linked ? d.spouseId || null : null,
      childIds: linked ? [...d.childIds] : []
    };
  }

  /** How the draft person would be related to me, worked out live. */
  get kin() {
    if (!this.isFamily) {
      return null;
    }
    const kinship = computeKinship(withDraft(this.people, this.draftData));
    return kinship.get(this.draft.id || DRAFT_ID);
  }

  /** The Relationship__c value saved: Self, the kind of friend, or a family category. */
  get relationCategory() {
    if (this.isMe) {
      return SELF;
    }
    if (this.isOther) {
      return this.draft.otherRelation || "Other";
    }
    const category = this.kin?.connected ? this.kin.category : "Other";
    const valid = (this.relationships || []).some((r) => r.value === category);
    return valid || !this.relationships?.length ? category : "Other";
  }

  /** The "Relation to you" box under the links. */
  get relationPreview() {
    if (this.isMe) {
      return {
        title: "This is you",
        detail: "Everyone else's relation is worked out from you.",
        on: true
      };
    }
    const kin = this.kin;
    if (kin?.connected) {
      return {
        title: kin.telugu || kin.english,
        detail: kin.telugu ? kin.english : "",
        on: true
      };
    }
    if (!this.hasAnyLink) {
      return {
        title: "Link them to someone",
        detail: "Choose their father, mother, spouse or children above.",
        on: false
      };
    }
    return {
      title: "Not connected to you yet",
      detail:
        "Link someone who is already connected to you, or mark a person as Me.",
      on: false
    };
  }

  get previewClass() {
    return this.relationPreview.on ? "relation" : "relation relation_off";
  }

  // ---------------------------------------------------------- the date

  /** The entered parts as numbers, or null while incomplete. */
  get birthParts() {
    const { day, month, year, dobUnknown } = this.draft;
    if (dobUnknown || day === "" || month === "" || year.length < 4) {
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

  /** Date of death as numbers, or null while incomplete / unknown / not deceased. */
  get deathParts() {
    const { deceased, deathUnknown, dDay, dMonth, dYear } = this.draft;
    if (
      !deceased ||
      deathUnknown ||
      dDay === "" ||
      dMonth === "" ||
      dYear.length < 4
    ) {
      return null;
    }
    return { day: Number(dDay), month: Number(dMonth), year: Number(dYear) };
  }

  /** '' when the date of death is fine (or not complete yet), otherwise the problem. */
  get deathProblem() {
    const parts = this.deathParts;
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
      return "Date of death cannot be in the future.";
    }
    const birth = this.birthParts;
    if (birth && !this.dateProblem && compareDates(parts, birth) < 0) {
      return "Date of death cannot be before the date of birth.";
    }
    return "";
  }

  get isDeceased() {
    return this.draft.deceased;
  }

  get deathKnown() {
    return !this.draft.deathUnknown;
  }

  get previewLabel() {
    return this.draft.deceased ? "Age at passing" : "Age today";
  }

  /** The live age card, or null until a valid date is entered. */
  get preview() {
    const parts = this.birthParts;
    if (!parts || this.dateProblem) {
      return null;
    }
    if (this.draft.deceased) {
      return this.memorialPreview(parts);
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

  /** Age on the date of death; null until that date is known and valid. */
  memorialPreview(birth) {
    const death = this.deathParts;
    if (!death || this.deathProblem) {
      return null;
    }
    const age = calculateAge(birth, death);
    return {
      years: age.years,
      yearsUnit: age.years === 1 ? "year" : "years",
      months: plural(age.months, "month"),
      days: plural(age.days, "day"),
      born: `Born on a ${weekdayOf(birth)}, ${formatDate(birth)}`,
      next: `🕯️ Passed away on ${formatDate(death)}`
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
    if (this.showLinks && !d.gender) {
      errors.gender = "Choose male or female, to name the relation.";
    }
    if (this.isFamily && !this.hasAnyLink) {
      errors.links = "Link at least one father, mother, spouse or child.";
    }
    if (this.isOther && !d.otherRelation) {
      errors.otherRelation = "Choose how you know them.";
    }
    if (d.dobUnknown) {
      // Allowed: the age is shown once the date is added.
    } else if (d.day === "" || d.month === "" || d.year === "") {
      errors.date = "Enter the day, month and year of birth.";
    } else if (d.year.length < 4) {
      errors.date = "Enter the year as four digits, e.g. 1990.";
    } else if (this.dateProblem) {
      errors.date = this.dateProblem;
    }
    const dd = this.draft;
    if (dd.deceased && !dd.deathUnknown) {
      if (dd.dDay === "" || dd.dMonth === "" || dd.dYear === "") {
        errors.death =
          "Enter the day, month and year of death, or tick Don't know it yet.";
      } else if (dd.dYear.length < 4) {
        errors.death = "Enter the year as four digits, e.g. 2015.";
      } else if (this.deathProblem) {
        errors.death = this.deathProblem;
      }
    }
    return errors;
  }

  /** Errors to show: after a Save attempt, or a date problem as soon as it is complete. */
  get shown() {
    if (this.submitted) {
      return this.errors;
    }
    const early = {};
    if (this.dateProblem) {
      early.date = this.dateProblem;
    }
    if (this.deathProblem) {
      early.death = this.deathProblem;
    }
    return early;
  }

  get nameError() {
    return this.shown.name;
  }

  get genderError() {
    return this.shown.gender;
  }

  get linksError() {
    return this.shown.links;
  }

  get otherError() {
    return this.shown.otherRelation;
  }

  get dateError() {
    return this.shown.date;
  }

  get nameClass() {
    return this.nameError ? "field field_invalid" : "field";
  }

  get otherClass() {
    return this.otherError ? "field field_invalid" : "field";
  }

  get deathError() {
    return this.shown.death;
  }

  get deathClass() {
    return this.deathError ? "date date_invalid" : "date";
  }

  get deathInvalid() {
    return String(Boolean(this.deathError));
  }

  get dateClass() {
    return this.dateError ? "date date_invalid" : "date";
  }

  get nameInvalid() {
    return String(Boolean(this.nameError));
  }

  get dateInvalid() {
    return String(Boolean(this.dateError));
  }

  // ------------------------------------------------------------ events

  handleInput(event) {
    const { field } = event.target.dataset;
    let { value } = event.target;
    // Day and year take digits only, so a pasted "1,997" or "12th" still works.
    if (["day", "year", "dDay", "dYear"].includes(field)) {
      const short = field === "day" || field === "dDay";
      value = value.replace(/\D/g, "").slice(0, short ? 2 : 4);
      event.target.value = value;
    }
    this.update({ [field]: value });
  }

  handleDeceased(event) {
    this.update({ deceased: event.target.checked });
  }

  handleDeathUnknown(event) {
    this.update({ deathUnknown: event.target.checked });
  }

  handleDobUnknown(event) {
    this.update({ dobUnknown: event.target.checked });
  }

  get dobKnown() {
    return !this.draft.dobUnknown;
  }

  get previewHint() {
    return this.draft.dobUnknown
      ? "No date of birth yet. They are still saved and shown in the family tree; add the date any time with Edit."
      : this.draft.deceased
        ? "Fill in both dates to see their age when they passed away."
        : "Fill in the day, month and year to see the exact age.";
  }

  handleMode(event) {
    this.update({ mode: event.currentTarget.dataset.value });
  }

  handleGender(event) {
    this.update({ gender: event.currentTarget.dataset.value });
  }

  handleChild(event) {
    const { id } = event.currentTarget.dataset;
    const ids = this.draft.childIds;
    this.update({
      childIds: ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]
    });
  }

  update(changes) {
    const next = { ...this.draft, ...changes };
    // A parent or spouse cannot stay ticked as a child.
    next.childIds = next.childIds.filter(
      (id) =>
        id !== next.fatherId && id !== next.motherId && id !== next.spouseId
    );
    this.draft = next;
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
      const target = {
        date: '[data-field="day"]',
        death: '[data-field="dDay"]',
        gender: '[data-group="gender"] button',
        links: '[data-field="fatherId"]'
      }[firstInvalid];
      this.template
        .querySelector(target || `[data-field="${firstInvalid}"]`)
        ?.focus();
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
    return {
      ...this.draftData,
      relationship: this.relationCategory,
      notes: this.draft.notes.trim() || null
    };
  }
}

/** Me for "Self"; Family when linked or a family label; Not family otherwise. */
function initialMode(record, children, people) {
  if (record.relationship === SELF) {
    return "me";
  }
  const linked =
    record.fatherId || record.motherId || record.spouseId || children.length;
  if (record.id) {
    return NOT_FAMILY.includes(record.relationship) && !linked
      ? "other"
      : "family";
  }
  // New person: the first one added is usually yourself.
  return (people || []).some((p) => p.relationship === SELF) ? "family" : "me";
}

function segment(option, on) {
  return {
    ...option,
    pressed: String(on),
    buttonClass: on ? "segmented__item segmented__item_on" : "segmented__item"
  };
}

/**
 * Value for a boolean attribute on a native <option>: true, or null to leave
 * it out. LWC writes false as the text "false", which the browser still
 * reads as present.
 */
function boolAttr(on) {
  return on ? true : null;
}
