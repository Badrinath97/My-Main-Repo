/**
 * Thin @AuraEnabled facade for the savingsTracker LWC. No business logic:
 * delegates to SavingsService and turns exceptions into readable
 * AuraHandledExceptions (an uncaught one reaches the LWC as a generic
 * "An internal server error has occurred").
 */
public with sharing class SavingsTrackerController {
  /** The running user's months with deposits. Not cacheable: refreshed after every save. */
  @AuraEnabled
  public static List<SavingsMonthData> getSavings() {
    try {
      return SavingsService.getSavings();
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  @AuraEnabled
  public static SavingsMonthData saveGoal(SavingsMonthData goal) {
    try {
      return SavingsService.saveGoal(goal);
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  @AuraEnabled
  public static SavingsDepositData saveDeposit(SavingsDepositData deposit) {
    try {
      return SavingsService.saveDeposit(deposit);
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  @AuraEnabled
  public static void deleteDeposit(Id recordId) {
    try {
      SavingsService.deleteDeposit(recordId);
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  /** DML errors use getDmlMessage(0) so the user sees just the rule's text. */
  @TestVisible
  private static AuraHandledException toAuraException(Exception e) {
    String message = e instanceof DmlException
      ? ((DmlException) e).getDmlMessage(0)
      : e.getMessage();
    AuraHandledException auraException = new AuraHandledException(message);
    auraException.setMessage(message);
    return auraException;
  }
}
