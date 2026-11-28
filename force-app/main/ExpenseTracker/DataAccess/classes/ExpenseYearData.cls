/**
 * Data class for the year overview: income, spending and savings per month.
 *
 * Filled from SOQL aggregates (month x type x category) rather than loading a
 * year of transactions, so the year view costs one small query regardless of
 * how many entries exist. Uses the same kinds and net formula as the month
 * summary, so a month's figures match between the two views.
 */
public class ExpenseYearData {
  @AuraEnabled
  public Integer year { get; set; }
  /** Always 12 entries, January first (empty months included, so the chart has no gaps). */
  @AuraEnabled
  public List<MonthTotal> months { get; set; }
  @AuraEnabled
  public Decimal income { get; set; }
  @AuraEnabled
  public Decimal spent { get; set; }
  @AuraEnabled
  public Decimal saved { get; set; }
  /** Amounts in categories with their own summary tile (e.g. Home-Salary). */
  @AuraEnabled
  public Decimal separate { get; set; }
  @AuraEnabled
  public Decimal net { get; set; }

  public ExpenseYearData(Integer year) {
    this.year = year;
    this.months = new List<MonthTotal>();
    for (Integer m = 1; m <= 12; m++) {
      this.months.add(new MonthTotal(m));
    }
    this.income = 0;
    this.spent = 0;
    this.saved = 0;
    this.separate = 0;
    this.net = 0;
  }

  /**
   * Adds an amount of the given kind (see ExpenseOptionData.KIND_*) to a month.
   * Transfers are ignored on purpose: moving money between your own accounts
   * is neither income nor spending.
   */
  public void add(Integer month, String kind, Decimal amount) {
    // Defensive: bad aggregate rows are skipped rather than failing the view.
    if (month == null || month < 1 || month > 12 || amount == null) {
      return;
    }
    MonthTotal total = this.months[month - 1];
    if (kind == ExpenseOptionData.KIND_INCOME) {
      total.income += amount;
      this.income += amount;
    } else if (kind == ExpenseOptionData.KIND_SPENT) {
      total.spent += amount;
      this.spent += amount;
    } else if (kind == ExpenseOptionData.KIND_SAVED) {
      total.saved += amount;
      this.saved += amount;
    } else if (kind == ExpenseOptionData.KIND_SEPARATE) {
      total.separate += amount;
      this.separate += amount;
    }
    // Recomputed on every add (cheap) so net is never stale; same formula as
    // ExpenseSummaryData.net.
    total.net = total.income - total.spent - total.saved - total.separate;
    this.net = this.income - this.spent - this.saved - this.separate;
  }

  /** One month's totals. Public properties because only those serialise to the LWC. */
  public class MonthTotal {
    /** 1-12 */
    @AuraEnabled
    public Integer month { get; set; }
    @AuraEnabled
    public Decimal income { get; set; }
    @AuraEnabled
    public Decimal spent { get; set; }
    @AuraEnabled
    public Decimal saved { get; set; }
    @AuraEnabled
    public Decimal separate { get; set; }
    @AuraEnabled
    public Decimal net { get; set; }

    public MonthTotal(Integer month) {
      this.month = month;
      this.income = 0;
      this.spent = 0;
      this.saved = 0;
      this.separate = 0;
      this.net = 0;
    }
  }
}
