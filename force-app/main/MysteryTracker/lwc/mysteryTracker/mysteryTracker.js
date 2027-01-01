import { LightningElement, api, wire } from "lwc";
import LightningConfirm from "lightning/confirm";
import { ShowToastEvent } from "lightning/platformShowToastEvent";
import getSightings from "@salesforce/apex/MysteryTrackerController.getSightings";
import getEvidenceOptions from "@salesforce/apex/MysteryTrackerController.getEvidenceOptions";
import deleteSighting from "@salesforce/apex/MysteryTrackerController.deleteSighting";
import MysteryDetail from "c/mysteryDetail";
import MysterySightingForm from "c/mysterySightingForm";
import { ORIGINS, STATUSES, filterBeings, labelOf } from "c/mysteryCatalog";

const VIEWS = [
  { value: "beings", label: "Beings" },
  { value: "timeline", label: "Timeline" },
  { value: "map", label: "Map" },
  { value: "log", label: "My sightings" }
];

/** lightning-map accepts at most 100 markers that have coordinates. */
const MAX_MARKERS = 100;

const ERAS = [
  { until: 500, label: "Ancient world" },
  { until: 1500, label: "Middle Ages" },
  { until: 1800, label: "1500 to 1799" },
  { until: 1900, label: "1800s" },
  { until: 2000, label: "1900s" },
  { until: Infinity, label: "2000 to today" }
];

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

/**
 * Recorded sightings of mysterious beings, in three views of one filtered
 * catalogue (cards, timeline, map), plus the user's own log.
 * The catalogue is bundled (c/mysteryCatalog); only the log calls Apex, so
 * the catalogue still works if the user has no access to the log.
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
  mapCenter = { location: { Latitude: 25, Longitude: 15 } };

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
    return [{ value: "", label: "All traditions" }, ...ORIGINS].map((o) =>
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
    return this.beings.length > 0;
  }

  get summary() {
    const beings = this.beings;
    const accounts = beings.reduce((n, b) => n + b.records.length, 0);
    return `${plural(beings.length, "being")}, ${plural(
      accounts,
      "recorded account"
    )}`;
  }

  // --------------------------------------------------------------- views

  get cards() {
    return this.beings.map((b) => ({
      id: b.id,
      name: b.name,
      emoji: b.emoji,
      look: b.look,
      origin: labelOf(ORIGINS, b.origin),
      count: plural(b.records.length, "account"),
      dots: STATUSES.filter((s) =>
        b.records.some((r) => r.status === s.value)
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
      .sort((a, b) => a.year - b.year)
      .map((r) => ({
        ...r,
        statusLabel: labelOf(STATUSES, r.status),
        statusClass: `verdict verdict_${r.status}`
      }));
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

  /** Newest first, so dated reports win if the map has to leave some out. */
  get locatedRecords() {
    return this.beings
      .flatMap((b) => b.records)
      .filter((r) => r.lat !== undefined)
      .sort((a, b) => b.year - a.year);
  }

  get markers() {
    return this.locatedRecords.slice(0, MAX_MARKERS).map((r) => ({
      value: r.key,
      location: { Latitude: r.lat, Longitude: r.lng },
      title: `${r.beingName}: ${r.title}`,
      description: `${r.when}, ${r.place}. ${labelOf(STATUSES, r.status)}. ${r.text}`
    }));
  }

  get hasMarkers() {
    return this.locatedRecords.length > 0;
  }

  get mapNote() {
    const total = this.locatedRecords.length;
    return total > MAX_MARKERS
      ? `Showing the ${MAX_MARKERS} most recent of ${total} places. Pick a tradition or verdict to see the rest. Positions are approximate.`
      : "Positions are approximate.";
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
  }

  handleOrigin(event) {
    this.origin = event.currentTarget.dataset.value;
  }

  handleStatus(event) {
    this.status = event.currentTarget.dataset.value;
  }

  handleSearch(event) {
    this.search = event.target.value;
  }

  handleClear() {
    this.origin = "";
    this.status = "";
    this.search = "";
  }

  async handleOpen(event) {
    const { id } = event.currentTarget.dataset;
    // The dialog always shows every account, whatever the filters are.
    const being = filterBeings().find((b) => b.id === id);
    const result = await MysteryDetail.open({
      size: "medium",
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
