/**
 * Selector for Work_Experience__c, always with its revisions.
 *
 * Same rules as the other trackers' selectors:
 *  - USER_MODE: the platform enforces object/field permissions and sharing.
 *  - OwnerId = running user: a personal list (salaries!), even for an admin
 *    with View All.
 *  - Database.queryWithBinds: values are bound, never concatenated.
 *  - inherited sharing: the calling service decides sharing.
 */
public inherited sharing class WorkExperienceSelector {
  private static final List<String> FIELDS = new List<String>{
    'Id',
    'Name',
    'Joining_Date__c',
    'Relieving_Date__c',
    'Designation__c',
    'Annual_CTC__c',
    'Monthly_Take_Home__c',
    'Notes__c'
  };

  private static String selectClause() {
    return 'SELECT ' +
      String.join(FIELDS, ', ') +
      ', (SELECT ' +
      String.join(WorkRevisionSelector.FIELDS, ', ') +
      ' FROM Revisions__r ORDER BY Effective_Date__c ASC, Id ASC)' +
      ' FROM Work_Experience__c';
  }

  /** The running user's companies, latest joined first. */
  public List<Work_Experience__c> selectMine() {
    Map<String, Object> binds = new Map<String, Object>{
      'ownerId' => UserInfo.getUserId()
    };
    String soql =
      selectClause() +
      ' WHERE OwnerId = :ownerId ORDER BY Joining_Date__c DESC, Id DESC';
    return Database.queryWithBinds(soql, binds, AccessLevel.USER_MODE);
  }

  /** One of the running user's companies, or null if missing or someone else's. */
  public Work_Experience__c selectById(Id recordId) {
    if (recordId == null) {
      return null;
    }
    Map<String, Object> binds = new Map<String, Object>{
      'recordId' => recordId,
      'ownerId' => UserInfo.getUserId()
    };
    String soql =
      selectClause() + ' WHERE Id = :recordId AND OwnerId = :ownerId LIMIT 1';
    List<Work_Experience__c> records = Database.queryWithBinds(
      soql,
      binds,
      AccessLevel.USER_MODE
    );
    return records.isEmpty() ? null : records[0];
  }
}
