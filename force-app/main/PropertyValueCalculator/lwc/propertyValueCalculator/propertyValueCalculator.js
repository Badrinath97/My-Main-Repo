import { LightningElement, api } from "lwc";
import {
  PROPERTY_TYPES,
  evaluate,
  formatRupees,
  formatShort,
  gaugeBands,
  gaugePosition,
  parseAmount,
  rulesFor
} from "./propertyValuation";

/**
 * Judges a property's price by its rental yield (annual rent / price x 100).
 * Everything is calculated in the browser; nothing is saved.
 */
export default class PropertyValueCalculator extends LightningElement {
  @api cardTitle = "Property Value Calculator";

  // Starts with a worked example so the result is never blank on first load.
  type = "residential";
  rent = "25000";
  price = "10000000";

  handleType(event) {
    this.type = event.currentTarget.dataset.type;
  }

  handleRent(event) {
    this.rent = event.target.value;
  }

  handlePrice(event) {
    this.price = event.target.value;
  }

  get typeOptions() {
    return PROPERTY_TYPES.map(({ value, label }) => ({
      value,
      label,
      pressed: String(value === this.type),
      className: value === this.type ? "chip is-on" : "chip"
    }));
  }

  get rentAmount() {
    return parseAmount(this.rent);
  }

  get priceAmount() {
    return parseAmount(this.price);
  }

  get isRentInvalid() {
    return this.rentAmount === null;
  }

  get isPriceInvalid() {
    return this.priceAmount === null;
  }

  get rentFieldClass() {
    return this.isRentInvalid ? "field field_invalid" : "field";
  }

  get priceFieldClass() {
    return this.isPriceInvalid ? "field field_invalid" : "field";
  }

  get rentHint() {
    return `${formatShort(this.rentAmount)} a month`;
  }

  get priceHint() {
    return formatShort(this.priceAmount);
  }

  get result() {
    if (this.isRentInvalid || this.isPriceInvalid) {
      return null;
    }
    const r = evaluate(this.type, this.rentAmount, this.priceAmount);
    const rule = rulesFor(this.type).find(({ tone }) => tone === r.tone);
    const annual = formatRupees(r.annualRent);
    return {
      annual,
      yieldText: `${r.yieldPercent.toFixed(2)}%`,
      verdict: rule.verdict,
      meaning: rule.meaning,
      className: `result tone_${r.tone}`,
      tone: r.tone,
      annualSum: `${formatRupees(this.rentAmount)} × 12`,
      yieldSum: `${annual} ÷ ${formatRupees(this.priceAmount)} × 100`,
      fairPrice:
        r.fairPriceMin === null
          ? `Up to ${formatShort(r.fairPriceMax)}`
          : `${formatShort(r.fairPriceMin)} to ${formatShort(r.fairPriceMax)}`,
      markerStyle: `left: ${gaugePosition(this.type, r.yieldPercent)}%`
    };
  }

  get bands() {
    return gaugeBands(this.type).map(({ tone, width }) => ({
      tone,
      className: `gauge__band tone_${tone}`,
      style: `width: ${width}%`
    }));
  }

  get rules() {
    const current = this.result?.tone;
    return rulesFor(this.type).map((rule) => ({
      ...rule,
      isCurrent: rule.tone === current,
      className: `rule tone_${rule.tone}${rule.tone === current ? " is-on" : ""}`
    }));
  }
}
