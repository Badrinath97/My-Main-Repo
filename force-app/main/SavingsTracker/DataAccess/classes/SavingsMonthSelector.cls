/**
 * Selector for Savings_Month__c. Every query against the object lives here.
 *
 *  - USER_MODE: the platform enforces object/field permissions and sharing.
 *  - OwnerId = running user: personal savings, even for an admin with View All.
 *  - Database.queryWithBinds: values are bound, never concatenated.
 *  - inherited sharing: the calling service decides sharing.
 *
 * Months are returned with their deposits in a subquery: one month holds a
 * handful of deposits, so the whole history fits comfortably in one call.
 */
public inherited sharing class SavingsMonthSelector {
  @TestVisible
  private static final List<String> FIELDS = new List<String>{
    'Id',
    'Name',
    'Month_Start__c',
    'Target_Amount__c',
    'Saved_Amount__c',
    'Withdrawn_Amount__c',
    'Remarks__c'
  };

  /** Safety cap: 50 years of months. */
  private static final Integer MAX_MONTHS = 600;

  private static String selectClause() {
    return 'SELECT ' +
      String.join(FIELDS, ', ') +
      ', (SELECT ' +
      String.join(SavingsDepositSelector.FIELDS, ', ') +
      ' FROM Deposits__r' +
      SavingsDepositSelector.ORDER_BY +
      ') FROM Savings_Month__c';
  }

  /** The running user's months, newest first, each with its deposits. */
  public List<Savings_Month__c> selectMine() {
    Map<String, Object> binds = new Map<String, Object>{
      'ownerId' => UserInfo.getUserId(),
      'maxMonths' => MAX_MONTHS
    };
    String soql =
      selectClause() +
      ' WHERE OwnerId = :ownerId ORDER BY Month_Start__c DESC, Id ASC LIMIT :maxMonths';
    return Database.queryWithBinds(soql, binds, AccessLevel.USER_MODE);
  }

  /** One of the running user's months, or null if missing or someone else's. */
  public Savings_Month__c selectById(Id recordId) {
    if (recordId == null) {
      return null;
    }
    return first(' WHERE Id = :value AND OwnerId = :ownerId LIMIT 1', recordId);
  }

  /** The running user's record for the month starting on monthStart, or null. */
  public Savings_Month__c selectByMonthStart(Date monthStart) {
    if (monthStart == null) {
      return null;
    }
    return first(
      ' WHERE Month_Start__c = :value AND OwnerId = :ownerId ORDER BY Id ASC LIMIT 1',
      monthStart
    );
  }

  private Savings_Month__c first(String whereClause, Object value) {
    Map<String, Object> binds = new Map<String, Object>{
      'value' => value,
      'ownerId' => UserInfo.getUserId()
    };
    List<Savings_Month__c> records = Database.queryWithBinds(
      selectClause() + whereClause,
      binds,
      AccessLevel.USER_MODE
    );
    return records.isEmpty() ? null : records[0];
  }
}
