/**
 * Test data builders for the Game Tracker tests. Tests run as a Standard
 * User with the Game_Tracker_User permission set, so CRUD/FLS and private
 * sharing are proven to come from the permission set.
 */
@IsTest
public class GameTestDataFactory {
  public static final String TEST_USER_LAST_NAME = 'GameTrackerTestUser';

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
      Alias = 'gametrk',
      Email = 'gametracker' + unique + '@example.com',
      Username = 'gametracker' + unique + '@example.com.test',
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
      WHERE Name = 'Game_Tracker_User'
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

  /** An unsaved, valid game claimed for free, without prices. */
  public static GameData build(String name) {
    GameData data = new GameData();
    data.name = name;
    data.platform = 'Epic Games';
    data.releaseYear = 2015;
    data.claimedFree = true;
    return data;
  }
}
