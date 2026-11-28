import { LightningElement, api } from "lwc";
import {
  KIND,
  findOption,
  formatCurrency,
  formatDayParts
} from "c/expenseTrackerUtils";

// Amounts are always stored positive; the prefix (with the colour class from
// the kind) shows the direction. Spending gets no sign because it is the
// common case and a column of minus signs is noisy.
const AMOUNT_PREFIX = {
  [KIND.INCOME]: "+",
  [KIND.TRANSFER]: "⇄ "
};

/**
 * Date-wise ledger: one card per date with its transactions and day totals,
 * like a row group in a monthly expense sheet.
 *
 * Events (all bubble to the container only, not composed):
 *   edit / duplicate / delete  detail { id }
 *   addforday                  detail { date }   ISO date
 *   chipselect                 detail { dimension, key }  filter by a chip
 *
 * The ledger only renders and reports clicks; editing, deleting and filtering
 * are done by the container, which owns the data and the modals. Day totals
 * come pre-computed from Apex (ExpenseDayData) so the UI never re-adds amounts.
 */
export default class ExpenseLedger extends LightningElement {
  /** ExpenseDayData[] */
  @api days = [];
  /** ExpenseConfigData (for icons, colours and labels). */
  @api config;
  @api currencyCode;

  get groups() {
    return (this.days || []).map((day) => this.toGroup(day));
  }

  /**
   * Day total label for category-tile entries, e.g. "Home-Salary".
   * Uses the tile name when the day has only one kind of tile; if several
   * tiles share the day their amounts are combined, so a generic label is
   * more honest than picking one name.
   */
  separateLabel(day) {
    const names = new Set(
      (day.transactions || []).map((t) => t.summaryTile).filter(Boolean)
    );
    return names.size === 1 ? [...names][0] : "Set aside";
  }

  toGroup(day) {
    const parts = formatDayParts(day.transactionDate);
    const money = (v) => formatCurrency(v, this.currencyCode);
    const count = (day.transactions || []).length;
    // One pill per kind, in the same buckets as the month tiles. Home-Salary
    // style amounts ("separate") get their own pill instead of being added to
    // Spent, otherwise the day pills would disagree with the Spent tile.
    // Zero totals are dropped so a quiet day shows only what happened.
    const totals = [
      {
        key: "spent",
        value: day.spent,
        label: "Spent",
        className: "total total_spent"
      },
      {
        key: "saved",
        value: day.saved,
        label: "Saved",
        className: "total total_saved"
      },
      {
        key: "separate",
        value: day.separate,
        label: this.separateLabel(day),
        className: "total total_separate"
      },
      {
        key: "income",
        value: day.income,
        label: "In",
        className: "total total_income"
      },
      {
        key: "moved",
        value: day.transferred,
        label: "Moved",
        className: "total total_transfer"
      }
    ]
      .filter((t) => Number(t.value) > 0)
      .map((t) => ({ ...t, text: `${t.label} ${money(t.value)}` }));
    return {
      key: day.transactionDate,
      isoDate: day.transactionDate,
      dayNumber: parts.day,
      weekday: parts.weekday,
      fullLabel: parts.full,
      countLabel: count === 1 ? "1 entry" : `${count} entries`,
      addLabel: `Add a transaction on ${parts.full}`,
      totals,
      rows: (day.transactions || []).map((txn) => this.toRow(txn))
    };
  }

  toRow(txn) {
    const config = this.config || {};
    const type = findOption(config.transactionTypes, txn.transactionType);
    const category = findOption(config.categories, txn.category);
    const method = findOption(config.paymentMethods, txn.paymentMethod);
    // The category says more about an entry than its type, so its icon and
    // colour win; the type is the fallback for uncategorised entries.
    const styleSource = category || type;
    // Every chip is also a one-click filter (see handleChip), so the values
    // shown double as navigation: click "Food" to see all food entries.
    const chips = [];
    if (category) {
      chips.push(
        this.chip("category", category.value, category.label, category.color)
      );
    } else if (type) {
      chips.push(
        this.chip("transactionType", type.value, type.label, type.color)
      );
    }
    if (method) {
      chips.push(
        this.chip("paymentMethod", method.value, method.label, method.color)
      );
    }
    // Transfers show "from → to" in one chip. Filtering by the "from" account
    // still finds the transfer because the account filter matches either side.
    // Credit accounts are amber, like the credit tile, to stand out.
    if (txn.accountId) {
      const accountLabel = txn.toAccountName
        ? `${txn.accountName} → ${txn.toAccountName}`
        : txn.accountName;
      chips.push(
        this.chip(
          "accountId",
          txn.accountId,
          accountLabel,
          txn.isCredit ? "#d97706" : "#0ea5e9"
        )
      );
    } else if (txn.toAccountId) {
      chips.push(
        this.chip(
          "accountId",
          txn.toAccountId,
          `→ ${txn.toAccountName}`,
          "#0ea5e9"
        )
      );
    }
    if (txn.tag) {
      chips.push(this.chip("tag", txn.tag, `# ${txn.tag}`, "#db2777"));
    }
    // kind is derived in Apex from configuration (type + category); default to
    // spent so an unexpected value still renders sensibly.
    const kind = txn.kind || KIND.SPENT;
    return {
      id: txn.id,
      description: txn.description,
      notes: txn.notes,
      iconName: styleSource?.iconName || "utility:record",
      iconStyle: `--chip-color: ${styleSource?.color || "#64748b"};`,
      amountText: `${AMOUNT_PREFIX[kind] || ""}${formatCurrency(txn.amount, this.currencyCode)}`,
      amountClass: `amount row-amount amount_${kind}`,
      kindLabel: type?.label || txn.transactionType,
      chips,
      menuLabel: `Actions for ${txn.description}`,
      editLabel: `Edit ${txn.description}`
    };
  }

  /**
   * dimension is a filter key the container understands (category,
   * paymentMethod, accountId, tag, transactionType), so a chip click can be
   * applied to the filter as-is.
   */
  chip(dimension, key, label, color) {
    return {
      // Unique within a row (for:each key): one chip per dimension.
      id: `${dimension}-${key}`,
      dimension,
      key,
      label,
      style: `--chip-color: ${color || "#64748b"};`,
      title: `Show only ${label}`
    };
  }

  // ---------------------------------------------------------------- events

  handleEdit(event) {
    this.fire("edit", { id: event.currentTarget.dataset.id });
  }

  handleMenuSelect(event) {
    const id = event.currentTarget.dataset.id;
    const action = event.detail.value; // edit | duplicate | delete
    this.fire(action, { id });
  }

  handleAddForDay(event) {
    this.fire("addforday", { date: event.currentTarget.dataset.date });
  }

  handleChip(event) {
    const { dimension, key } = event.currentTarget.dataset;
    this.fire("chipselect", { dimension, key });
  }

  // Not bubbling/composed: only the direct parent (the container) should react.
  fire(name, detail) {
    this.dispatchEvent(new CustomEvent(name, { detail }));
  }
}
