/**
 * Thin @AuraEnabled facade for the exchangeRateTracker LWC. No business logic:
 * delegates to ExchangeRateService and turns exceptions into readable
 * AuraHandledExceptions.
 */
public with sharing class ExchangeRateTrackerController {
  /** Not cacheable: read again after every refresh. */
  @AuraEnabled
  public static List<ExchangeRateData> getRates() {
    try {
      return ExchangeRateService.getRates();
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  /** Monthly averages since 1995. Makes a callout, but saves nothing. */
  @AuraEnabled
  public static List<ExchangeRateData> getMonthlyHistory() {
    try {
      return ExchangeRateService.getMonthlyHistory();
    } catch (Exception e) {
      throw toAuraException(e);
    }
  }

  @AuraEnabled
  public static List<ExchangeRateData> refresh() {
    try {
      return ExchangeRateService.sync();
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
