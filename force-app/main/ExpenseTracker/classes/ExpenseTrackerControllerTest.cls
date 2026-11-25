@IsTest
private class ExpenseTrackerControllerTest {
  @TestSetup
  static void setup() {
    ExpenseTestDataFactory.createTrackerUser();
  }

  @IsTest
  static void endToEndHappyPath() {
    System.runAs(ExpenseTestDataFactory.getTrackerUser()) {
      Test.startTest();
      Assert.isFalse(
        ExpenseTrackerController.getConfig().transactionTypes.isEmpty()
      );

      ExpenseAccountData card = ExpenseTrackerController.saveAccount(
        ExpenseTestDataFactory.buildAccount('Coral CC', 'Credit Card')
      );
      Assert.isNotNull(card.id);

      Date today = Date.today();
      ExpenseTransactionData input = ExpenseTestDataFactory.buildTransaction(
        'Petrol',
        today,
        321.8,
        'Expense'
      );
      input.category = 'Fuel';
      input.paymentMethod = 'Credit Card';
      input.accountId = card.id;
      input.tag = 'Bike';
      ExpenseTransactionData saved = ExpenseTrackerController.saveTransaction(
        input
      );
      Assert.isNotNull(saved.id);

      ExpenseMonthData month = ExpenseTrackerController.getMonth(
        ExpenseTestDataFactory.monthFilter(today)
      );
      Assert.areEqual(1, month.totalCount);
      Assert.areEqual(321.8, month.summary.creditSpent);

      Assert.areEqual(
        321.8,
        ExpenseTrackerController.getAccounts(null, null, false)[0].outstanding
      );
      Assert.areEqual(
        321.8,
        ExpenseTrackerController.getYear(today.year(), null, null).spent
      );
      Assert.areEqual(
        new List<String>{ 'Bike' },
        ExpenseTrackerController.getTags(5)
      );

      ExpenseTrackerController.deleteTransaction(saved.id);
      ExpenseTrackerController.deleteAccount(card.id);
      Assert.areEqual(0, ExpenseTrackerController.getMonth(null).totalCount);
      Test.stopTest();
    }
  }

  @IsTest
  static void serviceErrorsBecomeAuraHandledExceptions() {
    System.runAs(ExpenseTestDataFactory.getTrackerUser()) {
      try {
        ExpenseTrackerController.saveTransaction(null);
        Assert.fail('Expected an AuraHandledException');
      } catch (AuraHandledException e) {
        Assert.areEqual('No transaction was provided.', e.getMessage());
      }
      try {
        ExpenseTrackerController.deleteTransaction(null);
        Assert.fail('Expected an AuraHandledException');
      } catch (AuraHandledException e) {
        Assert.areEqual('A record Id is required.', e.getMessage());
      }
      try {
        ExpenseTrackerController.saveAccount(null);
        Assert.fail('Expected an AuraHandledException');
      } catch (AuraHandledException e) {
        Assert.areEqual('No account was provided.', e.getMessage());
      }
      try {
        ExpenseTrackerController.deleteAccount(null);
        Assert.fail('Expected an AuraHandledException');
      } catch (AuraHandledException e) {
        Assert.areEqual('An account Id is required.', e.getMessage());
      }
      try {
        ExpenseTrackerController.getAccounts(2026, 13, false);
        Assert.fail('Expected an AuraHandledException');
      } catch (AuraHandledException e) {
        Assert.isTrue(e.getMessage().contains('between 1 and 12'));
      }
      ExpenseFilterData badMonth = new ExpenseFilterData();
      badMonth.month = 0;
      try {
        ExpenseTrackerController.getMonth(badMonth);
        Assert.fail('Expected an AuraHandledException');
      } catch (AuraHandledException e) {
        Assert.isTrue(e.getMessage().contains('between 1 and 12'));
      }
    }
  }

  @IsTest
  static void dmlErrorsSurfaceValidationMessage() {
    System.runAs(ExpenseTestDataFactory.getTrackerUser()) {
      ExpenseAccountData input = ExpenseTestDataFactory.buildAccount(
        'Bad Card',
        'Credit Card'
      );
      input.creditLimit = -5;
      try {
        ExpenseTrackerController.saveAccount(input);
        Assert.fail('Expected validation rule to fire');
      } catch (AuraHandledException e) {
        Assert.areEqual('Credit limit cannot be negative.', e.getMessage());
      }
    }
  }
}
