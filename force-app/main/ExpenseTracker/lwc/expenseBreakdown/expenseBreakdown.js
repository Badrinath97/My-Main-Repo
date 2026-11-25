import { LightningElement, api } from "lwc";
import { barStyle, formatCurrency, formatPercent } from "c/expenseTrackerUtils";

const DEFAULT_MAX_ITEMS = 6;

/**
 * Generic ranked breakdown: one row per bucket with icon, amount, share bar
 * and (optionally) budget progress. Renders any ExpenseSummaryData list
 * (by category, payment method, account, tag, ...).
 *
 * Clicking a selectable row (bucket.key set) fires `select` with
 * detail { dimension, key, focus, label } so the parent can filter by it.
 */
export default class ExpenseBreakdown extends LightningElement {
  @api title;
  @api iconName = "utility:chart";
  /** ExpenseSummaryData.Bucket[] */
  @api buckets = [];
  @api currencyCode;
  /** Filter dimension passed back on select, e.g. 'category'. */
  @api dimension;
  /** Quick filter passed back on select, e.g. 'spent'. */
  @api focus = "";
  /** Show budget progress instead of share of total when a bucket has a budget. */
  @api showBudget = false;
  @api emptyMessage = "Nothing to show yet.";
  @api maxItems = DEFAULT_MAX_ITEMS;

  expanded = false;

  get total() {
    return (this.buckets || []).reduce(
      (sum, b) => sum + (Number(b.amount) || 0),
      0
    );
  }

  get totalText() {
    return formatCurrency(this.total, this.currencyCode);
  }

  get hasRows() {
    return (this.buckets || []).length > 0;
  }

  get limit() {
    return Number(this.maxItems) || DEFAULT_MAX_ITEMS;
  }

  get rows() {
    const all = (this.buckets || []).map((b, index) => this.toRow(b, index));
    return this.expanded ? all : all.slice(0, this.limit);
  }

  get showToggle() {
    return (this.buckets || []).length > this.limit;
  }

  get toggleLabel() {
    return this.expanded
      ? "Show less"
      : `Show all ${(this.buckets || []).length}`;
  }

  toRow(bucket, index) {
    const color = bucket.color || "#6366f1";
    const hasBudget =
      this.showBudget && bucket.budget !== null && bucket.budget !== undefined;
    const budgetPercent = Number(bucket.budgetPercent) || 0;
    let fillClass = "fill";
    if (hasBudget) {
      fillClass +=
        budgetPercent > 100
          ? " fill_over"
          : budgetPercent > 80
            ? " fill_warn"
            : " fill_ok";
    }
    const percent = hasBudget ? budgetPercent : bucket.percent;
    const selectable = Boolean(bucket.key);
    return {
      id: `${bucket.key ?? "none"}-${index}`,
      key: bucket.key,
      label: bucket.label,
      iconName: bucket.iconName || "utility:record",
      badgeStyle: `--chip-color: ${color};`,
      amountText: formatCurrency(bucket.amount, this.currencyCode),
      metaText: hasBudget
        ? `${formatPercent(budgetPercent)} of ${formatCurrency(bucket.budget, this.currencyCode)}`
        : `${formatPercent(bucket.percent)} · ${bucket.count || 0}×`,
      fillClass,
      fillStyle: hasBudget ? barStyle(percent) : barStyle(percent, color),
      ariaNow: Math.round(Math.min(100, Number(percent) || 0)),
      isOverBudget: hasBudget && bucket.isOverBudget === true,
      selectable,
      rowClass: selectable ? "row row_selectable" : "row",
      title: selectable ? `Show ${bucket.label} transactions` : bucket.label
    };
  }

  handleToggle() {
    this.expanded = !this.expanded;
  }

  handleSelect(event) {
    const key = event.currentTarget.dataset.key;
    if (!key) {
      return;
    }
    const bucket = (this.buckets || []).find((b) => b.key === key);
    this.dispatchEvent(
      new CustomEvent("select", {
        detail: {
          dimension: this.dimension,
          key,
          focus: this.focus || "",
          label: bucket?.label
        }
      })
    );
  }
}
