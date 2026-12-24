/**
 * Test data builders for the Work Tracker tests. Tests run as a Standard
 * User with the Work_Tracker_User permission set, so CRUD/FLS and private
 * sharing are proven to come from the permission set.
 */
@IsTest
public class WorkTestDataFactory {
  public static final String TEST_USER_LAST_NAME = 'WorkTrackerTestUser';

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
      Alias = 'wktrk',
      Email = 'worktracker' + unique + '@example.com',
      Username = 'worktracker' + unique + '@example.com.test',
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
      WHERE Name = 'Work_Tracker_User'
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

  /** An unsaved company DTO: 6,00,000 a year, 42,000 a month. */
  public static WorkExperienceData buildExperience(
    Date joiningDate,
    Date relievingDate
  ) {
    WorkExperienceData data = new WorkExperienceData();
    data.company = 'Acme';
    data.designation = 'Developer';
    data.joiningDate = joiningDate;
    data.relievingDate = relievingDate;
    data.annualCtc = 600000;
    data.monthlyTakeHome = 42000;
    return data;
  }

  /** An unsaved revision DTO with a revised CTC. */
  public static WorkRevisionData buildRevision(
    Id experienceId,
    Date effectiveDate
  ) {
    WorkRevisionData data = new WorkRevisionData();
    data.experienceId = experienceId;
    data.effectiveDate = effectiveDate;
    data.annualCtc = 690000;
    return data;
  }
}
