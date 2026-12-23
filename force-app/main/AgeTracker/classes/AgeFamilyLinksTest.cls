/**
 * Family link rules in AgeProfileService: links stay on both sides, children
 * can be linked from the parent, and impossible trees are refused. Runs as
 * the tracker user so sharing and field access apply.
 */
@IsTest
private class AgeFamilyLinksTest {
  @TestSetup
  static void setup() {
    AgeTestDataFactory.createTrackerUser();
  }

  private static AgeProfileData person(
    String name,
    String gender,
    Integer year,
    String relationship
  ) {
    AgeProfileData data = AgeTestDataFactory.build(
      name,
      Date.newInstance(year, 1, 1),
      relationship
    );
    data.gender = gender;
    return data;
  }

  private static Age_Profile__c reload(Id recordId) {
    return [
      SELECT Id, Father__c, Mother__c, Spouse__c, Gender__c
      FROM Age_Profile__c
      WHERE Id = :recordId
    ];
  }

  @IsTest
  static void spouseLinkIsKeptOnBothRecords() {
    System.runAs(AgeTestDataFactory.getTrackerUser()) {
      AgeProfileData me = AgeProfileService.saveProfile(
        person('Me', 'Male', 1997, 'Self')
      );
      AgeProfileData wife = person('Wife', 'Female', 1998, 'Spouse');
      wife.spouseId = me.id;
      wife = AgeProfileService.saveProfile(wife);
      Assert.areEqual(wife.id, reload(me.id).Spouse__c, 'Linked back');

      // Marrying someone else releases the previous spouse.
      AgeProfileData other = AgeProfileService.saveProfile(
        person('Other', 'Female', 1999, 'Friend')
      );
      AgeProfileData meAgain = new AgeProfileData(
        [
          SELECT
            Id,
            Name,
            Birth_Date__c,
            Relationship__c,
            Notes__c,
            Gender__c,
            Father__c,
            Mother__c,
            Spouse__c
          FROM Age_Profile__c
          WHERE Id = :me.id
        ]
      );
      meAgain.spouseId = other.id;
      AgeProfileService.saveProfile(meAgain);
      Assert.isNull(reload(wife.id).Spouse__c, 'Previous spouse released');
      Assert.areEqual(
        me.id,
        reload(other.id).Spouse__c,
        'New spouse linked back'
      );
    }
  }

  @IsTest
  static void childrenCanBeLinkedFromTheParent() {
    System.runAs(AgeTestDataFactory.getTrackerUser()) {
      AgeProfileData me = AgeProfileService.saveProfile(
        person('Me', 'Male', 1997, 'Self')
      );
      AgeProfileData brother = AgeProfileService.saveProfile(
        person('Brother', 'Male', 2000, 'Brother')
      );
      AgeProfileData father = person('Father', 'Male', 1969, 'Father');
      father.childIds = new List<Id>{ me.id, brother.id };
      father = AgeProfileService.saveProfile(father);
      Assert.areEqual(father.id, reload(me.id).Father__c);
      Assert.areEqual(father.id, reload(brother.id).Father__c);

      // Unticking a child removes the link; null childIds leaves links alone.
      father.childIds = new List<Id>{ me.id };
      AgeProfileService.saveProfile(father);
      Assert.isNull(reload(brother.id).Father__c, 'Unticked child unlinked');
      father.childIds = null;
      father.notes = 'Edited';
      AgeProfileService.saveProfile(father);
      Assert.areEqual(father.id, reload(me.id).Father__c, 'Untouched');

      // Changing gender moves the children to the mother link.
      father.gender = 'Female';
      father.childIds = new List<Id>{ me.id };
      AgeProfileService.saveProfile(father);
      Age_Profile__c meNow = reload(me.id);
      Assert.isNull(meNow.Father__c);
      Assert.areEqual(father.id, meNow.Mother__c);
    }
  }

  @IsTest
  static void refusesImpossibleLinks() {
    System.runAs(AgeTestDataFactory.getTrackerUser()) {
      AgeProfileData grandpa = AgeProfileService.saveProfile(
        person('Grandpa', 'Male', 1940, 'Grandfather')
      );
      AgeProfileData dad = person('Dad', 'Male', 1969, 'Father');
      dad.fatherId = grandpa.id;
      dad = AgeProfileService.saveProfile(dad);
      AgeProfileData mum = AgeProfileService.saveProfile(
        person('Mum', 'Female', 1970, 'Mother')
      );

      // Grandpa cannot become Dad's child.
      grandpa.fatherId = dad.id;
      assertRejected(grandpa, 'own ancestor');
      grandpa.fatherId = null;

      AgeProfileData kid = person('Kid', 'Male', 1997, 'Self');
      kid.fatherId = mum.id;
      assertRejected(kid, 'Mum is saved as female, so cannot be the father.');
      kid.fatherId = dad.id;
      kid.motherId = dad.id;
      assertRejected(kid, 'Father and mother must be different people.');
      kid.motherId = mum.id;
      kid.childIds = new List<Id>{ dad.id };
      assertRejected(kid, 'cannot be both a child and a parent or spouse');

      AgeProfileData noGender = person('Someone', null, 1980, 'Other');
      noGender.childIds = new List<Id>{ dad.id };
      assertRejected(noGender, 'Choose Male or Female to link children.');

      // A record cannot be linked to itself.
      dad.spouseId = dad.id;
      assertRejected(dad, 'cannot be linked to themselves');
    }
  }

  @IsTest
  static void cannotLinkAnotherUsersPeople() {
    User other = AgeTestDataFactory.createTrackerUser('AgeTrackerOther');
    AgeProfileData theirs;
    System.runAs(other) {
      theirs = AgeProfileService.saveProfile(
        person('Their Dad', 'Male', 1960, 'Father')
      );
    }
    System.runAs(AgeTestDataFactory.getTrackerUser()) {
      AgeProfileData me = person('Me', 'Male', 1997, 'Self');
      me.fatherId = theirs.id;
      assertRejected(me, 'not found or you do not have access');
    }
  }

  @IsTest
  static void deletingAParentClearsTheLinks() {
    System.runAs(AgeTestDataFactory.getTrackerUser()) {
      AgeProfileData dad = AgeProfileService.saveProfile(
        person('Dad', 'Male', 1969, 'Father')
      );
      AgeProfileData me = person('Me', 'Male', 1997, 'Self');
      me.fatherId = dad.id;
      me = AgeProfileService.saveProfile(me);
      AgeProfileService.deleteProfile(dad.id);
      Assert.isNull(reload(me.id).Father__c, 'Lookup is SetNull');
    }
  }

  private static void assertRejected(AgeProfileData data, String fragment) {
    try {
      AgeProfileService.saveProfile(data);
      Assert.fail('Expected a failure containing: ' + fragment);
    } catch (AgeProfileService.AgeProfileException e) {
      Assert.isTrue(
        e.getMessage().contains(fragment),
        'Unexpected message: ' + e.getMessage()
      );
    }
  }
}
