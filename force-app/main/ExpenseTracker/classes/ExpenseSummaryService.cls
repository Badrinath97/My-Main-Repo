/**
 * Turns transactions into totals and breakdowns (month summary) and
 * aggregates a whole year by month.
 *
 * Contains no SOQL of its own for summaries: it works on transactions the
 * caller already loaded, so any list (a month, a custom range, a filtered
 * set) can be summarised the same way.
 */
public with sharing class ExpenseSummaryService {
  public static final String LABEL_UNCATEGORISED = 'Uncategorised';
  public static final String LABEL_NO_METHOD = 'Not specified';
  public static final String LABEL_NO_ACCOUNT = 'No account';
  public static final String LABEL_NO_CARD = 'Card not specified';

  @TestVisible
  private static ExpenseTransactionSelector transactionSelector = new ExpenseTransactionSelector();

  // --------------------------------------------------------------- summary

  public static ExpenseSummaryData summarize(
    List<ExpenseTransactionData> transactions,
    ExpenseConfigData config,
    Date startDate,
    Date endDate,
    Boolean applyBudgets
  ) {
    ExpenseSummaryData summary = new ExpenseSummaryData();
    BucketBuilder spendingByCategory = new BucketBuilder();
    BucketBuilder savingsByCategory = new BucketBuilder();
    BucketBuilder incomeByCategory = new BucketBuilder();
    BucketBuilder byMethod = new BucketBuilder();
    BucketBuilder byAccount = new BucketBuilder();
    BucketBuilder byTag = new BucketBuilder();
    BucketBuilder creditByAccount = new BucketBuilder();
    Map<String, ExpenseOptionData> accountStyles = new Map<String, ExpenseOptionData>();
    Map<String, ExpenseSummaryData.Bucket> tiles = separateTiles(
      summary,
      config
    );

    for (ExpenseTransactionData txn : transactions) {
      Decimal amount = txn.amount ?? 0;
      summary.transactionCount++;

      if (txn.kind == ExpenseOptionData.KIND_INCOME) {
        summary.income += amount;
        incomeByCategory.add(categoryKey(txn), amount);
        continue;
      }
      if (txn.kind == ExpenseOptionData.KIND_TRANSFER) {
        summary.transferred += amount;
        continue;
      }

      // Money that left: spent, saved, or in a category with its own tile.
      if (txn.kind == ExpenseOptionData.KIND_SEPARATE) {
        summary.separate += amount;
        ExpenseSummaryData.Bucket tile = tiles.get(txn.summaryTile);
        if (tile != null) {
          tile.amount += amount;
          tile.count++;
        }
      } else if (txn.kind == ExpenseOptionData.KIND_SAVED) {
        summary.saved += amount;
        savingsByCategory.add(categoryKey(txn), amount);
      } else {
        summary.spent += amount;
        spendingByCategory.add(categoryKey(txn), amount);
        if (String.isNotBlank(txn.tag)) {
          byTag.add(txn.tag, amount);
        }
      }
      if (txn.isCredit == true) {
        summary.creditSpent += amount;
        ExpenseSummaryData.Bucket cardBucket = creditByAccount.add(
          txn.accountId == null ? null : String.valueOf(txn.accountId),
          amount
        );
        cardBucket.label = txn.accountName ?? LABEL_NO_CARD;
      }
      byMethod.add(
        String.isBlank(txn.paymentMethod)
          ? ExpenseFilterData.NONE
          : txn.paymentMethod,
        amount
      );
      // Transactions without an account cannot be filtered by account: key stays null.
      ExpenseSummaryData.Bucket accountBucket = byAccount.add(
        txn.accountId == null ? null : String.valueOf(txn.accountId),
        amount
      );
      accountBucket.label = txn.accountName ?? LABEL_NO_ACCOUNT;
      if (txn.accountId != null) {
        accountStyles.put(
          String.valueOf(txn.accountId),
          config.findAccountType(txn.accountType)
        );
      }
    }

    summary.net =
      summary.income -
      summary.spent -
      summary.saved -
      summary.separate;
    for (ExpenseSummaryData.Bucket tile : summary.separateTiles) {
      tile.percent = summary.separate > 0
        ? (tile.amount /
            summary.separate *
            100)
            .setScale(1, System.RoundingMode.HALF_UP)
        : 0;
    }
    summary.averageDailySpend = averagePerDay(
      summary.spent,
      startDate,
      endDate
    );

    if (applyBudgets == true) {
      addBudgetedCategories(spendingByCategory, config);
    }
    summary.spendingByCategory = styleCategories(
      spendingByCategory.build(),
      config,
      applyBudgets == true
    );
    summary.savingsByCategory = styleCategories(
      savingsByCategory.build(),
      config,
      false
    );
    summary.incomeByCategory = styleCategories(
      incomeByCategory.build(),
      config,
      false
    );
    summary.outflowByPaymentMethod = styleMethods(byMethod.build(), config);
    summary.outflowByAccount = styleAccounts(byAccount.build(), accountStyles);
    summary.spendingByTag = byTag.build();
    summary.creditByAccount = styleAccounts(
      creditByAccount.build(),
      accountStyles
    );

    if (applyBudgets == true) {
      for (ExpenseSummaryData.Bucket bucket : summary.spendingByCategory) {
        if (bucket.budget != null) {
          summary.totalBudget = (summary.totalBudget ?? 0) + bucket.budget;
        }
      }
    }
    return summary;
  }

  // ------------------------------------------------------------------ year

  /** Income, spending and savings per month of a year, within the scope. */
  public static ExpenseYearData getYear(
    Integer year,
    List<String> scopeTransactionTypes,
    List<String> scopePaymentMethods
  ) {
    Integer y = year ?? Date.today().year();
    ExpenseFilterData scope = new ExpenseFilterData();
    scope.startDate = Date.newInstance(y, 1, 1);
    scope.endDate = Date.newInstance(y, 12, 31);
    scope.scopeTransactionTypes = scopeTransactionTypes;
    scope.scopePaymentMethods = scopePaymentMethods;
    scope.normalize();

    ExpenseConfigData config = ExpenseConfigService.getConfig();
    ExpenseYearData data = new ExpenseYearData(y);
    for (AggregateResult row : transactionSelector.sumByMonthAndType(scope)) {
      data.add(
        (Integer) row.get('mon'),
        config.kindOf((String) row.get('typ'), (String) row.get('cat')),
        (Decimal) row.get('total')
      );
    }
    return data;
  }

  // --------------------------------------------------------------- helpers

  /**
   * Spending per day elapsed: for the current period, days so far;
   * for a past (or future) period, all its days.
   */
  @TestVisible
  private static Decimal averagePerDay(
    Decimal amount,
    Date startDate,
    Date endDate
  ) {
    if (amount == null || startDate == null || endDate == null) {
      return 0;
    }
    Date today = Date.today();
    Date last = (today >= startDate && today <= endDate) ? today : endDate;
    Integer days = startDate.daysBetween(last) + 1;
    return days <= 0
      ? 0
      : (amount / days).setScale(2, System.RoundingMode.HALF_UP);
  }

  /**
   * One empty bucket per configured summary tile, in category order, added
   * to summary.separateTiles. Styled like the first category in the tile.
   */
  private static Map<String, ExpenseSummaryData.Bucket> separateTiles(
    ExpenseSummaryData summary,
    ExpenseConfigData config
  ) {
    Map<String, ExpenseSummaryData.Bucket> tiles = new Map<String, ExpenseSummaryData.Bucket>();
    for (ExpenseOptionData category : config.categories) {
      String name = category.summaryTile;
      if (name == null || tiles.containsKey(name)) {
        continue;
      }
      ExpenseSummaryData.Bucket tile = new ExpenseSummaryData.Bucket(name, name)
        .style(category);
      tiles.put(name, tile);
      summary.separateTiles.add(tile);
    }
    return tiles;
  }

  private static String categoryKey(ExpenseTransactionData txn) {
    return String.isBlank(txn.category) ? ExpenseFilterData.NONE : txn.category;
  }

  /** Budgeted categories show up even before anything is spent on them. */
  private static void addBudgetedCategories(
    BucketBuilder spending,
    ExpenseConfigData config
  ) {
    for (ExpenseOptionData category : config.categories) {
      if (category.monthlyBudget != null && category.monthlyBudget > 0) {
        spending.ensure(category.value);
      }
    }
  }

  private static List<ExpenseSummaryData.Bucket> styleCategories(
    List<ExpenseSummaryData.Bucket> buckets,
    ExpenseConfigData config,
    Boolean applyBudgets
  ) {
    for (ExpenseSummaryData.Bucket bucket : buckets) {
      if (bucket.key == ExpenseFilterData.NONE) {
        bucket.label = LABEL_UNCATEGORISED;
        continue;
      }
      ExpenseOptionData option = config.findCategory(bucket.key);
      bucket.label = option?.label ?? bucket.key;
      bucket.style(option);
      if (applyBudgets && option?.monthlyBudget != null) {
        bucket.budget = option.monthlyBudget;
        bucket.budgetPercent = bucket.budget > 0
          ? (bucket.amount /
              bucket.budget *
              100)
              .setScale(1, System.RoundingMode.HALF_UP)
          : null;
        bucket.isOverBudget = bucket.amount > bucket.budget;
      }
    }
    return buckets;
  }

  private static List<ExpenseSummaryData.Bucket> styleMethods(
    List<ExpenseSummaryData.Bucket> buckets,
    ExpenseConfigData config
  ) {
    for (ExpenseSummaryData.Bucket bucket : buckets) {
      if (bucket.key == ExpenseFilterData.NONE) {
        bucket.label = LABEL_NO_METHOD;
        continue;
      }
      ExpenseOptionData option = config.findPaymentMethod(bucket.key);
      bucket.label = option?.label ?? bucket.key;
      bucket.style(option);
    }
    return buckets;
  }

  private static List<ExpenseSummaryData.Bucket> styleAccounts(
    List<ExpenseSummaryData.Bucket> buckets,
    Map<String, ExpenseOptionData> styles
  ) {
    for (ExpenseSummaryData.Bucket bucket : buckets) {
      if (bucket.key != null) {
        bucket.style(styles.get(bucket.key));
      }
    }
    return buckets;
  }

  /** Accumulates amounts per key, then sorts by amount and sets percentages. */
  @TestVisible
  private class BucketBuilder {
    private final Map<String, ExpenseSummaryData.Bucket> buckets = new Map<String, ExpenseSummaryData.Bucket>();
    private Decimal total = 0;

    /** The bucket for key, created empty if needed (counts nothing). */
    public ExpenseSummaryData.Bucket ensure(String key) {
      String mapKey = key ?? '';
      ExpenseSummaryData.Bucket bucket = this.buckets.get(mapKey);
      if (bucket == null) {
        bucket = new ExpenseSummaryData.Bucket(key, key);
        this.buckets.put(mapKey, bucket);
      }
      return bucket;
    }

    public ExpenseSummaryData.Bucket add(String key, Decimal amount) {
      ExpenseSummaryData.Bucket bucket = ensure(key);
      bucket.amount += amount;
      bucket.count++;
      this.total += amount;
      return bucket;
    }

    public List<ExpenseSummaryData.Bucket> build() {
      List<ExpenseSummaryData.Bucket> result = this.buckets.values();
      for (ExpenseSummaryData.Bucket bucket : result) {
        bucket.percent = this.total > 0
          ? (bucket.amount /
              this.total *
              100)
              .setScale(1, System.RoundingMode.HALF_UP)
          : 0;
      }
      result.sort(new AmountComparator());
      return result;
    }
  }

  private class AmountComparator implements Comparator<ExpenseSummaryData.Bucket> {
    public Integer compare(
      ExpenseSummaryData.Bucket a,
      ExpenseSummaryData.Bucket b
    ) {
      if (a.amount == b.amount) {
        return (a.label ?? '').compareTo(b.label ?? '');
      }
      return a.amount > b.amount ? -1 : 1;
    }
  }
}
