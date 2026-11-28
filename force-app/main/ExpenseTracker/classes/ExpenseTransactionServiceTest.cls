/**
 * Transaction service tests: month view, filters, truncation, saving with
 * config-driven validation and ownership. All run as the tracker user so
 * USER_MODE queries, FLS and private sharing behave as in production.
 */
@IsTest
private class ExpenseTransactionServiceTest {
  // A fixed date in a fixed month so results never depend on today's date.
  private static final Date MONTH_DAY = Date.newInstance(2026, 9, 15);

  @TestSetup
  static void setup() {
    ExpenseTestDataFactory.createTrackerUser();
  }

  /**
   * Mirrors a slice of the original spreadsheet (dividend, eggs, WiFi bill
   * on a card, an SIP) across two dates, plus an entry next month that must
   * be ignored. Proves day grouping/order, per-day totals by kind, and that
   * the month summary separates income, spending, savings and credit.
   */
  @IsTest
  static void getMonthGroupsByDayAndSummarises() {
    System.runAs(ExpenseTestDataFactory.getTrackerUser()) {
      ExpenseAccountData card = ExpenseTestDataFactory.createAccount(
        'Platinum CC',
        'Credit Card',
        0,
        100000
      );
      Date d2 = Date.newInstance(2026, 9, 2);
      Date d7 = Date.newInstance(2026, 9, 7);
      ExpenseTestDataFactory.insertTransaction(
        'Shares Dividend',
        d2,
        550,
        'Income',
        'Dividend',
        null,
        null
      );
      ExpenseTestDataFactory.insertTransaction(
        'Eggs (1 Tray)',
        d2,
        180,
        'Expense',
        'Groceries',
        'Cash',
        null
      );
      ExpenseTestDataFactory.insertTransaction(
        'Airtel WIFI Bill',
        d7,
        1078.82,
        'Expense',
        'Bills',
        'Credit Card',
        card.id
      );
      ExpenseTestDataFactory.insertTransaction(
        'Index fund SIP',
        d7,
        5000,
        'Investment',
        'Mutual Funds',
        'UPI',
        null
      );
      // Outside the month: ignored.
      ExpenseTestDataFactory.insertTransaction(
        'October lunch',
        Date.newInstance(2026, 10, 1),
        140,
        'Expense',
        'Food',
        'Cash',
        null
      );

      ExpenseFilterData filter = ExpenseTestDataFactory.monthFilter(MONTH_DAY);
      filter.sortDirection = 'ASC';
      Test.startTest();
      ExpenseMonthData month = ExpenseTransactionService.getMonth(filter);
      Test.stopTest();

      Assert.areEqual(4, month.totalCount);
      Assert.areEqual(2, month.days.size(), 'Two distinct dates');
      Assert.areEqual(d2, month.days[0].transactionDate);
      Assert.areEqual(550, month.days[0].income);
      Assert.areEqual(180, month.days[0].spent);
      Assert.areEqual(1078.82, month.days[1].spent);
      Assert.areEqual(5000, month.days[1].saved);

      ExpenseSummaryData summary = month.summary;
      Assert.areEqual(550, summary.income);
      Assert.areEqual(1258.82, summary.spent);
      Assert.areEqual(5000, summary.saved);
      Assert.areEqual(550 - 1258.82 - 5000, summary.net);
      Assert.areEqual(1078.82, summary.creditSpent);
      Assert.areEqual('Bills', summary.spendingByCategory[0].key);
      Assert.areEqual(
        'Mutual Funds',
        summary.savingsByCategory[0].key,
        'Investments are summarised separately from spending'
      );
      Assert.isFalse(month.isTruncated);
    }
  }

  /**
   * Every user filter narrows the list while the summary stays the whole
   * month (so tiles do not change when a tile or chip is clicked), and the
   * instance scope - unlike user filters - applies to the summary too.
   * Three small rows are enough to tell each filter apart.
   */
  @IsTest
  static void userFiltersNarrowListButNotSummary() {
    System.runAs(ExpenseTestDataFactory.getTrackerUser()) {
      ExpenseAccountData card = ExpenseTestDataFactory.createAccount(
        'Coral CC',
        'Credit Card',
        0,
        50000
      );
      Expense_Transaction__c petrol = ExpenseTestDataFactory.insertTransaction(
        'Petrol',
        MONTH_DAY,
        321.8,
        'Expense',
        'Fuel',
        'Credit Card',
        card.id
      );
      // The factory helper has no tag parameter, so the tag is set afterwards.
      petrol.Tag__c = 'Bike';
      update petrol;
      ExpenseTestDataFactory.insertTransaction(
        'Lunch',
        MONTH_DAY,
        140,
        'Expense',
        'Food',
        'Cash',
        null
      );
      ExpenseTestDataFactory.insertTransaction(
        'Misc',
        MONTH_DAY,
        10,
        'Expense',
        null,
        null,
        null
      );

      ExpenseFilterData credit = ExpenseTestDataFactory.monthFilter(MONTH_DAY);
      credit.creditOnly = true;
      ExpenseMonthData creditMonth = ExpenseTransactionService.getMonth(credit);
      Assert.areEqual(1, creditMonth.totalCount);
      Assert.areEqual(
        471.8,
        creditMonth.summary.spent,
        'Summary covers the whole month'
      );

      // The Spent tile's list: everything except the credit-paid entry.
      Integer all = ExpenseTransactionService.getMonth(
          ExpenseTestDataFactory.monthFilter(MONTH_DAY)
        )
        .totalCount;
      ExpenseFilterData notCredit = ExpenseTestDataFactory.monthFilter(
        MONTH_DAY
      );
      notCredit.excludeCredit = true;
      ExpenseMonthData notCreditMonth = ExpenseTransactionService.getMonth(
        notCredit
      );
      Assert.areEqual(all - 1, notCreditMonth.totalCount);
      for (ExpenseDayData day : notCreditMonth.days) {
        for (ExpenseTransactionData row : day.transactions) {
          Assert.isFalse(row.isCredit, 'Credit entries are left out');
        }
      }
      Assert.areEqual(
        creditMonth.summary.spentExcludingCredit,
        notCreditMonth.summary.spentExcludingCredit,
        'Tiles ignore the list filter'
      );

      ExpenseFilterData byTag = ExpenseTestDataFactory.monthFilter(MONTH_DAY);
      byTag.tag = 'Bike';
      Assert.areEqual(1, ExpenseTransactionService.getMonth(byTag).totalCount);

      ExpenseFilterData search = ExpenseTestDataFactory.monthFilter(MONTH_DAY);
      search.searchTerm = 'lun';
      Assert.areEqual(1, ExpenseTransactionService.getMonth(search).totalCount);

      ExpenseFilterData byAccount = ExpenseTestDataFactory.monthFilter(
        MONTH_DAY
      );
      byAccount.accountIds = new List<Id>{ card.id };
      Assert.areEqual(
        1,
        ExpenseTransactionService.getMonth(byAccount).totalCount
      );

      // NONE is how the UI asks for "Uncategorised" / "Not specified" rows.
      ExpenseFilterData uncategorised = ExpenseTestDataFactory.monthFilter(
        MONTH_DAY
      );
      uncategorised.categories = new List<String>{ ExpenseFilterData.NONE };
      uncategorised.paymentMethods = new List<String>{ ExpenseFilterData.NONE };
      ExpenseMonthData none = ExpenseTransactionService.getMonth(uncategorised);
      Assert.areEqual(1, none.totalCount);
      Assert.areEqual('Misc', none.days[0].transactions[0].description);

      // excludeCategories backs the Spent tile hiding Home-Salary categories;
      // rows with no category must survive it (NOT IN alone drops nulls).
      ExpenseFilterData notFood = ExpenseTestDataFactory.monthFilter(MONTH_DAY);
      notFood.excludeCategories = new List<String>{ 'Food' };
      ExpenseMonthData withoutFood = ExpenseTransactionService.getMonth(
        notFood
      );
      Boolean keptUncategorised = false;
      for (ExpenseDayData day : withoutFood.days) {
        for (ExpenseTransactionData row : day.transactions) {
          Assert.areNotEqual('Food', row.category, 'Excluded category');
          keptUncategorised |= row.category == null;
        }
      }
      Assert.isTrue(keptUncategorised, 'Blank categories are kept');

      ExpenseFilterData scoped = ExpenseTestDataFactory.monthFilter(MONTH_DAY);
      scoped.scopePaymentMethods = new List<String>{ 'Cash' };
      ExpenseMonthData cashOnly = ExpenseTransactionService.getMonth(scoped);
      Assert.areEqual(1, cashOnly.totalCount);
      Assert.areEqual(
        140,
        cashOnly.summary.spent,
        'Scope applies to the summary too'
      );
    }
  }

  /**
   * More rows than maxRecords: the list is cut, flagged as truncated, the
   * summary is flagged partial, and the newest rows are the ones kept.
   * Inserted in bulk because no validation matters here.
   */
  @IsTest
  static void truncatesAtMaxRecords() {
    System.runAs(ExpenseTestDataFactory.getTrackerUser()) {
      List<Expense_Transaction__c> records = new List<Expense_Transaction__c>();
      for (Integer i = 1; i <= 5; i++) {
        records.add(
          new Expense_Transaction__c(
            Name = 'Item ' + i,
            Transaction_Date__c = Date.newInstance(2026, 9, i),
            Amount__c = 10,
            Transaction_Type__c = 'Expense'
          )
        );
      }
      insert records;

      ExpenseFilterData filter = ExpenseTestDataFactory.monthFilter(MONTH_DAY);
      filter.maxRecords = 3;
      ExpenseMonthData month = ExpenseTransactionService.getMonth(filter);
      Assert.areEqual(3, month.totalCount);
      Assert.isTrue(month.isTruncated);
      Assert.isTrue(month.summary.isPartial);
      Assert.areEqual(
        Date.newInstance(2026, 9, 5),
        month.days[0].transactionDate,
        'Newest first by default'
      );
    }
  }

  /**
   * Full write cycle through the service: whitespace is trimmed, derived
   * values (account name, credit, kind) come back on the saved DTO, an
   * update keeps the record, tags feed suggestions, and delete removes it.
   */
  @IsTest
  static void saveCreatesUpdatesAndDeletes() {
    System.runAs(ExpenseTestDataFactory.getTrackerUser()) {
      ExpenseAccountData card = ExpenseTestDataFactory.createAccount(
        'Platinum CC',
        'Credit Card',
        0,
        100000
      );
      ExpenseTransactionData input = ExpenseTestDataFactory.buildTransaction(
        '  Apple Earpods  ',
        MONTH_DAY,
        2000,
        'Expense'
      );
      input.category = 'Shopping';
      input.paymentMethod = 'Credit Card';
      input.accountId = card.id;
      input.tag = ' Gadgets ';

      ExpenseTransactionData saved = ExpenseTransactionService.saveTransaction(
        input
      );
      Assert.isNotNull(saved.id);
      Assert.areEqual('Apple Earpods', saved.description);
      Assert.areEqual('Gadgets', saved.tag);
      Assert.areEqual('Platinum CC', saved.accountName);
      Assert.isTrue(saved.isCredit);
      Assert.areEqual(ExpenseOptionData.KIND_SPENT, saved.kind);

      saved.amount = 1999;
      Assert.areEqual(
        1999,
        ExpenseTransactionService.saveTransaction(saved).amount
      );
      Assert.areEqual(
        new List<String>{ 'Gadgets' },
        ExpenseTransactionService.getTags(10)
      );

      ExpenseTransactionService.deleteTransaction(saved.id);
      Assert.areEqual(0, [SELECT COUNT() FROM Expense_Transaction__c]);
    }
  }

  /**
   * The recommended way to pay a card bill: a Transfer bank -> card. It is
   * accepted with both accounts and counts as a transfer, not spending.
   */
  @IsTest
  static void transferMovesMoneyBetweenAccounts() {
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
        3000,
        100000
      );
      ExpenseTransactionData payment = ExpenseTestDataFactory.buildTransaction(
        'Card bill',
        MONTH_DAY,
        3000,
        'Transfer'
      );
      payment.category = 'Card Payment';
      payment.paymentMethod = 'Net Banking';
      payment.accountId = bank.id;
      payment.toAccountId = card.id;
      ExpenseTransactionData saved = ExpenseTransactionService.saveTransaction(
        payment
      );
      Assert.areEqual(ExpenseOptionData.KIND_TRANSFER, saved.kind);
      Assert.areEqual('Platinum CC', saved.toAccountName);
    }
  }

  /** A stray "to" account on an Expense is dropped rather than moving money. */
  @IsTest
  static void toAccountIsClearedForTypesThatDoNotUseIt() {
    System.runAs(ExpenseTestDataFactory.getTrackerUser()) {
      ExpenseAccountData bank = ExpenseTestDataFactory.createAccount(
        'Bank',
        'Bank Account',
        0,
        null
      );
      ExpenseTransactionData input = ExpenseTestDataFactory.buildTransaction(
        'Groceries',
        MONTH_DAY,
        215,
        'Expense'
      );
      input.toAccountId = bank.id;
      Assert.isNull(
        ExpenseTransactionService.saveTransaction(input).toAccountId
      );
    }
  }

  /**
   * One case per validation rule, each asserting on a message fragment so
   * the user-facing wording is covered too. The config-driven rules use
   * shipped values: Salary is income-only, Credit Card requires a credit
   * account, Transfer needs a different "to" account.
   */
  @IsTest
  static void validationErrors() {
    System.runAs(ExpenseTestDataFactory.getTrackerUser()) {
      ExpenseAccountData bank = ExpenseTestDataFactory.createAccount(
        'Bank',
        'Bank Account',
        0,
        null
      );

      assertSaveFails(null, 'No transaction was provided.');

      ExpenseTransactionData noDescription = ExpenseTestDataFactory.buildTransaction(
        ' ',
        MONTH_DAY,
        10,
        'Expense'
      );
      assertSaveFails(noDescription, 'Description is required.');

      ExpenseTransactionData longDescription = ExpenseTestDataFactory.buildTransaction(
        'x'.repeat(81),
        MONTH_DAY,
        10,
        'Expense'
      );
      assertSaveFails(longDescription, 'at most 80 characters');

      ExpenseTransactionData noDate = ExpenseTestDataFactory.buildTransaction(
        'Lunch',
        null,
        10,
        'Expense'
      );
      assertSaveFails(noDate, 'Date is required.');

      ExpenseTransactionData zero = ExpenseTestDataFactory.buildTransaction(
        'Lunch',
        MONTH_DAY,
        0,
        'Expense'
      );
      assertSaveFails(zero, 'greater than zero');

      ExpenseTransactionData badType = ExpenseTestDataFactory.buildTransaction(
        'Lunch',
        MONTH_DAY,
        10,
        'Nope'
      );
      assertSaveFails(badType, 'valid transaction type');

      ExpenseTransactionData wrongCategory = ExpenseTestDataFactory.buildTransaction(
        'Lunch',
        MONTH_DAY,
        10,
        'Expense'
      );
      wrongCategory.category = 'Salary';
      assertSaveFails(wrongCategory, 'cannot be used for Expense');

      ExpenseTransactionData unknownCategory = ExpenseTestDataFactory.buildTransaction(
        'Lunch',
        MONTH_DAY,
        10,
        'Expense'
      );
      unknownCategory.category = 'Nope';
      assertSaveFails(unknownCategory, 'is not available');

      ExpenseTransactionData unknownMethod = ExpenseTestDataFactory.buildTransaction(
        'Lunch',
        MONTH_DAY,
        10,
        'Expense'
      );
      unknownMethod.paymentMethod = 'Nope';
      assertSaveFails(unknownMethod, 'is not available');

      ExpenseTransactionData cardWithoutAccount = ExpenseTestDataFactory.buildTransaction(
        'Lunch',
        MONTH_DAY,
        10,
        'Expense'
      );
      cardWithoutAccount.paymentMethod = 'Credit Card';
      assertSaveFails(cardWithoutAccount, 'Choose which account');

      ExpenseTransactionData cardFromBank = ExpenseTestDataFactory.buildTransaction(
        'Lunch',
        MONTH_DAY,
        10,
        'Expense'
      );
      cardFromBank.paymentMethod = 'Credit Card';
      cardFromBank.accountId = bank.id;
      assertSaveFails(cardFromBank, 'cannot be used with Credit Card');

      ExpenseTransactionData transferNoTarget = ExpenseTestDataFactory.buildTransaction(
        'Move',
        MONTH_DAY,
        10,
        'Transfer'
      );
      transferNoTarget.accountId = bank.id;
      assertSaveFails(transferNoTarget, 'moved to');

      ExpenseTransactionData sameAccount = ExpenseTestDataFactory.buildTransaction(
        'Move',
        MONTH_DAY,
        10,
        'Transfer'
      );
      sameAccount.accountId = bank.id;
      sameAccount.toAccountId = bank.id;
      assertSaveFails(sameAccount, 'must be different');
    }
  }

  /**
   * Privacy: a second tracker user's record is invisible in the month view
   * and cannot be deleted by Id. The record is created as that user so it
   * is really owned by them (private sharing), not just by a different Id.
   */
  @IsTest
  static void cannotTouchAnotherUsersTransactions() {
    User other = ExpenseTestDataFactory.createTrackerUser('OtherExpenseUser');
    Expense_Transaction__c theirs;
    System.runAs(other) {
      theirs = ExpenseTestDataFactory.insertTransaction(
        'Private',
        MONTH_DAY,
        99,
        'Expense',
        null,
        null,
        null
      );
    }
    System.runAs(ExpenseTestDataFactory.getTrackerUser()) {
      Assert.areEqual(
        0,
        ExpenseTransactionService.getMonth(
            ExpenseTestDataFactory.monthFilter(MONTH_DAY)
          )
          .totalCount
      );
      try {
        ExpenseTransactionService.deleteTransaction(theirs.Id);
        Assert.fail('Expected an exception');
      } catch (ExpenseTransactionService.ExpenseTransactionException e) {
        Assert.isTrue(e.getMessage().contains('not found'));
      }
      try {
        ExpenseTransactionService.deleteTransaction(null);
        Assert.fail('Expected an exception');
      } catch (ExpenseTransactionService.ExpenseTransactionException e) {
        Assert.areEqual('A record Id is required.', e.getMessage());
      }
    }
  }

  /** Asserts saveTransaction throws with a message containing the fragment. */
  private static void assertSaveFails(
    ExpenseTransactionData input,
    String expectedFragment
  ) {
    try {
      ExpenseTransactionService.saveTransaction(input);
      Assert.fail('Expected a validation error: ' + expectedFragment);
    } catch (ExpenseTransactionService.ExpenseTransactionException e) {
      Assert.isTrue(
        e.getMessage().contains(expectedFragment),
        'Unexpected message: ' + e.getMessage()
      );
    }
  }
}
