@IsTest
private class ExpenseSummaryServiceTest {
  @TestSetup
  static void setup() {
    ExpenseTestDataFactory.createTrackerUser();
  }

  /** In-memory summary: no records needed. */
  @IsTest
  static void summarizeBuildsSortedBreakdowns() {
    ExpenseConfigData config = ExpenseConfigService.getConfig();
    // Give Food a budget for this test only.
    ExpenseOptionData foodOption = config.findCategory('Food');
    foodOption.monthlyBudget = 100;

    List<ExpenseTransactionData> txns = new List<ExpenseTransactionData>{
      txn('Lunch', 120, 'Expense', 'Food', 'Cash', 'Bujji', config),
      txn('Snacks', 30, 'Expense', 'Food', 'UPI', 'Bujji', config),
      txn('Movie', 300, 'Expense', 'Entertainment', 'UPI', null, config),
      txn('Misc', 50, 'Expense', null, null, null, config),
      txn('Dividend', 550, 'Income', 'Dividend', null, null, config),
      txn('Stocks', 1000, 'Investment', 'Stocks', 'UPI', null, config),
      txn('Move', 700, 'Transfer', 'Self Transfer', null, null, config)
    };

    Date startDate = Date.newInstance(2026, 9, 1);
    Date endDate = Date.newInstance(2026, 9, 30);
    ExpenseSummaryData summary = ExpenseSummaryService.summarize(
      txns,
      config,
      startDate,
      endDate,
      true
    );

    Assert.areEqual(7, summary.transactionCount);
    Assert.areEqual(550, summary.income);
    Assert.areEqual(500, summary.spent);
    Assert.areEqual(1000, summary.saved);
    Assert.areEqual(700, summary.transferred);
    Assert.areEqual(550 - 500 - 1000, summary.net);

    ExpenseSummaryData.Bucket top = summary.spendingByCategory[0];
    Assert.areEqual('Entertainment', top.key, 'Sorted by amount');
    Assert.areEqual(60.0, top.percent);

    ExpenseSummaryData.Bucket food = findBucket(
      summary.spendingByCategory,
      'Food'
    );
    Assert.areEqual(150, food.amount);
    Assert.areEqual(2, food.count);
    Assert.areEqual(100, food.budget);
    Assert.areEqual(150.0, food.budgetPercent);
    Assert.isTrue(food.isOverBudget);
    Assert.isNotNull(summary.totalBudget);

    ExpenseSummaryData.Bucket none = findBucket(
      summary.spendingByCategory,
      ExpenseFilterData.NONE
    );
    Assert.areEqual(ExpenseSummaryService.LABEL_UNCATEGORISED, none.label);

    Assert.areEqual(
      'UPI',
      summary.outflowByPaymentMethod[0].key,
      'Outflows include savings'
    );
    Assert.areEqual(
      ExpenseSummaryService.LABEL_NO_METHOD,
      findBucket(summary.outflowByPaymentMethod, ExpenseFilterData.NONE).label
    );
    Assert.areEqual(1, summary.outflowByAccount.size());
    Assert.areEqual(
      ExpenseSummaryService.LABEL_NO_ACCOUNT,
      summary.outflowByAccount[0].label
    );
    Assert.areEqual(1, summary.spendingByTag.size());
    Assert.areEqual(150, summary.spendingByTag[0].amount);
    Assert.areEqual(1, summary.savingsByCategory.size());
    Assert.areEqual(1, summary.incomeByCategory.size());
  }

  /** Shipped category with Summary Tile = Home-Salary. */
  private static final String HOME = 'Home';

  @IsTest
  static void summarizeKeepsTileCategoriesOutOfSpending() {
    ExpenseConfigData config = ExpenseConfigService.getConfig();
    String tileName = config.summaryTileOf(HOME);
    Assert.isNotNull(tileName, 'Home ships with its own summary tile');

    List<ExpenseTransactionData> txns = new List<ExpenseTransactionData>{
      txn('Salary', 100000, 'Income', 'Salary', null, null, config),
      txn('Lunch', 500, 'Expense', 'Food', 'Cash', 'Home', config),
      txn('For home', 40000, 'Expense', HOME, 'Cash', 'Home', config),
      txn('For home', 5000, 'Expense', HOME, 'Credit Card', null, config),
      txn('Stocks', 2000, 'Investment', 'Stocks', 'UPI', null, config)
    };

    ExpenseSummaryData summary = ExpenseSummaryService.summarize(
      txns,
      config,
      Date.newInstance(2026, 9, 1),
      Date.newInstance(2026, 9, 30),
      true
    );

    Assert.areEqual(500, summary.spent, 'Home is not spending');
    Assert.areEqual(2000, summary.saved);
    Assert.areEqual(45000, summary.separate);
    Assert.areEqual(100000 - 500 - 2000 - 45000, summary.net);
    Assert.areEqual(5000, summary.creditSpent, 'Still paid by credit');

    ExpenseSummaryData.Bucket tile = findBucket(
      summary.separateTiles,
      tileName
    );
    Assert.areEqual(45000, tile.amount);
    Assert.areEqual(2, tile.count);
    Assert.areEqual(100.0, tile.percent);

    for (ExpenseSummaryData.Bucket bucket : summary.spendingByCategory) {
      Assert.areNotEqual(HOME, bucket.key, 'Not in spending by category');
    }
    Assert.areEqual(
      500,
      summary.spendingByTag[0].amount,
      'Tags: spending only'
    );
    Assert.areEqual(
      ExpenseOptionData.KIND_SEPARATE,
      txns[2].kind,
      'Ledger rows know they are separate'
    );
    Assert.areEqual(tileName, txns[2].summaryTile);
  }

  @IsTest
  static void summarizeShowsConfiguredTilesAtZero() {
    ExpenseConfigData config = ExpenseConfigService.getConfig();
    ExpenseSummaryData summary = ExpenseSummaryService.summarize(
      new List<ExpenseTransactionData>(),
      config,
      Date.newInstance(2026, 9, 1),
      Date.newInstance(2026, 9, 30),
      false
    );
    ExpenseSummaryData.Bucket tile = findBucket(
      summary.separateTiles,
      config.summaryTileOf(HOME)
    );
    Assert.areEqual(0, tile.amount);
    Assert.areEqual(0, summary.separate);
  }

  @IsTest
  static void kindOfOnlyMovesSpendingAndSaving() {
    ExpenseConfigData config = ExpenseConfigService.getConfig();
    Assert.areEqual(
      ExpenseOptionData.KIND_SEPARATE,
      config.kindOf('Expense', HOME)
    );
    Assert.areEqual(
      ExpenseOptionData.KIND_SPENT,
      config.kindOf('Expense', 'Food')
    );
    Assert.areEqual(
      ExpenseOptionData.KIND_SPENT,
      config.kindOf('Expense', null)
    );
    Assert.areEqual(
      ExpenseOptionData.KIND_INCOME,
      config.kindOf('Income', HOME),
      'Income stays income'
    );
    Assert.isTrue(config.separateCategories().contains(HOME));
  }

  @IsTest
  static void summarizeSplitsCreditByCard() {
    ExpenseConfigData config = ExpenseConfigService.getConfig();
    String prefix = Expense_Account__c.SObjectType.getDescribe().getKeyPrefix();
    Id amazonId = Id.valueOf(prefix + '000000000001AAA');
    Id coralId = Id.valueOf(prefix + '000000000002AAA');

    List<ExpenseTransactionData> txns = new List<ExpenseTransactionData>{
      cardTxn('Groceries', 400, amazonId, 'Amazon', config),
      cardTxn('Fuel', 250, amazonId, 'Amazon', config),
      cardTxn('WiFi', 1000, coralId, 'Coral', config),
      txn('Unknown card', 75, 'Expense', 'Food', 'Credit Card', null, config),
      txn('Cash lunch', 90, 'Expense', 'Food', 'Cash', null, config)
    };

    ExpenseSummaryData summary = ExpenseSummaryService.summarize(
      txns,
      config,
      Date.newInstance(2026, 9, 1),
      Date.newInstance(2026, 9, 30),
      false
    );

    Assert.areEqual(1725, summary.creditSpent);
    Assert.areEqual(3, summary.creditByAccount.size(), 'Two cards + unknown');
    Assert.areEqual(String.valueOf(coralId), summary.creditByAccount[0].key);
    Assert.areEqual(1000, summary.creditByAccount[0].amount);
    ExpenseSummaryData.Bucket amazon = findBucket(
      summary.creditByAccount,
      String.valueOf(amazonId)
    );
    Assert.areEqual(650, amazon.amount);
    Assert.areEqual(2, amazon.count);
    Assert.areEqual('Amazon', amazon.label);
    ExpenseSummaryData.Bucket unknown = findBucket(
      summary.creditByAccount,
      null
    );
    Assert.areEqual(75, unknown.amount);
    Assert.areEqual(ExpenseSummaryService.LABEL_NO_CARD, unknown.label);
  }

  @IsTest
  static void averagePerDayUsesElapsedDays() {
    Date pastStart = Date.newInstance(2020, 2, 1);
    Date pastEnd = Date.newInstance(2020, 2, 29);
    Assert.areEqual(
      10.00,
      ExpenseSummaryService.averagePerDay(290, pastStart, pastEnd)
    );
    Date today = Date.today();
    Assert.areEqual(
      100.00,
      ExpenseSummaryService.averagePerDay(100, today, today.addDays(10)),
      'Only one day has elapsed'
    );
    Assert.areEqual(0, ExpenseSummaryService.averagePerDay(null, today, today));
  }

  @IsTest
  static void getYearAggregatesByMonth() {
    System.runAs(ExpenseTestDataFactory.getTrackerUser()) {
      insert new List<Expense_Transaction__c>{
        new Expense_Transaction__c(
          Name = 'Salary',
          Transaction_Date__c = Date.newInstance(2026, 1, 30),
          Amount__c = 50000,
          Transaction_Type__c = 'Income'
        ),
        new Expense_Transaction__c(
          Name = 'Rent',
          Transaction_Date__c = Date.newInstance(2026, 1, 5),
          Amount__c = 15000,
          Transaction_Type__c = 'Expense',
          Payment_Method__c = 'UPI'
        ),
        new Expense_Transaction__c(
          Name = 'SIP',
          Transaction_Date__c = Date.newInstance(2026, 3, 5),
          Amount__c = 5000,
          Transaction_Type__c = 'Investment'
        ),
        new Expense_Transaction__c(
          Name = 'Next year',
          Transaction_Date__c = Date.newInstance(2027, 1, 5),
          Amount__c = 999,
          Transaction_Type__c = 'Expense'
        ),
        new Expense_Transaction__c(
          Name = 'For home',
          Transaction_Date__c = Date.newInstance(2026, 1, 7),
          Amount__c = 10000,
          Transaction_Type__c = 'Expense',
          Category__c = HOME
        )
      };

      ExpenseYearData year = ExpenseSummaryService.getYear(2026, null, null);
      Assert.areEqual(12, year.months.size());
      Assert.areEqual(50000, year.months[0].income);
      Assert.areEqual(15000, year.months[0].spent, 'Home is not spending');
      Assert.areEqual(10000, year.months[0].separate);
      Assert.areEqual(25000, year.months[0].net);
      Assert.areEqual(5000, year.months[2].saved);
      Assert.areEqual(15000, year.spent);
      Assert.areEqual(10000, year.separate);
      Assert.areEqual(50000 - 15000 - 5000 - 10000, year.net);

      ExpenseYearData upiOnly = ExpenseSummaryService.getYear(
        2026,
        null,
        new List<String>{ 'UPI' }
      );
      Assert.areEqual(0, upiOnly.income);
      Assert.areEqual(15000, upiOnly.spent);
    }
  }

  @IsTest
  static void yearDataIgnoresBadInput() {
    ExpenseYearData data = new ExpenseYearData(2026);
    data.add(13, ExpenseOptionData.KIND_SPENT, 10);
    data.add(1, ExpenseOptionData.KIND_SPENT, null);
    data.add(1, ExpenseOptionData.KIND_TRANSFER, 10);
    Assert.areEqual(0, data.spent);
    Assert.areEqual(0, data.net);
  }

  private static ExpenseTransactionData txn(
    String description,
    Decimal amount,
    String type,
    String category,
    String method,
    String tag,
    ExpenseConfigData config
  ) {
    ExpenseTransactionData data = ExpenseTestDataFactory.buildTransaction(
      description,
      Date.newInstance(2026, 9, 1),
      amount,
      type
    );
    data.category = category;
    data.paymentMethod = method;
    data.tag = tag;
    return data.applyConfig(config);
  }

  private static ExpenseTransactionData cardTxn(
    String description,
    Decimal amount,
    Id accountId,
    String accountName,
    ExpenseConfigData config
  ) {
    ExpenseTransactionData data = ExpenseTestDataFactory.buildTransaction(
      description,
      Date.newInstance(2026, 9, 1),
      amount,
      'Expense'
    );
    data.paymentMethod = 'Credit Card';
    data.accountId = accountId;
    data.accountName = accountName;
    data.accountType = 'Credit Card';
    return data.applyConfig(config);
  }

  private static ExpenseSummaryData.Bucket findBucket(
    List<ExpenseSummaryData.Bucket> buckets,
    String key
  ) {
    for (ExpenseSummaryData.Bucket bucket : buckets) {
      if (bucket.key == key) {
        return bucket;
      }
    }
    Assert.fail('No bucket ' + key);
    return null;
  }
}
