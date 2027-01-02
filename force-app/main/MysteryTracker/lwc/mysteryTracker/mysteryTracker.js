import { LightningElement, api, wire } from "lwc";
import LightningConfirm from "lightning/confirm";
import { ShowToastEvent } from "lightning/platformShowToastEvent";
import getSightings from "@salesforce/apex/MysteryTrackerController.getSightings";
import getEvidenceOptions from "@salesforce/apex/MysteryTrackerController.getEvidenceOptions";
import deleteSighting from "@salesforce/apex/MysteryTrackerController.deleteSighting";
import MysteryDetail from "c/mysteryDetail";
import MysterySightingForm from "c/mysterySightingForm";
import { ORIGINS, STATUSES, filterBeings, labelOf } from "c/mysteryCatalog";
import {
  DATABASES,
  loadReports,
  positionOf,
  searchReports,
  toAccount
} from "c/mysteryReports";

const VIEWS = [
  { value: "beings", label: "Beings & theories" },
  { value: "timeline", label: "Timeline" },
  { value: "map", label: "Map" },
  { value: "log", label: "My sightings" }
];

/** Waits for a pause in typing: a search can go through 96,000 reports. */
const SEARCH_DELAY = 200;
const COLORS = Object.fromEntries(STATUSES.map((s) => [s.value, s.color]));

const ERAS = [
  { until: 500, label: "Ancient world" },
  { until: 1500, label: "Middle Ages" },
  { until: 1800, label: "1500 to 1799" },
  { until: 1900, label: "1800s" },
  { until: 2000, label: "1900s" },
  { until: new Date().getFullYear() + 1, label: "2000 to today" },
  { until: Infinity, label: "Predicted for the future" }
];

const plural = (n, word) =>
  `${n.toLocaleString("en-US")} ${word}${n === 1 ? "" : "s"}`;

/**
 * Mysterious beings, conspiracy theories and predictions, in three views of
 * one filtered catalogue (cards, timeline, map), plus the user's own log.
 * The notable accounts are bundled (c/mysteryCatalog) and the large public
 * databases are static resources (c/mysteryReports). Only the log calls
 * Apex, so the rest still works if the user has no access to the log.
 */
export default class MysteryTracker extends LightningElement {
  @api cardTitle = "Mystery Tracker";
  @api defaultView = "beings";

  _view;
  origin = "";
  status = "";
  search = "";
  evidenceOptions = [];
  sightings = [];
  logError;
  isLoading = true;
  mapNote = "";
  mapError;
  picked = [];
  pickedTotal = 0;
  /** What each point on the map stands for: a record, or [beingId, line]. */
  _points = [];
  _mapStale = true;

  @wire(getEvidenceOptions)
  wiredEvidence({ data }) {
    if (data) {
      this.evidenceOptions = data;
    }
  }

  connectedCallback() {
    this.loadSightings();
  }

  async loadSightings() {
    try {
      this.sightings = await getSightings();
      this.logError = undefined;
    } catch (e) {
      this.logError = e.body?.message || e.message;
    } finally {
      this.isLoading = false;
    }
  }

  // ------------------------------------------------------------- filters

  get view() {
    const wanted = this._view || this.defaultView;
    return VIEWS.some((v) => v.value === wanted) ? wanted : "beings";
  }

  get isBeings() {
    return this.view === "beings";
  }
  get isTimeline() {
    return this.view === "timeline";
  }
  get isMap() {
    return this.view === "map";
  }
  get isLog() {
    return this.view === "log";
  }

  get viewTabs() {
    return VIEWS.map((v) => toggle(v, v.value === this.view, "tab"));
  }

  get originChips() {
    return [{ value: "", label: "Everything" }, ...ORIGINS].map((o) =>
      toggle(o, o.value === this.origin, "chip")
    );
  }

  get statusChips() {
    return [
      { value: "", label: "Any verdict", hint: "Show every account" },
      ...STATUSES
    ].map((s) =>
      toggle(s, s.value === this.status, `chip chip_dot verdict_${s.value}`)
    );
  }

  get beings() {
    return filterBeings({
      origin: this.origin,
      status: this.status,
      search: this.search
    });
  }

  get hasResults() {
    // The map also searches the public databases, so it decides for itself.
    return this.isMap || this.beings.length > 0;
  }

  get summary() {
    const beings = this.beings;
    const notable = beings.reduce((n, b) => n + b.records.length, 0);
    const reports = beings.reduce((n, b) => n + b.reports, 0);
    return [
      plural(beings.length, "topic"),
      plural(notable, "notable account"),
      reports && plural(reports, "witness report")
    ]
      .filter(Boolean)
      .join(", ");
  }

  // --------------------------------------------------------------- views

  get cards() {
    return this.beings.map((b) => ({
      id: b.id,
      name: b.name,
      emoji: b.emoji,
      look: b.look,
      origin: labelOf(ORIGINS, b.origin),
      count: plural(b.records.length + b.reports, "account"),
      dots: STATUSES.filter(
        (s) =>
          b.records.some((r) => r.status === s.value) ||
          (s.value === "reported" && b.reports)
      ).map((s) => ({
        key: s.value,
        label: s.label,
        className: `dot verdict_${s.value}`
      }))
    }));
  }

  get eras() {
    const records = this.beings
      .flatMap((b) => b.records)
      .sort((a, b) => a.year - b.year);
    let from = -Infinity;
    return ERAS.map(({ until, label }) => {
      const start = from;
      from = until;
      return {
        label,
        records: records.filter((r) => r.year >= start && r.year < until)
      };
    }).filter((era) => era.records.length);
  }

  renderedCallback() {
    if (this.isMap && this._mapStale) {
      this._mapStale = false;
      this.refreshMap();
    }
  }

  /**
   * Puts every account with coordinates on the map: the filtered notable
   * ones, plus the public databases those filters allow.
   */
  async refreshMap() {
    const run = {};
    this._run = run;
    this.picked = [];
    this.pickedTotal = 0;
    this.mapError = undefined;
    const points = this.beings
      .flatMap((b) => b.records)
      .filter((r) => r.lat !== undefined);
    let unplaced =
      this.beings.reduce((n, b) => n + b.records.length, 0) - points.length;

    const allowed = filterBeings({ origin: this.origin }).filter(
      (b) => b.reports && (!this.status || this.status === "reported")
    );
    if (allowed.length) {
      this.mapNote = "Loading the public databases...";
      const whole = new Set(
        this.beings.filter((b) => b.reports).map((b) => b.id)
      );
      const results = await Promise.allSettled(
        allowed.map((b) => loadReports(b.id))
      );
      // The filters changed while loading: a newer run takes over.
      if (this._run !== run) {
        return;
      }
      results.forEach((result, i) => {
        const { id, name } = allowed[i];
        if (result.status === "rejected") {
          this.mapError = `The ${name} reports could not be loaded.`;
          return;
        }
        const lines = whole.has(id)
          ? result.value
          : searchReports(result.value, this.search);
        lines.forEach((line) => {
          if (positionOf(line)) {
            points.push([id, line]);
          } else {
            unplaced++;
          }
        });
      });
    }

    this._points = points;
    const coordinates = new Float64Array(points.length * 2);
    const colors = points.map((p, i) => {
      const fromDatabase = Array.isArray(p);
      const [lat, lng] = fromDatabase ? positionOf(p[1]) : [p.lat, p.lng];
      coordinates[2 * i] = lat;
      coordinates[2 * i + 1] = lng;
      return COLORS[fromDatabase ? "reported" : p.status];
    });
    this.mapNote = `${plural(points.length, "account")} on the map. ${
      unplaced
        ? `${unplaced.toLocaleString("en-US")} more ${
            unplaced === 1 ? "has" : "have"
          } no exact place. `
        : ""
    }Click a dot to read about it. Positions are approximate.`;
    this.template
      .querySelector("c-mystery-map")
      ?.setPoints(coordinates, colors);
  }

  handlePick(event) {
    const names = Object.fromEntries(filterBeings().map((b) => [b.id, b.name]));
    this.pickedTotal = event.detail.total;
    this.picked = event.detail.indexes.map((index) => {
      const point = this._points[index];
      return Array.isArray(point)
        ? {
            ...toAccount(point[0], point[1], `point-${index}`),
            beingName: names[point[0]]
          }
        : point;
    });
  }

  get pickedTitle() {
    const shown = this.picked.length;
    return this.pickedTotal > shown
      ? `Nearest ${shown} of ${this.pickedTotal.toLocaleString("en-US")} accounts here. Zoom in to separate them.`
      : `${plural(shown, "account")} here`;
  }

  get hasPicked() {
    return this.picked.length > 0;
  }

  get databases() {
    return Object.values(DATABASES);
  }

  get logRows() {
    return this.sightings.map((s) => ({
      ...s,
      when: formatDay(s.seenOn),
      editLabel: `Edit ${s.title}`,
      deleteLabel: `Delete ${s.title}`
    }));
  }

  get isLogEmpty() {
    return !this.isLoading && !this.logError && !this.sightings.length;
  }

  // ------------------------------------------------------------- actions

  handleView(event) {
    this._view = event.currentTarget.dataset.value;
    this._mapStale = true;
  }

  handleOrigin(event) {
    this.origin = event.currentTarget.dataset.value;
    this._mapStale = true;
  }

  handleStatus(event) {
    this.status = event.currentTarget.dataset.value;
    this._mapStale = true;
  }

  handleSearch(event) {
    const { value } = event.target;
    clearTimeout(this._searchTimer);
    // eslint-disable-next-line @lwc/lwc/no-async-operation
    this._searchTimer = setTimeout(() => {
      this.search = value;
      this._mapStale = true;
    }, SEARCH_DELAY);
  }

  handleClear() {
    clearTimeout(this._searchTimer);
    this.origin = "";
    this.status = "";
    this.search = "";
    this._mapStale = true;
  }

  handleOpen(event) {
    return this.openBeing(event.currentTarget.dataset.id);
  }

  handleOpenAccount(event) {
    return this.openBeing(event.detail);
  }

  async openBeing(id) {
    // The dialog always shows every account, whatever the filters are.
    const being = filterBeings().find((b) => b.id === id);
    const result = await MysteryDetail.open({
      size: "large",
      label: being.name,
      being
    });
    if (result === "log") {
      await this.openForm({ creature: being.name });
    }
  }

  handleAdd() {
    return this.openForm({});
  }

  handleEdit(event) {
    const { id } = event.currentTarget.dataset;
    return this.openForm(this.sightings.find((s) => s.id === id));
  }

  async openForm(sighting) {
    const saved = await MysterySightingForm.open({
      size: "small",
      label: sighting.id ? "Edit sighting" : "Log a sighting",
      sighting,
      evidenceOptions: this.evidenceOptions
    });
    if (saved) {
      this._view = "log";
      this.toast("Sighting saved", "success");
      await this.loadSightings();
    }
  }

  async handleDelete(event) {
    const { id } = event.currentTarget.dataset;
    const sighting = this.sightings.find((s) => s.id === id);
    const confirmed = await LightningConfirm.open({
      label: "Delete sighting",
      message: `Delete "${sighting.title}"?`,
      theme: "warning"
    });
    if (!confirmed) {
      return;
    }
    try {
      await deleteSighting({ recordId: id });
      this.toast("Sighting deleted", "success");
      await this.loadSightings();
    } catch (e) {
      this.toast(e.body?.message || e.message, "error");
    }
  }

  toast(title, variant) {
    this.dispatchEvent(new ShowToastEvent({ title, variant }));
  }
}

function toggle(option, on, base) {
  return {
    ...option,
    key: option.value || "all",
    pressed: on ? "true" : "false",
    className: on ? `${base} is-on` : base
  };
}

/** "2001-05-13" as "13 May 2001", without a time zone shift. */
function formatDay(iso) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC"
  });
}
