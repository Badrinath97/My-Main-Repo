import { LightningElement, api } from "lwc";
import {
  barStyle,
  clampPercent,
  formatCurrency,
  formatPercent,
  formatShortDate
} from "c/expenseTrackerUtils";

/** Utilisation above these levels is shown amber / red. */
const UTILISATION_WARN = 30;
const UTILISATION_HIGH = 70;

/**
 * Financial accounts grouped by behaviour (from configuration, not names):
 *   Credit cards          isCredit  - outstanding, limit, utilisation, due date
 *   Savings & investments isSavings - balance, added this month
 *   Bank & cash           others    - balance, in/out this month
 *
 * Events: add, edit {id}, delete {id}, select {id} (show its transactions).
 */
export default class ExpenseAccountList extends LightningElement {
  /** ExpenseAccountData[] (balances for the selected month). */
  @api accounts = [];
  @api currencyCode;
  @api monthLabel = "this month";

  get hasAccounts() {
    return (this.accounts || []).length > 0;
  }

  get groups() {
    const money = (v) => formatCurrency(v, this.currencyCode);
    const all = this.accounts || [];
    const credit = all.filter((a) => a.isCredit);
    const savings = all.filter((a) => !a.isCredit && a.isSavings);
    const regular = all.filter((a) => !a.isCredit && !a.isSavings);
    const sum = (list, field) =>
      list
        .filter((a) => a.isActive)
        .reduce((total, a) => total + (Number(a[field]) || 0), 0);

    return [
      {
        key: "credit",
        title: "Credit cards",
        iconName: "utility:identity",
        totalLabel: "Total outstanding",
        totalText: money(sum(credit, "outstanding")),
        cards: credit.map((a) => this.toCreditCard(a, money))
      },
      {
        key: "savings",
        title: "Savings & investments",
        iconName: "utility:trending",
        totalLabel: "Total saved",
        totalText: money(sum(savings, "balance")),
        cards: savings.map((a) => this.toBalanceCard(a, money, "Added"))
      },
      {
        key: "regular",
        title: "Bank & cash",
        iconName: "utility:company",
        totalLabel: "Total balance",
        totalText: money(sum(regular, "balance")),
        cards: regular.map((a) => this.toBalanceCard(a, money, "In"))
      }
    ].filter((g) => g.cards.length > 0);
  }

  toCreditCard(account, money) {
    const utilisation = Number(account.utilisationPercent) || 0;
    const hasLimit = Number(account.creditLimit) > 0;
    const level =
      utilisation > UTILISATION_HIGH
        ? "over"
        : utilisation > UTILISATION_WARN
          ? "warn"
          : "ok";
    const stats = [
      {
        key: "month",
        label: `Spent ${this.monthLabel}`,
        value: money(account.monthOutflow)
      },
      {
        key: "paid",
        label: "Paid / refunded",
        value: money(account.monthInflow)
      }
    ];
    if (hasLimit) {
      stats.push({
        key: "available",
        label: "Available",
        value: money(account.availableCredit)
      });
    }
    if (account.nextDueDate) {
      stats.push({
        key: "due",
        label: "Next due",
        value: formatShortDate(account.nextDueDate)
      });
    }
    return {
      ...this.base(account),
      headline: money(account.outstanding),
      headlineLabel: "Outstanding",
      headlineClass:
        Number(account.outstanding) > 0
          ? "headline amount amount_negative"
          : "headline amount",
      showBar: hasLimit,
      barClass: `fill fill_${level}`,
      barStyle: barStyle(utilisation),
      barNow: Math.round(clampPercent(utilisation)),
      barLabel: `${formatPercent(utilisation)} of ${money(account.creditLimit)} limit used`,
      stats
    };
  }

  toBalanceCard(account, money, inLabel) {
    const balance = Number(account.balance) || 0;
    return {
      ...this.base(account),
      headline: money(balance),
      headlineLabel: "Balance",
      headlineClass:
        balance < 0 ? "headline amount amount_negative" : "headline amount",
      showBar: false,
      stats: [
        {
          key: "in",
          label: `${inLabel} ${this.monthLabel}`,
          value: money(account.monthInflow)
        },
        {
          key: "out",
          label: `Out ${this.monthLabel}`,
          value: money(account.monthOutflow)
        }
      ]
    };
  }

  base(account) {
    return {
      id: account.id,
      name: account.name,
      subtitle: [account.accountType, account.institution]
        .filter(Boolean)
        .join(" · "),
      iconName: account.iconName || "utility:company",
      iconStyle: `--chip-color: ${account.color || "#64748b"};`,
      isInactive: !account.isActive,
      className: account.isActive ? "card glass" : "card glass card_inactive",
      menuLabel: `Actions for ${account.name}`
    };
  }

  handleAdd() {
    this.dispatchEvent(new CustomEvent("add"));
  }

  handleMenuSelect(event) {
    const id = event.currentTarget.dataset.id;
    this.dispatchEvent(new CustomEvent(event.detail.value, { detail: { id } }));
  }

  handleSelect(event) {
    this.dispatchEvent(
      new CustomEvent("select", {
        detail: { id: event.currentTarget.dataset.id }
      })
    );
  }
}
