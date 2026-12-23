/**
 * Controller tests: delegation works end to end and every failure reaches
 * the LWC as an AuraHandledException with a readable message.
 */
@IsTest
private class CycleTrackerControllerTest {
  @TestSetup
  static void setup() {
    CycleTestDataFactory.createTrackerUser();
  }

  @IsTest
  static void delegatesToTheService() {
    System.runAs(CycleTestDataFactory.getTrackerUser()) {
      CycleData saved = CycleTrackerController.saveCycle(
        CycleTestDataFactory.build(
          Date.today().addDays(-6),
          Date.today().addDays(-2)
        )
      );
      Assert.areEqual(1, CycleTrackerController.getCycles().size());
      CycleTrackerController.deleteCycle(saved.id);
      Assert.areEqual(0, CycleTrackerController.getCycles().size());
    }
  }

  @IsTest
  static void failuresBecomeReadableAuraExceptions() {
    System.runAs(CycleTestDataFactory.getTrackerUser()) {
      try {
        CycleTrackerController.saveCycle(
          CycleTestDataFactory.build(Date.today().addDays(10), null)
        );
        Assert.fail('A future start should fail');
      } catch (AuraHandledException e) {
        Assert.areEqual(
          'The start date cannot be in the future.',
          e.getMessage()
        );
      }
      try {
        CycleTrackerController.deleteCycle(null);
        Assert.fail('Missing Id should fail');
      } catch (AuraHandledException e) {
        Assert.areEqual(
          'Period not found or you do not have access to it.',
          e.getMessage()
        );
      }
    }
  }

  @IsTest
  static void dmlErrorsShowOnlyTheRuleMessage() {
    // As the tracker user: End_Date__c access comes from the permission set.
    System.runAs(CycleTestDataFactory.getTrackerUser()) {
      Menstrual_Cycle__c invalid = new Menstrual_Cycle__c(
        Start_Date__c = Date.today().addDays(-3),
        End_Date__c = Date.today().addDays(-5)
      );
      try {
        insert as user invalid;
        Assert.fail('Validation rule should block an end before the start');
      } catch (DmlException e) {
        AuraHandledException aura = CycleTrackerController.toAuraException(e);
        Assert.areEqual(
          'The end date cannot be before the start date.',
          aura.getMessage()
        );
      }
    }
  }
}
