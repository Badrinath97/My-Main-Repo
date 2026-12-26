import { LightningElement, api } from "lwc";
import { ShowToastEvent } from "lightning/platformShowToastEvent";
import getRates from "@salesforce/apex/MetalRateTrackerController.getRates";
import refresh from "@salesforce/apex/MetalRateTrackerController.refresh";
import MetalRateForm from "c/metalRateForm";
import {
  GOLD,
  METALS,
  METAL_INFO,
  chartLayout,
  direction,
  formatChange,
  formatDate,
  formatDateTime,
  formatInr,
  lastDays,
  nearestPoint,
  priceTable,
  ratesFor,
  reduceErrors
} from "c/metalRateUtils";

const RANGES = [
  { value: 7, label: "7 days" },
  { value: 30, label: "30 days" },
  { value: 90, label: "90 days" },
  { value: 365, label: "1 year" }
];

/** When to look again for history that is loading in the background. */
const RELOAD_DELAYS_MS = [10000, 20000, 40000];

/** Nebula Metals' free widget: real local rates, for gold and silver only. */
const WIDGET_SITE = "https://metals.nebulaapi.com";
const WIDGET_METALS = ["gold", "silver"];

const kindOf = (rate) => (rate.isEstimated ? "Estimated" : "Actual");

const changeTone = (change) =>
  ({ 1: "tone_up", "-1": "tone_down" })[direction(change)] || "";

const toCells = (values) =>
  values.map((value, i) => ({ key: `c${i}`, text: formatInr(value) }));

/**
 * Metal Rate Tracker: today's gold, silver and platinum rates, the change since the day
 * before, a trend chart and past rates. Prices are fetched daily by a
 * scheduled job, or right away with Refresh now.
 */
export default class MetalRateTracker extends LightningElement {
  @api cardTitle = "Gold, Silver & Platinum Rates";
  @api placeName = "Hyderabad";
  /** Hides the Nebula Metals widget with today's real local rates. */
  @api hideLocalRates = false;

  rates = [];
  metal = GOLD;
  range = 30;
  isLoading = false;
  isRefreshing = false;
  isLoadingHistory = false;
  error;
  /** The chart point under the pointer or chosen with the arrow keys. */
  activeIndex = null;

  _reloadTimer;

  connectedCallback() {
    this.load();
  }

  disconnectedCallback() {
    clearTimeout(this._reloadTimer);
  }

  async load() {
    this.isLoading = true;
    try {
      this.rates = (await getRates()) || [];
      this.activeIndex = null;
      this.error = undefined;
    } catch (e) {
      this.error = reduceErrors(e);
    } finally {
      this.isLoading = false;
    }
  }

  // ------------------------------------------------------------- display

  get hasRates() {
    return this.rates.length > 0;
  }

  get showEmptyState() {
    return !this.hasRates && !this.isLoading && !this.error;
  }

  get isBusy() {
    return this.isRefreshing || this.isLoading;
  }

  get refreshLabel() {
    return this.isRefreshing ? "Refreshing..." : "Refresh now";
  }

  get updatedLabel() {
    const parts = [this.placeName];
    // Apex sends every Datetime in the same UTC format, so text order works.
    const fetched = this.rates
      .map((r) => r.fetchedAt)
      .filter(Boolean)
      .sort();
    if (fetched.length) {
      parts.push(`updated ${formatDateTime(fetched[fetched.length - 1])} IST`);
    }
    if (this.isLoadingHistory) {
      parts.push("loading earlier days...");
    }
    return parts.filter(Boolean).join(" · ");
  }

  /**
   * Today's real local rates, in frames. Their terms: the credit link stays
   * visible, and the rates are never read or saved by the tracker.
   */
  get localRates() {
    const place = (this.placeName || "").trim();
    if (this.hideLocalRates || !place) {
      return [];
    }
    const city = encodeURIComponent(place.toLowerCase().replace(/\s+/g, "-"));
    return WIDGET_METALS.map((metal) => ({
      metal,
      title: `${metal === "gold" ? "Gold" : "Silver"} rate in ${place}`,
      frameUrl: `${WIDGET_SITE}/embed/${metal}/${city}`,
      creditUrl: `${WIDGET_SITE}/${metal}-rate/${city}`
    }));
  }

  get hasLocalRates() {
    return this.localRates.length > 0;
  }

  get cards() {
    return METALS.map((metal) => {
      const rates = ratesFor(this.rates, metal);
      return rates[rates.length - 1];
    })
      .filter(Boolean)
      .map((rate) => {
        const { title, tone } = METAL_INFO[rate.metal];
        const table = priceTable(rate.metal, rate.ratePerGram);
        return {
          metal: rate.metal,
          className: `card ${tone}`,
          title,
          kind: kindOf(rate),
          rate: formatInr(rate.ratePerGram),
          change: formatChange(rate.change),
          changeClass: changeTone(rate.change),
          since: rate.change
            ? `since ${formatDate(rate.change.since, false)}`
            : "no earlier day yet",
          dateLabel: formatDate(rate.rateDate),
          weights: table.weights,
          rows: table.rows.map((r) => ({
            label: r.label,
            cells: toCells(r.prices)
          }))
        };
      });
  }

  get rangeOptions() {
    return RANGES.map((r) => ({
      ...r,
      pressed: String(r.value === this.range)
    }));
  }

  get metalOptions() {
    return METALS.map((value) => ({
      value,
      pressed: String(value === this.metal)
    }));
  }

  get panelClass() {
    return `card panel ${METAL_INFO[this.metal].tone}`;
  }

  /** The chosen metal over the chosen period, oldest first. */
  get visibleRates() {
    return lastDays(ratesFor(this.rates, this.metal), this.range);
  }

  get chartTitle() {
    return `${METAL_INFO[this.metal].title} trend`;
  }

  get chart() {
    const layout = chartLayout(this.visibleRates);
    if (!layout) {
      return null;
    }
    const { points, path, ticks } = layout;
    const first = points[0].rate;
    const last = points[points.length - 1].rate;
    return {
      path,
      ticks: ticks.map((t) => ({
        key: `t${t.value}`,
        label: formatInr(t.value),
        style: `top: ${t.y}%`
      })),
      dots: points
        .filter((p, i) => !p.rate.isEstimated || i === points.length - 1)
        .map((p) => ({
          key: p.rate.rateDate,
          className: p.rate.isEstimated ? "dot" : "dot dot_actual",
          style: `left: ${p.x}%; top: ${p.y}%`
        })),
      firstDate: formatDate(first.rateDate),
      lastDate: formatDate(last.rateDate),
      summary: `${this.chartTitle}: ${formatInr(first.ratePerGram)} on ${formatDate(first.rateDate)} to ${formatInr(last.ratePerGram)} on ${formatDate(last.rateDate)}. Use the arrow keys to read each day.`
    };
  }

  get tip() {
    const point =
      this.activeIndex === null
        ? null
        : chartLayout(this.visibleRates)?.points[this.activeIndex];
    if (!point) {
      return null;
    }
    const { rate, x, y } = point;
    return {
      // Flips to the left of the line in the right half, to stay inside.
      className: x > 50 ? "tip tip_left" : "tip",
      lineStyle: `left: ${x}%`,
      dotStyle: `left: ${x}%; top: ${y}%`,
      rate: formatInr(rate.ratePerGram),
      date: formatDate(rate.rateDate),
      kind: kindOf(rate),
      change: rate.change
        ? `${formatChange(rate.change)} since ${formatDate(rate.change.since, false)}`
        : ""
    };
  }

  get historyTitle() {
    return `Past ${this.metal.toLowerCase()} rates`;
  }

  get historyColumns() {
    return METAL_INFO[this.metal].history.map((h) => h.label);
  }

  /** Newest first. */
  get history() {
    return [...this.visibleRates].reverse().map((rate) => {
      const dateLabel = formatDate(rate.rateDate);
      return {
        date: rate.rateDate,
        dateLabel,
        cells: toCells(
          METAL_INFO[rate.metal].history.map((h) => rate.ratePerGram * h.factor)
        ),
        change: formatChange(rate.change),
        changeClass: `table__change ${changeTone(rate.change)}`,
        kind: kindOf(rate),
        editLabel: `Enter actual rate for ${dateLabel}`
      };
    });
  }

  // -------------------------------------------------------------- events

  handleRange(event) {
    this.range = Number(event.currentTarget.dataset.range);
    this.activeIndex = null;
  }

  handleMetal(event) {
    this.metal = event.currentTarget.dataset.metal;
    this.activeIndex = null;
  }

  handlePointerMove(event) {
    const layout = chartLayout(this.visibleRates);
    // The plot, not the slightly larger hit area around it.
    const box = this.template
      .querySelector(".chart__svg")
      .getBoundingClientRect();
    if (layout && box.width) {
      const x = ((event.clientX - box.left) / box.width) * 100;
      this.activeIndex = nearestPoint(layout.points, x);
    }
  }

  handleChartLeave() {
    this.activeIndex = null;
  }

  handleChartFocus() {
    if (this.activeIndex === null) {
      this.activeIndex = this.visibleRates.length - 1;
    }
  }

  handleChartKey(event) {
    const last = this.visibleRates.length - 1;
    const current = this.activeIndex ?? last;
    const next = {
      ArrowLeft: Math.max(0, current - 1),
      ArrowRight: Math.min(last, current + 1),
      Home: 0,
      End: last
    }[event.key];
    if (next !== undefined) {
      event.preventDefault();
      this.activeIndex = next;
    }
  }

  async handleRefresh() {
    this.isRefreshing = true;
    try {
      const historyIsLoading = await refresh();
      await this.load();
      if (!this.error) {
        this.toast("Rates updated", "success");
      }
      if (historyIsLoading) {
        this.waitForHistory(0);
      }
    } catch (e) {
      this.toast(reduceErrors(e), "error");
    } finally {
      this.isRefreshing = false;
    }
  }

  /** Reads the rates again a few times while the background job runs. */
  waitForHistory(attempt) {
    clearTimeout(this._reloadTimer);
    this.isLoadingHistory = attempt < RELOAD_DELAYS_MS.length;
    if (this.isLoadingHistory) {
      // eslint-disable-next-line @lwc/lwc/no-async-operation
      this._reloadTimer = setTimeout(async () => {
        const before = this.rates.length;
        await this.load();
        // The job saves everything at once, so any new rows mean it is done.
        this.waitForHistory(
          this.rates.length > before ? RELOAD_DELAYS_MS.length : attempt + 1
        );
      }, RELOAD_DELAYS_MS[attempt]);
    }
  }

  handleEnterActual() {
    this.openForm();
  }

  handleEditDay(event) {
    this.openForm(event.currentTarget.dataset.date);
  }

  async openForm(rateDate) {
    const message = await MetalRateForm.open({
      size: "small",
      label: "Actual rate",
      rates: this.rates,
      metal: this.metal,
      rateDate
    });
    if (message) {
      this.toast(message, "success");
      await this.load();
    }
  }

  toast(title, variant) {
    this.dispatchEvent(new ShowToastEvent({ title, variant }));
  }
}
