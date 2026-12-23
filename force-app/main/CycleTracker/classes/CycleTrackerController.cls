/**
 * Thin @AuraEnabled facade for the cycleTracker LWC. No business logic:
 * delegates to CycleService and turns exceptions into readable
 * AuraHandledExceptions (an uncaught one reaches the LWC as a generic
 * "An internal server error has occurred").
 */
public with sharing class CycleTrackerController {
  /** The running user's periods. Not cacheable: refreshed after every save/delete. */
  @AuraEnabled
  public static List<CycleData> getCycles() {
    try {
      return CycleService.getCycles();
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  @AuraEnabled
  public static CycleData saveCycle(CycleData cycle) {
    try {
      return CycleService.saveCycle(cycle);
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  @AuraEnabled
  public static void deleteCycle(Id recordId) {
    try {
      CycleService.deleteCycle(recordId);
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
