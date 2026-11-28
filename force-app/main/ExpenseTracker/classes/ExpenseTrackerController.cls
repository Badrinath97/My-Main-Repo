/**
 * Thin @AuraEnabled facade for the expenseTracker LWC.
 * No business logic here: delegate to the services and translate
 * exceptions into user-friendly AuraHandledExceptions.
 *
 * Why a facade: the services are plain Apex so flows, batch jobs or a REST
 * endpoint can reuse them without the LWC-specific concerns (@AuraEnabled,
 * AuraHandledException). Keeping this class logic-free also means every
 * rule is tested once, at the service level.
 *
 * Why every method wraps exceptions: an uncaught Apex exception reaches the
 * LWC as a generic "An internal server error has occurred". Converting it
 * to an AuraHandledException passes the real, readable message (e.g.
 * "Choose a valid account type.") to the user's toast.
 *
 * "with sharing": the objects are private, so users only ever see their
 * own records; the selectors additionally run in USER_MODE.
 */
public with sharing class ExpenseTrackerController {
  /**
   * Types, categories, payment methods and account types. Changes only on deploy.
   * cacheable=true lets the LWC @wire it and the client cache it: picklists
   * and custom metadata cannot change at runtime, so a cached copy is safe.
   */
  @AuraEnabled(cacheable=true)
  public static ExpenseConfigData getConfig() {
    try {
      return ExpenseConfigService.getConfig();
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  /**
   * One month (or range): transactions grouped by day plus the summary.
   * Not cacheable on purpose: it changes after every save/delete and is
   * called imperatively so the UI can refresh exactly when it needs to.
   */
  @AuraEnabled
  public static ExpenseMonthData getMonth(ExpenseFilterData filter) {
    try {
      return ExpenseTransactionService.getMonth(filter);
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  /**
   * Month-by-month totals for the Year view. transactionTypes/paymentMethods
   * are the component instance's scope (App Builder properties), so a page
   * limited to e.g. Credit Card shows a credit-card-only year as well.
   */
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

  /** Most used tags, offered as one-click suggestions in the transaction form. */
  @AuraEnabled
  public static List<String> getTags(Integer maxTags) {
    try {
      return ExpenseTransactionService.getTags(maxTags);
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  /**
   * Create or update. Takes and returns the DTO (not the SObject) so the LWC
   * never depends on field API names; the saved record is re-read so the UI
   * gets derived values (kind, account names) exactly as the list shows them.
   */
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

  /** Deletes one of the running user's transactions (ownership checked in the service). */
  @AuraEnabled
  public static void deleteTransaction(Id recordId) {
    try {
      ExpenseTransactionService.deleteTransaction(recordId);
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  // --------------------------------------------------------------- accounts

  /**
   * Accounts with balances. year/month only select the "this month" in/out
   * figures; balances and credit outstanding always use all history.
   * includeInactive lets the list show retired cards (history stays intact).
   */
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

  /** Create or update a financial account (validated against config in the service). */
  @AuraEnabled
  public static ExpenseAccountData saveAccount(ExpenseAccountData account) {
    try {
      return ExpenseAccountService.saveAccount(account);
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  /** Deletes an unused account; accounts with transactions must be made inactive instead. */
  @AuraEnabled
  public static void deleteAccount(Id recordId) {
    try {
      ExpenseAccountService.deleteAccount(recordId);
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  /**
   * Turns any exception into an AuraHandledException with a readable message.
   * DML errors use getDmlMessage(0): the plain getMessage() of a DmlException
   * is prefixed with "Insert failed. First exception on row 0..." which is
   * noise for the user, while getDmlMessage is just the validation rule text.
   */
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
