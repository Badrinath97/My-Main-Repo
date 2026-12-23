/**
 * Selector for Menstrual_Cycle__c. Every query against the object lives here.
 *
 * Same rules as the other trackers' selectors:
 *  - USER_MODE: the platform enforces object/field permissions and sharing.
 *  - OwnerId = running user: a personal list, even for an admin with View All
 *    (this is health data, so that matters even more here).
 *  - Database.queryWithBinds: values are bound, never concatenated.
 *  - inherited sharing: the calling service decides sharing.
 */
public inherited sharing class CycleSelector {
  @TestVisible
  private static final List<String> FIELDS = new List<String>{
    'Id',
    'Name',
    'Start_Date__c',
    'End_Date__c',
    'Flow__c',
    'Notes__c'
  };

  private static String selectClause() {
    return 'SELECT ' + String.join(FIELDS, ', ') + ' FROM Menstrual_Cycle__c';
  }

  /** The running user's periods, newest first (Id breaks ties so the order is stable). */
  public List<Menstrual_Cycle__c> selectMine() {
    Map<String, Object> binds = new Map<String, Object>{
      'ownerId' => UserInfo.getUserId()
    };
    String soql =
      selectClause() +
      ' WHERE OwnerId = :ownerId ORDER BY Start_Date__c DESC, Id DESC';
    return Database.queryWithBinds(soql, binds, AccessLevel.USER_MODE);
  }

  /**
   * The running user's periods that share at least one day with the range.
   * A period without an end date counts as its start day only.
   */
  public List<Menstrual_Cycle__c> selectMineBetween(
    Date firstDay,
    Date lastDay
  ) {
    Map<String, Object> binds = new Map<String, Object>{
      'ownerId' => UserInfo.getUserId(),
      'firstDay' => firstDay,
      'lastDay' => lastDay
    };
    String soql =
      selectClause() +
      ' WHERE OwnerId = :ownerId AND Start_Date__c <= :lastDay' +
      ' AND (End_Date__c >= :firstDay' +
      ' OR (End_Date__c = null AND Start_Date__c >= :firstDay))' +
      ' ORDER BY Start_Date__c ASC';
    return Database.queryWithBinds(soql, binds, AccessLevel.USER_MODE);
  }

  /** One of the running user's periods, or null if missing or someone else's. */
  public Menstrual_Cycle__c selectById(Id recordId) {
    if (recordId == null) {
      return null;
    }
    Map<String, Object> binds = new Map<String, Object>{
      'recordId' => recordId,
      'ownerId' => UserInfo.getUserId()
    };
    String soql =
      selectClause() + ' WHERE Id = :recordId AND OwnerId = :ownerId LIMIT 1';
    List<Menstrual_Cycle__c> records = Database.queryWithBinds(
      soql,
      binds,
      AccessLevel.USER_MODE
    );
    return records.isEmpty() ? null : records[0];
  }
}
