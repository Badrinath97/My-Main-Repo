/**
 * Thin @AuraEnabled facade for the mysteryTracker LWC. No business logic:
 * delegates to CreatureSightingService and turns exceptions into readable
 * AuraHandledExceptions.
 */
public with sharing class MysteryTrackerController {
  /** Picklist values only change on deploy, so cacheable. */
  @AuraEnabled(cacheable=true)
  public static List<String> getEvidenceOptions() {
    try {
      return CreatureSightingService.getEvidenceOptions();
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  /** Not cacheable: refreshed after every save and delete. */
  @AuraEnabled
  public static List<CreatureSightingData> getSightings() {
    try {
      return CreatureSightingService.getSightings();
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  @AuraEnabled
  public static CreatureSightingData saveSighting(
    CreatureSightingData sighting
  ) {
    try {
      return CreatureSightingService.saveSighting(sighting);
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  @AuraEnabled
  public static void deleteSighting(Id recordId) {
    try {
      CreatureSightingService.deleteSighting(recordId);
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
