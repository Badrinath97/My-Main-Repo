import { LightningElement, api } from "lwc";
import {
  formatCurrency,
  formatMonthLabel,
  formatMonthShort
} from "c/expenseTrackerUtils";

const SERIES = [
  { key: "income", label: "Income" },
  { key: "spent", label: "Spent" },
  { key: "saved", label: "Saved" }
];

/**
 * Year overview: a bar per month for income, spending and savings, plus a
 * month-by-month table. Selecting a month fires `monthselect` with
 * detail { year, month }.
 */
export default class ExpenseYearView extends LightningElement {
  /** ExpenseYearData */
  @api yearData;
  @api currencyCode;
  /** Highlighted month (1-12), e.g. the month last viewed. */
  @api activeMonth;
  /** Name for amounts in category tiles, e.g. "Home-Salary". */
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

  /** The category-tile column appears only when the year has such amounts. */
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
