/**
 * Selector for Expense_Transaction__c. Every query against the object lives here.
 *
 * - All queries run in USER_MODE, so CRUD, FLS and sharing are enforced.
 * - Results are scoped to the running user's own transactions.
 * - Filters are applied with bind variables, so user input never reaches
 *   the SOQL string.
 */
public inherited sharing class ExpenseTransactionSelector {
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

  public Expense_Transaction__c selectById(Id recordId) {
    List<Expense_Transaction__c> records = selectByIds(new Set<Id>{ recordId });
    return records.isEmpty() ? null : records[0];
  }

  /**
   * Transactions matching the (normalized) filter, by date then entry order.
   * Returns up to maxRecords + 1 rows so callers can tell the list was cut.
   */
  public List<Expense_Transaction__c> selectByFilter(ExpenseFilterData filter) {
    Map<String, Object> binds = new Map<String, Object>();
    String direction = filter.sortDirection == 'ASC' ? 'ASC' : 'DESC';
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

  /** Number of transactions that use the account on either side. */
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

  /** The running user's most used tags. Aliases: tag, cnt. */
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

  @TestVisible
  private static String buildWhereClause(
    ExpenseFilterData filter,
    Map<String, Object> binds
  ) {
    List<String> conditions = new List<String>{
      'OwnerId = :ownerId',
      'Transaction_Date__c >= :startDate',
      'Transaction_Date__c <= :endDate'
    };
    binds.put('ownerId', UserInfo.getUserId());
    binds.put('startDate', filter.startDate);
    binds.put('endDate', filter.endDate);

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
      conditions.add(
        '(Name LIKE :searchLike OR Tag__c LIKE :searchLike OR Notes__c LIKE :searchLike OR Account__r.Name LIKE :searchLike)'
      );
      binds.put('searchLike', '%' + filter.searchTerm + '%');
    }
    if (filter.creditOnly) {
      conditions.add(
        '(Payment_Method__c IN :creditMethods OR Account__r.Account_Type__c IN :creditAccountTypes)'
      );
      binds.put('creditMethods', filter.creditPaymentMethods);
      binds.put('creditAccountTypes', filter.creditAccountTypes);
    }
    return ' WHERE ' + String.join(conditions, ' AND ');
  }

  /**
   * field IN :values, where ExpenseFilterData.NONE stands for "blank"
   * (so a breakdown's "Uncategorised" row can be used as a filter).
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
