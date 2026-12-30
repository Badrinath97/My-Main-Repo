import { api } from "lwc";
import LightningModal from "lightning/modal";
import saveMediaItem from "@salesforce/apex/MediaTrackerController.saveMediaItem";
import saveCollection from "@salesforce/apex/MediaTrackerController.saveCollection";
import {
  STATUS,
  collectionOptions,
  customSeasonName,
  posterTheme,
  proxyPosterUrl,
  reduceErrors
} from "c/mediaTrackerUtils";

const NONE = "__none__";
/** Collection combobox value that reveals the inline "new collection" inputs. */
const NEW_COLLECTION = "__new__";

/**
 * Form fields a media type can hide through Media_Type_Config__mdt.Hidden_Form_Fields__c,
 * e.g. Anime hides releaseYear, platform, startDate, completedDate, collection, posterUrl.
 */
const HIDEABLE_FIELDS = [
  "releaseYear",
  "airedDate",
  "platform",
  "platformUrl",
  "genre",
  "rating",
  "startDate",
  "completedDate",
  "language",
  "collection",
  "posterUrl",
  "notes",
  "seasonAiredDate",
  "seasonCompletedDate",
  "movieAiredDate"
];

const INTEGER_FIELDS = [
  "releaseYear",
  "progressCurrent",
  "progressTotal",
  "collectionOrder"
];
const DECIMAL_FIELDS = ["rating"];
const DATE_FIELDS = ["startDate", "completedDate", "airedDate"];

/** Opt-in fields: shown only for types listing them in Extra_Form_Fields__c. */
const EXTRA_FIELDS = ["airedDate"];
/** Draft fields bound to plain inputs; shown as "" when empty. */
const INPUT_FIELDS = [
  "title",
  "rating",
  "releaseYear",
  "genre",
  "platform",
  "platformUrl",
  "airedDate",
  "startDate",
  "completedDate",
  "progressCurrent",
  "progressTotal",
  "collectionOrder",
  "posterUrl"
];

/** Fields that can show an inline error (keys of the validation result). */
const VALIDATED_FIELDS = [
  "title",
  "mediaType",
  "status",
  "rating",
  "releaseYear",
  "platformUrl",
  "progressCurrent",
  "progressTotal",
  "collectionOrder",
  "newCollectionName",
  "posterUrl"
];

const READ_ONLY_FIELDS = [
  "progressPercent",
  "lastModifiedDate",
  "currentSeasonNumber",
  "collectionName"
];

/**
 * Create / edit modal. Usage:
 *   const saved = await MediaItemForm.open({ size: 'medium', label, item, typeConfigs, statusOptions,
 *     defaultMediaType, languageOptions, collections, collectionTypeOptions, defaultCollectionId });
 * Resolves with the saved MediaItemData, or undefined if cancelled.
 *
 * Styled to match the dark tracker: only <lightning-modal-body> is used and
 * fields are plain <input>/<select>/<textarea>, so validation is done here
 * (see validation) rather than by reportValidity(). Errors show after the
 * first Save attempt and then update as the user types.
 */
export default class MediaItemForm extends LightningModal {
  /** Existing MediaItemData to edit; omit to create. */
  @api item;
  /** MediaTypeConfigData[] the user may choose from. */
  @api typeConfigs = [];
  /** [{ label, value }] for Status__c. */
  @api statusOptions = [];
  @api defaultMediaType;
  /** [{ label, value }] for Language__c. */
  @api languageOptions = [];
  /** MediaCollectionData[] in tree order. */
  @api collections = [];
  /** [{ label, value }] for Media_Collection__c.Collection_Type__c. */
  @api collectionTypeOptions = [];
  /** Pre-selected collection for new items (e.g. the collection being browsed). */
  @api defaultCollectionId;

  draft = {};
  /** Inline "new collection" inputs, used when the collection picker is set to New. */
  newCollection = { name: "", collectionType: null, parentId: null };
  isSaving = false;
  error;
  /** Set by the first Save attempt; inline errors show from then on. */
  submitted = false;

  _seasonKey = 0;

  connectedCallback() {
    this.draft = this.item
      ? { ...this.item }
      : {
          title: "",
          mediaType: this.defaultMediaType || this.typeConfigs?.[0]?.value,
          status: STATUS.PLANNED,
          isFavorite: false,
          progressCurrent: 0,
          collectionId: this.defaultCollectionId || null
        };
    // Each row needs a stable key for for:each, including unsaved rows.
    this.draft.seasons = (this.item?.seasons || []).map((s) => ({
      ...s,
      name: customSeasonName(s), // blank unless the season has a real name
      key: s.id || this.nextSeasonKey()
    }));
    this.draft.movies = (this.item?.movies || []).map((m) => ({
      id: m.id,
      name: m.name,
      airedDate: m.airedDate,
      watched: m.isComplete === true,
      key: m.id || this.nextSeasonKey()
    }));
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

  nextSeasonKey() {
    this._seasonKey += 1;
    return `new-${this._seasonKey}`;
  }

  // ------------------------------------------------------------ display

  get isEdit() {
    return Boolean(this.item?.id);
  }

  get heading() {
    return this.label || (this.isEdit ? "Edit item" : "Add to your list");
  }

  get subheading() {
    return this.isEdit
      ? "Update its details, progress and collection."
      : "Track something you are watching, reading or playing.";
  }

  /** Draft values for the plain inputs ("" instead of null/undefined). */
  get v() {
    const d = this.draft;
    return Object.fromEntries(INPUT_FIELDS.map((f) => [f, d[f] ?? ""]));
  }

  get typeOptions() {
    return (this.typeConfigs || []).map(({ label, value }) => ({
      label,
      value
    }));
  }

  get resolvedStatusOptions() {
    return this.statusOptions?.length
      ? this.statusOptions
      : Object.values(STATUS).map((value) => ({ label: value, value }));
  }

  get typeSelectOptions() {
    return withSelected(this.typeOptions, this.draft.mediaType);
  }

  get statusSelectOptions() {
    return withSelected(this.resolvedStatusOptions, this.draft.status);
  }

  get languageSelectOptions() {
    return withSelected(this.languageComboOptions, this.languageValue);
  }

  get collectionSelectOptions() {
    return withSelected(this.collectionComboOptions, this.collectionValue);
  }

  get newCollectionTypeOptions() {
    return withSelected(
      [
        { label: "Choose a type", value: "" },
        ...(this.collectionTypeOptions || [])
      ],
      this.newCollection.collectionType || ""
    );
  }

  get newCollectionParentSelectOptions() {
    return withSelected(
      this.newCollectionParentOptions,
      this.newCollectionParentValue
    );
  }

  // --------------------------------------------------------- validation

  /**
   * Every problem in the draft, for the fields currently shown:
   * { fields: { title: "..." }, seasons: [{ number: "..." }], movies: [{ name: "..." }] }.
   * Hidden fields are not checked: the user could not fix them.
   */
  get validation() {
    const d = this.draft;
    const vis = this.visible;
    const fields = {};

    if (!(d.title || "").trim()) {
      fields.title = "Enter a title.";
    }
    if (!d.mediaType) {
      fields.mediaType = "Choose a type.";
    }
    if (!d.status) {
      fields.status = "Choose a status.";
    }
    if (vis.rating && isFilled(d.rating)) {
      const rating = Number(d.rating);
      if (Number.isNaN(rating) || rating < 0 || rating > 10) {
        fields.rating = "Use a number from 0 to 10.";
      } else if (Math.round(rating * 2) !== rating * 2) {
        fields.rating = "Use steps of 0.5, e.g. 7.5.";
      }
    }
    if (vis.releaseYear && isFilled(d.releaseYear)) {
      const year = Number(d.releaseYear);
      if (!Number.isInteger(year) || year < 1800 || year > 2200) {
        fields.releaseYear = "Enter a year between 1800 and 2200.";
      }
    }
    if (this.showPlatformUrl && isFilled(d.platformUrl)) {
      if (!isWebUrl(d.platformUrl)) {
        fields.platformUrl = "Start the link with https:// (or http://).";
      }
    }
    if (this.showOverallProgress) {
      const current = negativeError(d.progressCurrent);
      const total = negativeError(d.progressTotal);
      if (current) {
        fields.progressCurrent = current;
      } else if (
        isFilled(d.progressCurrent) &&
        isFilled(d.progressTotal) &&
        !total &&
        Number(d.progressCurrent) > Number(d.progressTotal)
      ) {
        fields.progressCurrent = `Can't be more than the total (${d.progressTotal}).`;
      }
      if (total) {
        fields.progressTotal = total;
      }
    }
    if (this.showCollectionOrder) {
      const order = negativeError(d.collectionOrder);
      if (order) {
        fields.collectionOrder = order;
      }
    }
    if (this.showNewCollection && !(this.newCollection.name || "").trim()) {
      fields.newCollectionName = "Name the new collection.";
    }
    if (vis.posterUrl && isFilled(d.posterUrl) && !isWebUrl(d.posterUrl)) {
      fields.posterUrl = "Start the address with https:// (or http://).";
    }

    const seasons = this.tracksSeasons
      ? d.seasons.map((s) => this.seasonErrors(s))
      : [];
    const movies = this.tracksMovies ? d.movies.map((m) => movieErrors(m)) : [];
    return { fields, seasons, movies };
  }

  seasonErrors(s) {
    const errors = {};
    if (!isFilled(s.seasonNumber)) {
      errors.number = "Required.";
    } else {
      const number = negativeError(s.seasonNumber);
      if (number) {
        errors.number = number;
      }
    }
    const count = negativeError(s.episodeCount);
    if (count) {
      errors.count = count;
    }
    const watched = negativeError(s.episodesWatched);
    if (watched) {
      errors.watched = watched;
    } else if (
      !count &&
      isFilled(s.episodeCount) &&
      isFilled(s.episodesWatched) &&
      Number(s.episodesWatched) > Number(s.episodeCount)
    ) {
      errors.watched = `Max ${s.episodeCount}.`;
    }
    if (this.visible.collection && s.collectionId) {
      const order = negativeError(s.collectionOrder);
      if (order) {
        errors.order = order;
      }
    }
    if (
      this.visible.seasonAiredDate &&
      this.visible.seasonCompletedDate &&
      s.airedDate &&
      s.completedDate &&
      s.completedDate < s.airedDate
    ) {
      errors.completed = "Must be on or after the aired date.";
    }
    return errors;
  }

  get hasErrors() {
    const { fields, seasons, movies } = this.validation;
    return (
      Object.keys(fields).length > 0 ||
      [...seasons, ...movies].some((row) => Object.keys(row).length > 0)
    );
  }

  /**
   * Per-field display state: { title: { cls, error, invalid } }. Errors only
   * show once the user has tried to save.
   */
  get f() {
    const fields = this.submitted ? this.validation.fields : {};
    return Object.fromEntries(
      VALIDATED_FIELDS.map((key) => [key, fieldState(fields[key])])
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

  get currentConfig() {
    return (this.typeConfigs || []).find(
      (c) => c.value === this.draft.mediaType
    );
  }

  get tracksProgress() {
    return this.currentConfig?.tracksProgress === true;
  }

  get tracksSeasons() {
    return this.currentConfig?.tracksSeasons === true;
  }

  get hasSeasons() {
    return this.draft.seasons.length > 0;
  }

  /** { releaseYear: true, platform: false, ... } for the selected type. Hidden values are kept, just not shown. */
  get visible() {
    const hidden = new Set(this.currentConfig?.hiddenFields || []);
    const extra = new Set(this.currentConfig?.extraFields || []);
    const visible = Object.fromEntries(
      HIDEABLE_FIELDS.map((f) => [
        f,
        !hidden.has(f) && (!EXTRA_FIELDS.includes(f) || extra.has(f))
      ])
    );
    // The aired date (or, for series, the first season's) already says the
    // year, so it fills Release year instead (see toPayload).
    if (visible.airedDate || this.yearFromSeasons(visible)) {
      visible.releaseYear = false;
    }
    return visible;
  }

  /** Series with season air dates take their release year from the earliest one. */
  yearFromSeasons(visible = this.visible) {
    return this.tracksSeasons && visible.seasonAiredDate === true;
  }

  get showCompletedDate() {
    return this.isCompleted && this.visible.completedDate;
  }

  /** The link belongs to the platform, so it is hidden wherever Platform is. */
  get showPlatformUrl() {
    return this.visible.platform && this.visible.platformUrl;
  }

  get showCollectionOrder() {
    return this.visible.collection && this.hasCollection;
  }

  get showNewCollection() {
    return this.visible.collection && this.isNewCollection;
  }

  get tracksMovies() {
    return this.currentConfig?.tracksMovies === true;
  }

  get hasMovies() {
    return this.draft.movies.length > 0;
  }

  get movieRows() {
    const errors = this.submitted ? this.validation.movies : [];
    return this.draft.movies.map((movie, index) => {
      const nameError = errors[index]?.name;
      return {
        ...movie,
        index,
        label: `Movie ${index + 1}`,
        nameValue: movie.name ?? "",
        airedValue: movie.airedDate ?? "",
        nameError,
        nameCls: cellClass("cell_title", nameError)
      };
    });
  }

  get movieSummary() {
    const movies = this.draft.movies;
    const watched = movies.filter((m) => m.watched).length;
    return `${watched} of ${movies.length} movie${movies.length === 1 ? "" : "s"} watched`;
  }

  /** With seasons, overall progress is calculated from them, so hide the manual inputs. */
  get showOverallProgress() {
    return this.tracksProgress && !(this.tracksSeasons && this.hasSeasons);
  }

  get seasonRows() {
    const errors = this.submitted ? this.validation.seasons : [];
    return this.draft.seasons.map((season, index) => {
      const e = errors[index] || {};
      return {
        ...season,
        index,
        numberValue: season.seasonNumber ?? "",
        nameValue: season.name ?? "",
        countValue: season.episodeCount ?? "",
        watchedValue: season.episodesWatched ?? "",
        airedValue: season.airedDate ?? "",
        completedValue: season.completedDate ?? "",
        numberError: e.number,
        countError: e.count,
        watchedError: e.watched,
        completedError: e.completed,
        orderError: e.order,
        hasCollection: Boolean(season.collectionId),
        orderValue: season.collectionOrder ?? "",
        collectionOptions: withSelected(
          this.seasonCollectionOptions,
          season.collectionId || NONE
        ),
        orderCls: cellClass("cell_count", e.order),
        numberCls: cellClass("cell_number", e.number),
        nameCls: cellClass("cell_name"),
        countCls: cellClass("cell_count", e.count),
        watchedCls: cellClass("cell_count", e.watched),
        airedCls: cellClass("cell_date"),
        completedCls: cellClass("cell_date", e.completed)
      };
    });
  }

  /** A season can sit in another collection than the show (e.g. a later phase). */
  get seasonCollectionOptions() {
    return [
      { label: "Same as show", value: NONE },
      ...collectionOptions(this.collections)
    ];
  }

  /** Help line under the season rows; built here so sentences keep their spaces. */
  get seasonHelp() {
    return [
      `${this.seasonSummary}.`,
      "Leave Episodes blank while a season is still airing.",
      this.yearFromSeasons()
        ? "The release year is taken from the earliest Aired date."
        : "",
      this.visible.collection
        ? "Set a season's Collection only when it belongs to a different one than the show."
        : ""
    ]
      .filter(Boolean)
      .join(" ");
  }

  get seasonSummary() {
    const seasons = this.draft.seasons;
    const watched = seasons.reduce(
      (sum, s) => sum + (Number(s.episodesWatched) || 0),
      0
    );
    const allKnown = seasons.every(
      (s) => s.episodeCount !== null && s.episodeCount !== ""
    );
    const total = seasons.reduce(
      (sum, s) => sum + (Number(s.episodeCount) || 0),
      0
    );
    const count = `${seasons.length} season${seasons.length === 1 ? "" : "s"}`;
    return allKnown
      ? `${count} · ${watched} of ${total} episodes watched`
      : `${count} · ${watched} episodes watched (total unknown while a season is still airing)`;
  }

  get languageComboOptions() {
    return [{ label: "None", value: NONE }, ...(this.languageOptions || [])];
  }

  get languageValue() {
    return this.draft.language || NONE;
  }

  get collectionComboOptions() {
    return [
      { label: "None", value: NONE },
      ...collectionOptions(this.collections),
      { label: "+ New collection...", value: NEW_COLLECTION }
    ];
  }

  get collectionValue() {
    return this.draft.collectionId || NONE;
  }

  get isNewCollection() {
    return this.draft.collectionId === NEW_COLLECTION;
  }

  get hasCollection() {
    return Boolean(this.draft.collectionId);
  }

  get newCollectionParentOptions() {
    return [
      { label: "None (top level)", value: NONE },
      ...collectionOptions(this.collections)
    ];
  }

  get newCollectionParentValue() {
    return this.newCollection.parentId || NONE;
  }

  get progressCurrentLabel() {
    const unit = this.currentConfig?.progressUnit;
    return unit ? `${unit} done` : "Progress";
  }

  get progressTotalLabel() {
    const unit = this.currentConfig?.progressUnit;
    return unit ? `Total ${unit.toLowerCase()}` : "Total";
  }

  get isCompleted() {
    return this.draft.status === STATUS.COMPLETED;
  }

  get saveLabel() {
    return this.isSaving ? "Saving..." : "Save";
  }

  // ------------------------------------------------- layout and preview

  /** Poster URL whose image failed to load (the preview then shows a placeholder). */
  failedPosterUrl;

  get showPosterPreview() {
    const url = this.posterSrc;
    return Boolean(url) && url !== this.failedPosterUrl;
  }

  /** What the preview loads: the poster link, proxied when needed. */
  get posterSrc() {
    return proxyPosterUrl(this.draft.posterUrl);
  }

  /** The URL is set but the image would not load (bad link or untrusted site). */
  get posterLoadFailed() {
    return Boolean(this.draft.posterUrl) && !this.showPosterPreview;
  }

  get posterPlaceholderClass() {
    return `preview preview_placeholder theme_${posterTheme(this.draft.title)}`;
  }

  get typeIcon() {
    return this.currentConfig?.iconName || "utility:open_folder";
  }

  get previewTitle() {
    return (this.draft.title || "").trim() || "Untitled";
  }

  get favoriteClass() {
    return `gloss gloss_fav fav-toggle${this.draft.isFavorite ? " gloss_on" : ""}`;
  }

  get favoritePressed() {
    return String(this.draft.isFavorite === true);
  }

  get favoriteLabel() {
    return this.draft.isFavorite ? "Remove from favorites" : "Add to favorites";
  }

  get showProgressSection() {
    return this.tracksSeasons || this.tracksMovies || this.showOverallProgress;
  }

  get showCollectionSection() {
    return this.visible.collection;
  }

  get showPosterNotesSection() {
    return this.visible.posterUrl || this.visible.notes;
  }

  handlePosterError() {
    this.failedPosterUrl = this.posterSrc;
  }

  handleFavoriteToggle() {
    this.draft = { ...this.draft, isFavorite: !this.draft.isFavorite };
  }

  handleChange(event) {
    const field = event.target.dataset.field;
    let value =
      event.target.type === "checkbox"
        ? event.target.checked
        : event.target.value;
    if (value === NONE) {
      value = null;
    }
    this.draft = { ...this.draft, [field]: value };
  }

  /** On leaving the field, impawards links are rewritten to the https proxy. */
  handlePosterCommit(event) {
    const field = event.target.dataset.field;
    const value = proxyPosterUrl(this.draft[field]);
    if (value !== this.draft[field]) {
      this.draft = { ...this.draft, [field]: value };
    }
  }

  handleNewCollectionChange(event) {
    let value = event.target.value;
    if (value === NONE || value === "") {
      value = null;
    }
    this.newCollection = {
      ...this.newCollection,
      [event.target.dataset.collectionField]: value
    };
  }

  handleAddSeason() {
    const seasons = this.draft.seasons;
    const nextNumber = seasons.length
      ? Math.max(...seasons.map((s) => Number(s.seasonNumber) || 0)) + 1
      : 1;
    this.draft = {
      ...this.draft,
      seasons: [
        ...seasons,
        {
          key: this.nextSeasonKey(),
          seasonNumber: nextNumber,
          episodeCount: null,
          episodesWatched: 0
        }
      ]
    };
  }

  handleSeasonChange(event) {
    const index = Number(event.target.dataset.index);
    const field = event.target.dataset.seasonField;
    const seasons = [...this.draft.seasons];
    const value = event.target.value;
    const change = { [field]: value };
    if (field === "collectionId" && (value === NONE || value === "")) {
      // "Same as show": the season has no collection or order of its own.
      change.collectionId = null;
      change.collectionOrder = null;
    }
    seasons[index] = { ...seasons[index], ...change };
    this.draft = { ...this.draft, seasons };
  }

  handleRemoveSeason(event) {
    const index = Number(event.currentTarget.dataset.index);
    this.draft = {
      ...this.draft,
      seasons: this.draft.seasons.filter((s, i) => i !== index)
    };
  }

  handleAddMovie() {
    this.draft = {
      ...this.draft,
      movies: [
        ...this.draft.movies,
        { key: this.nextSeasonKey(), name: "", watched: false }
      ]
    };
  }

  handleMovieChange(event) {
    const index = Number(event.target.dataset.index);
    const field = event.target.dataset.movieField;
    const value =
      field === "watched" ? event.target.checked : event.target.value;
    const movies = [...this.draft.movies];
    movies[index] = { ...movies[index], [field]: value };
    this.draft = { ...this.draft, movies };
  }

  handleRemoveMovie(event) {
    const index = Number(event.currentTarget.dataset.index);
    this.draft = {
      ...this.draft,
      movies: this.draft.movies.filter((m, i) => i !== index)
    };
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
    // Show every error at once; they then update live as the user types.
    this.submitted = true;
    if (this.hasErrors || this.isSaving) {
      return;
    }

    this.isSaving = true;
    this.disableClose = true;
    this.error = undefined;
    try {
      if (this.showNewCollection) {
        // Create the collection first. If the item save then fails, the draft
        // already points at the new collection, so a retry won't duplicate it.
        const created = await saveCollection({
          collection: { ...this.newCollection }
        });
        this.draft = { ...this.draft, collectionId: created.id };
      }
      const saved = await saveMediaItem({ item: this.toPayload() });
      this.disableClose = false;
      this.close(saved);
    } catch (e) {
      this.error = reduceErrors(e);
    } finally {
      this.isSaving = false;
      this.disableClose = false;
    }
  }

  /** Converts the form's string values into the types MediaItemData expects. */
  toPayload() {
    const payload = { ...this.draft };
    READ_ONLY_FIELDS.forEach((f) => delete payload[f]);
    INTEGER_FIELDS.forEach((f) => (payload[f] = toNumber(payload[f], true)));
    DECIMAL_FIELDS.forEach((f) => (payload[f] = toNumber(payload[f], false)));
    DATE_FIELDS.forEach((f) => (payload[f] = payload[f] || null));
    payload.language = payload.language || null;
    payload.platformUrl = (payload.platformUrl || "").trim() || null;
    // Release year comes from the aired date where that field is shown.
    if (this.visible.airedDate && payload.airedDate) {
      payload.releaseYear = Number(payload.airedDate.slice(0, 4));
    } else if (this.yearFromSeasons()) {
      const first = this.draft.seasons
        .map((s) => s.airedDate)
        .filter(Boolean)
        .sort()[0];
      if (first) {
        payload.releaseYear = Number(first.slice(0, 4));
      }
    }
    payload.posterUrl = proxyPosterUrl(payload.posterUrl) || null;
    // "New collection" picked but then hidden by switching type: create nothing.
    payload.collectionId =
      payload.collectionId === NEW_COLLECTION
        ? null
        : payload.collectionId || null;
    if (!payload.collectionId) {
      payload.collectionOrder = null;
    }
    if (!this.tracksProgress) {
      payload.progressCurrent = 0;
      payload.progressTotal = null;
    }
    // A list (even empty) tells Apex to replace the item's seasons; omitting
    // it leaves them untouched, which is what we want for other types.
    if (this.tracksSeasons) {
      payload.seasons = this.draft.seasons.map((s) => ({
        id: s.id,
        // Blank -> Apex names it "Season N" (and renames it if the number changes).
        name: (s.name || "").trim() || null,
        seasonNumber: toNumber(s.seasonNumber, true),
        episodeCount: toNumber(s.episodeCount, true),
        episodesWatched: toNumber(s.episodesWatched, true) ?? 0,
        airedDate: s.airedDate || null,
        completedDate: s.completedDate || null,
        // Hidden collection fields for this type: keep what was saved.
        collectionId: s.collectionId || null,
        collectionOrder: s.collectionId
          ? toNumber(s.collectionOrder, true)
          : null
      }));
    } else {
      delete payload.seasons;
    }
    // Same rule for movies: a list replaces them, omitting leaves them alone.
    if (this.tracksMovies) {
      payload.movies = this.draft.movies.map((m) => ({
        id: m.id,
        name: m.name,
        episodesWatched: m.watched ? 1 : 0,
        airedDate: m.airedDate || null
      }));
    } else {
      delete payload.movies;
    }
    return payload;
  }
}

/** Options for a native <select>: selected is true or null (attribute removed). */
function withSelected(options, value) {
  return (options || []).map((o) => ({
    ...o,
    selected: o.value === value ? true : null
  }));
}

function movieErrors(movie) {
  return (movie.name || "").trim() ? {} : { name: "Enter the movie title." };
}

function isFilled(value) {
  return value !== null && value !== undefined && String(value).trim() !== "";
}

function isWebUrl(value) {
  return /^https?:\/\/\S+$/i.test(String(value).trim());
}

/** "Can't be negative." / "Enter a whole number." for a filled count, else undefined. */
function negativeError(value) {
  if (!isFilled(value)) {
    return undefined;
  }
  const n = Number(value);
  if (Number.isNaN(n) || !Number.isInteger(n)) {
    return "Enter a whole number.";
  }
  return n < 0 ? "Can't be negative." : undefined;
}

function fieldState(error) {
  return {
    cls: error ? "field field_invalid" : "field",
    error,
    invalid: String(Boolean(error))
  };
}

function cellClass(cell, error) {
  return `field cell ${cell}${error ? " field_invalid" : ""}`;
}

function toNumber(value, integer) {
  if (value === "" || value === null || value === undefined) {
    return null;
  }
  const n = Number(value);
  if (Number.isNaN(n)) {
    return null;
  }
  return integer ? Math.trunc(n) : n;
}
