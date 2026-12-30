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

/** True when a month (or year) has any amount recorded. */
function hasAmounts(m) {
  return Boolean(
    Number(m?.income) ||
    Number(m?.spent) ||
    Number(m?.saved) ||
    Number(m?.separate)
  );
}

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
    return !hasAmounts(this.yearData);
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

  /** Months with any amount recorded, for the per-month average (min 1). */
  get activeMonthCount() {
    return Math.max(
      1,
      (this.yearData?.months || []).filter((m) => hasAmounts(m)).length
    );
  }

  /**
   * Year tiles, styled like the month tiles (accent strip + icon) so both
   * views read as one component. Hints add context the bare totals lack -
   * notably that the year's Spent includes credit card spending, unlike the
   * month Spent tile.
   */
  get totals() {
    const y = this.yearData || {};
    const money = (v) => formatCurrency(v, this.currencyCode);
    const income = Number(y.income) || 0;
    const net = Number(y.net) || 0;
    const ofIncome = (v) => {
      if (income <= 0) {
        return "";
      }
      return `${Math.round(((Number(v) || 0) / income) * 100)}% of income`;
    };
    return [
      {
        key: "income",
        label: "Income",
        iconName: "utility:moneybag",
        value: money(income),
        valueClass: "amount_income",
        hint: `${money(income / this.activeMonthCount)} / month on average`
      },
      {
        key: "spent",
        label: "Spent",
        iconName: "utility:cart",
        value: money(y.spent),
        valueClass: "",
        hint: "Credit cards included"
      },
      {
        key: "saved",
        label: "Saved & invested",
        iconName: "utility:trending",
        value: money(y.saved),
        valueClass: "amount_saved",
        hint: ofIncome(y.saved)
      },
      ...(this.showSeparate
        ? [
            {
              key: "separate",
              label: this.separateLabel,
              iconName: "utility:home",
              value: money(y.separate),
              valueClass: "amount_separate",
              hint: "Not counted as spent"
            }
          ]
        : []),
      {
        key: "net",
        label: "Left over",
        iconName: "utility:currency",
        value: money(net),
        valueClass: net < 0 ? "amount_negative" : "",
        hint: net < 0 ? `${money(-net)} more out than in` : ofIncome(net)
      }
    ].map((t) => ({
      ...t,
      className: `total glass total_${t.key}`,
      valueClass: `total-value amount ${t.valueClass}`.trim()
    }));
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
      const fullLabel = formatMonthLabel(y.year, m.month);
      // Empty months are dimmed in the table so the months with data stand
      // out; they stay clickable (to add entries to that month).
      const empty = !hasAmounts(m);
      return {
        key: String(m.month),
        month: m.month,
        shortLabel: formatMonthShort(m.month),
        fullLabel,
        ariaLabel: `${fullLabel}: income ${money(m.income)}, spent ${money(m.spent)}, saved ${money(m.saved)}. Open month.`,
        // Hover tooltip with the figures: bar heights alone give no amounts.
        columnTitle: empty
          ? `${fullLabel}: nothing recorded`
          : `${fullLabel}\nIncome ${money(m.income)}\nSpent ${money(m.spent)}\nSaved ${money(m.saved)}\nLeft over ${money(net)}`,
        columnClass: active ? "column column_active" : "column",
        rowClass: `table-row${active ? " table-row_active" : ""}${empty ? " table-row_empty" : ""}`,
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
