/**
 * Data class with the totals and breakdowns for a period (usually a month).
 *
 *   income  - money in (Inflow types)
 *   spent   - money out that was spent
 *   saved   - money set aside into savings / investments
 *   separate- amounts in categories with their own summary tile (e.g. Home-Salary),
 *             counted in neither spent nor saved
 *   net     - income - spent - saved - separate ("left over")
 *
 * Every breakdown is a list of Buckets sorted by amount, so the UI can
 * render any of them with the same generic component.
 *
 * Why separate still reduces net: that money did leave the account (e.g.
 * salary given to the family), so "left over" must reflect it. It is only
 * kept out of "spent" so day-to-day spending is not inflated by it.
 *
 * Transfers are tracked (transferred) but never touch net: moving money
 * between your own accounts is neither income nor spending.
 *
 * Totals are built in Apex from the loaded rows (not with SOQL aggregates),
 * because a row's kind depends on configuration that SOQL cannot evaluate.
 */
public class ExpenseSummaryData {
  @AuraEnabled
  public Decimal income { get; set; }
  @AuraEnabled
  public Decimal spent { get; set; }
  @AuraEnabled
  public Decimal saved { get; set; }
  @AuraEnabled
  public Decimal transferred { get; set; }
  @AuraEnabled
  public Decimal separate { get; set; }
  @AuraEnabled
  public Decimal net { get; set; }
  /**
   * Spending and savings paid on credit (credit payment method or credit account).
   * A subset of what is already in spent/saved/separate - shown for
   * information, never subtracted again from net.
   */
  @AuraEnabled
  public Decimal creditSpent { get; set; }
  /** Spending divided by the days elapsed in the period. */
  @AuraEnabled
  public Decimal averageDailySpend { get; set; }
  /**
   * Spending NOT paid by credit (the Spent tile). Credit card spending is
   * shown on its own tile (creditSpent), so the user sees the two apart.
   * spent still holds the full figure for Left over, budgets and Insights.
   */
  @AuraEnabled
  public Decimal spentExcludingCredit { get; set; }
  /** spentExcludingCredit divided by the days elapsed (the Spent tile's "/ day"). */
  @AuraEnabled
  public Decimal averageDailySpendExcludingCredit { get; set; }
  /** Sum of category budgets (null when no category has a budget). */
  @AuraEnabled
  public Decimal totalBudget { get; set; }
  @AuraEnabled
  public Integer transactionCount { get; set; }
  /** True when the summary was built from a list cut at maxRecords (totals would be understated). */
  @AuraEnabled
  public Boolean isPartial { get; set; }

  @AuraEnabled
  public List<Bucket> spendingByCategory { get; set; }
  @AuraEnabled
  public List<Bucket> savingsByCategory { get; set; }
  @AuraEnabled
  public List<Bucket> incomeByCategory { get; set; }
  /** Spending + savings by how they were paid. */
  @AuraEnabled
  public List<Bucket> outflowByPaymentMethod { get; set; }
  /** Spending + savings by the account they came from. */
  @AuraEnabled
  public List<Bucket> outflowByAccount { get; set; }
  @AuraEnabled
  public List<Bucket> spendingByTag { get; set; }
  /** creditSpent split by card (key = account Id, null = card not specified). */
  @AuraEnabled
  public List<Bucket> creditByAccount { get; set; }
  /**
   * One bucket per summary tile (key and label = tile name), in category sort
   * order. Configured tiles are always present, even at zero, so the tile row
   * does not jump around from month to month.
   */
  @AuraEnabled
  public List<Bucket> separateTiles { get; set; }

  /** Everything starts at zero / empty so callers can add with += and never null-check. */
  public ExpenseSummaryData() {
    this.income = 0;
    this.spent = 0;
    this.saved = 0;
    this.transferred = 0;
    this.separate = 0;
    this.net = 0;
    this.creditSpent = 0;
    this.averageDailySpend = 0;
    this.spentExcludingCredit = 0;
    this.averageDailySpendExcludingCredit = 0;
    this.transactionCount = 0;
    this.isPartial = false;
    this.spendingByCategory = new List<Bucket>();
    this.savingsByCategory = new List<Bucket>();
    this.incomeByCategory = new List<Bucket>();
    this.outflowByPaymentMethod = new List<Bucket>();
    this.outflowByAccount = new List<Bucket>();
    this.spendingByTag = new List<Bucket>();
    this.creditByAccount = new List<Bucket>();
    this.separateTiles = new List<Bucket>();
  }

  /**
   * One row of a breakdown. key is the filter value (null = not selectable).
   * The key doubles as the value the UI filters by when the row is clicked,
   * which is why "Uncategorised" uses ExpenseFilterData.NONE as its key.
   * One shape for every breakdown lets a single LWC (expenseBreakdown) render
   * categories, payment methods, accounts and tags alike.
   *
   * Properties are public get/set (not private fields): only public
   * @AuraEnabled properties are serialised to the LWC.
   */
  public class Bucket {
    @AuraEnabled
    public String key { get; set; }
    @AuraEnabled
    public String label { get; set; }
    @AuraEnabled
    public Decimal amount { get; set; }
    @AuraEnabled
    public Integer count { get; set; }
    /** Share of the breakdown total, 0-100. */
    @AuraEnabled
    public Decimal percent { get; set; }
    @AuraEnabled
    public Decimal budget { get; set; }
    /** amount / budget, 0-n (can exceed 100). */
    @AuraEnabled
    public Decimal budgetPercent { get; set; }
    @AuraEnabled
    public Boolean isOverBudget { get; set; }
    @AuraEnabled
    public String iconName { get; set; }
    @AuraEnabled
    public String color { get; set; }

    public Bucket(String key, String label) {
      this.key = key;
      this.label = label;
      this.amount = 0;
      this.count = 0;
      this.percent = 0;
      this.isOverBudget = false;
      this.iconName = ExpenseOptionData.DEFAULT_ICON;
      this.color = ExpenseOptionData.DEFAULT_COLOR;
    }

    /** Copies icon/colour from config; returns this so it can be chained after new. */
    public Bucket style(ExpenseOptionData option) {
      if (option != null) {
        this.iconName = option.iconName;
        this.color = option.color;
      }
      return this;
    }
  }
}
