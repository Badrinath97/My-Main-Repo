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

/**
 * Income category shown under the Income total (shipped Category__c value).
 * The salary hints compare the month against the salary specifically, as in
 * the source spreadsheet, so other income (refunds, dividends) is shown apart.
 */
const SALARY_CATEGORY = "Salary";

/**
 * Month summary tiles: income, spent (vs budget), saved & invested,
 * category tiles (e.g. Home-Salary), tag tiles (e.g. Bujji), credit card
 * spend and what is left over.
 *
 * Purely presentational: every number comes from ExpenseSummaryData built
 * in Apex, so the tiles and the server-side totals can never disagree. The
 * summary covers the whole month regardless of the list filters.
 *
 * Tiles double as quick filters: clicking one fires `focusselect` with
 * detail { focus } (toggling off when it is already active). The container
 * owns the filter, so this component only reports the click.
 */
export default class ExpenseMonthSummary extends LightningElement {
  /** ExpenseSummaryData */
  @api summary;
  @api currencyCode;
  /** Current focus ('' | income | spent | saved | credit | tile:<name> | tag:<tag>). */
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

    // Tile order follows the money's path: in, out (spent / saved / set
    // aside), how it was paid, and what is left. Each tile's key is the focus
    // value it sets, so the click handler needs no lookup.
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
        // Spending paid by regular methods only: credit card spending has its
        // own tile ("On credit cards"). Falls back to the full figure for a
        // summary from an older server version without the split.
        key: FOCUS.SPENT_NO_CREDIT,
        cssKey: "spent",
        label: "Spent",
        iconName: "utility:cart",
        value: money(s.spentExcludingCredit ?? s.spent),
        shareAmount: s.spentExcludingCredit ?? s.spent,
        hint: `${money(s.averageDailySpendExcludingCredit ?? s.averageDailySpend)} / day`,
        // Its own row (subHint) so it stays visible when the budget bar
        // replaces the "/ day" hint.
        subHint: this.salaryLeftHint(s, money),
        // Budget bar only when at least one category has a Monthly Budget.
        showBar: budget > 0,
        barStyle: barStyle(budgetPercent),
        barClass: `fill ${budgetPercent > 100 ? "fill_over" : budgetPercent > 80 ? "fill_warn" : "fill_ok"}`,
        barLabel: `${formatPercent(budgetPercent)} of ${money(budget)} budget`,
        barPercent: Math.round(clampPercent(budgetPercent)),
        explain:
          "Spending paid by UPI, cash, bank etc. Credit card spending is on its own tile"
      },
      {
        key: FOCUS.SAVED,
        label: "Saved & invested",
        iconName: "utility:trending",
        value: money(s.saved),
        shareAmount: s.saved,
        hint: "Savings, shares, funds"
      },
      // Category tiles (Summary Tile in configuration): amounts Apex keeps out
      // of Spent/Saved but still subtracts from Left over. Icon and colour come
      // from the category's config, so new tiles need no code.
      ...this.separateTiles.map((tile) => ({
        key: tileFocus(tile.key),
        label: tile.label,
        iconName: tile.iconName || "utility:home",
        value: money(tile.amount),
        shareAmount: tile.amount,
        hint: "Not counted as spent",
        style: tile.color ? `--tile-accent: ${tile.color};` : "",
        cssKey: "separate"
      })),
      // Tag tiles (App Builder "Tags with their own tile"). They read the
      // existing spendingByTag breakdown, so no extra Apex query is needed.
      // Tags are free text, so matching ignores case; the focus uses the stored
      // spelling (bucket.key) so the list filter finds the same rows.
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
          shareAmount: bucket?.amount,
          hint: `Spent · ${count === 1 ? "1 entry" : `${count} entries`}`,
          cssKey: "tag"
        };
      }),
      {
        key: FOCUS.CREDIT,
        label: "On credit cards",
        iconName: "utility:identity",
        value: money(s.creditSpent),
        shareAmount: s.creditSpent,
        hint: "Paid by credit",
        explain: "Not in Spent, but still deducted from Left over"
      },
      // Left over has no focus of its own: clicking it clears the quick filter.
      // The hint says how the month went (share of income kept, or how far
      // over), which a bare transaction count could not; the count moves to
      // the second row.
      {
        key: "",
        label: "Left over",
        iconName: "utility:currency",
        value: money(net),
        shareAmount: net,
        hint: this.netHint(net, Number(s.income) || 0, money),
        subHint: `${s.transactionCount || 0} transactions`,
        valueClass: net < 0 ? "tile-value amount_negative" : "tile-value",
        isNet: true,
        explain: this.netExplain()
      }
    ].map((tile) => {
      const active = Boolean(tile.key) && tile.key === this.activeFocus;
      const share = this.shareOf(tile.shareAmount, s);
      const action = tile.isNet
        ? "Click to show everything"
        : active
          ? `Showing ${tile.label.toLowerCase()} only - click to show everything`
          : `Click to show ${tile.label.toLowerCase()} only`;
      return {
        ...tile,
        valueClass: tile.valueClass || "tile-value",
        // cssKey for dynamic tiles: "tile:Home-Salary" is not a usable class name.
        className: `tile glass tile_${tile.cssKey || tile.key || "net"}${active ? " tile_active" : ""}`,
        style: tile.style || "",
        pressed: active ? "true" : "false",
        // Share-of-salary badge in the tile's corner ("22%"); none for Income
        // itself or amounts that are zero / negative.
        sharePercent: share?.text || "",
        shareTitle: share?.title || "",
        // Tooltip: what the figure includes (if it needs saying), then what a
        // click does - the totals deliberately differ (e.g. Spent leaves out
        // credit, Left over does not), so the tile explains itself on hover.
        title: tile.explain ? `${tile.explain}.\n${action}` : action
      };
    });
  }

  /**
   * What the percentages are measured against: the month's salary, as asked
   * ("how much of my salary went where"); months without salary fall back
   * to total income so the badges still mean something.
   */
  shareBase(summary) {
    const salary = this.salaryAmount(summary);
    return salary > 0
      ? { amount: salary, name: "salary" }
      : { amount: Number(summary.income) || 0, name: "income" };
  }

  /** { text: "22%", title: "22% of salary (₹1,33,777)" } or null. */
  shareOf(amount, summary) {
    const value = Number(amount) || 0;
    const base = this.shareBase(summary);
    if (value <= 0 || base.amount <= 0) {
      return null;
    }
    const percent = (value / base.amount) * 100;
    const text = percent > 0 && percent < 1 ? "<1%" : formatPercent(percent);
    return {
      text,
      title: `${text} of ${base.name} (${formatCurrency(base.amount, this.currencyCode)})`
    };
  }

  /**
   * "Where your salary went": one bar showing what the month's money was
   * used for - spending (cash / UPI / bank), credit card spending, savings,
   * each category tile (Home-Salary) and what is left.
   *
   * Every percentage is of the salary (shareBase), the same as the tile
   * badges, so the two always agree. The bar is drawn to the larger of
   * income and money out so every part fits, with lines where the salary
   * and all income end. Red stripes cover only what income could not pay
   * for, which is the same amount as a negative Left over.
   *
   * The parts are all the money out (plus Left over in a good month), so
   * when more than the salary went out they add up to over 100% of salary;
   * a "Total out" line gives that figure directly.
   */
  get allocation() {
    const s = this.summary || {};
    const income = Number(s.income) || 0;
    const spentAll = Number(s.spent) || 0;
    const spentCash = Math.min(
      Number(s.spentExcludingCredit ?? s.spent) || 0,
      spentAll
    );
    const outParts = [
      {
        key: "spent",
        label: "Spent",
        amount: spentCash,
        color: "var(--x-spent)"
      },
      {
        key: "credit",
        label: "Credit card spending",
        amount: spentAll - spentCash,
        color: "var(--x-credit)"
      },
      {
        key: "saved",
        label: "Saved & invested",
        amount: Number(s.saved) || 0,
        color: "var(--x-saved)"
      },
      ...(s.separateTiles || []).map((t) => ({
        key: `tile-${t.key}`,
        label: t.label,
        amount: Number(t.amount) || 0,
        color: t.color || "var(--x-separate)"
      }))
    ].filter((p) => p.amount > 0);
    const out = outParts.reduce((sum, p) => sum + p.amount, 0);
    const left = Math.max(Number(s.net) || 0, 0);
    const base = this.shareBase(s);
    // Bar length: all money in or all money out, whichever is bigger.
    const scale = Math.max(income, out, base.amount);
    if (scale <= 0 || base.amount <= 0) {
      return null;
    }
    const money = (v) => formatCurrency(v, this.currencyCode);
    const pctOfBase = (amount) => {
      const p = (amount / base.amount) * 100;
      return p > 0 && p < 1 ? "<1%" : formatPercent(p);
    };
    const overSalary = out - base.amount;
    const shortfall = out - income;
    const isSalary = base.name === "salary";
    const otherIncome = isSalary ? Math.max(income - base.amount, 0) : 0;
    const pos = (amount) => `${(amount / scale) * 100}%`;

    const segments = [
      ...outParts,
      ...(left > 0
        ? [{ key: "left", label: "Left over", amount: left, color: "#38bdf8" }]
        : [])
    ];
    // Only real amounts in the legend: the money out plus Left over. An
    // overspend is shown by the summary line and the striped band, never as
    // a row, so the rows never add an amount that did not happen.
    const legend = segments.map((p) => ({
      key: p.key,
      label: p.label,
      amountText: money(p.amount),
      percentText: pctOfBase(p.amount),
      swatchStyle: `background: ${p.color};`
    }));

    // "Salary ₹1,34,561 + other income ₹12,959.68 = ₹1,47,520.68 in".
    const moneyIn = otherIncome
      ? `Salary ${money(base.amount)} + other income ${money(otherIncome)} = ${money(income)} in`
      : `${isSalary ? "Salary" : "Income"} ${money(income)} in`;

    // Status: short (red, = the Left over tile), over salary but covered by
    // other income (amber), or what is left (green).
    let note = "";
    let noteTone = "";
    if (shortfall > 0) {
      note = `${money(shortfall)} short`;
      noteTone = "over";
    } else if (overSalary > 0) {
      note = `${money(overSalary)} over salary, covered by other income`;
      noteTone = "warn";
    } else if (left > 0) {
      note = `${money(left)} left`;
      noteTone = "ok";
    }

    // Lines on the bar where the salary ends and where all income ends,
    // drawn only when the bar continues past them.
    const marks = [];
    if (isSalary && scale > base.amount) {
      marks.push({
        key: "salary",
        style: `left: ${pos(base.amount)};`,
        title: `Salary ends: ${money(base.amount)}`
      });
    }
    // Skipped when income is just the salary: the salary line already marks it.
    if (scale > income && income > 0 && !(isSalary && !otherIncome)) {
      marks.push({
        key: "income",
        style: `left: ${pos(income)};`,
        title: `${otherIncome ? "All income" : "Income"} ends: ${money(income)}`
      });
    }

    return {
      title: isSalary ? "Where your salary went" : "Where your income went",
      moneyIn,
      note,
      noteClass: noteTone ? `alloc-note alloc-note_${noteTone}` : "alloc-note",
      totalText: `Total out ${money(out)} · ${pctOfBase(out)} of ${base.name}`,
      segments: segments.map((p) => ({
        key: p.key,
        style: `width: ${pos(p.amount)}; background: ${p.color};`,
        title: `${p.label}: ${money(p.amount)} (${pctOfBase(p.amount)} of ${base.name})`
      })),
      // Red stripes only over what all income could not cover - the same
      // amount as a negative Left over.
      shortStyle:
        shortfall > 0 ? `left: ${pos(income)}; width: ${pos(shortfall)};` : "",
      shortTitle: shortfall > 0 ? `Short: ${money(shortfall)}` : "",
      marks,
      legend
    };
  }

  /**
   * "Salary ₹1,34,561" when the month has salary income, else "Money in".
   * Read from incomeByCategory, which Apex already builds for Insights.
   */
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

  /**
   * "₹29,561 after Home-Salary": salary minus the category tiles, when both
   * exist - i.e. what the salary leaves for the month once the family share
   * is set aside. Uses the tiles visible in this instance only, and names
   * just the tiles that have an amount.
   */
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

  /**
   * "42% of income left" or "₹5,226.46 more out than in". Without income the
   * percentage means nothing, so only the overspend case is described.
   */
  netHint(net, income, money) {
    if (net < 0) {
      return `${money(-net)} more out than in`;
    }
    // The share of salary is now the badge in the corner, so the hint says
    // what the amount means instead of repeating the percentage.
    return income > 0 ? "Not yet spent or saved" : "No money in yet";
  }

  /** Tooltip spelling out the Left over formula, naming this instance's tiles. */
  netExplain() {
    const names = this.separateTiles.map((t) => t.label);
    return `Income − all spending (credit cards included) − saved${names.length ? ` − ${names.join(" − ")}` : ""}`;
  }

  /** Tags shown as their own tiles (e.g. ['Bujji']). The container parses the App Builder string. */
  get tagTileList() {
    return (Array.isArray(this.tagTiles) ? this.tagTiles : []).filter(Boolean);
  }

  /**
   * Category tiles (e.g. Home-Salary) from the summary, limited to tileNames
   * when given. Apex returns every configured tile (even at zero, so the tile
   * doesn't appear and disappear between months); the container passes the
   * names in this instance's scope.
   */
  get separateTiles() {
    const tiles = this.summary?.separateTiles || [];
    return Array.isArray(this.tileNames)
      ? tiles.filter((t) => this.tileNames.includes(t.key))
      : tiles;
  }

  // The summary is built from the loaded rows; if the month hit maxRecords
  // the totals are incomplete and the user must be told.
  get showPartialWarning() {
    return this.summary?.isPartial === true;
  }

  handleTileClick(event) {
    // currentTarget (not target): the click may land on the icon or label inside.
    const key = event.currentTarget.dataset.key || "";
    // Clicking the active tile again toggles the quick filter off.
    const focus = key && key === this.activeFocus ? "" : key;
    this.dispatchEvent(new CustomEvent("focusselect", { detail: { focus } }));
  }
}
