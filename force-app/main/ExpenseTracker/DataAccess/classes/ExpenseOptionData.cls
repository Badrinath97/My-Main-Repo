/**
 * Data class for one configurable option: a transaction type, category,
 * payment method or account type.
 *
 * Built from a picklist value (the source of truth for which values exist)
 * merged with its Expense_Option_Config__mdt record, which layers behaviour
 * on top. A picklist value without a config record still works with defaults.
 */
public class ExpenseOptionData {
  public static final String DEFAULT_ICON = 'utility:record';
  public static final String DEFAULT_COLOR = '#64748b';
  public static final Integer DEFAULT_SORT = 999;

  public static final String FLOW_INFLOW = 'Inflow';
  public static final String FLOW_OUTFLOW = 'Outflow';
  public static final String FLOW_TRANSFER = 'Transfer';

  /** How a transaction type counts in totals: see ExpenseConfigData.kindOf. */
  public static final String KIND_INCOME = 'income';
  public static final String KIND_SPENT = 'spent';
  public static final String KIND_SAVED = 'saved';
  public static final String KIND_TRANSFER = 'transfer';
  /** Spending or saving in a category with its own summary tile (e.g. Home-Salary). */
  public static final String KIND_SEPARATE = 'separate';

  @AuraEnabled
  public String value { get; set; }
  @AuraEnabled
  public String label { get; set; }
  @AuraEnabled
  public String iconName { get; set; }
  @AuraEnabled
  public String color { get; set; }
  @AuraEnabled
  public Integer sortOrder { get; set; }
  /** Transaction types: Inflow, Outflow or Transfer. */
  @AuraEnabled
  public String cashFlow { get; set; }
  /** Transaction types: income, spent, saved or transfer (derived from cashFlow + isSavings). */
  @AuraEnabled
  public String kind { get; set; }
  /**
   * Categories: transaction types they belong to.
   * Payment methods: account types they can be paid from.
   * Empty = no restriction.
   */
  @AuraEnabled
  public List<String> appliesTo { get; set; }
  /** Payment methods: an account must be chosen (e.g. which credit card). */
  @AuraEnabled
  public Boolean requiresAccount { get; set; }
  /** Transaction types: money moves into a second ("to") account. */
  @AuraEnabled
  public Boolean usesToAccount { get; set; }
  /** Payment methods / account types: tracked as credit (outstanding + utilisation). */
  @AuraEnabled
  public Boolean isCredit { get; set; }
  /** Transaction types / account types: savings and investments rather than spending. */
  @AuraEnabled
  public Boolean isSavings { get; set; }
  /** Categories: optional monthly budget. */
  @AuraEnabled
  public Decimal monthlyBudget { get; set; }
  /**
   * Categories: name of the summary tile its amounts are shown in, instead of
   * Spent / Saved (still deducted from Left over). Blank = normal category.
   */
  @AuraEnabled
  public String summaryTile { get; set; }

  public ExpenseOptionData(String value, String label) {
    this.value = value;
    this.label = label;
    this.iconName = DEFAULT_ICON;
    this.color = DEFAULT_COLOR;
    this.sortOrder = DEFAULT_SORT;
    this.appliesTo = new List<String>();
    this.requiresAccount = false;
    this.usesToAccount = false;
    this.isCredit = false;
    this.isSavings = false;
  }

  public ExpenseOptionData applyConfig(Expense_Option_Config__mdt config) {
    if (config == null) {
      return this;
    }
    this.iconName = String.isBlank(config.Icon_Name__c)
      ? DEFAULT_ICON
      : config.Icon_Name__c;
    this.color = String.isBlank(config.Color__c)
      ? DEFAULT_COLOR
      : config.Color__c;
    this.sortOrder = config.Sort_Order__c == null
      ? DEFAULT_SORT
      : config.Sort_Order__c.intValue();
    this.cashFlow = config.Cash_Flow__c;
    this.appliesTo = parseList(config.Applies_To__c);
    this.requiresAccount = config.Requires_Account__c == true;
    this.usesToAccount = config.Uses_To_Account__c == true;
    this.isCredit = config.Is_Credit__c == true;
    this.isSavings = config.Is_Savings__c == true;
    this.monthlyBudget = config.Monthly_Budget__c;
    this.summaryTile = String.isBlank(config.Summary_Tile__c)
      ? null
      : config.Summary_Tile__c.trim();
    return this;
  }

  /** True when this option can be combined with the given value (see appliesTo). */
  public Boolean isAvailableFor(String otherValue) {
    return this.appliesTo.isEmpty() || this.appliesTo.contains(otherValue);
  }

  /** "Expense, Refund,," -> ['Expense', 'Refund'] */
  @TestVisible
  private static List<String> parseList(String value) {
    List<String> result = new List<String>();
    if (String.isBlank(value)) {
      return result;
    }
    for (String part : value.split(',')) {
      if (String.isNotBlank(part)) {
        result.add(part.trim());
      }
    }
    return result;
  }
}
