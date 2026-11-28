/**
 * Account service tests, run as the tracker user so sharing/CRUD apply.
 */
@IsTest
private class ExpenseAccountServiceTest {
  // A fixed date (not today) so "this month" vs "last month" never depends
  // on when the tests run.
  private static final Date MONTH_DAY = Date.newInstance(2026, 9, 15);

  @TestSetup
  static void setup() {
    ExpenseTestDataFactory.createTrackerUser();
  }

  /**
   * One scenario covering every balance rule: a bank account (opening +
   * in - out), a credit card (opening owed + spend - payments, utilisation
   * against the limit, last month's spend counting towards outstanding but
   * not "this month"), and a broker account receiving an SIP via To account.
   * The expected values are written as sums so the rule is readable.
   */
  @IsTest
  static void balancesAndCreditUtilisation() {
    System.runAs(ExpenseTestDataFactory.getTrackerUser()) {
      ExpenseAccountData bank = ExpenseTestDataFactory.createAccount(
        'Salary Account',
        'Bank Account',
        10000,
        null
      );
      ExpenseAccountData card = ExpenseTestDataFactory.createAccount(
        'Platinum CC',
        'Credit Card',
        1000,
        20000
      );
      ExpenseAccountData broker = ExpenseTestDataFactory.createAccount(
        'Zerodha',
        'Investment',
        0,
        null
      );

      // Card spend this month and last month.
      ExpenseTestDataFactory.insertTransaction(
        'WIFI',
        MONTH_DAY,
        3000,
        'Expense',
        'Bills',
        'Credit Card',
        card.id
      );
      ExpenseTestDataFactory.insertTransaction(
        'Old purchase',
        MONTH_DAY.addMonths(-1),
        1000,
        'Expense',
        'Shopping',
        'Credit Card',
        card.id
      );
      // Salary in, card bill paid from bank, SIP to broker.
      // Transfer/Investment rows are inserted directly because they need
      // To_Account__c, which the factory helper does not take.
      ExpenseTestDataFactory.insertTransaction(
        'Salary',
        MONTH_DAY,
        50000,
        'Income',
        'Salary',
        'Bank Transfer',
        bank.id
      );
      insert new List<Expense_Transaction__c>{
        new Expense_Transaction__c(
          Name = 'Card bill',
          Transaction_Date__c = MONTH_DAY,
          Amount__c = 2000,
          Transaction_Type__c = 'Transfer',
          Account__c = bank.id,
          To_Account__c = card.id
        ),
        new Expense_Transaction__c(
          Name = 'SIP',
          Transaction_Date__c = MONTH_DAY,
          Amount__c = 5000,
          Transaction_Type__c = 'Investment',
          Account__c = bank.id,
          To_Account__c = broker.id
        )
      };

      Test.startTest();
      Map<String, ExpenseAccountData> byName = new Map<String, ExpenseAccountData>();
      for (
        ExpenseAccountData account : ExpenseAccountService.getAccounts(
          MONTH_DAY.year(),
          MONTH_DAY.month(),
          false
        )
      ) {
        byName.put(account.name, account);
      }
      Test.stopTest();

      ExpenseAccountData bankResult = byName.get('Salary Account');
      Assert.areEqual(10000 + 50000 - 2000 - 5000, bankResult.balance);
      Assert.areEqual(50000, bankResult.monthInflow);
      Assert.areEqual(7000, bankResult.monthOutflow);
      Assert.isFalse(bankResult.isCredit);

      // Credit: balance is the negative of what is owed; available = limit - owed.
      ExpenseAccountData cardResult = byName.get('Platinum CC');
      Assert.isTrue(cardResult.isCredit);
      Assert.areEqual(1000 + 3000 + 1000 - 2000, cardResult.outstanding);
      Assert.areEqual(-3000, cardResult.balance);
      Assert.areEqual(17000, cardResult.availableCredit);
      Assert.areEqual(15.0, cardResult.utilisationPercent);
      Assert.areEqual(3000, cardResult.monthOutflow);
      Assert.areEqual(2000, cardResult.monthInflow);

      ExpenseAccountData brokerResult = byName.get('Zerodha');
      Assert.isTrue(brokerResult.isSavings);
      Assert.areEqual(5000, brokerResult.balance);
    }
  }

  /** The early return for users without accounts (no aggregate queries run). */
  @IsTest
  static void noAccountsReturnsEmptyList() {
    System.runAs(ExpenseTestDataFactory.getTrackerUser()) {
      Assert.isTrue(
        ExpenseAccountService.getAccounts(null, null, true).isEmpty()
      );
    }
  }

  /**
   * Inactive accounts are hidden from pickers but still listed on request,
   * so retired cards keep their history visible.
   */
  @IsTest
  static void inactiveAccountsOnlyWhenAsked() {
    System.runAs(ExpenseTestDataFactory.getTrackerUser()) {
      ExpenseAccountData old = ExpenseTestDataFactory.buildAccount(
        'Old Wallet',
        'Wallet'
      );
      old.isActive = false;
      ExpenseAccountService.saveAccount(old);

      Assert.areEqual(
        0,
        ExpenseAccountService.getAccounts(null, null, false).size()
      );
      Assert.areEqual(
        1,
        ExpenseAccountService.getAccounts(null, null, true).size()
      );
    }
  }

  /** A limit sent for a non-credit type is dropped; updates keep working. */
  @IsTest
  static void saveClearsCreditLimitForNonCreditAccounts() {
    System.runAs(ExpenseTestDataFactory.getTrackerUser()) {
      ExpenseAccountData saved = ExpenseTestDataFactory.createAccount(
        'Bank',
        'Bank Account',
        0,
        5000
      );
      Assert.isNull(saved.creditLimit);
      Assert.isTrue(saved.isActive);

      saved.name = 'Renamed';
      Assert.areEqual('Renamed', ExpenseAccountService.saveAccount(saved).name);
    }
  }

  /** Service-level checks that run before any DML. */
  @IsTest
  static void saveValidation() {
    System.runAs(ExpenseTestDataFactory.getTrackerUser()) {
      assertSaveFails(null, 'No account was provided.');
      assertSaveFails(
        ExpenseTestDataFactory.buildAccount(' ', 'Cash'),
        'Account name is required.'
      );
      assertSaveFails(
        ExpenseTestDataFactory.buildAccount('Wallet', 'Nope'),
        'valid account type'
      );
    }
  }

  /**
   * An account with transactions cannot be deleted (history would lose its
   * account) and the message suggests marking it inactive; an unused one
   * can be. The final count proves only the unused one went.
   */
  @IsTest
  static void deleteOnlyWhenUnused() {
    System.runAs(ExpenseTestDataFactory.getTrackerUser()) {
      ExpenseAccountData used = ExpenseTestDataFactory.createAccount(
        'Used',
        'Cash',
        0,
        null
      );
      ExpenseAccountData unused = ExpenseTestDataFactory.createAccount(
        'Unused',
        'Cash',
        0,
        null
      );
      ExpenseTestDataFactory.insertTransaction(
        'Tea',
        MONTH_DAY,
        20,
        'Expense',
        'Food',
        'Cash',
        used.id
      );

      try {
        ExpenseAccountService.deleteAccount(used.id);
        Assert.fail('Expected an exception');
      } catch (ExpenseAccountService.ExpenseAccountException e) {
        Assert.isTrue(e.getMessage().contains('Mark it inactive'));
      }

      ExpenseAccountService.deleteAccount(unused.id);
      Assert.areEqual(1, [SELECT COUNT() FROM Expense_Account__c]);
    }
  }

  /**
   * Ownership guards. A User Id stands in for "an Id that is not one of my
   * accounts": it is a valid Id the selector can never return.
   */
  @IsTest
  static void requireAccountChecks() {
    System.runAs(ExpenseTestDataFactory.getTrackerUser()) {
      try {
        ExpenseAccountService.requireAccount(null);
        Assert.fail('Expected an exception');
      } catch (ExpenseAccountService.ExpenseAccountException e) {
        Assert.areEqual('An account Id is required.', e.getMessage());
      }
      try {
        ExpenseAccountService.requireAccounts(
          new Set<Id>{ UserInfo.getUserId() }
        );
        Assert.fail('Expected an exception');
      } catch (ExpenseAccountService.ExpenseAccountException e) {
        Assert.isTrue(e.getMessage().contains('not found'));
      }
    }
  }

  /**
   * Due dates: today counts as "next", a day that has passed rolls to next
   * month, and a due day beyond the month's length (30 in February) clamps
   * to the last day instead of overflowing into March. Pure date logic,
   * so no user or records are needed.
   */
  @IsTest
  static void nextDueDateRollsOverAndClamps() {
    Date today = Date.newInstance(2026, 1, 31);
    Assert.areEqual(
      Date.newInstance(2026, 1, 31),
      ExpenseAccountData.nextDueDate(31, today)
    );
    Assert.areEqual(
      Date.newInstance(2026, 2, 28),
      ExpenseAccountData.nextDueDate(30, today),
      'Clamped to the last day of February'
    );
    Assert.areEqual(
      Date.newInstance(2026, 2, 5),
      ExpenseAccountData.nextDueDate(5, today)
    );
    Assert.isNull(ExpenseAccountData.nextDueDate(null, today));
  }

  /** Asserts saveAccount throws with a message containing the fragment. */
  private static void assertSaveFails(
    ExpenseAccountData input,
    String expectedFragment
  ) {
    try {
      ExpenseAccountService.saveAccount(input);
      Assert.fail('Expected a validation error: ' + expectedFragment);
    } catch (ExpenseAccountService.ExpenseAccountException e) {
      Assert.isTrue(
        e.getMessage().contains(expectedFragment),
        'Unexpected message: ' + e.getMessage()
      );
    }
  }
}
