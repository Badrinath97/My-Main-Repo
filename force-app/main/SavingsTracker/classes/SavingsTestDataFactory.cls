/**
 * Test data builders for the Savings Tracker tests. Tests run as a Standard
 * User with the Savings_Tracker_User permission set, so CRUD/FLS and private
 * sharing are proven to come from the permission set.
 */
@IsTest
public class SavingsTestDataFactory {
  public static final String TEST_USER_LAST_NAME = 'SavingsTrackerTestUser';

  public static User createTrackerUser() {
    return createTrackerUser(TEST_USER_LAST_NAME);
  }

  public static User createTrackerUser(String lastName) {
    Profile standardProfile = [
      SELECT Id
      FROM Profile
      WHERE Name = 'Standard User'
      LIMIT 1
    ];
    String unique = String.valueOf(Math.abs(Crypto.getRandomLong()));
    User u = new User(
      LastName = lastName,
      Alias = 'savtrk',
      Email = 'savingstracker' + unique + '@example.com',
      Username = 'savingstracker' + unique + '@example.com.test',
      ProfileId = standardProfile.Id,
      TimeZoneSidKey = 'Asia/Kolkata',
      LocaleSidKey = 'en_IN',
      EmailEncodingKey = 'UTF-8',
      LanguageLocaleKey = 'en_US'
    );
    insert u;
    PermissionSet ps = [
      SELECT Id
      FROM PermissionSet
      WHERE Name = 'Savings_Tracker_User'
      LIMIT 1
    ];
    insert new PermissionSetAssignment(
      AssigneeId = u.Id,
      PermissionSetId = ps.Id
    );
    return u;
  }

  public static User getTrackerUser() {
    return [SELECT Id FROM User WHERE LastName = :TEST_USER_LAST_NAME LIMIT 1];
  }

  /** An unsaved deposit: some ₹500 and ₹100 notes plus coins. */
  public static SavingsDepositData buildDeposit(
    Date savedOn,
    Integer notes500,
    Integer notes100,
    Integer coins
  ) {
    SavingsDepositData data = new SavingsDepositData();
    data.savedOn = savedOn;
    data.notes500 = notes500;
    data.notes100 = notes100;
    data.coins = coins;
    return data;
  }

  /** An unsaved withdrawal for a hospital visit, with the notes taken out. */
  public static SavingsDepositData buildWithdrawal(
    Date takenOn,
    Integer notes500,
    Integer notes100,
    Integer coins
  ) {
    SavingsDepositData data = buildDeposit(takenOn, notes500, notes100, coins);
    data.isWithdrawal = true;
    data.category = 'Medical';
    data.remarks = 'Hospital visit';
    return data;
  }

  /** An unsaved goal for the month containing the given day. */
  public static SavingsMonthData buildGoal(Date anyDayInMonth, Decimal target) {
    SavingsMonthData data = new SavingsMonthData();
    data.monthStart = anyDayInMonth;
    data.target = target;
    return data;
  }
}
