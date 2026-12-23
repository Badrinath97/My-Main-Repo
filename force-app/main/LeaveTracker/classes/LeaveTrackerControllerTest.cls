/**
 * Controller tests: delegation works end to end and every failure reaches
 * the LWC as an AuraHandledException with a readable message.
 */
@IsTest
private class LeaveTrackerControllerTest {
  @TestSetup
  static void setup() {
    LeaveTestDataFactory.createTrackerUser();
  }

  @IsTest
  static void delegatesToTheService() {
    System.runAs(LeaveTestDataFactory.getTrackerUser()) {
      LeaveData saved = LeaveTrackerController.saveLeave(
        LeaveTestDataFactory.build(
          'Privilege',
          Date.newInstance(2026, 10, 5),
          Date.newInstance(2026, 10, 9),
          5
        )
      );
      Assert.areEqual(1, LeaveTrackerController.getLeaves().size());
      LeaveTrackerController.deleteLeave(saved.id);
      Assert.areEqual(0, LeaveTrackerController.getLeaves().size());
    }
  }

  @IsTest
  static void failuresBecomeReadableAuraExceptions() {
    System.runAs(LeaveTestDataFactory.getTrackerUser()) {
      try {
        LeaveTrackerController.saveLeave(
          LeaveTestDataFactory.build(
            'Sick',
            Date.newInstance(2026, 10, 5),
            Date.newInstance(2026, 10, 5),
            1
          )
        );
        Assert.fail('Sick leave is not part of the half-yearly policy');
      } catch (AuraHandledException e) {
        Assert.isTrue(e.getMessage().startsWith('Choose a leave type'));
      }
      try {
        LeaveTrackerController.deleteLeave(null);
        Assert.fail('Missing Id should fail');
      } catch (AuraHandledException e) {
        Assert.areEqual(
          'Leave not found or you do not have access to it.',
          e.getMessage()
        );
      }
    }
  }

  @IsTest
  static void dmlErrorsShowOnlyTheRuleMessage() {
    Leave__c invalid = new Leave__c(
      Leave_Type__c = 'General',
      Start_Date__c = Date.newInstance(2026, 6, 1),
      End_Date__c = Date.newInstance(2026, 6, 1),
      Days__c = 1.3
    );
    try {
      insert invalid;
      Assert.fail('Validation rule should block a part day');
    } catch (DmlException e) {
      AuraHandledException aura = LeaveTrackerController.toAuraException(e);
      Assert.areEqual(
        'Days must be whole or half days, and no more than the days between From and To.',
        aura.getMessage()
      );
    }
  }
}
