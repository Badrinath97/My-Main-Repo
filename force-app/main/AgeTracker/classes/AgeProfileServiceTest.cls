/**
 * Age Tracker service tests, run as the tracker user so sharing/CRUD apply.
 */
@IsTest
private class AgeProfileServiceTest {
  private static final Date BIRTH = Date.newInstance(1990, 5, 17);

  @TestSetup
  static void setup() {
    AgeTestDataFactory.createTrackerUser();
  }

  @IsTest
  static void createReadUpdateDelete() {
    System.runAs(AgeTestDataFactory.getTrackerUser()) {
      AgeProfileData saved = AgeTestDataFactory.create(
        '  Amma  ',
        BIRTH,
        'Mother'
      );
      Assert.isNotNull(saved.id, 'Saved person should have an Id');
      Assert.areEqual('Amma', saved.name, 'Name should be trimmed');
      Assert.areEqual(BIRTH, saved.birthDate);
      Assert.areEqual('Mother', saved.relationship);
      Assert.isNull(saved.notes, 'Blank notes should stay empty');

      saved.notes = 'Loves jasmine';
      saved.relationship = 'Grandmother';
      AgeProfileData updated = AgeProfileService.saveProfile(saved);
      Assert.areEqual(saved.id, updated.id, 'Update keeps the same record');
      Assert.areEqual('Grandmother', updated.relationship);
      Assert.areEqual('Loves jasmine', updated.notes);

      AgeTestDataFactory.create('Aarav', Date.newInstance(2020, 1, 1), 'Son');
      List<AgeProfileData> people = AgeProfileService.getProfiles();
      Assert.areEqual(2, people.size());
      Assert.areEqual('Aarav', people[0].name, 'Ordered by name');

      AgeProfileService.deleteProfile(saved.id);
      Assert.areEqual(1, AgeProfileService.getProfiles().size());
    }
  }

  @IsTest
  static void bornTodayIsAllowed() {
    System.runAs(AgeTestDataFactory.getTrackerUser()) {
      AgeProfileData baby = AgeTestDataFactory.create(
        'Baby',
        Date.today(),
        'Daughter'
      );
      Assert.isNotNull(baby.id, 'A birth date of today is valid');
    }
  }

  @IsTest
  static void birthDateCanBeAddedLater() {
    System.runAs(AgeTestDataFactory.getTrackerUser()) {
      AgeProfileData uncle = AgeTestDataFactory.create('Babai', null, 'Uncle');
      Assert.isNotNull(
        uncle.id,
        'A person can be saved without a date of birth'
      );
      Assert.isNull(uncle.birthDate);

      uncle.birthDate = Date.newInstance(1968, 1, 1);
      AgeProfileData updated = AgeProfileService.saveProfile(uncle);
      Assert.areEqual(Date.newInstance(1968, 1, 1), updated.birthDate);
    }
  }

  @IsTest
  static void recordsWhenSomeoneHasPassedAway() {
    System.runAs(AgeTestDataFactory.getTrackerUser()) {
      AgeProfileData thatha = AgeTestDataFactory.build(
        'Thatha',
        Date.newInstance(1930, 5, 1),
        'Grandfather'
      );
      thatha.deceased = true;
      thatha.deathDate = Date.newInstance(2010, 3, 4);
      AgeProfileData saved = AgeProfileService.saveProfile(thatha);
      Assert.isTrue(saved.deceased);
      Assert.areEqual(Date.newInstance(2010, 3, 4), saved.deathDate);

      // Date of death unknown.
      saved.deathDate = null;
      saved = AgeProfileService.saveProfile(saved);
      Assert.isTrue(saved.deceased);
      Assert.isNull(saved.deathDate);

      // Unticking clears any date of death.
      saved.deceased = false;
      saved.deathDate = Date.newInstance(2010, 3, 4);
      saved = AgeProfileService.saveProfile(saved);
      Assert.isFalse(saved.deceased);
      Assert.isNull(saved.deathDate);
    }
  }

  @IsTest
  static void rejectsImpossibleDatesOfDeath() {
    System.runAs(AgeTestDataFactory.getTrackerUser()) {
      AgeProfileData p = AgeTestDataFactory.build(
        'Thatha',
        Date.newInstance(1930, 5, 1),
        'Grandfather'
      );
      p.deceased = true;
      p.deathDate = Date.today().addDays(1);
      assertRejected(p, 'Date of death cannot be in the future.');
      p.deathDate = Date.newInstance(1929, 1, 1);
      assertRejected(p, 'Date of death cannot be before the date of birth.');
      Assert.areEqual(0, AgeProfileService.getProfiles().size());
    }
  }

  @IsTest
  static void rejectsInvalidInput() {
    System.runAs(AgeTestDataFactory.getTrackerUser()) {
      assertRejected(null, 'No person was provided.');
      assertRejected(
        AgeTestDataFactory.build(' ', BIRTH, 'Friend'),
        'Enter whose birthday this is.'
      );
      assertRejected(
        AgeTestDataFactory.build('Ravi', Date.today().addDays(1), 'Friend'),
        'Date of birth cannot be in the future.'
      );
      assertRejected(
        AgeTestDataFactory.build('Ravi', BIRTH, 'Neighbour of a friend'),
        'Choose how this person is related to you.'
      );
      Assert.areEqual(0, AgeProfileService.getProfiles().size());
    }
  }

  @IsTest
  static void cannotSeeOrChangeAnotherUsersPeople() {
    User other = AgeTestDataFactory.createTrackerUser('AgeTrackerOther');
    AgeProfileData theirs;
    System.runAs(other) {
      theirs = AgeTestDataFactory.create('Their Dad', BIRTH, 'Father');
    }
    System.runAs(AgeTestDataFactory.getTrackerUser()) {
      Assert.areEqual(
        0,
        AgeProfileService.getProfiles().size(),
        'Private sharing keeps people to their owner'
      );
      theirs.name = 'Hijacked';
      assertRejected(
        theirs,
        'Person not found or you do not have access to them.'
      );
      try {
        AgeProfileService.deleteProfile(theirs.id);
        Assert.fail('Deleting another user\'s person should fail');
      } catch (AgeProfileService.AgeProfileException e) {
        Assert.areEqual(
          'Person not found or you do not have access to them.',
          e.getMessage()
        );
      }
    }
  }

  @IsTest
  static void relationshipsComeFromThePicklist() {
    System.runAs(AgeTestDataFactory.getTrackerUser()) {
      List<AgeProfileService.RelationshipOption> options = AgeProfileService.getRelationships();
      Assert.isFalse(options.isEmpty());
      Assert.areEqual('Self', options[0].value, 'Picklist order is kept');
    }
  }

  private static void assertRejected(AgeProfileData data, String message) {
    try {
      AgeProfileService.saveProfile(data);
      Assert.fail('Expected: ' + message);
    } catch (AgeProfileService.AgeProfileException e) {
      Assert.areEqual(message, e.getMessage());
    }
  }
}
