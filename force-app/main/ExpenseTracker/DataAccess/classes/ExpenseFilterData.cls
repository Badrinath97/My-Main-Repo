/**
 * Data class describing which transactions to load.
 *
 * Two layers of filtering:
 *  - scope*  : limits set by the component configuration (e.g. an instance
 *              that only shows credit card spending). They apply to the
 *              transaction list AND the summary.
 *  - the rest: filters the user picks in the UI. They only narrow the list;
 *              the month summary always reflects the whole (scoped) period.
 *
 * The period is either an explicit startDate/endDate or a calendar month
 * (year + month). normalize() fills defaults and bounds every value.
 */
public class ExpenseFilterData {
  public static final Integer DEFAULT_MAX_RECORDS = 2000;
  public static final Integer MAX_RECORDS_LIMIT = 5000;
  public static final Integer MAX_RANGE_DAYS = 366;
  public static final Integer MAX_SEARCH_LENGTH = 100;
  /** Filter value meaning "has no category / payment method". */
  public static final String NONE = '__none__';

  public class ExpenseFilterException extends Exception {
  }

  @AuraEnabled
  public Integer year { get; set; }
  /** 1-12 */
  @AuraEnabled
  public Integer month { get; set; }
  @AuraEnabled
  public Date startDate { get; set; }
  @AuraEnabled
  public Date endDate { get; set; }

  @AuraEnabled
  public List<String> scopeTransactionTypes { get; set; }
  @AuraEnabled
  public List<String> scopePaymentMethods { get; set; }

  @AuraEnabled
  public List<String> transactionTypes { get; set; }
  @AuraEnabled
  public List<String> categories { get; set; }
  /** Categories to leave out (blank categories are kept). */
  @AuraEnabled
  public List<String> excludeCategories { get; set; }
  @AuraEnabled
  public List<String> paymentMethods { get; set; }
  /** Matches either side of a transaction (Account__c or To_Account__c). */
  @AuraEnabled
  public List<Id> accountIds { get; set; }
  @AuraEnabled
  public String tag { get; set; }
  @AuraEnabled
  public String searchTerm { get; set; }
  /** Only transactions paid by a credit payment method or from a credit account. */
  @AuraEnabled
  public Boolean creditOnly { get; set; }
  /** 'ASC' = oldest first, anything else = newest first. */
  @AuraEnabled
  public String sortDirection { get; set; }
  @AuraEnabled
  public Integer maxRecords { get; set; }

  /** Resolved by the service from configuration when creditOnly is set. */
  public List<String> creditPaymentMethods { get; set; }
  public List<String> creditAccountTypes { get; set; }

  public ExpenseFilterData normalize() {
    resolvePeriod();
    this.scopeTransactionTypes = clean(this.scopeTransactionTypes);
    this.scopePaymentMethods = clean(this.scopePaymentMethods);
    this.transactionTypes = clean(this.transactionTypes);
    this.categories = clean(this.categories);
    this.excludeCategories = clean(this.excludeCategories);
    this.paymentMethods = clean(this.paymentMethods);
    this.accountIds = cleanIds(this.accountIds);
    this.tag = String.isBlank(this.tag) ? null : this.tag.trim();
    this.searchTerm = String.isBlank(this.searchTerm)
      ? null
      : this.searchTerm.trim().left(MAX_SEARCH_LENGTH);
    this.creditOnly = this.creditOnly == true;
    this.sortDirection = 'ASC'.equalsIgnoreCase(this.sortDirection)
      ? 'ASC'
      : 'DESC';
    if (this.maxRecords == null || this.maxRecords < 1) {
      this.maxRecords = DEFAULT_MAX_RECORDS;
    }
    this.maxRecords = Math.min(this.maxRecords, MAX_RECORDS_LIMIT);
    if (this.creditPaymentMethods == null) {
      this.creditPaymentMethods = new List<String>();
    }
    if (this.creditAccountTypes == null) {
      this.creditAccountTypes = new List<String>();
    }
    return this;
  }

  /** True when the user narrowed the list beyond the configured scope. */
  public Boolean hasUserFilters() {
    return !this.transactionTypes.isEmpty() ||
      !this.categories.isEmpty() ||
      !this.excludeCategories.isEmpty() ||
      !this.paymentMethods.isEmpty() ||
      !this.accountIds.isEmpty() ||
      this.tag != null ||
      this.searchTerm != null ||
      this.creditOnly;
  }

  /** Same period and scope, without the user's filters (used for the summary). */
  public ExpenseFilterData scopeOnly() {
    ExpenseFilterData copy = new ExpenseFilterData();
    copy.startDate = this.startDate;
    copy.endDate = this.endDate;
    copy.scopeTransactionTypes = this.scopeTransactionTypes;
    copy.scopePaymentMethods = this.scopePaymentMethods;
    copy.sortDirection = this.sortDirection;
    copy.maxRecords = this.maxRecords;
    return copy.normalize();
  }

  /** True when the period is exactly one calendar month (budgets apply). */
  public Boolean isSingleMonth() {
    return this.startDate.day() == 1 &&
      this.endDate == this.startDate.addMonths(1).addDays(-1);
  }

  private void resolvePeriod() {
    if (this.startDate == null || this.endDate == null) {
      Date today = Date.today();
      Integer y = this.year ?? today.year();
      Integer m = this.month ?? today.month();
      if (m < 1 || m > 12) {
        throw new ExpenseFilterException('Month must be between 1 and 12.');
      }
      this.startDate = Date.newInstance(y, m, 1);
      this.endDate = this.startDate.addMonths(1).addDays(-1);
    }
    if (this.startDate > this.endDate) {
      Date swap = this.startDate;
      this.startDate = this.endDate;
      this.endDate = swap;
    }
    if (this.startDate.daysBetween(this.endDate) > MAX_RANGE_DAYS) {
      this.endDate = this.startDate.addDays(MAX_RANGE_DAYS);
    }
    this.year = this.startDate.year();
    this.month = this.startDate.month();
  }

  private static List<String> clean(List<String> values) {
    List<String> result = new List<String>();
    if (values == null) {
      return result;
    }
    for (String value : values) {
      if (String.isNotBlank(value)) {
        result.add(value.trim());
      }
    }
    return result;
  }

  private static List<Id> cleanIds(List<Id> values) {
    List<Id> result = new List<Id>();
    if (values == null) {
      return result;
    }
    for (Id value : values) {
      if (value != null) {
        result.add(value);
      }
    }
    return result;
  }
}
