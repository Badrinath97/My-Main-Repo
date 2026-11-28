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
 * Why the summary ignores user filters but keeps the scope: the tiles are
 * the month's totals and double as quick filters. If they shrank with every
 * filter, clicking "Spent" would make Income read 0 and the tiles would stop
 * being a stable overview. Scope is different: an instance configured as
 * "Credit cards only" should never show anything outside that scope.
 *
 * Why one filter object: every query (list, summary, year) builds its WHERE
 * clause from the same fields, so new filters are added in one place.
 *
 * The period is either an explicit startDate/endDate or a calendar month
 * (year + month). normalize() fills defaults and bounds every value.
 */
public class ExpenseFilterData {
  // Hard caps protect governor limits (heap, query rows, view state) no
  // matter what the client sends: a month rarely has more than a few hundred
  // entries, so 2000 is generous and 5000 is the ceiling.
  public static final Integer DEFAULT_MAX_RECORDS = 2000;
  public static final Integer MAX_RECORDS_LIMIT = 5000;
  // About a year: enough for a year view or custom range, small enough to keep queries cheap.
  public static final Integer MAX_RANGE_DAYS = 366;
  public static final Integer MAX_SEARCH_LENGTH = 100;
  /**
   * Filter value meaning "has no category / payment method".
   * A sentinel is needed because an empty list already means "no filter";
   * this lets the "Uncategorised" breakdown row be clicked as a filter.
   * Must match NONE in expenseTrackerUtils.js.
   */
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
  /**
   * Categories to leave out (blank categories are kept).
   * Used by the Spent / Saved tiles so their lists match their totals, which
   * exclude categories with their own summary tile (e.g. Home).
   */
  @AuraEnabled
  public List<String> excludeCategories { get; set; }
  @AuraEnabled
  public List<String> paymentMethods { get; set; }
  /**
   * Matches either side of a transaction (Account__c or To_Account__c), so
   * filtering by a card also shows the bill payments made TO it.
   */
  @AuraEnabled
  public List<Id> accountIds { get; set; }
  @AuraEnabled
  public String tag { get; set; }
  @AuraEnabled
  public String searchTerm { get; set; }
  /** Only transactions paid by a credit payment method or from a credit account. */
  @AuraEnabled
  public Boolean creditOnly { get; set; }
  /**
   * The opposite of creditOnly: leave out credit-paid transactions. Used by
   * the Spent tile, which shows spending paid by regular methods only.
   */
  @AuraEnabled
  public Boolean excludeCredit { get; set; }
  /** 'ASC' = oldest first, anything else = newest first. */
  @AuraEnabled
  public String sortDirection { get; set; }
  @AuraEnabled
  public Integer maxRecords { get; set; }

  /**
   * Resolved by the service from configuration when creditOnly or
   * excludeCredit is set.
   * Not @AuraEnabled: the client says "credit only" and the server decides
   * what counts as credit, so the rule cannot be bypassed from the browser.
   */
  public List<String> creditPaymentMethods { get; set; }
  public List<String> creditAccountTypes { get; set; }

  /**
   * Turns whatever the client sent into a safe, complete filter: lists are
   * never null (so callers skip null checks), blanks are dropped, text is
   * trimmed and length-limited, and record counts are capped. Every entry
   * point calls this before querying, so the selector can trust its input.
   */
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
    this.excludeCredit = this.excludeCredit == true;
    // Whitelisted to exactly 'ASC' / 'DESC' because it is concatenated into
    // ORDER BY (sort direction cannot be a bind variable).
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

  /**
   * True when the user narrowed the list beyond the configured scope.
   * When false, the list query already covers the whole scoped month and the
   * service reuses it for the summary instead of running a second query.
   */
  public Boolean hasUserFilters() {
    return !this.transactionTypes.isEmpty() ||
      !this.categories.isEmpty() ||
      !this.excludeCategories.isEmpty() ||
      !this.paymentMethods.isEmpty() ||
      !this.accountIds.isEmpty() ||
      this.tag != null ||
      this.searchTerm != null ||
      this.creditOnly ||
      this.excludeCredit;
  }

  /**
   * Same period and scope, without the user's filters (used for the summary).
   * A fresh copy rather than clearing fields on this one, so the list filter
   * stays intact for the caller.
   */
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

  /**
   * True when the period is exactly one calendar month (budgets apply).
   * Budgets are monthly, so comparing them with a custom range would mislead.
   */
  public Boolean isSingleMonth() {
    return this.startDate.day() == 1 &&
      this.endDate == this.startDate.addMonths(1).addDays(-1);
  }

  /**
   * An explicit date range wins; otherwise year + month (defaulting to the
   * current month). Bad input is corrected where it is harmless (swapped
   * dates, over-long ranges) and rejected where a guess would show the
   * wrong data (month 13).
   */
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
    // Keep year/month in step with the resolved range for the month header.
    this.year = this.startDate.year();
    this.month = this.startDate.month();
  }

  /**
   * Never returns null, and drops blanks: an "All" option in the UI sends ''
   * and must not turn into "Category__c IN ('')" (which matches nothing).
   */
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
