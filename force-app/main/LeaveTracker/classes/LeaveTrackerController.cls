/**
 * Thin @AuraEnabled facade for the leaveTracker LWC. No business logic:
 * delegates to LeaveService and turns exceptions into readable
 * AuraHandledExceptions (an uncaught one reaches the LWC as a generic
 * "An internal server error has occurred").
 */
public with sharing class LeaveTrackerController {
  /** The running user's leaves. Not cacheable: refreshed after every save/delete. */
  @AuraEnabled
  public static List<LeaveData> getLeaves() {
    try {
      return LeaveService.getLeaves();
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  @AuraEnabled
  public static LeaveData saveLeave(LeaveData leave) {
    try {
      return LeaveService.saveLeave(leave);
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  @AuraEnabled
  public static void deleteLeave(Id recordId) {
    try {
      LeaveService.deleteLeave(recordId);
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
