import { LightningElement, api } from "lwc";
import {
  FOCUS,
  barStyle,
  clampPercent,
  formatCurrency,
  formatPercent
} from "c/expenseTrackerUtils";

/**
 * Month summary tiles: income, spent (vs budget), saved & invested,
 * credit card spend and what is left over.
 *
 * Tiles double as quick filters: clicking one fires `focusselect` with
 * detail { focus } (toggling off when it is already active).
 */
export default class ExpenseMonthSummary extends LightningElement {
  /** ExpenseSummaryData */
  @api summary;
  @api currencyCode;
  /** Current focus ('' | income | spent | saved | credit). */
  @api activeFocus = "";

  get hasSummary() {
    return Boolean(this.summary);
  }

  get tiles() {
    const s = this.summary || {};
    const money = (v) => formatCurrency(v, this.currencyCode);
    const budget = Number(s.totalBudget) || 0;
    const budgetPercent =
      budget > 0 ? ((Number(s.spent) || 0) / budget) * 100 : 0;
    const net = Number(s.net) || 0;

    return [
      {
        key: FOCUS.INCOME,
        label: "Income",
        iconName: "utility:moneybag",
        value: money(s.income),
        hint: "Money in"
      },
      {
        key: FOCUS.SPENT,
        label: "Spent",
        iconName: "utility:cart",
        value: money(s.spent),
        hint: `${money(s.averageDailySpend)} / day`,
        showBar: budget > 0,
        barStyle: barStyle(budgetPercent),
        barClass: `fill ${budgetPercent > 100 ? "fill_over" : budgetPercent > 80 ? "fill_warn" : "fill_ok"}`,
        barLabel: `${formatPercent(budgetPercent)} of ${money(budget)} budget`,
        barPercent: Math.round(clampPercent(budgetPercent))
      },
      {
        key: FOCUS.SAVED,
        label: "Saved & invested",
        iconName: "utility:trending",
        value: money(s.saved),
        hint: "Savings, shares, funds"
      },
      {
        key: FOCUS.CREDIT,
        label: "On credit cards",
        iconName: "utility:identity",
        value: money(s.creditSpent),
        hint: "Paid by credit"
      },
      {
        key: "",
        label: "Left over",
        iconName: "utility:currency",
        value: money(net),
        hint: `${s.transactionCount || 0} transactions`,
        valueClass: net < 0 ? "tile-value amount_negative" : "tile-value",
        isNet: true
      }
    ].map((tile) => {
      const active = Boolean(tile.key) && tile.key === this.activeFocus;
      return {
        ...tile,
        valueClass: tile.valueClass || "tile-value",
        className: `tile glass tile_${tile.key || "net"}${active ? " tile_active" : ""}`,
        pressed: active ? "true" : "false",
        title: tile.isNet
          ? "Show everything"
          : active
            ? `Showing ${tile.label.toLowerCase()} only - click to show everything`
            : `Show ${tile.label.toLowerCase()} only`
      };
    });
  }

  get showPartialWarning() {
    return this.summary?.isPartial === true;
  }

  handleTileClick(event) {
    const key = event.currentTarget.dataset.key || "";
    const focus = key && key === this.activeFocus ? "" : key;
    this.dispatchEvent(new CustomEvent("focusselect", { detail: { focus } }));
  }
}
