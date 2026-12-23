/**
 * Test data builders for the Leave Tracker tests. Tests run as a Standard
 * User with the Leave_Tracker_User permission set, so CRUD/FLS and private
 * sharing are proven to come from the permission set.
 */
@IsTest
public class LeaveTestDataFactory {
  public static final String TEST_USER_LAST_NAME = 'LeaveTrackerTestUser';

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
      Alias = 'lvtrk',
      Email = 'leavetracker' + unique + '@example.com',
      Username = 'leavetracker' + unique + '@example.com.test',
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
      WHERE Name = 'Leave_Tracker_User'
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

  /** An unsaved leave DTO. */
  public static LeaveData build(
    String leaveType,
    Date startDate,
    Date endDate,
    Decimal days
  ) {
    LeaveData data = new LeaveData();
    data.leaveType = leaveType;
    data.startDate = startDate;
    data.endDate = endDate;
    data.days = days;
    return data;
  }

  /** Saves a leave through the service as the running user. */
  public static LeaveData create(
    String leaveType,
    Date startDate,
    Date endDate,
    Decimal days
  ) {
    return LeaveService.saveLeave(build(leaveType, startDate, endDate, days));
  }
}
