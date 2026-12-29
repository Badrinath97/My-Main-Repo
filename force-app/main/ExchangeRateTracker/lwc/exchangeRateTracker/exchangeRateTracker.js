import { LightningElement, api } from "lwc";
import { ShowToastEvent } from "lightning/platformShowToastEvent";
import getRates from "@salesforce/apex/ExchangeRateTrackerController.getRates";
import getMonthlyHistory from "@salesforce/apex/ExchangeRateTrackerController.getMonthlyHistory";
import refresh from "@salesforce/apex/ExchangeRateTrackerController.refresh";
import {
  chartLayout,
  direction,
  formatChange,
  formatDate,
  formatDateTime,
  formatInr,
  formatMonth,
  lastDays,
  nearestPoint,
  parseNumber,
  reduceErrors,
  withChanges
} from "c/exchangeRateTrackerUtils";

const RANGES = [
  { value: 7, label: "7 days" },
  { value: 30, label: "30 days" },
  { value: 90, label: "90 days" },
  { value: 365, label: "1 year" },
  { value: 1826, label: "5 years" },
  { value: 3653, label: "10 years" },
  { value: 99999, label: "Since 1995" }
];

/** Daily rates are saved for one year; longer periods use monthly averages. */
const MAX_DAILY_RANGE = 365;

function labelOf({ isMonthly, rateDate }) {
  return isMonthly ? formatMonth(rateDate) : formatDate(rateDate);
}

/** Opening the page fetches new rates when the last check is older. */
const STALE_AFTER_MS = 6 * 60 * 60 * 1000;

const USD = "usd";
const INR = "inr";

/**
 * Exchange Rate Tracker: the latest daily USD to INR rate, the change since
 * the day before, a trend chart and a converter.
 */
export default class ExchangeRateTracker extends LightningElement {
  @api cardTitle = "USD to INR";

  /** Oldest first, each with its change since the rate before it. */
  rates = [];
  /** Monthly averages since 1995, loaded when a longer period is chosen. */
  months = [];
  range = 30;
  isLoading = false;
  isRefreshing = false;
  isLoadingMonths = false;
  error;
  /** The chart point under the pointer or chosen with the arrow keys. */
  activeIndex = null;
  /** The converter follows the side that was typed in last. */
  typedText = "1";
  typedSide = USD;

  connectedCallback() {
    this.load();
  }

  async load() {
    this.isLoading = true;
    try {
      this.setRates(await getRates());
      if (this.isStale) {
        this.setRates(await refresh());
      }
    } catch (e) {
      // Saved rates stay on screen when only the refresh failed.
      this.error = reduceErrors(e);
    } finally {
      this.isLoading = false;
    }
  }

  setRates(rates) {
    this.rates = withChanges(rates || []);
    this.activeIndex = null;
    this.error = undefined;
  }

  // ------------------------------------------------------------- display

  get latest() {
    return this.rates[this.rates.length - 1];
  }

  get isStale() {
    const checked = this.latest?.fetchedAt;
    return !checked || Date.now() - Date.parse(checked) > STALE_AFTER_MS;
  }

  get showEmptyState() {
    return !this.latest && !this.isLoading;
  }

  get isBusy() {
    return this.isRefreshing || this.isLoading;
  }

  get refreshLabel() {
    return this.isRefreshing ? "Refreshing..." : "Refresh now";
  }

  get updatedLabel() {
    const checked = this.latest?.fetchedAt;
    return checked
      ? `Last checked ${formatDateTime(checked)} IST`
      : "Daily reference rate";
  }

  get latestRate() {
    return formatInr(this.latest.rate);
  }

  get latestDate() {
    return `Rate for ${formatDate(this.latest.rateDate)}`;
  }

  get change() {
    const { change } = this.latest;
    return change
      ? {
          text: formatChange(change),
          className: this.toneOf(change),
          since: `since ${formatDate(change.since, false)}`
        }
      : null;
  }

  /** Up means the dollar costs more rupees. */
  toneOf(change) {
    return { 1: "tone_up", "-1": "tone_down" }[direction(change)] || "";
  }

  // ----------------------------------------------------------- converter

  get typedNumber() {
    return parseNumber(this.typedText);
  }

  get usdText() {
    return this.textFor(USD);
  }

  get inrText() {
    return this.textFor(INR);
  }

  textFor(side) {
    if (side === this.typedSide) {
      return this.typedText;
    }
    const amount = this.typedNumber;
    if (amount === null || Number.isNaN(amount)) {
      return "";
    }
    const { rate } = this.latest;
    return (side === INR ? amount * rate : amount / rate).toFixed(2);
  }

  get converterError() {
    return Number.isNaN(this.typedNumber)
      ? "Enter an amount, for example 1000."
      : "";
  }

  handleAmount(event) {
    this.typedSide = event.target.dataset.side;
    this.typedText = event.target.value;
  }

  // --------------------------------------------------------------- chart

  get rangeOptions() {
    return RANGES.map((r) => ({
      ...r,
      pressed: String(r.value === this.range)
    }));
  }

  get isLongRange() {
    return this.range > MAX_DAILY_RANGE;
  }

  /** Long periods end with the latest daily rate, to match the card above. */
  get visibleRates() {
    if (!this.isLongRange) {
      return lastDays(this.rates, this.range);
    }
    if (!this.months.length) {
      return [];
    }
    const { latest } = this;
    const earlier = this.months.filter((m) => m.rateDate < latest.rateDate);
    return lastDays([...earlier, latest], this.range);
  }

  get trendNote() {
    return this.isLongRange
      ? "Monthly averages, ending with the latest daily rate"
      : "Daily rates";
  }

  get noChartText() {
    return this.isLoadingMonths
      ? "Loading earlier rates..."
      : "The trend appears once there are two days of rates.";
  }

  get chart() {
    const layout = chartLayout(this.visibleRates);
    if (!layout) {
      return null;
    }
    const { points, path, ticks } = layout;
    const first = points[0].rate;
    const end = points[points.length - 1];
    const last = end.rate;
    return {
      path,
      ticks: ticks.map((t) => ({
        key: `t${t.value}`,
        label: formatInr(t.value),
        style: `top: ${t.y}%`
      })),
      endStyle: `left: ${end.x}%; top: ${end.y}%`,
      firstDate: labelOf(first),
      lastDate: labelOf(last),
      summary: `USD to INR: ${formatInr(first.rate)} in ${labelOf(first)} to ${formatInr(last.rate)} in ${labelOf(last)}. Use the arrow keys to read each point.`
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
      rate: formatInr(rate.rate),
      date: rate.isMonthly ? `${labelOf(rate)} average` : labelOf(rate),
      change: rate.change
        ? `${formatChange(rate.change)} since ${rate.isMonthly ? formatMonth(rate.change.since) : formatDate(rate.change.since, false)}`
        : ""
    };
  }

  // -------------------------------------------------------------- events

  handleRange(event) {
    this.range = Number(event.currentTarget.dataset.range);
    this.activeIndex = null;
    if (this.isLongRange && !this.months.length && !this.isLoadingMonths) {
      this.loadMonths();
    }
  }

  async loadMonths() {
    this.isLoadingMonths = true;
    try {
      this.months = withChanges(await getMonthlyHistory()).map((m) => ({
        ...m,
        isMonthly: true
      }));
    } catch (e) {
      this.toast(reduceErrors(e), "error");
      // Back to the longest period that is saved in Salesforce.
      if (this.isLongRange) {
        this.range = MAX_DAILY_RANGE;
      }
    } finally {
      this.isLoadingMonths = false;
    }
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
      this.setRates(await refresh());
      this.toast("Rates updated", "success");
    } catch (e) {
      this.toast(reduceErrors(e), "error");
    } finally {
      this.isRefreshing = false;
    }
  }

  toast(title, variant) {
    this.dispatchEvent(new ShowToastEvent({ title, variant }));
  }
}
