import { LightningElement, api } from "lwc";
import {
  barStyle,
  formatCurrency,
  formatPercent,
  formatShortDate
} from "c/expenseTrackerUtils";

const CARD_COLOR = "#d97706";

/**
 * Credit card split, shown when the "On credit cards" tile is active.
 *
 * One row per card: what was put on it this month (and its share of the
 * month's credit spend) and what is still owed on it overall, with the
 * next due date. Entries paid by credit without a card picked are shown as
 * "Card not specified" so the rows always add up to the tile.
 *
 * Clicking a card fires `select` with detail { accountId } (null when the
 * active card is clicked again, to show all cards).
 */
export default class ExpenseCreditSplit extends LightningElement {
  /** ExpenseSummaryData.Bucket[] - summary.creditByAccount. */
  @api buckets = [];
  /** ExpenseAccountData[] - balances for the selected month. */
  @api accounts = [];
  @api currencyCode;
  @api monthLabel = "this month";
  /** Card currently filtered on, if any. */
  @api activeAccountId;

  get money() {
    return (v) => formatCurrency(v, this.currencyCode);
  }

  get creditAccounts() {
    return (this.accounts || []).filter((a) => a.isCredit);
  }

  get monthTotal() {
    return (this.buckets || []).reduce(
      (sum, b) => sum + (Number(b.amount) || 0),
      0
    );
  }

  get repayTotal() {
    return this.creditAccounts.reduce(
      (sum, a) => sum + Math.max(0, Number(a.outstanding) || 0),
      0
    );
  }

  get monthTotalText() {
    return this.money(this.monthTotal);
  }

  get repayTotalText() {
    return this.money(this.repayTotal);
  }

  get spentTitle() {
    return `Spent ${this.monthLabel}`;
  }

  get rows() {
    const byId = new Map((this.buckets || []).map((b) => [b.key, b]));
    const total = this.monthTotal;
    const rows = [];

    // Every active card, plus any card with spend this month or money owed.
    for (const account of this.creditAccounts) {
      const bucket = byId.get(account.id);
      byId.delete(account.id);
      const owed = Number(account.outstanding) || 0;
      if (!account.isActive && !bucket && owed <= 0) {
        continue;
      }
      rows.push(this.toRow(account.id, account.name, bucket, account, total));
    }
    // Spend on cards not in the list (e.g. inactive or unknown card).
    for (const bucket of byId.values()) {
      rows.push(this.toRow(bucket.key, bucket.label, bucket, null, total));
    }

    return rows.sort(
      (a, b) =>
        Number(Boolean(a.isUnknown)) - Number(Boolean(b.isUnknown)) ||
        b.spent - a.spent ||
        b.owed - a.owed ||
        a.label.localeCompare(b.label)
    );
  }

  toRow(key, label, bucket, account, total) {
    const spent = Number(bucket?.amount) || 0;
    const owed = Math.max(0, Number(account?.outstanding) || 0);
    const share = total > 0 ? (spent / total) * 100 : 0;
    const count = Number(bucket?.count) || 0;
    const selectable = Boolean(key);
    const active = selectable && key === this.activeAccountId;
    const meta = [
      `${formatPercent(share)} of card spend`,
      count === 1 ? "1 entry" : `${count} entries`
    ];
    if (account?.nextDueDate && owed > 0) {
      meta.push(`due ${formatShortDate(account.nextDueDate)}`);
    }
    if (Number(account?.creditLimit) > 0) {
      meta.push(`${formatPercent(account.utilisationPercent)} of limit used`);
    }
    return {
      key: key || "__unknown__",
      accountId: key,
      label: label || "Card not specified",
      isUnknown: !key,
      spent,
      owed,
      spentText: this.money(spent),
      owedText: account ? this.money(owed) : "-",
      owedClass: owed > 0 ? "amount amount_negative" : "amount muted",
      metaText: key
        ? meta.join(" · ")
        : "Pick the card on these entries to split them",
      fillStyle: barStyle(share, bucket?.color || CARD_COLOR),
      ariaNow: Math.round(share),
      selectable,
      rowClass: `row${selectable ? " row_selectable" : ""}${active ? " row_active" : ""}`,
      pressed: active ? "true" : "false",
      title: selectable
        ? active
          ? "Showing this card only - click to show all cards"
          : `Show ${label} entries only`
        : ""
    };
  }

  get hasRows() {
    return this.rows.length > 0;
  }

  handleSelect(event) {
    const accountId = event.currentTarget.dataset.id;
    if (!accountId) {
      return;
    }
    this.dispatchEvent(
      new CustomEvent("select", {
        detail: {
          accountId: accountId === this.activeAccountId ? null : accountId
        }
      })
    );
  }
}
