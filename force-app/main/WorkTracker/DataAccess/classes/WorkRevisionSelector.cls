/**
 * Selector for Work_Revision__c. Same rules as the other trackers: USER_MODE,
 * bound variables, and only the running user's data. A revision has no owner
 * of its own, so "mine" means its company is owned by the running user.
 */
public inherited sharing class WorkRevisionSelector {
  public static final List<String> FIELDS = new List<String>{
    'Id',
    'Work_Experience__c',
    'Effective_Date__c',
    'Designation__c',
    'Annual_CTC__c',
    'Monthly_Take_Home__c',
    'Notes__c'
  };

  /** One of the running user's revisions, or null if missing or someone else's. */
  public Work_Revision__c selectById(Id recordId) {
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
      ' FROM Work_Revision__c' +
      ' WHERE Id = :recordId AND Work_Experience__r.OwnerId = :ownerId LIMIT 1';
    List<Work_Revision__c> records = Database.queryWithBinds(
      soql,
      binds,
      AccessLevel.USER_MODE
    );
    return records.isEmpty() ? null : records[0];
  }
}
