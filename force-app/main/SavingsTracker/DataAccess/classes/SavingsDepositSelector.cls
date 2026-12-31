/**
 * Selector for Savings_Deposit__c. Same rules as the other trackers:
 * USER_MODE, bound variables, and only the running user's data. A deposit
 * has no owner of its own (it is a master-detail child), so "mine" means
 * its Savings Month is owned by the running user.
 */
public inherited sharing class SavingsDepositSelector {
  @TestVisible
  public static final List<String> FIELDS = new List<String>{
    'Id',
    'Savings_Month__c',
    'Saved_On__c',
    'Notes_500__c',
    'Notes_200__c',
    'Notes_100__c',
    'Notes_50__c',
    'Notes_20__c',
    'Notes_10__c',
    'Coins__c',
    'Amount__c',
    'Remarks__c',
    'Is_Withdrawal__c',
    'Category__c'
  };

  /** Newest first; CreatedDate then Id keep same-day deposits in a stable order. */
  public static final String ORDER_BY = ' ORDER BY Saved_On__c DESC, CreatedDate DESC, Id DESC';

  /** One of the running user's deposits, or null if missing or someone else's. */
  public Savings_Deposit__c selectById(Id recordId) {
    if (recordId == null) {
      return null;
    }
    Map<String, Object> binds = new Map<String, Object>{
      'recordId' => recordId,
      'ownerId' => UserInfo.getUserId()
    };
    String soql =
      'SELECT ' +
      String.join(FIELDS, ', ') +
      ' FROM Savings_Deposit__c' +
      ' WHERE Id = :recordId AND Savings_Month__r.OwnerId = :ownerId LIMIT 1';
    List<Savings_Deposit__c> records = Database.queryWithBinds(
      soql,
      binds,
      AccessLevel.USER_MODE
    );
    return records.isEmpty() ? null : records[0];
  }
}
