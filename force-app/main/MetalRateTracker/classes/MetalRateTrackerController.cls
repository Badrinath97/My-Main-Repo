/**
 * Thin @AuraEnabled facade for the metalRateTracker LWC. No business logic:
 * delegates to MetalRateService and turns exceptions into readable
 * AuraHandledExceptions.
 */
public with sharing class MetalRateTrackerController {
  /** Not cacheable: read again after every refresh and save. */
  @AuraEnabled
  public static List<MetalRateData> getRates() {
    try {
      return MetalRateService.getRates();
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  /** True when missing history is being loaded in the background. */
  @AuraEnabled
  public static Boolean refresh() {
    try {
      return MetalRateService.refresh();
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  @AuraEnabled
  public static void saveActual(
    String metal,
    Date rateDate,
    Decimal ratePerGram
  ) {
    try {
      MetalRateService.saveActual(metal, rateDate, ratePerGram);
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  /** DML errors use getDmlMessage(0) so the user sees just the rule's text. */
  private static AuraHandledException toAuraException(Exception e) {
    String message = e instanceof DmlException
      ? ((DmlException) e).getDmlMessage(0)
      : e.getMessage();
    AuraHandledException auraException = new AuraHandledException(message);
    auraException.setMessage(message);
    return auraException;
  }
}
