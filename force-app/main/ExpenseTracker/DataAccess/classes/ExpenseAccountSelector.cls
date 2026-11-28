/**
 * Selector for Expense_Account__c. Every query against the object lives here.
 * All queries run in USER_MODE and are scoped to the running user's accounts.
 *
 * Why these choices:
 *  - One place for queries: services hold business rules only, and the field
 *    list is kept in sync in a single spot.
 *  - USER_MODE: the platform enforces object/field permissions and sharing
 *    for the running user, so no manual CRUD/FLS checks are needed.
 *  - OwnerId = running user: this is a personal tracker. Even an admin with
 *    "View All" only sees their own accounts here.
 *  - Database.queryWithBinds: values are bound, never concatenated, so the
 *    dynamic SOQL cannot be injected.
 *  - inherited sharing: the caller (a with sharing service) decides sharing.
 */
public inherited sharing class ExpenseAccountSelector {
  @TestVisible
  private static final List<String> FIELDS = new List<String>{
    'Id',
    'Name',
    'Account_Type__c',
    'Institution__c',
    'Opening_Balance__c',
    'Credit_Limit__c',
    'Statement_Day__c',
    'Payment_Due_Day__c',
    'Is_Active__c',
    'Description__c'
  };

  /** Built from FIELDS so every query returns the same shape for ExpenseAccountData. */
  private static String selectClause() {
    return 'SELECT ' + String.join(FIELDS, ', ') + ' FROM Expense_Account__c';
  }

  /** The running user's accounts, by name. Inactive ones only when asked. */
  public List<Expense_Account__c> selectMine(Boolean includeInactive) {
    Map<String, Object> binds = new Map<String, Object>{
      'ownerId' => UserInfo.getUserId()
    };
    String soql = selectClause() + ' WHERE OwnerId = :ownerId';
    if (includeInactive != true) {
      soql += ' AND Is_Active__c = true';
    }
    // Id as a tie-breaker keeps the order stable when two accounts share a name.
    soql += ' ORDER BY Name ASC, Id ASC';
    return Database.queryWithBinds(soql, binds, AccessLevel.USER_MODE);
  }

  /**
   * The running user's accounts among the given Ids. Ids owned by someone
   * else are silently dropped, which is how services detect "not found or no
   * access" without revealing whether the record exists.
   */
  public List<Expense_Account__c> selectByIds(Set<Id> recordIds) {
    // Skip the query (and a SOQL limit) when there is nothing to look up.
    if (recordIds == null || recordIds.isEmpty()) {
      return new List<Expense_Account__c>();
    }
    Map<String, Object> binds = new Map<String, Object>{
      'recordIds' => recordIds,
      'ownerId' => UserInfo.getUserId()
    };
    String soql =
      selectClause() + ' WHERE Id IN :recordIds AND OwnerId = :ownerId';
    return Database.queryWithBinds(soql, binds, AccessLevel.USER_MODE);
  }

  /** One account, or null (rather than an exception) so callers choose the error message. */
  public Expense_Account__c selectById(Id recordId) {
    List<Expense_Account__c> records = selectByIds(new Set<Id>{ recordId });
    return records.isEmpty() ? null : records[0];
  }
}
