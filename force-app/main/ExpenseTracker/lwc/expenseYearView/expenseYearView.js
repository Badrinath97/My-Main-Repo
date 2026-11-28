import { LightningElement, api } from "lwc";
import {
  formatCurrency,
  formatMonthLabel,
  formatMonthShort
} from "c/expenseTrackerUtils";

// Bars drawn per month. Home-Salary style amounts are deliberately not a
// series: a fourth bar per month would crowd the chart, and those amounts are
// shown in the table column and totals instead.
const SERIES = [
  { key: "income", label: "Income" },
  { key: "spent", label: "Spent" },
  { key: "saved", label: "Saved" }
];

/**
 * Year overview: a bar per month for income, spending and savings, plus a
 * month-by-month table. Selecting a month fires `monthselect` with
 * detail { year, month }.
 *
 * Plain CSS bars instead of a chart library: no static resource, nothing to
 * load, and the bars inherit the theme colours. Totals come from Apex
 * aggregate queries (ExpenseYearData), so a year costs one SOQL query.
 */
export default class ExpenseYearView extends LightningElement {
  /** ExpenseYearData */
  @api yearData;
  @api currencyCode;
  /** Highlighted month (1-12), e.g. the month last viewed. */
  @api activeMonth;
  /**
   * Name for amounts in category tiles, e.g. "Home-Salary". Passed in by the
   * container from configuration, so this component never hard-codes it.
   */
  @api separateLabel = "Set aside";

  get hasData() {
    return Boolean(this.yearData);
  }

  get isEmpty() {
    const y = this.yearData || {};
    return !(
      Number(y.income) ||
      Number(y.spent) ||
      Number(y.saved) ||
      Number(y.separate)
    );
  }

  /**
   * The category-tile column appears only when the year has such amounts.
   * Users without Home-Salary style categories (or years before they started
   * using one) keep the original four-column table instead of a column of
   * zeros. Left over already subtracts these amounts, so the column explains
   * why Income − Spent − Saved differs from Left over.
   */
  get showSeparate() {
    return Number(this.yearData?.separate) > 0;
  }

  get tableClass() {
    return this.showSeparate ? "table table_wide glass" : "table glass";
  }

  get totals() {
    const y = this.yearData || {};
    const money = (v) => formatCurrency(v, this.currencyCode);
    const net = Number(y.net) || 0;
    return [
      {
        key: "income",
        label: "Income",
        value: money(y.income),
        className: "total-value amount amount_income"
      },
      {
        key: "spent",
        label: "Spent",
        value: money(y.spent),
        className: "total-value amount"
      },
      {
        key: "saved",
        label: "Saved & invested",
        value: money(y.saved),
        className: "total-value amount amount_saved"
      },
      ...(this.showSeparate
        ? [
            {
              key: "separate",
              label: this.separateLabel,
              value: money(y.separate),
              className: "total-value amount amount_separate"
            }
          ]
        : []),
      {
        key: "net",
        label: "Left over",
        value: money(net),
        className:
          net < 0 ? "total-value amount amount_negative" : "total-value amount"
      }
    ];
  }

  get legend() {
    return SERIES.map((s) => ({ ...s, className: `swatch swatch_${s.key}` }));
  }

  get months() {
    const y = this.yearData;
    if (!y) {
      return [];
    }
    const money = (v) => formatCurrency(v, this.currencyCode);
    // One shared scale for every bar of the year, so months compare at a
    // glance. The floor of 1 avoids dividing by zero for an empty year.
    const max = Math.max(
      1,
      ...(y.months || []).flatMap((m) =>
        SERIES.map((s) => Number(m[s.key]) || 0)
      )
    );
    return (y.months || []).map((m) => {
      const active = m.month === Number(this.activeMonth);
      const net = Number(m.net) || 0;
      return {
        key: String(m.month),
        month: m.month,
        shortLabel: formatMonthShort(m.month),
        fullLabel: formatMonthLabel(y.year, m.month),
        ariaLabel: `${formatMonthLabel(y.year, m.month)}: income ${money(m.income)}, spent ${money(m.spent)}, saved ${money(m.saved)}. Open month.`,
        columnClass: active ? "column column_active" : "column",
        rowClass: active ? "table-row table-row_active" : "table-row",
        bars: SERIES.map((s) => ({
          key: s.key,
          className: `bar bar_${s.key}`,
          style: `height: ${Math.round(((Number(m[s.key]) || 0) / max) * 100)}%;`
        })),
        income: money(m.income),
        spent: money(m.spent),
        saved: money(m.saved),
        separate: money(m.separate),
        net: money(net),
        netClass: net < 0 ? "amount amount_negative" : "amount"
      };
    });
  }

  handleMonthClick(event) {
    const month = Number(event.currentTarget.dataset.month);
    this.dispatchEvent(
      new CustomEvent("monthselect", {
        detail: { year: this.yearData.year, month }
      })
    );
  }
}
