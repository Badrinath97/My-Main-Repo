/**
 * Test data builders for the Cycle Tracker tests. Tests run as a Standard
 * User with the Cycle_Tracker_User permission set, so CRUD/FLS and private
 * sharing are proven to come from the permission set.
 */
@IsTest
public class CycleTestDataFactory {
  public static final String TEST_USER_LAST_NAME = 'CycleTrackerTestUser';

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
      Alias = 'cytrk',
      Email = 'cycletracker' + unique + '@example.com',
      Username = 'cycletracker' + unique + '@example.com.test',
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
      WHERE Name = 'Cycle_Tracker_User'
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

  /** An unsaved period DTO. */
  public static CycleData build(Date startDate, Date endDate) {
    CycleData data = new CycleData();
    data.startDate = startDate;
    data.endDate = endDate;
    return data;
  }

  /** Saves a period through the service as the running user. */
  public static CycleData create(Date startDate, Date endDate) {
    return CycleService.saveCycle(build(startDate, endDate));
  }
}
