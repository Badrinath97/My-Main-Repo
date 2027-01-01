/**
 * Tests for the Mystery Tracker, through the controller down to the
 * database. They run as a Standard User with the Mystery_Tracker_User
 * permission set, so access is proven to come from the permission set.
 */
@IsTest
private class MysteryTrackerTest {
  private static final String LAST_NAME = 'MysteryTrackerTestUser';
  private static final String OTHER_NAME = 'MysteryTrackerOtherUser';

  @TestSetup
  static void setup() {
    List<User> users = new List<User>{
      buildUser(LAST_NAME),
      buildUser(OTHER_NAME)
    };
    insert users;
    Id permissionSetId = [
      SELECT Id
      FROM PermissionSet
      WHERE Name = 'Mystery_Tracker_User'
      LIMIT 1
    ]
    .Id;
    List<PermissionSetAssignment> assignments = new List<PermissionSetAssignment>();
    for (User u : users) {
      assignments.add(
        new PermissionSetAssignment(
          AssigneeId = u.Id,
          PermissionSetId = permissionSetId
        )
      );
    }
    insert assignments;
  }

  private static User buildUser(String lastName) {
    String unique = String.valueOf(Math.abs(Crypto.getRandomLong()));
    return new User(
      LastName = lastName,
      Alias = 'mystrk',
      Email = 'mysterytracker' + unique + '@example.com',
      Username = 'mysterytracker' + unique + '@example.com.test',
      ProfileId = [
        SELECT Id
        FROM Profile
        WHERE Name = 'Standard User'
        LIMIT 1
      ]
      .Id,
      TimeZoneSidKey = 'Asia/Kolkata',
      LocaleSidKey = 'en_IN',
      EmailEncodingKey = 'UTF-8',
      LanguageLocaleKey = 'en_US'
    );
  }

  private static User getUser(String lastName) {
    return [SELECT Id FROM User WHERE LastName = :lastName LIMIT 1];
  }

  private static CreatureSightingData build() {
    CreatureSightingData data = new CreatureSightingData();
    data.title = '  Lights over the lake ';
    data.creature = 'Aliens';
    data.seenOn = Date.today().addDays(-3);
    data.place = 'Hyderabad';
    data.evidence = 'Seen by me';
    data.notes = '  ';
    return data;
  }

  private static void assertSaveFails(
    CreatureSightingData data,
    String expected
  ) {
    try {
      MysteryTrackerController.saveSighting(data);
      Assert.fail('Expected: ' + expected);
    } catch (AuraHandledException e) {
      Assert.areEqual(expected, e.getMessage());
    }
  }

  @IsTest
  static void createsEditsAndDeletes() {
    System.runAs(getUser(LAST_NAME)) {
      CreatureSightingData saved = MysteryTrackerController.saveSighting(
        build()
      );
      Assert.areEqual('Lights over the lake', saved.title);
      Assert.isNull(saved.notes, 'Blank notes are not stored');

      saved.creature = 'Ghosts';
      MysteryTrackerController.saveSighting(saved);
      List<CreatureSightingData> mine = MysteryTrackerController.getSightings();
      Assert.areEqual(1, mine.size());
      Assert.areEqual('Ghosts', mine[0].creature);

      MysteryTrackerController.deleteSighting(saved.id);
      Assert.isTrue(MysteryTrackerController.getSightings().isEmpty());
    }
  }

  @IsTest
  static void listsNewestFirst() {
    System.runAs(getUser(LAST_NAME)) {
      CreatureSightingData older = build();
      older.title = 'Older';
      older.seenOn = Date.newInstance(2001, 5, 13);
      MysteryTrackerController.saveSighting(older);
      MysteryTrackerController.saveSighting(build());
      List<CreatureSightingData> mine = MysteryTrackerController.getSightings();
      Assert.areEqual('Lights over the lake', mine[0].title);
      Assert.areEqual('Older', mine[1].title);
    }
  }

  @IsTest
  static void explainsWhatIsMissing() {
    System.runAs(getUser(LAST_NAME)) {
      assertSaveFails(null, 'No sighting was provided.');
      CreatureSightingData data = build();
      data.creature = ' ';
      assertSaveFails(data, 'Choose or type what was seen.');
      data = build();
      data.title = null;
      assertSaveFails(data, 'Give the sighting a title.');
      data = build();
      data.seenOn = null;
      assertSaveFails(data, 'Enter the date it was seen.');
      data = build();
      data.seenOn = Date.today().addDays(1);
      assertSaveFails(data, 'The date seen cannot be in the future.');
      data = build();
      data.place = '';
      assertSaveFails(data, 'Enter where it was seen.');
      data = build();
      data.evidence = 'A hunch';
      assertSaveFails(data, 'Choose what the sighting is based on.');
    }
  }

  @IsTest
  static void sightingsArePrivate() {
    CreatureSightingData saved;
    System.runAs(getUser(LAST_NAME)) {
      saved = MysteryTrackerController.saveSighting(build());
    }
    System.runAs(getUser(OTHER_NAME)) {
      Assert.isTrue(MysteryTrackerController.getSightings().isEmpty());
      assertSaveFails(
        saved,
        'Sighting not found or you do not have access to it.'
      );
      try {
        MysteryTrackerController.deleteSighting(saved.id);
        Assert.fail('Should not delete another user\'s sighting');
      } catch (AuraHandledException e) {
        Assert.areEqual(
          'Sighting not found or you do not have access to it.',
          e.getMessage()
        );
      }
    }
  }

  @IsTest
  static void offersEvidenceOptions() {
    Assert.isTrue(
      MysteryTrackerController.getEvidenceOptions().contains('Seen by me')
    );
  }

  @IsTest
  static void dmlErrorsShowOnlyTheRuleMessage() {
    System.runAs(getUser(LAST_NAME)) {
      CreatureSightingData data = build();
      data.seenOn = Date.today().addDays(5);
      try {
        insert data.toRecord();
        Assert.fail('Validation rule should block a future date');
      } catch (DmlException e) {
        Assert.areEqual(
          'The date seen cannot be in the future.',
          MysteryTrackerController.toAuraException(e).getMessage()
        );
      }
    }
  }
}
