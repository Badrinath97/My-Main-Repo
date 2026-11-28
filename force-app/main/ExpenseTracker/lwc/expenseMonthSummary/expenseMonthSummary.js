import { LightningElement, api } from "lwc";
import {
  FOCUS,
  barStyle,
  clampPercent,
  formatCurrency,
  formatPercent,
  tagFocus,
  tileFocus
} from "c/expenseTrackerUtils";

/** Income category shown under the Income total. */
const SALARY_CATEGORY = "Salary";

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
  /** Current focus ('' | income | spent | saved | credit | tile:<name>). */
  @api activeFocus = "";
  /** Summary tile names to show (e.g. ['Home-Salary']); omit to show all. */
  @api tileNames;
  /** Tags with their own tile (e.g. ['Bujji']): spending with that tag. */
  @api tagTiles;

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
        hint: this.salaryHint(s, money),
        subHint: this.otherIncomeHint(s, money)
      },
      {
        key: FOCUS.SPENT,
        label: "Spent",
        iconName: "utility:cart",
        value: money(s.spent),
        hint: `${money(s.averageDailySpend)} / day`,
        subHint: this.salaryLeftHint(s, money),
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
      ...this.separateTiles.map((tile) => ({
        key: tileFocus(tile.key),
        label: tile.label,
        iconName: tile.iconName || "utility:home",
        value: money(tile.amount),
        hint: "Not counted as spent",
        style: tile.color ? `--tile-accent: ${tile.color};` : "",
        cssKey: "separate"
      })),
      ...this.tagTileList.map((tag) => {
        const bucket = (s.spendingByTag || []).find(
          (b) => (b.key || "").toLowerCase() === tag.toLowerCase()
        );
        const count = Number(bucket?.count) || 0;
        return {
          key: tagFocus(bucket?.key || tag),
          label: tag,
          iconName: "utility:user",
          value: money(bucket?.amount),
          hint: `Spent · ${count === 1 ? "1 entry" : `${count} entries`}`,
          cssKey: "tag"
        };
      }),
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
        className: `tile glass tile_${tile.cssKey || tile.key || "net"}${active ? " tile_active" : ""}`,
        style: tile.style || "",
        pressed: active ? "true" : "false",
        title: tile.isNet
          ? "Show everything"
          : active
            ? `Showing ${tile.label.toLowerCase()} only - click to show everything`
            : `Show ${tile.label.toLowerCase()} only`
      };
    });
  }

  /** "Salary ₹1,34,561" when the month has salary income, else "Money in". */
  salaryHint(summary, money) {
    const salary = (summary.incomeByCategory || []).find(
      (b) => b.key === SALARY_CATEGORY
    );
    return Number(salary?.amount) > 0
      ? `${salary.label || SALARY_CATEGORY} ${money(salary.amount)}`
      : "Money in";
  }

  /** "Other income ₹12,959.68": total income minus salary, when the month has both. */
  otherIncomeHint(summary, money) {
    const salary = this.salaryAmount(summary);
    const other = (Number(summary.income) || 0) - salary;
    return salary && other > 0 ? `Other income ${money(other)}` : "";
  }

  salaryAmount(summary) {
    const salary = (summary.incomeByCategory || []).find(
      (b) => b.key === SALARY_CATEGORY
    );
    return Number(salary?.amount) || 0;
  }

  /** "₹29,561 after Home-Salary": salary minus the category tiles, when both exist. */
  salaryLeftHint(summary, money) {
    const tiles = this.separateTiles;
    const setAside = tiles.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
    const salary = this.salaryAmount(summary);
    if (!salary || !setAside) {
      return "";
    }
    const names = tiles
      .filter((t) => Number(t.amount) > 0)
      .map((t) => t.label)
      .join(" & ");
    return `${money(salary - setAside)} after ${names}`;
  }

  /** Tags shown as their own tiles (e.g. ['Bujji']). */
  get tagTileList() {
    return (Array.isArray(this.tagTiles) ? this.tagTiles : []).filter(Boolean);
  }

  /** Category tiles (e.g. Home-Salary) from the summary, limited to tileNames when given. */
  get separateTiles() {
    const tiles = this.summary?.separateTiles || [];
    return Array.isArray(this.tileNames)
      ? tiles.filter((t) => this.tileNames.includes(t.key))
      : tiles;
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
