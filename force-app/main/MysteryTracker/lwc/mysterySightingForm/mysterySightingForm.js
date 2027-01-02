import { api } from "lwc";
import LightningModal from "lightning/modal";
import saveSighting from "@salesforce/apex/MysteryTrackerController.saveSighting";
import { BEINGS, ORIGINS } from "c/mysteryCatalog";

const OTHER = "__other";

/**
 * Log or edit one of the user's own sightings. Resolves with the saved
 * CreatureSightingData, or undefined if cancelled.
 */
export default class MysterySightingForm extends LightningModal {
  /** CreatureSightingData to edit, or {} / { creature } for a new one. */
  @api sighting;
  /** Evidence__c values. */
  @api evidenceOptions = [];

  draft = {};
  /** Value of the select: a catalogue name, OTHER or "". */
  choice = "";
  /** Field errors are only shown after the first Save attempt. */
  submitted = false;
  isSaving = false;
  error;

  connectedCallback() {
    const s = this.sighting || {};
    this.draft = {
      id: s.id || null,
      creature: s.creature || "",
      title: s.title || "",
      seenOn: s.seenOn || "",
      place: s.place || "",
      evidence: s.evidence || "",
      notes: s.notes || ""
    };
    if (this.draft.creature) {
      this.choice = BEINGS.some((b) => b.name === this.draft.creature)
        ? this.draft.creature
        : OTHER;
    }
  }

  get creatureGroups() {
    return ORIGINS.filter((o) => !o.isTheory).map((o) => ({
      ...o,
      options: BEINGS.filter((b) => b.origin === o.value).map((b) => ({
        value: b.name,
        selected: selectedAttr(b.name === this.choice)
      }))
    }));
  }

  get isOther() {
    return this.choice === OTHER;
  }

  get otherValue() {
    return OTHER;
  }

  get otherSelected() {
    return selectedAttr(this.isOther);
  }

  get evidenceChoices() {
    return this.evidenceOptions.map((value) => ({
      value,
      selected: selectedAttr(value === this.draft.evidence)
    }));
  }

  /** Today in the browser's time zone, as the latest date allowed. */
  get today() {
    const d = new Date();
    return [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, "0"),
      String(d.getDate()).padStart(2, "0")
    ].join("-");
  }

  get saveLabel() {
    return this.isSaving ? "Saving..." : "Save sighting";
  }

  // ---------------------------------------------------------- validation

  get errors() {
    if (!this.submitted) {
      return {};
    }
    const d = this.draft;
    const errors = {};
    if (!d.creature.trim()) {
      errors.creature = "Choose or type what was seen.";
    }
    if (!d.title.trim()) {
      errors.title = "Give it a short title.";
    }
    if (!d.seenOn) {
      errors.seenOn = "Enter the date.";
    } else if (d.seenOn > this.today) {
      errors.seenOn = "The date cannot be in the future.";
    }
    if (!d.place.trim()) {
      errors.place = "Enter where it was seen.";
    }
    if (!d.evidence) {
      errors.evidence = "Choose what it is based on.";
    }
    return errors;
  }

  // ------------------------------------------------------------- actions

  handleCreature(event) {
    this.choice = event.target.value;
    this.draft = {
      ...this.draft,
      creature: this.isOther ? "" : this.choice
    };
  }

  handleInput(event) {
    this.draft = {
      ...this.draft,
      [event.target.dataset.field]: event.target.value
    };
  }

  handleCancel() {
    this.close();
  }

  async handleSubmit(event) {
    event.preventDefault();
    if (this.isSaving) {
      return;
    }
    this.submitted = true;
    if (Object.keys(this.errors).length) {
      return;
    }
    this.isSaving = true;
    this.error = undefined;
    try {
      this.close(await saveSighting({ sighting: { ...this.draft } }));
    } catch (e) {
      this.error = e.body?.message || e.message;
    } finally {
      this.isSaving = false;
    }
  }
}

/** LWC removes the attribute for null, which is how `selected` is unset. */
function selectedAttr(on) {
  return on ? true : null;
}
