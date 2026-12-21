/**
 * Controller tests: delegation works end to end and every failure reaches
 * the LWC as an AuraHandledException with a readable message.
 */
@IsTest
private class AgeTrackerControllerTest {
  @TestSetup
  static void setup() {
    AgeTestDataFactory.createTrackerUser();
  }

  @IsTest
  static void delegatesToTheService() {
    System.runAs(AgeTestDataFactory.getTrackerUser()) {
      Assert.isFalse(AgeTrackerController.getRelationships().isEmpty());
      AgeProfileData saved = AgeTrackerController.saveProfile(
        AgeTestDataFactory.build('Me', Date.newInstance(1997, 8, 9), 'Self')
      );
      Assert.areEqual(1, AgeTrackerController.getProfiles().size());
      AgeTrackerController.deleteProfile(saved.id);
      Assert.areEqual(0, AgeTrackerController.getProfiles().size());
    }
  }

  @IsTest
  static void failuresBecomeReadableAuraExceptions() {
    System.runAs(AgeTestDataFactory.getTrackerUser()) {
      try {
        AgeTrackerController.saveProfile(
          AgeTestDataFactory.build('', Date.today(), 'Self')
        );
        Assert.fail('Blank name should fail');
      } catch (AuraHandledException e) {
        Assert.areEqual('Enter whose birthday this is.', e.getMessage());
      }
      try {
        AgeTrackerController.deleteProfile(null);
        Assert.fail('Missing Id should fail');
      } catch (AuraHandledException e) {
        Assert.areEqual(
          'Person not found or you do not have access to them.',
          e.getMessage()
        );
      }
    }
  }

  @IsTest
  static void dmlErrorsShowOnlyTheRuleMessage() {
    Age_Profile__c invalid = new Age_Profile__c(
      Name = 'Future',
      Birth_Date__c = Date.today().addDays(5),
      Relationship__c = 'Friend'
    );
    try {
      insert invalid;
      Assert.fail('Validation rule should block a future birth date');
    } catch (DmlException e) {
      AuraHandledException aura = AgeTrackerController.toAuraException(e);
      Assert.areEqual(
        'Date of birth cannot be in the future.',
        aura.getMessage()
      );
    }
  }
}
