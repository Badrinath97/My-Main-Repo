/**
 * Thin @AuraEnabled facade for the trailheadTracker LWC. No business logic:
 * delegates to TrailheadSyncService and turns exceptions into readable
 * AuraHandledExceptions.
 */
public with sharing class TrailheadTrackerController {
  /** The saved copy, or null when no profile is connected yet. */
  @AuraEnabled
  public static TrailheadProfileData getProfile() {
    try {
      return TrailheadSyncService.getProfile();
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  @AuraEnabled
  public static TrailheadProfileData connectProfile(String profileLink) {
    try {
      return TrailheadSyncService.connect(profileLink);
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  @AuraEnabled
  public static TrailheadProfileData syncNow() {
    try {
      return TrailheadSyncService.sync();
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
