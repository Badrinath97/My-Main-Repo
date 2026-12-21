/**
 * Thin @AuraEnabled facade for the certificationTracker LWC. No business
 * logic: delegates to CertificationService and turns exceptions into
 * readable AuraHandledExceptions (an uncaught one reaches the LWC as a
 * generic "An internal server error has occurred").
 */
public with sharing class CertificationTrackerController {
  /** Form choices. Picklist values only change on deploy, so cacheable. */
  @AuraEnabled(cacheable=true)
  public static CertificationService.FormOptions getFormOptions() {
    try {
      return CertificationService.getFormOptions();
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  /** The running user's certifications. Not cacheable: refreshed after every save/delete. */
  @AuraEnabled
  public static List<CertificationData> getCertifications() {
    try {
      return CertificationService.getCertifications();
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  @AuraEnabled
  public static CertificationData saveCertification(
    CertificationData certification
  ) {
    try {
      return CertificationService.saveCertification(certification);
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  @AuraEnabled
  public static void deleteCertification(Id recordId) {
    try {
      CertificationService.deleteCertification(recordId);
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
