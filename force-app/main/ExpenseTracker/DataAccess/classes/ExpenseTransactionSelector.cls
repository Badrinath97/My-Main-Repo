/**
 * Selector for Expense_Transaction__c. Every query against the object lives here.
 *
 * - All queries run in USER_MODE, so CRUD, FLS and sharing are enforced.
 * - Results are scoped to the running user's own transactions.
 * - Filters are applied with bind variables, so user input never reaches
 *   the SOQL string.
 *
 * Why dynamic SOQL at all: filters are optional and combinable (type,
 * category, method, account, tag, search, scope...). Static SOQL would need
 * a query per combination; Database.queryWithBinds keeps one query builder
 * while still binding every value safely.
 *
 * Why OwnerId = running user on top of sharing: it is a personal tracker, so
 * even users who can see others' records (admins, "View All") only ever get
 * their own entries here.
 */
public inherited sharing class ExpenseTransactionSelector {
  // The relationship fields (Account__r...) save a second query for account
  // names/types when building ExpenseTransactionData.
  @TestVisible
  private static final List<String> FIELDS = new List<String>{
    'Id',
    'Name',
    'Transaction_Date__c',
    'Amount__c',
    'Transaction_Type__c',
    'Category__c',
    'Payment_Method__c',
    'Account__c',
    'Account__r.Name',
    'Account__r.Account_Type__c',
    'To_Account__c',
    'To_Account__r.Name',
    'Tag__c',
    'Notes__c',
    'CreatedDate',
    'LastModifiedDate'
  };

  private static String selectClause() {
    return 'SELECT ' +
      String.join(FIELDS, ', ') +
      ' FROM Expense_Transaction__c';
  }

  /**
   * The running user's transactions among the given Ids. Someone else's Ids
   * are silently dropped, so services can report "not found or no access"
   * without revealing whether the record exists.
   */
  public List<Expense_Transaction__c> selectByIds(Set<Id> recordIds) {
    if (recordIds == null || recordIds.isEmpty()) {
      return new List<Expense_Transaction__c>();
    }
    Map<String, Object> binds = new Map<String, Object>{
      'recordIds' => recordIds,
      'ownerId' => UserInfo.getUserId()
    };
    String soql =
      selectClause() + ' WHERE Id IN :recordIds AND OwnerId = :ownerId';
    return Database.queryWithBinds(soql, binds, AccessLevel.USER_MODE);
  }

  /** One transaction, or null so the caller chooses the error message. */
  public Expense_Transaction__c selectById(Id recordId) {
    List<Expense_Transaction__c> records = selectByIds(new Set<Id>{ recordId });
    return records.isEmpty() ? null : records[0];
  }

  /**
   * Transactions matching the (normalized) filter, by date then entry order.
   * Returns up to maxRecords + 1 rows so callers can tell the list was cut.
   * (The extra row is cheaper than a separate COUNT() query; the service
   * drops it and sets isTruncated.)
   */
  public List<Expense_Transaction__c> selectByFilter(ExpenseFilterData filter) {
    Map<String, Object> binds = new Map<String, Object>();
    // ORDER BY direction cannot be a bind variable, so it is whitelisted here
    // (again, even though normalize() already did) before concatenation.
    String direction = filter.sortDirection == 'ASC' ? 'ASC' : 'DESC';
    // CreatedDate then Id as tie-breakers: entries on the same day keep the
    // order they were typed in, and the order is fully deterministic.
    String soql =
      selectClause() +
      buildWhereClause(filter, binds) +
      ' ORDER BY Transaction_Date__c ' +
      direction +
      ', CreatedDate ' +
      direction +
      ', Id ' +
      direction +
      ' LIMIT ' +
      (filter.maxRecords + 1);
    return Database.queryWithBinds(soql, binds, AccessLevel.USER_MODE);
  }

  /**
   * Number of transactions that use the account on either side.
   * Used to block deleting an account with history; both sides count because
   * a card that only received bill payments still has history. No OwnerId
   * filter: the account itself was already ownership-checked, and any
   * reference to it must block the delete.
   */
  public Integer countByAccount(Id accountId) {
    Map<String, Object> binds = new Map<String, Object>{
      'accountId' => accountId
    };
    return Database.countQueryWithBinds(
      'SELECT COUNT() FROM Expense_Transaction__c WHERE Account__c = :accountId OR To_Account__c = :accountId',
      binds,
      AccessLevel.USER_MODE
    );
  }

  /**
   * Totals per (from) account and transaction type. Null dates = all time.
   * Aliases: acc, typ, total.
   *
   * Grouped by type (not by "in/out") because direction comes from
   * configuration (cash flow), which SOQL cannot evaluate; the service maps
   * each type to money in or out. Aggregating in SOQL keeps balances cheap
   * even with years of history (few rows returned, not every transaction).
   * Accounts are already the user's own, so no OwnerId filter is needed.
   */
  public List<AggregateResult> sumByAccountAndType(
    Set<Id> accountIds,
    Date startDate,
    Date endDate
  ) {
    Map<String, Object> binds = new Map<String, Object>{
      'accountIds' => accountIds
    };
    String soql =
      'SELECT Account__c acc, Transaction_Type__c typ, SUM(Amount__c) total FROM Expense_Transaction__c' +
      ' WHERE Account__c IN :accountIds' +
      periodClause(startDate, endDate, binds) +
      ' GROUP BY Account__c, Transaction_Type__c';
    return (List<AggregateResult>) Database.queryWithBinds(
      soql,
      binds,
      AccessLevel.USER_MODE
    );
  }

  /**
   * Totals received per To_Account__c (transfers and investments).
   * Null dates = all time. Aliases: acc, total.
   *
   * Anything sent TO an account is money in for it, whatever the type: a
   * bill payment lowers a card's outstanding, an SIP raises a broker
   * account's balance. Hence no type grouping here.
   */
  public List<AggregateResult> sumByToAccount(
    Set<Id> accountIds,
    Date startDate,
    Date endDate
  ) {
    Map<String, Object> binds = new Map<String, Object>{
      'accountIds' => accountIds
    };
    String soql =
      'SELECT To_Account__c acc, SUM(Amount__c) total FROM Expense_Transaction__c' +
      ' WHERE To_Account__c IN :accountIds' +
      periodClause(startDate, endDate, binds) +
      ' GROUP BY To_Account__c';
    return (List<AggregateResult>) Database.queryWithBinds(
      soql,
      binds,
      AccessLevel.USER_MODE
    );
  }

  /**
   * The running user's totals per calendar month, type and category within the
   * range, limited to the given scope. Aliases: mon, typ, cat, total.
   *
   * Category is part of the grouping because a row's kind depends on it
   * (e.g. Expense + Home counts as Home-Salary, not spent). Grouping only by
   * type would put those amounts into Spent in the year view. The extra rows
   * are few (12 months x types x categories used).
   */
  public List<AggregateResult> sumByMonthAndType(ExpenseFilterData scope) {
    Map<String, Object> binds = new Map<String, Object>();
    String soql =
      'SELECT CALENDAR_MONTH(Transaction_Date__c) mon, Transaction_Type__c typ, Category__c cat, SUM(Amount__c) total FROM Expense_Transaction__c' +
      buildWhereClause(scope, binds) +
      ' GROUP BY CALENDAR_MONTH(Transaction_Date__c), Transaction_Type__c, Category__c';
    return (List<AggregateResult>) Database.queryWithBinds(
      soql,
      binds,
      AccessLevel.USER_MODE
    );
  }

  /**
   * The running user's most used tags. Aliases: tag, cnt.
   * Tags are free text (no picklist), so suggestions come from usage; most
   * used first so the form's one-click chips are the likely ones. The LIMIT
   * is clamped (1-200) because it is concatenated, not bound.
   */
  public List<AggregateResult> selectTopTags(Integer maxTags) {
    Map<String, Object> binds = new Map<String, Object>{
      'ownerId' => UserInfo.getUserId()
    };
    String soql =
      'SELECT Tag__c tag, COUNT(Id) cnt FROM Expense_Transaction__c' +
      ' WHERE OwnerId = :ownerId AND Tag__c != NULL' +
      ' GROUP BY Tag__c ORDER BY COUNT(Id) DESC, Tag__c ASC LIMIT ' +
      Math.max(1, Math.min(maxTags ?? 50, 200));
    return (List<AggregateResult>) Database.queryWithBinds(
      soql,
      binds,
      AccessLevel.USER_MODE
    );
  }

  /**
   * Builds the WHERE clause for a normalized filter and fills the bind map.
   * Shared by the list and the year query, so a filter behaves identically
   * everywhere. Only field names and bind placeholders are concatenated;
   * every user-supplied value goes into binds. Conditions are ANDed, so
   * scope limits and user filters combine naturally.
   */
  @TestVisible
  private static String buildWhereClause(
    ExpenseFilterData filter,
    Map<String, Object> binds
  ) {
    // Owner and period are always present: never an unbounded query.
    List<String> conditions = new List<String>{
      'OwnerId = :ownerId',
      'Transaction_Date__c >= :startDate',
      'Transaction_Date__c <= :endDate'
    };
    binds.put('ownerId', UserInfo.getUserId());
    binds.put('startDate', filter.startDate);
    binds.put('endDate', filter.endDate);

    // Scope (set in App Builder) and user filters on the same field use
    // different bind names, so both can apply at once.
    addIn(
      conditions,
      binds,
      'Transaction_Type__c',
      'scopeTypes',
      filter.scopeTransactionTypes
    );
    addIn(
      conditions,
      binds,
      'Payment_Method__c',
      'scopeMethods',
      filter.scopePaymentMethods
    );
    addIn(
      conditions,
      binds,
      'Transaction_Type__c',
      'types',
      filter.transactionTypes
    );
    addIn(conditions, binds, 'Category__c', 'categories', filter.categories);
    if (!filter.excludeCategories.isEmpty()) {
      // "= NULL OR": in SOQL, NOT IN alone would also drop uncategorised rows,
      // which still belong in Spent.
      conditions.add(
        '(Category__c = NULL OR Category__c NOT IN :excludeCategories)'
      );
      binds.put('excludeCategories', filter.excludeCategories);
    }
    addIn(
      conditions,
      binds,
      'Payment_Method__c',
      'methods',
      filter.paymentMethods
    );
    if (!filter.accountIds.isEmpty()) {
      conditions.add(
        '(Account__c IN :accountIds OR To_Account__c IN :accountIds)'
      );
      binds.put('accountIds', filter.accountIds);
    }
    if (filter.tag != null) {
      conditions.add('Tag__c = :tag');
      binds.put('tag', filter.tag);
    }
    if (filter.searchTerm != null) {
      // LIKE (not SOSL) keeps search inside the same query and filters. Notes
      // is a TextArea, which SOQL can filter with LIKE (unlike Long Text Area).
      conditions.add(
        '(Name LIKE :searchLike OR Tag__c LIKE :searchLike OR Notes__c LIKE :searchLike OR Account__r.Name LIKE :searchLike)'
      );
      binds.put('searchLike', '%' + filter.searchTerm + '%');
    }
    if (filter.creditOnly) {
      // Same "method OR account type" rule as ExpenseTransactionData.isCredit,
      // so the list behind the "On credit cards" tile matches its total.
      conditions.add(
        '(Payment_Method__c IN :creditMethods OR Account__r.Account_Type__c IN :creditAccountTypes)'
      );
      binds.put('creditMethods', filter.creditPaymentMethods);
      binds.put('creditAccountTypes', filter.creditAccountTypes);
    }
    if (filter.excludeCredit) {
      // Exact negation of the creditOnly rule (the Spent tile's list). Blank
      // method / no account are spelled out so those rows are always kept.
      conditions.add(
        '(Payment_Method__c = NULL OR Payment_Method__c NOT IN :creditMethods)'
      );
      conditions.add(
        '(Account__c = NULL OR Account__r.Account_Type__c NOT IN :creditAccountTypes)'
      );
      binds.put('creditMethods', filter.creditPaymentMethods);
      binds.put('creditAccountTypes', filter.creditAccountTypes);
    }
    return ' WHERE ' + String.join(conditions, ' AND ');
  }

  /**
   * field IN :values, where ExpenseFilterData.NONE stands for "blank"
   * (so a breakdown's "Uncategorised" row can be used as a filter).
   * A null cannot be matched with IN in SOQL, hence the explicit "= NULL".
   * Empty or null lists add nothing: no filter means "all".
   */
  private static void addIn(
    List<String> conditions,
    Map<String, Object> binds,
    String field,
    String bindName,
    List<String> values
  ) {
    if (values == null || values.isEmpty()) {
      return;
    }
    List<String> real = new List<String>();
    Boolean includeBlank = false;
    for (String value : values) {
      if (value == ExpenseFilterData.NONE) {
        includeBlank = true;
      } else {
        real.add(value);
      }
    }
    binds.put(bindName, real);
    conditions.add(
      includeBlank
        ? '(' + field + ' IN :' + bindName + ' OR ' + field + ' = NULL)'
        : field + ' IN :' + bindName
    );
  }

  /**
   * Optional date bounds for the balance queries: null dates mean all time
   * (balances), a month's dates give that month's in/out figures.
   */
  private static String periodClause(
    Date startDate,
    Date endDate,
    Map<String, Object> binds
  ) {
    String clause = '';
    if (startDate != null) {
      clause += ' AND Transaction_Date__c >= :startDate';
      binds.put('startDate', startDate);
    }
    if (endDate != null) {
      clause += ' AND Transaction_Date__c <= :endDate';
      binds.put('endDate', endDate);
    }
    return clause;
  }
}
