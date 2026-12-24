/**
 * Controller tests: delegation works end to end and every failure reaches
 * the LWC as an AuraHandledException with a readable message.
 */
@IsTest
private class WorkTrackerControllerTest {
  private static final Date JOINED = Date.today().addDays(-500);

  @TestSetup
  static void setup() {
    WorkTestDataFactory.createTrackerUser();
  }

  @IsTest
  static void delegatesToTheService() {
    System.runAs(WorkTestDataFactory.getTrackerUser()) {
      WorkExperienceData company = WorkTrackerController.saveExperience(
        WorkTestDataFactory.buildExperience(JOINED, null)
      );
      WorkRevisionData revision = WorkTrackerController.saveRevision(
        WorkTestDataFactory.buildRevision(company.id, JOINED.addDays(365))
      );
      Assert.areEqual(
        1,
        WorkTrackerController.getExperiences()[0].revisions.size()
      );
      WorkTrackerController.deleteRevision(revision.id);
      WorkTrackerController.deleteExperience(company.id);
      Assert.areEqual(0, WorkTrackerController.getExperiences().size());
    }
  }

  @IsTest
  static void failuresBecomeReadableAuraExceptions() {
    System.runAs(WorkTestDataFactory.getTrackerUser()) {
      Integer failures = 0;
      try {
        WorkTrackerController.saveExperience(null);
      } catch (AuraHandledException e) {
        Assert.areEqual('No company was provided.', e.getMessage());
        failures++;
      }
      try {
        WorkTrackerController.saveRevision(null);
      } catch (AuraHandledException e) {
        Assert.areEqual('No appraisal was provided.', e.getMessage());
        failures++;
      }
      try {
        WorkTrackerController.deleteExperience(null);
      } catch (AuraHandledException e) {
        Assert.isTrue(e.getMessage().startsWith('Company not found'));
        failures++;
      }
      try {
        WorkTrackerController.deleteRevision(null);
      } catch (AuraHandledException e) {
        Assert.isTrue(e.getMessage().startsWith('Appraisal not found'));
        failures++;
      }
      Assert.areEqual(4, failures);
    }
  }

  @IsTest
  static void dmlErrorsShowOnlyTheRuleMessage() {
    System.runAs(WorkTestDataFactory.getTrackerUser()) {
      Work_Experience__c invalid = new Work_Experience__c(
        Name = 'Acme',
        Designation__c = 'Developer',
        Joining_Date__c = JOINED,
        Relieving_Date__c = JOINED.addDays(-1)
      );
      try {
        insert as user invalid;
        Assert.fail('Validation rule should block leaving before joining');
      } catch (DmlException e) {
        Assert.areEqual(
          'The relieving date cannot be before the joining date.',
          WorkTrackerController.toAuraException(e).getMessage()
        );
      }
    }
  }
}
