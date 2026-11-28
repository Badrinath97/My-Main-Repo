/**
 * Tests for the @AuraEnabled facade. Business rules are covered in the
 * service tests; here we only prove that every endpoint is wired to the
 * right service and that errors reach the LWC as readable
 * AuraHandledExceptions.
 */
@IsTest
private class ExpenseTrackerControllerTest {
  /** One tracker user for all tests (created once, reused via getTrackerUser). */
  @TestSetup
  static void setup() {
    ExpenseTestDataFactory.createTrackerUser();
  }

  /**
   * Walks every endpoint once in the order the UI uses them: config, add a
   * card, add a card expense, read the month/accounts/year/tags, then clean
   * up. One amount (321.8) flows through so each read can be cross-checked.
   */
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

      // Transaction first: an account still in use cannot be deleted.
      ExpenseTrackerController.deleteTransaction(saved.id);
      ExpenseTrackerController.deleteAccount(card.id);
      Assert.areEqual(0, ExpenseTrackerController.getMonth(null).totalCount);
      Test.stopTest();
    }
  }

  /**
   * Each write endpoint (and the period validation of the reads) must turn
   * a service exception into an AuraHandledException carrying the
   * service's own message, so the user sees why it failed.
   */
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

  /**
   * A validation rule failure must show the rule's message only, not the
   * raw "Insert failed. FIELD_CUSTOM_VALIDATION_EXCEPTION..." text
   * (see toAuraException's use of getDmlMessage).
   */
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
