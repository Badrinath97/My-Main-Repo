import { api } from "lwc";
import LightningModal from "lightning/modal";
import {
  ORIGINS,
  STATUSES,
  isTheory,
  labelOf,
  searchRecords
} from "c/mysteryCatalog";
import {
  DATABASES,
  loadReports,
  positionOf,
  searchReports,
  toAccount
} from "c/mysteryReports";

const PAGE = 50;
/** Waits for a pause in typing: a search can go through 80,000 reports. */
const SEARCH_DELAY = 200;
const COLORS = Object.fromEntries(STATUSES.map((s) => [s.value, s.color]));
const count = (n) => n.toLocaleString("en-US");

/**
 * One being: its notable accounts and, when it has one, its full public
 * database, on a map and as searchable lists. Resolves with "log" when the
 * user wants to log their own sighting of it, otherwise undefined.
 */
export default class MysteryDetail extends LightningModal {
  /** A being from c/mysteryCatalog. */
  @api being;

  search = "";
  isLoading = false;
  loadError;
  limit = PAGE;
  picked = [];
  pickedTotal = 0;
  _lines = [];
  _points = [];
  _mapStale = true;

  connectedCallback() {
    if (this.database) {
      this.loadDatabase();
    }
  }

  async loadDatabase() {
    this.isLoading = true;
    try {
      // Newest first; undated reports stay at the end.
      const lines = await loadReports(this.being.id);
      const undated = lines.filter((l) => l.startsWith("\t"));
      const dated = lines.filter((l) => !l.startsWith("\t")).reverse();
      this._lines = [...dated, ...undated];
      this._mapStale = true;
    } catch (e) {
      this.loadError = e.message;
    } finally {
      this.isLoading = false;
    }
  }

  renderedCallback() {
    if (this._mapStale) {
      this._mapStale = false;
      this.updateMap();
    }
  }

  updateMap() {
    const points = [
      ...this.notable.filter((r) => r.lat !== undefined),
      ...this.foundLines.filter(positionOf)
    ];
    this._points = points;
    const coordinates = new Float64Array(points.length * 2);
    const colors = points.map((p, i) => {
      const isLine = typeof p === "string";
      const [lat, lng] = isLine ? positionOf(p) : [p.lat, p.lng];
      coordinates[2 * i] = lat;
      coordinates[2 * i + 1] = lng;
      return COLORS[isLine ? "reported" : p.status];
    });
    this.template
      .querySelector("c-mystery-map")
      ?.setPoints(coordinates, colors);
  }

  // ------------------------------------------------------------- display

  get database() {
    return DATABASES[this.being.id];
  }

  get originLine() {
    const origin = labelOf(ORIGINS, this.being.origin);
    return this.being.aka ? `${origin}. Also: ${this.being.aka}` : origin;
  }

  get canLog() {
    return !isTheory(this.being);
  }

  get hasPlaces() {
    return (
      Boolean(this.database) ||
      this.being.records.some((r) => r.lat !== undefined)
    );
  }

  get notable() {
    return searchRecords(this.being.records, this.search);
  }

  get notableTitle() {
    return `Notable accounts (${this.notable.length})`;
  }

  get hasNotable() {
    return this.notable.length > 0;
  }

  get foundLines() {
    if (this._foundFor !== this.search || this._foundIn !== this._lines) {
      this._found = searchReports(this._lines, this.search);
      this._foundFor = this.search;
      this._foundIn = this._lines;
    }
    return this._found;
  }

  get reports() {
    return this.foundLines
      .slice(0, this.limit)
      .map((line, i) => toAccount(this.being.id, line, `report-${i}`));
  }

  get reportsTitle() {
    return `Witness reports (${count(
      this.isLoading ? this.database.total : this.foundLines.length
    )})`;
  }

  get hasMore() {
    return this.foundLines.length > this.limit;
  }

  get moreLabel() {
    const left = this.foundLines.length - this.limit;
    return `Show ${Math.min(PAGE, left)} more of ${count(left)}`;
  }

  get hasPicked() {
    return this.picked.length > 0;
  }

  get pickedTitle() {
    const shown = this.picked.length;
    return this.pickedTotal > shown
      ? `Nearest ${shown} of ${count(this.pickedTotal)} at that spot. Zoom in to separate them.`
      : `At that spot (${shown})`;
  }

  // ------------------------------------------------------------- actions

  handleSearch(event) {
    const { value } = event.target;
    clearTimeout(this._searchTimer);
    // eslint-disable-next-line @lwc/lwc/no-async-operation
    this._searchTimer = setTimeout(() => {
      this.search = value;
      this.limit = PAGE;
      this.picked = [];
      this._mapStale = true;
    }, SEARCH_DELAY);
  }

  handleMore() {
    this.limit += PAGE;
  }

  handlePick(event) {
    this.pickedTotal = event.detail.total;
    this.picked = event.detail.indexes.map((index) => {
      const point = this._points[index];
      return typeof point === "string"
        ? toAccount(this.being.id, point, `point-${index}`)
        : point;
    });
  }

  handleLog() {
    this.close("log");
  }

  handleClose() {
    this.close();
  }
}
