/**
 * Selector for Age_Profile__c. Every query against the object lives here.
 *
 * Same rules as the other trackers' selectors:
 *  - USER_MODE: the platform enforces object/field permissions and sharing.
 *  - OwnerId = running user: a personal list, even for an admin with View All.
 *  - Database.queryWithBinds: values are bound, never concatenated.
 *  - inherited sharing: the calling service decides sharing.
 */
public inherited sharing class AgeProfileSelector {
  @TestVisible
  private static final List<String> FIELDS = new List<String>{
    'Id',
    'Name',
    'Birth_Date__c',
    'Deceased__c',
    'Death_Date__c',
    'Relationship__c',
    'Notes__c',
    'Gender__c',
    'Father__c',
    'Mother__c',
    'Spouse__c'
  };

  private static String selectClause() {
    return 'SELECT ' + String.join(FIELDS, ', ') + ' FROM Age_Profile__c';
  }

  /** The running user's people, by name (Id breaks ties so the order is stable). */
  public List<Age_Profile__c> selectMine() {
    Map<String, Object> binds = new Map<String, Object>{
      'ownerId' => UserInfo.getUserId()
    };
    String soql =
      selectClause() + ' WHERE OwnerId = :ownerId ORDER BY Name ASC, Id ASC';
    return Database.queryWithBinds(soql, binds, AccessLevel.USER_MODE);
  }

  /** One of the running user's people, or null if missing or someone else's. */
  public Age_Profile__c selectById(Id recordId) {
    if (recordId == null) {
      return null;
    }
    Map<String, Object> binds = new Map<String, Object>{
      'recordId' => recordId,
      'ownerId' => UserInfo.getUserId()
    };
    String soql =
      selectClause() + ' WHERE Id = :recordId AND OwnerId = :ownerId LIMIT 1';
    List<Age_Profile__c> records = Database.queryWithBinds(
      soql,
      binds,
      AccessLevel.USER_MODE
    );
    return records.isEmpty() ? null : records[0];
  }
}
