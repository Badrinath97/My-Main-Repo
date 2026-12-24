/**
 * Thin @AuraEnabled facade for the workTracker LWC. No business logic:
 * delegates to WorkService and turns exceptions into readable
 * AuraHandledExceptions (an uncaught one reaches the LWC as a generic
 * "An internal server error has occurred").
 */
public with sharing class WorkTrackerController {
  /** Not cacheable: refreshed after every save/delete. */
  @AuraEnabled
  public static List<WorkExperienceData> getExperiences() {
    try {
      return WorkService.getExperiences();
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  @AuraEnabled
  public static WorkExperienceData saveExperience(
    WorkExperienceData experience
  ) {
    try {
      return WorkService.saveExperience(experience);
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  @AuraEnabled
  public static void deleteExperience(Id recordId) {
    try {
      WorkService.deleteExperience(recordId);
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  @AuraEnabled
  public static WorkRevisionData saveRevision(WorkRevisionData revision) {
    try {
      return WorkService.saveRevision(revision);
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  @AuraEnabled
  public static void deleteRevision(Id recordId) {
    try {
      WorkService.deleteRevision(recordId);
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
