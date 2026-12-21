/**
 * Controller tests: delegation works end to end and every failure reaches
 * the LWC as an AuraHandledException with a readable message.
 */
@IsTest
private class SavingsTrackerControllerTest {
  @TestSetup
  static void setup() {
    SavingsTestDataFactory.createTrackerUser();
  }

  @IsTest
  static void delegatesToTheService() {
    System.runAs(SavingsTestDataFactory.getTrackerUser()) {
      SavingsMonthData goal = SavingsTrackerController.saveGoal(
        SavingsTestDataFactory.buildGoal(Date.today(), 8000)
      );
      Assert.areEqual(8000, goal.target);
      SavingsDepositData deposit = SavingsTrackerController.saveDeposit(
        SavingsTestDataFactory.buildDeposit(Date.today(), 2, 1, 0)
      );
      Assert.areEqual(1100, deposit.amount);
      List<SavingsMonthData> months = SavingsTrackerController.getSavings();
      Assert.areEqual(1, months.size());
      Assert.areEqual(1100, months[0].saved);
      SavingsTrackerController.deleteDeposit(deposit.id);
      Assert.areEqual(
        0,
        SavingsTrackerController.getSavings()[0].deposits.size()
      );
    }
  }

  @IsTest
  static void failuresBecomeReadableAuraExceptions() {
    System.runAs(SavingsTestDataFactory.getTrackerUser()) {
      try {
        SavingsTrackerController.saveDeposit(
          SavingsTestDataFactory.buildDeposit(Date.today(), 0, 0, 0)
        );
        Assert.fail('Empty deposit should fail');
      } catch (AuraHandledException e) {
        Assert.areEqual('Add at least one note or some coins.', e.getMessage());
      }
      try {
        SavingsTrackerController.deleteDeposit(null);
        Assert.fail('Missing Id should fail');
      } catch (AuraHandledException e) {
        Assert.areEqual(
          'Deposit not found or you do not have access to it.',
          e.getMessage()
        );
      }
      try {
        SavingsTrackerController.saveGoal(null);
        Assert.fail('Missing goal should fail');
      } catch (AuraHandledException e) {
        Assert.areEqual('No month was provided.', e.getMessage());
      }
    }
  }

  @IsTest
  static void dmlErrorsShowOnlyTheRuleMessage() {
    Savings_Month__c month = new Savings_Month__c(
      Name = 'Bad month',
      Month_Start__c = Date.newInstance(2026, 3, 15)
    );
    try {
      insert month;
      Assert.fail('Validation rule should require the 1st of the month');
    } catch (DmlException e) {
      AuraHandledException aura = SavingsTrackerController.toAuraException(e);
      Assert.areEqual(
        'Month Start must be the 1st day of the month.',
        aura.getMessage()
      );
    }
  }
}
