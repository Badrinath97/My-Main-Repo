/**
 * Thin @AuraEnabled facade for the expenseTracker LWC.
 * No business logic here: delegate to the services and translate
 * exceptions into user-friendly AuraHandledExceptions.
 */
public with sharing class ExpenseTrackerController {
  /** Types, categories, payment methods and account types. Changes only on deploy. */
  @AuraEnabled(cacheable=true)
  public static ExpenseConfigData getConfig() {
    try {
      return ExpenseConfigService.getConfig();
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  @AuraEnabled
  public static ExpenseMonthData getMonth(ExpenseFilterData filter) {
    try {
      return ExpenseTransactionService.getMonth(filter);
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  @AuraEnabled
  public static ExpenseYearData getYear(
    Integer year,
    List<String> transactionTypes,
    List<String> paymentMethods
  ) {
    try {
      return ExpenseSummaryService.getYear(
        year,
        transactionTypes,
        paymentMethods
      );
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  @AuraEnabled
  public static List<String> getTags(Integer maxTags) {
    try {
      return ExpenseTransactionService.getTags(maxTags);
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  @AuraEnabled
  public static ExpenseTransactionData saveTransaction(
    ExpenseTransactionData txn
  ) {
    try {
      return ExpenseTransactionService.saveTransaction(txn);
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  @AuraEnabled
  public static void deleteTransaction(Id recordId) {
    try {
      ExpenseTransactionService.deleteTransaction(recordId);
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  // --------------------------------------------------------------- accounts

  @AuraEnabled
  public static List<ExpenseAccountData> getAccounts(
    Integer year,
    Integer month,
    Boolean includeInactive
  ) {
    try {
      return ExpenseAccountService.getAccounts(year, month, includeInactive);
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  @AuraEnabled
  public static ExpenseAccountData saveAccount(ExpenseAccountData account) {
    try {
      return ExpenseAccountService.saveAccount(account);
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  @AuraEnabled
  public static void deleteAccount(Id recordId) {
    try {
      ExpenseAccountService.deleteAccount(recordId);
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  @TestVisible
  private static AuraHandledException toAuraException(Exception e) {
    String message = e instanceof DmlException
      ? ((DmlException) e).getDmlMessage(0)
      : e.getMessage();
    AuraHandledException auraException = new AuraHandledException(message);
    auraException.setMessage(message); // so the message is visible in tests/logs too
    return auraException;
  }
}
