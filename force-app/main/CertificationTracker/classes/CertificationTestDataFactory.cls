/**
 * Test data builders for the Certification Tracker tests. Tests run as a
 * Standard User with the Certification_Tracker_User permission set, so
 * CRUD/FLS and private sharing are proven to come from the permission set.
 */
@IsTest
public class CertificationTestDataFactory {
  public static final String TEST_USER_LAST_NAME = 'CertTrackerTestUser';
  public static final Date EARNED = Date.newInstance(2025, 3, 14);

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
      Alias = 'certtrk',
      Email = 'certtracker' + unique + '@example.com',
      Username = 'certtracker' + unique + '@example.com.test',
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
      WHERE Name = 'Certification_Tracker_User'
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

  /** An unsaved, valid, free certification DTO. */
  public static CertificationData buildFree(String name) {
    CertificationData data = new CertificationData();
    data.name = name;
    data.platform = 'Salesforce';
    data.areaOfExpertise = 'AI & Machine Learning';
    data.role = 'Consultant';
    data.level = 'Associate';
    data.earnedOn = EARNED;
    data.costType = CertificationData.FREE;
    return data;
  }

  /** An unsaved, valid, paid certification DTO. */
  public static CertificationData buildPaid(
    String name,
    Decimal usd,
    Decimal inr
  ) {
    CertificationData data = buildFree(name);
    data.areaOfExpertise = 'Development';
    data.role = 'Developer';
    data.level = 'Professional';
    data.costType = CertificationData.PAID;
    data.costUsd = usd;
    data.costInr = inr;
    return data;
  }

  /** Saves through the service as the running user. */
  public static CertificationData save(CertificationData data) {
    return CertificationService.saveCertification(data);
  }
}
