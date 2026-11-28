/**
 * Selector for Expense_Option_Config__mdt.
 * Custom metadata queries do not count against SOQL governor limits.
 *
 * Static SOQL (not USER_MODE / queryWithBinds) is fine here: custom metadata
 * is org configuration, readable by every user, with no user input and no
 * record-level sharing involved.
 */
public inherited sharing class ExpenseOptionConfigSelector {
  /**
   * Option_Set__c -> (Value__c -> record), active and inactive.
   * Inactive records are returned too: the service decides visibility, and
   * an inactive option must still resolve for old transactions that use it.
   * Keyed by set + value because the same value may exist in two sets
   * (e.g. "Credit Card" is both a payment method and an account type).
   */
  public Map<String, Map<String, Expense_Option_Config__mdt>> selectAllBySet() {
    Map<String, Map<String, Expense_Option_Config__mdt>> result = new Map<String, Map<String, Expense_Option_Config__mdt>>();
    for (Expense_Option_Config__mdt config : [
      SELECT
        DeveloperName,
        Option_Set__c,
        Value__c,
        Icon_Name__c,
        Color__c,
        Sort_Order__c,
        Is_Active__c,
        Cash_Flow__c,
        Applies_To__c,
        Requires_Account__c,
        Uses_To_Account__c,
        Is_Credit__c,
        Is_Savings__c,
        Monthly_Budget__c,
        Summary_Tile__c
      FROM Expense_Option_Config__mdt
      ORDER BY Sort_Order__c ASC NULLS LAST
    ]) {
      Map<String, Expense_Option_Config__mdt> bySet = result.get(
        config.Option_Set__c
      );
      if (bySet == null) {
        bySet = new Map<String, Expense_Option_Config__mdt>();
        result.put(config.Option_Set__c, bySet);
      }
      bySet.put(config.Value__c, config);
    }
    return result;
  }
}
