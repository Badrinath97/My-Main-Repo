/**
 * Test data builders for the Age Tracker tests. Tests run as a Standard
 * User with the Age_Tracker_User permission set, so CRUD/FLS and private
 * sharing are proven to come from the permission set.
 */
@IsTest
public class AgeTestDataFactory {
  public static final String TEST_USER_LAST_NAME = 'AgeTrackerTestUser';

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
      Alias = 'agetrk',
      Email = 'agetracker' + unique + '@example.com',
      Username = 'agetracker' + unique + '@example.com.test',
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
      WHERE Name = 'Age_Tracker_User'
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

  /** An unsaved person DTO. */
  public static AgeProfileData build(
    String name,
    Date birthDate,
    String relationship
  ) {
    AgeProfileData data = new AgeProfileData();
    data.name = name;
    data.birthDate = birthDate;
    data.relationship = relationship;
    return data;
  }

  /** Saves a person through the service as the running user. */
  public static AgeProfileData create(
    String name,
    Date birthDate,
    String relationship
  ) {
    return AgeProfileService.saveProfile(build(name, birthDate, relationship));
  }
}
