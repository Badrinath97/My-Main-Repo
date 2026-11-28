/**
 * Configuration and filter-normalisation tests. No user or records needed:
 * config is metadata plus describes, and filters are plain objects, so these
 * run as the default test user without System.runAs.
 */
@IsTest
private class ExpenseConfigServiceTest {
  /**
   * The shipped picklists + config records produce the behaviour the rest
   * of the feature relies on (kinds, credit flags, Applies To). If someone
   * edits a shipped record, this test names exactly what changed.
   */
  @IsTest
  static void shippedConfigurationIsLoaded() {
    ExpenseConfigData config = ExpenseConfigService.getConfig();

    Assert.isFalse(config.transactionTypes.isEmpty());
    Assert.isFalse(config.categories.isEmpty());
    Assert.isFalse(config.paymentMethods.isEmpty());
    Assert.isFalse(config.accountTypes.isEmpty());
    Assert.areEqual(
      config,
      ExpenseConfigService.getConfig(),
      'Cached per transaction'
    );

    Assert.areEqual(
      ExpenseOptionData.KIND_SPENT,
      config.findTransactionType('Expense').kind
    );
    Assert.areEqual(
      ExpenseOptionData.KIND_INCOME,
      config.findTransactionType('Income').kind
    );
    Assert.areEqual(
      ExpenseOptionData.KIND_SAVED,
      config.findTransactionType('Investment').kind
    );
    Assert.areEqual(
      ExpenseOptionData.KIND_TRANSFER,
      config.findTransactionType('Transfer').kind
    );
    Assert.isTrue(config.findTransactionType('Transfer').usesToAccount);

    Assert.isTrue(config.isCreditPaymentMethod('Credit Card'));
    Assert.isFalse(config.isCreditPaymentMethod('Cash'));
    Assert.isTrue(config.isCreditAccountType('Credit Card'));
    Assert.isTrue(config.isSavingsAccountType('Investment'));
    Assert.isTrue(config.creditPaymentMethods().contains('Credit Card'));
    Assert.isTrue(config.creditAccountTypes().contains('Credit Card'));
    Assert.isTrue(config.findPaymentMethod('Credit Card').requiresAccount);

    Assert.isTrue(config.findCategory('Food').isAvailableFor('Expense'));
    Assert.isFalse(config.findCategory('Food').isAvailableFor('Income'));
    Assert.isNull(config.findCategory(null));
  }

  /**
   * A type with no config (e.g. a picklist value added without a record)
   * must still count somewhere; Outflow/spent is the safe default because
   * it never inflates Income or Left over.
   */
  @IsTest
  static void unknownTypesCountAsSpending() {
    ExpenseConfigData config = new ExpenseConfigData();
    Assert.areEqual(ExpenseOptionData.FLOW_OUTFLOW, config.cashFlowOf('X'));
    Assert.areEqual(ExpenseOptionData.KIND_SPENT, config.kindOf('X'));
  }

  /**
   * buildOptions with in-memory config records (custom metadata can be
   * instantiated, though not inserted, in tests): covers hiding via
   * Active = false, sort order, field mapping, Applies To parsing and the
   * defaults for unconfigured values, independent of the shipped records.
   */
  @IsTest
  static void buildOptionsMergesPicklistAndConfig() {
    List<Schema.PicklistEntry> entries = Expense_Transaction__c.Transaction_Type__c.getDescribe()
      .getPicklistValues();
    // Configure only the last value, with a low sort order, and hide the first.
    String first = entries[0].getValue();
    String last = entries[entries.size() - 1].getValue();
    Map<String, Expense_Option_Config__mdt> configs = new Map<String, Expense_Option_Config__mdt>{
      first => new Expense_Option_Config__mdt(
        Value__c = first,
        Is_Active__c = false
      ),
      last => new Expense_Option_Config__mdt(
        Value__c = last,
        Is_Active__c = true,
        Sort_Order__c = 1,
        Icon_Name__c = 'utility:star',
        Color__c = '#000000',
        Cash_Flow__c = 'Inflow',
        Applies_To__c = 'A, B,,',
        Is_Savings__c = true
      )
    };

    List<ExpenseOptionData> options = ExpenseConfigService.buildOptions(
      entries,
      configs
    );

    Assert.areEqual(entries.size() - 1, options.size(), 'Inactive skipped');
    ExpenseOptionData top = options[0];
    Assert.areEqual(last, top.value, 'Configured sort order wins');
    Assert.areEqual('utility:star', top.iconName);
    Assert.areEqual('#000000', top.color);
    Assert.areEqual('Inflow', top.cashFlow);
    Assert.areEqual(new List<String>{ 'A', 'B' }, top.appliesTo);
    Assert.isTrue(top.isAvailableFor('A'));
    Assert.isFalse(top.isAvailableFor('C'));
    Assert.isTrue(options[1].sortOrder > 1000, 'Unconfigured go last');
    Assert.areEqual(ExpenseOptionData.DEFAULT_ICON, options[1].iconName);

    ExpenseConfigData config = new ExpenseConfigData();
    config.transactionTypes = options;
    config.deriveKinds();
    Assert.areEqual(
      ExpenseOptionData.KIND_INCOME,
      top.kind,
      'Savings flag does not change an inflow'
    );
  }

  /**
   * normalize() is the guard for everything the client sends: month bounds,
   * record cap, search length, blank list entries, reversed or too-long
   * ranges. Lives here (not in a selector test) because it needs no data.
   */
  @IsTest
  static void filterNormalizeDefaultsAndBounds() {
    ExpenseFilterData filter = new ExpenseFilterData();
    filter.year = 2026;
    filter.month = 2;
    filter.maxRecords = 999999;
    filter.searchTerm = '  ' + 'x'.repeat(150) + ' ';
    filter.transactionTypes = new List<String>{ ' Expense ', '', null };
    filter.normalize();

    Assert.areEqual(Date.newInstance(2026, 2, 1), filter.startDate);
    Assert.areEqual(Date.newInstance(2026, 2, 28), filter.endDate);
    Assert.isTrue(filter.isSingleMonth());
    Assert.areEqual(ExpenseFilterData.MAX_RECORDS_LIMIT, filter.maxRecords);
    Assert.areEqual(100, filter.searchTerm.length());
    Assert.areEqual(new List<String>{ 'Expense' }, filter.transactionTypes);
    Assert.areEqual('DESC', filter.sortDirection);
    Assert.isTrue(filter.hasUserFilters());
    Assert.isFalse(filter.scopeOnly().hasUserFilters());

    ExpenseFilterData range = new ExpenseFilterData();
    range.startDate = Date.newInstance(2026, 12, 31);
    range.endDate = Date.newInstance(2024, 1, 1);
    range.normalize();
    Assert.areEqual(Date.newInstance(2024, 1, 1), range.startDate);
    Assert.areEqual(
      ExpenseFilterData.MAX_RANGE_DAYS,
      range.startDate.daysBetween(range.endDate)
    );
    Assert.isFalse(range.isSingleMonth());

    ExpenseFilterData bad = new ExpenseFilterData();
    bad.month = 13;
    try {
      bad.normalize();
      Assert.fail('Expected an exception');
    } catch (ExpenseFilterData.ExpenseFilterException e) {
      Assert.isTrue(e.getMessage().contains('between 1 and 12'));
    }
  }
}
