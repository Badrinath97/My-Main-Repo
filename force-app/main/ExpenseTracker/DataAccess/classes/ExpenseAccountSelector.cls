/**
 * Selector for Expense_Account__c. Every query against the object lives here.
 * All queries run in USER_MODE and are scoped to the running user's accounts.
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
    soql += ' ORDER BY Name ASC, Id ASC';
    return Database.queryWithBinds(soql, binds, AccessLevel.USER_MODE);
  }

  public List<Expense_Account__c> selectByIds(Set<Id> recordIds) {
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

  public Expense_Account__c selectById(Id recordId) {
    List<Expense_Account__c> records = selectByIds(new Set<Id>{ recordId });
    return records.isEmpty() ? null : records[0];
  }
}
