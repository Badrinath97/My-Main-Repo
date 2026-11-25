/**
 * Data class for the year overview: income, spending and savings per month.
 */
public class ExpenseYearData {
  @AuraEnabled
  public Integer year { get; set; }
  /** Always 12 entries, January first. */
  @AuraEnabled
  public List<MonthTotal> months { get; set; }
  @AuraEnabled
  public Decimal income { get; set; }
  @AuraEnabled
  public Decimal spent { get; set; }
  @AuraEnabled
  public Decimal saved { get; set; }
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
    this.net = 0;
  }

  /** Adds an amount of the given kind (see ExpenseOptionData.KIND_*) to a month. */
  public void add(Integer month, String kind, Decimal amount) {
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
    }
    total.net = total.income - total.spent - total.saved;
    this.net = this.income - this.spent - this.saved;
  }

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
    public Decimal net { get; set; }

    public MonthTotal(Integer month) {
      this.month = month;
      this.income = 0;
      this.spent = 0;
      this.saved = 0;
      this.net = 0;
    }
  }
}
