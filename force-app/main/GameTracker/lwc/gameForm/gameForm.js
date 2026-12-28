import { api } from "lwc";
import LightningModal from "lightning/modal";
import saveGame from "@salesforce/apex/GameTrackerController.saveGame";
import {
  FIRST_YEAR,
  formatInr,
  isImageUrl,
  parseMoney,
  reduceErrors,
  toAmount,
  toneStyle
} from "c/gameTrackerUtils";

/** Fields checked on Save, in the order the form shows them. */
const FIELDS = [
  "name",
  "imageUrl",
  "platform",
  "releaseYear",
  "actualCost",
  "regularSalePrice",
  "lowestSalePrice"
];

/**
 * Create / edit a game. Usage:
 *   const saved = await GameForm.open({ size: 'small', label, record, platforms });
 * Resolves with the last saved GameData, or undefined if closed without
 * saving. X and Escape always resolve with undefined, even after "Save and
 * add another", so the caller should reload whatever the result.
 *
 * Styled like the other trackers' dialogs: only <lightning-modal-body> is
 * used, so validation is done here (errors show after the first Save).
 *
 * "Save and add another" keeps the dialog open with the platform and
 * claimed-for-free choice, for entering a long list of games quickly.
 */
export default class GameForm extends LightningModal {
  /** GameData to edit; omit to create. */
  @api record;
  /** Platform names. */
  @api platforms = [];

  draft = {};
  /** Field errors are only shown after the first Save attempt. */
  submitted = false;
  isSaving = false;
  error;
  /** A link whose image could not be loaded. */
  failedImageUrl;
  /** The last game saved with "Save and add another". */
  lastSaved;
  _focusName = true;

  connectedCallback() {
    const r = this.record || {};
    const text = (v) => (toAmount(v) === null ? "" : String(v));
    this.draft = {
      id: r.id || null,
      name: r.name || "",
      imageUrl: r.imageUrl || "",
      platform: r.platform || "",
      releaseYear: text(r.releaseYear),
      claimedFree: r.claimedFree !== false,
      actualCost: text(r.actualCost),
      regularSalePrice: text(r.regularSalePrice),
      lowestSalePrice: text(r.lowestSalePrice)
    };
  }

  renderedCallback() {
    // Put the cursor in the name so typing can start straight away.
    if (this._focusName) {
      const name = this.template.querySelector('[data-field="name"]');
      if (name) {
        name.focus();
        this._focusName = false;
      }
    }
  }

  get heading() {
    return this.label || "Add a game";
  }

  get toneStyle() {
    return this.draft.platform ? toneStyle(this.draft.platform) : "";
  }

  get isNew() {
    return !this.draft.id;
  }

  get saveLabel() {
    return this.isSaving ? "Saving..." : "Save";
  }

  get cancelLabel() {
    return this.lastSaved ? "Done" : "Cancel";
  }

  get savedNote() {
    return this.lastSaved ? `✓ ${this.lastSaved.name} saved` : "";
  }

  get platformChoices() {
    return this.platforms.map((value) => {
      const on = value === this.draft.platform;
      return {
        value,
        pressed: String(on),
        className: on ? "pill pill_on" : "pill",
        toneStyle: toneStyle(value)
      };
    });
  }

  get imageUrl() {
    return this.draft.imageUrl.trim();
  }

  get showImage() {
    return isImageUrl(this.imageUrl) && !this.imageFailed;
  }

  get imageFailed() {
    return !!this.imageUrl && this.imageUrl === this.failedImageUrl;
  }

  get claimClass() {
    return this.draft.claimedFree ? "claim claim_on" : "claim";
  }

  get claimNote() {
    if (!this.draft.claimedFree) {
      return "Tick this if you did not pay for the game.";
    }
    const cost = parseMoney(this.draft.actualCost);
    return cost > 0
      ? `You saved ${formatInr(cost)}.`
      : "Enter the actual cost below to see what you saved.";
  }

  // -------------------------------------------------------- validation

  /** Every field's problem ('' when fine), whether or not it is shown yet. */
  get problems() {
    const d = this.draft;
    const thisYear = new Date().getFullYear();
    const year = /^\d{4}$/.test(d.releaseYear.trim())
      ? Number(d.releaseYear)
      : 0;
    const actual = parseMoney(d.actualCost);
    const regular = parseMoney(d.regularSalePrice);
    const lowest = parseMoney(d.lowestSalePrice);
    const priceProblem = (n) => {
      const ok = n === null || n >= 0;
      return ok ? "" : "Enter an amount in rupees, or leave it empty.";
    };
    // A comparison with an empty price is skipped.
    const above = (a, b) => a !== null && b !== null && a > b;
    return {
      name: d.name.trim() ? "" : "Enter the game name.",
      imageUrl:
        !this.imageUrl || isImageUrl(this.imageUrl)
          ? ""
          : "The link must start with https:// and have no spaces.",
      platform: d.platform ? "" : "Choose a platform.",
      releaseYear:
        year >= FIRST_YEAR && year <= thisYear
          ? ""
          : `Enter a four-digit year from ${FIRST_YEAR} to ${thisYear}.`,
      actualCost: priceProblem(actual),
      regularSalePrice:
        priceProblem(regular) ||
        (above(regular, actual) ? "This is above the actual cost." : ""),
      lowestSalePrice:
        priceProblem(lowest) ||
        (above(lowest, regular)
          ? "This is above the regular sale price."
          : above(lowest, actual)
            ? "This is above the actual cost."
            : "")
    };
  }

  /** Problems shown to the user: after the first Save attempt. */
  get err() {
    return this.submitted ? this.problems : {};
  }

  /** "field" or "field field_invalid", per field. */
  get cls() {
    const e = this.err;
    return Object.fromEntries(
      FIELDS.map((f) => [f, e[f] ? "field field_invalid" : "field"])
    );
  }

  /** aria-invalid per field: "true", or null to leave it out. */
  get invalid() {
    const e = this.err;
    return Object.fromEntries(FIELDS.map((f) => [f, e[f] ? "true" : null]));
  }

  // ------------------------------------------------------------ events

  handleInput(event) {
    this.change(event.target.dataset.field, event.target.value ?? "");
  }

  handleImageError() {
    this.failedImageUrl = this.imageUrl;
  }

  handlePlatform(event) {
    this.change("platform", event.currentTarget.dataset.value);
  }

  handleClaimed(event) {
    this.change("claimedFree", event.target.checked === true);
  }

  change(field, value) {
    this.draft = { ...this.draft, [field]: value };
    this.error = undefined;
  }

  handleCancel() {
    this.close(this.lastSaved);
  }

  async handleSubmit(event) {
    event.preventDefault();
    const saved = await this.save();
    if (saved) {
      this.close(saved);
    }
  }

  async handleSaveAndNew() {
    const saved = await this.save();
    if (saved) {
      this.lastSaved = saved;
      this.submitted = false;
      this.draft = {
        ...this.draft,
        name: "",
        imageUrl: "",
        releaseYear: "",
        actualCost: "",
        regularSalePrice: "",
        lowestSalePrice: ""
      };
      this._focusName = true;
    }
  }

  /** The saved GameData, or undefined when something needs attention. */
  async save() {
    if (this.isSaving) {
      return undefined;
    }
    this.submitted = true;
    const problems = this.problems;
    const first = FIELDS.find((f) => problems[f]);
    if (first) {
      this.template.querySelector(`[data-field="${first}"]`)?.focus();
      return undefined;
    }
    this.isSaving = true;
    // Block X / Escape during the server call so its result is always seen.
    this.disableClose = true;
    this.error = undefined;
    try {
      return await saveGame({ game: this.toPayload() });
    } catch (e) {
      this.error = reduceErrors(e);
      return undefined;
    } finally {
      this.disableClose = false;
      this.isSaving = false;
    }
  }

  /** Shapes the draft as GameData. */
  toPayload() {
    const d = this.draft;
    return {
      id: d.id,
      name: d.name.trim(),
      imageUrl: this.imageUrl || null,
      platform: d.platform,
      releaseYear: Number(d.releaseYear),
      claimedFree: d.claimedFree,
      actualCost: parseMoney(d.actualCost),
      regularSalePrice: parseMoney(d.regularSalePrice),
      lowestSalePrice: parseMoney(d.lowestSalePrice)
    };
  }
}
