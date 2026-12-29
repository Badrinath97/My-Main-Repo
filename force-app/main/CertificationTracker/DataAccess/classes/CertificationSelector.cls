/**
 * Selector for Certification__c. Every query against the object lives here.
 *
 * Same rules as the other trackers' selectors:
 *  - USER_MODE: the platform enforces object/field permissions and sharing.
 *  - OwnerId = running user: a personal list, even for an admin with View All.
 *  - Database.queryWithBinds: values are bound, never concatenated.
 *  - inherited sharing: the calling service decides sharing.
 */
public inherited sharing class CertificationSelector {
  @TestVisible
  private static final List<String> FIELDS = new List<String>{
    'Id',
    'Name',
    'Platform__c',
    'Area_of_Expertise__c',
    'Role__c',
    'Level__c',
    'Earned_On__c',
    'Planned__c',
    'Target_Date__c',
    'Cost_Type__c',
    'Cost_USD__c',
    'Cost_INR__c',
    'Reimbursed__c',
    'Badge_Image_URL__c',
    'Regular_Price_USD__c',
    'Overall_Score__c',
    'Time_Taken_Seconds__c',
    'Exam_Duration_Minutes__c'
  };

  /** Each certification's exam section scores, in exam order. */
  private static final String SECTIONS_SUBQUERY = '(SELECT Id, Name, Score__c FROM Exam_Section_Scores__r ORDER BY Sort_Order__c ASC NULLS LAST, Name ASC)';

  private static String selectClause() {
    return 'SELECT ' +
      String.join(FIELDS, ', ') +
      ', ' +
      SECTIONS_SUBQUERY +
      ' FROM Certification__c';
  }

  /**
   * The running user's certifications, most recently earned first; To-do
   * ones (no earned date) come last, soonest target first.
   */
  public List<Certification__c> selectMine() {
    Map<String, Object> binds = new Map<String, Object>{
      'ownerId' => UserInfo.getUserId()
    };
    String soql =
      selectClause() +
      ' WHERE OwnerId = :ownerId ORDER BY Earned_On__c DESC NULLS LAST, Target_Date__c ASC NULLS LAST, Name ASC, Id ASC';
    return Database.queryWithBinds(soql, binds, AccessLevel.USER_MODE);
  }

  /** One of the running user's certifications, or null if missing or someone else's. */
  public Certification__c selectById(Id recordId) {
    if (recordId == null) {
      return null;
    }
    Map<String, Object> binds = new Map<String, Object>{
      'recordId' => recordId,
      'ownerId' => UserInfo.getUserId()
    };
    String soql =
      selectClause() + ' WHERE Id = :recordId AND OwnerId = :ownerId LIMIT 1';
    List<Certification__c> records = Database.queryWithBinds(
      soql,
      binds,
      AccessLevel.USER_MODE
    );
    return records.isEmpty() ? null : records[0];
  }
}
