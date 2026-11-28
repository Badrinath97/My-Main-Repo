/**
 * Data class for one date in the ledger: its transactions and day totals.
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
      this.spent += amount;
    }
  }

  /** Groups transactions (already sorted by date) into consecutive days. */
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
