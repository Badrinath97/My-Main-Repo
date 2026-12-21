/**
 * Thin @AuraEnabled facade for the ageTracker LWC. No business logic:
 * delegates to AgeProfileService and turns exceptions into readable
 * AuraHandledExceptions (an uncaught one reaches the LWC as a generic
 * "An internal server error has occurred").
 */
public with sharing class AgeTrackerController {
  /** Relationship choices. Picklist values only change on deploy, so cacheable. */
  @AuraEnabled(cacheable=true)
  public static List<AgeProfileService.RelationshipOption> getRelationships() {
    try {
      return AgeProfileService.getRelationships();
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  /** The running user's people. Not cacheable: refreshed after every save/delete. */
  @AuraEnabled
  public static List<AgeProfileData> getProfiles() {
    try {
      return AgeProfileService.getProfiles();
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  @AuraEnabled
  public static AgeProfileData saveProfile(AgeProfileData profile) {
    try {
      return AgeProfileService.saveProfile(profile);
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  @AuraEnabled
  public static void deleteProfile(Id recordId) {
    try {
      AgeProfileService.deleteProfile(recordId);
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
