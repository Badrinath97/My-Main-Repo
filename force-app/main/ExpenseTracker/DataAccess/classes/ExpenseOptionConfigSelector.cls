/**
 * Selector for Expense_Option_Config__mdt.
 * Custom metadata queries do not count against SOQL governor limits.
 */
public inherited sharing class ExpenseOptionConfigSelector {
  /** Option_Set__c -> (Value__c -> record), active and inactive. */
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
