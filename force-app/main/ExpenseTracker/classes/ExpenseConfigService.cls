/**
 * Builds the Expense Tracker configuration: every active transaction type,
 * category, payment method and account type, in display order.
 *
 * The picklists are the source of truth for which values exist;
 * Expense_Option_Config__mdt layers behaviour on top. To add a new option,
 * add a picklist value and (optionally) a config record - no code change.
 *
 * Why picklist + custom metadata (and not metadata alone): the picklist
 * gives standard reports, list views and record pages the right values and
 * labels (including translations), while the metadata record adds what a
 * picklist cannot hold - icon, colour, cash flow, credit/savings flags,
 * budgets, summary tile. Values without a record still work with defaults,
 * so adding an option never breaks the UI.
 */
public with sharing class ExpenseConfigService {
  public static final String SET_TRANSACTION_TYPE = 'Transaction Type';
  public static final String SET_CATEGORY = 'Category';
  public static final String SET_PAYMENT_METHOD = 'Payment Method';
  public static final String SET_ACCOUNT_TYPE = 'Account Type';

  /** Unconfigured values go after configured ones, in picklist order. */
  private static final Integer UNCONFIGURED_SORT_BASE = 1000;

  // Injectable so unit tests can swap in stubs.
  @TestVisible
  private static ExpenseOptionConfigSelector configSelector = new ExpenseOptionConfigSelector();

  /**
   * Built once per transaction. Every service asks for the config (often
   * several times per request); caching avoids re-running describes and the
   * metadata query. Static = per Apex transaction, so a deploy that changes
   * config is picked up by the next request.
   */
  private static ExpenseConfigData cache;

  /** The full configuration, options sorted for display, kinds derived. */
  public static ExpenseConfigData getConfig() {
    if (cache == null) {
      Map<String, Map<String, Expense_Option_Config__mdt>> configs = configSelector.selectAllBySet();
      ExpenseConfigData data = new ExpenseConfigData();
      data.transactionTypes = buildOptions(
        Expense_Transaction__c.Transaction_Type__c.getDescribe()
          .getPicklistValues(),
        configs.get(SET_TRANSACTION_TYPE)
      );
      data.categories = buildOptions(
        Expense_Transaction__c.Category__c.getDescribe().getPicklistValues(),
        configs.get(SET_CATEGORY)
      );
      data.paymentMethods = buildOptions(
        Expense_Transaction__c.Payment_Method__c.getDescribe()
          .getPicklistValues(),
        configs.get(SET_PAYMENT_METHOD)
      );
      data.accountTypes = buildOptions(
        Expense_Account__c.Account_Type__c.getDescribe().getPicklistValues(),
        configs.get(SET_ACCOUNT_TYPE)
      );
      // kind (income/spent/saved/transfer) is derived once here so the LWC
      // can use it without re-implementing the cash flow + savings rules.
      cache = data.deriveKinds();
    }
    return cache;
  }

  /** Tests that swap the selector need the next getConfig() to rebuild. */
  @TestVisible
  private static void clearCache() {
    cache = null;
  }

  /**
   * Merges picklist entries with their config records.
   * Skips inactive picklist values and values whose config says Active =
   * false (a way to hide a value from the UI without deleting it from the
   * picklist, which would orphan historic records).
   */
  @TestVisible
  private static List<ExpenseOptionData> buildOptions(
    List<Schema.PicklistEntry> entries,
    Map<String, Expense_Option_Config__mdt> configs
  ) {
    Map<String, Expense_Option_Config__mdt> byValue = configs ??
      new Map<String, Expense_Option_Config__mdt>();
    List<ExpenseOptionData> result = new List<ExpenseOptionData>();
    Integer position = 0;
    for (Schema.PicklistEntry entry : entries) {
      // Counted before the active check so positions match the picklist
      // order in Setup, keeping unconfigured values in a predictable order.
      position++;
      if (!entry.isActive()) {
        continue;
      }
      Expense_Option_Config__mdt config = byValue.get(entry.getValue());
      if (config != null && config.Is_Active__c == false) {
        continue;
      }
      ExpenseOptionData option = new ExpenseOptionData(
          entry.getValue(),
          entry.getLabel()
        )
        .applyConfig(config);
      if (config == null || config.Sort_Order__c == null) {
        option.sortOrder = UNCONFIGURED_SORT_BASE + position;
      }
      result.add(option);
    }
    result.sort(new SortOrderComparator());
    return result;
  }

  /** Ascending Sort Order (configured values first, then picklist order). */
  private class SortOrderComparator implements Comparator<ExpenseOptionData> {
    public Integer compare(ExpenseOptionData a, ExpenseOptionData b) {
      return a.sortOrder - b.sortOrder;
    }
  }
}
