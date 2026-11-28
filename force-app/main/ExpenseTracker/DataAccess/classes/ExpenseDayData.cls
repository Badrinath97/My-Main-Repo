/**
 * Data class for one date in the ledger: its transactions and day totals.
 *
 * Mirrors the source spreadsheet, where entries are grouped under each date
 * with that day's totals. Grouping happens in Apex so the LWC only renders,
 * and day totals use the same "kind" rules as the month summary.
 */
public class ExpenseDayData {
  @AuraEnabled
  public Date transactionDate { get; set; }
  @AuraEnabled
  public Decimal income { get; set; }
  @AuraEnabled
  public Decimal spent { get; set; }
  @AuraEnabled
  public Decimal saved { get; set; }
  @AuraEnabled
  public Decimal transferred { get; set; }
  /** Amounts in categories with their own summary tile (e.g. Home-Salary). */
  @AuraEnabled
  public Decimal separate { get; set; }
  @AuraEnabled
  public List<ExpenseTransactionData> transactions { get; set; }

  public ExpenseDayData(Date transactionDate) {
    this.transactionDate = transactionDate;
    this.income = 0;
    this.spent = 0;
    this.saved = 0;
    this.transferred = 0;
    this.separate = 0;
    this.transactions = new List<ExpenseTransactionData>();
  }

  /**
   * Adds a transaction and its amount to the matching day total. Each kind
   * has its own total so the day header can show e.g. "Spent" and
   * "Home-Salary" separately, matching the month tiles.
   */
  public void add(ExpenseTransactionData txn) {
    this.transactions.add(txn);
    Decimal amount = txn.amount ?? 0;
    if (txn.kind == ExpenseOptionData.KIND_INCOME) {
      this.income += amount;
    } else if (txn.kind == ExpenseOptionData.KIND_SAVED) {
      this.saved += amount;
    } else if (txn.kind == ExpenseOptionData.KIND_TRANSFER) {
      this.transferred += amount;
    } else if (txn.kind == ExpenseOptionData.KIND_SEPARATE) {
      this.separate += amount;
    } else {
      // Anything else (KIND_SPENT or an unknown kind) counts as spent, the
      // same safe default ExpenseConfigData.cashFlowOf uses.
      this.spent += amount;
    }
  }

  /**
   * Groups transactions (already sorted by date) into consecutive days.
   * Relies on the selector's ORDER BY instead of a Map, so one pass keeps
   * the user's chosen order (newest or oldest first) with no extra sorting.
   */
  public static List<ExpenseDayData> groupByDay(
    List<ExpenseTransactionData> transactions
  ) {
    List<ExpenseDayData> days = new List<ExpenseDayData>();
    ExpenseDayData current;
    for (ExpenseTransactionData txn : transactions) {
      if (current == null || current.transactionDate != txn.transactionDate) {
        current = new ExpenseDayData(txn.transactionDate);
        days.add(current);
      }
      current.add(txn);
    }
    return days;
  }
}
