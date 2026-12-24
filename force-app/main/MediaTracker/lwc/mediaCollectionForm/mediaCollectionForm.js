import { api } from "lwc";
import LightningModal from "lightning/modal";
import saveCollection from "@salesforce/apex/MediaTrackerController.saveCollection";
import {
  collectionOptions,
  collectionWithDescendants,
  proxyPosterUrl,
  reduceErrors
} from "c/mediaTrackerUtils";

const NONE = "__none__";

/**
 * Create / edit a collection. Usage:
 *   const saved = await MediaCollectionForm.open({ size: 'small', label, collection, collections, typeOptions });
 * Resolves with the saved MediaCollectionData, or undefined if cancelled.
 *
 * Dark glossy layout like the item form: only <lightning-modal-body>, plain
 * inputs, and validation done here (errors show after the first Save).
 */
export default class MediaCollectionForm extends LightningModal {
  /** Existing MediaCollectionData to edit; omit to create. */
  @api collection;
  /** All MediaCollectionData, for the parent picker. */
  @api collections = [];
  /** [{ label, value }] for Collection_Type__c. */
  @api typeOptions = [];
  /** Pre-selected parent when creating a sub-collection. */
  @api defaultParentId;

  draft = {};
  isSaving = false;
  error;
  /** Set by the first Save attempt; inline errors show from then on. */
  submitted = false;

  connectedCallback() {
    this.draft = this.collection
      ? { ...this.collection }
      : { name: "", parentId: this.defaultParentId || null };
  }

  get isEdit() {
    return Boolean(this.collection?.id);
  }

  get heading() {
    return this.label || (this.isEdit ? "Edit collection" : "New collection");
  }

  get subheading() {
    return "Group a franchise, universe or saga, e.g. Marvel Cinematic Universe.";
  }

  /** Draft values for the plain inputs ("" instead of null/undefined). */
  get v() {
    const d = this.draft;
    return {
      name: d.name ?? "",
      posterUrl: d.posterUrl ?? ""
    };
  }

  get typeSelectOptions() {
    return withSelected(
      [{ label: "Choose a type", value: "" }, ...(this.typeOptions || [])],
      this.draft.collectionType || ""
    );
  }

  get parentSelectOptions() {
    return withSelected(this.parentOptions, this.parentValue);
  }

  /** { name: "...", posterUrl: "..." } for every problem in the draft. */
  get validation() {
    const errors = {};
    if (!(this.draft.name || "").trim()) {
      errors.name = "Enter a collection name.";
    }
    const poster = (this.draft.posterUrl || "").trim();
    if (poster && !/^https?:\/\/\S+$/i.test(poster)) {
      errors.posterUrl = "Start the address with https:// (or http://).";
    }
    return errors;
  }

  get hasErrors() {
    return Object.keys(this.validation).length > 0;
  }

  get f() {
    const errors = this.submitted ? this.validation : {};
    return Object.fromEntries(
      ["name", "posterUrl"].map((key) => [
        key,
        {
          cls: errors[key] ? "field field_invalid" : "field",
          error: errors[key],
          invalid: String(Boolean(errors[key]))
        }
      ])
    );
  }

  get alertMessage() {
    if (this.error) {
      return this.error;
    }
    return this.submitted && this.hasErrors
      ? "Some fields need attention. Fix the ones marked in red, then save again."
      : null;
  }

  /** Textareas already given their starting text (LWC can't bind a textarea value). */
  _seededTextareas = new WeakSet();

  renderedCallback() {
    // Fill each textarea once, when it first appears (it may be shown later,
    // e.g. after switching type); after that the user's typing drives draft.
    this.template.querySelectorAll("textarea[data-field]").forEach((el) => {
      if (!this._seededTextareas.has(el)) {
        this._seededTextareas.add(el);
        el.value = this.draft[el.dataset.field] ?? "";
      }
    });
  }

  /** Every collection except this one and its own sub-collections. */
  get parentOptions() {
    const blocked = this.draft.id
      ? collectionWithDescendants(this.collections, this.draft.id)
      : new Set();
    return [
      { label: "None (top level)", value: NONE },
      ...collectionOptions(
        (this.collections || []).filter((c) => !blocked.has(c.id))
      )
    ];
  }

  get parentValue() {
    return this.draft.parentId || NONE;
  }

  get saveLabel() {
    return this.isSaving ? "Saving..." : "Save";
  }

  handleChange(event) {
    const field = event.target.dataset.field;
    let value = event.target.value;
    if (value === NONE || (value === "" && field === "collectionType")) {
      value = null;
    }
    this.draft = { ...this.draft, [field]: value };
  }

  /** On leaving the field, impawards links are rewritten to the https proxy. */
  handlePosterCommit() {
    const value = proxyPosterUrl(this.draft.posterUrl);
    if (value !== this.draft.posterUrl) {
      this.draft = { ...this.draft, posterUrl: value };
    }
  }

  handleCancel() {
    this.close();
  }

  /** The form submits on Save (and on Enter in a text field). */
  handleSubmit(event) {
    event.preventDefault();
    this.handleSave();
  }

  async handleSave() {
    this.submitted = true;
    if (this.hasErrors || this.isSaving) {
      return;
    }
    this.isSaving = true;
    this.disableClose = true;
    this.error = undefined;
    try {
      const { id, name, collectionType, parentId, description, posterUrl } =
        this.draft;
      const saved = await saveCollection({
        collection: {
          id,
          name,
          collectionType: collectionType || null,
          parentId: parentId || null,
          description,
          posterUrl: proxyPosterUrl(posterUrl) || null
        }
      });
      this.disableClose = false;
      this.close(saved);
    } catch (e) {
      this.error = reduceErrors(e);
    } finally {
      this.isSaving = false;
      this.disableClose = false;
    }
  }
}

/** Options for a native <select>: selected is true or null (attribute removed). */
function withSelected(options, value) {
  return (options || []).map((o) => ({
    ...o,
    selected: o.value === value ? true : null
  }));
}
