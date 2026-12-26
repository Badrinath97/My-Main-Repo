/**
 * Data class (DTO) for one metal's rate on one day in the Metal Rate Tracker.
 * Rates are rupees per gram of pure metal (24K gold); the LWC works out 22K,
 * 18K and other weights from them.
 */
public class MetalRateData {
  @AuraEnabled
  public String metal { get; set; }
  @AuraEnabled
  public Date rateDate { get; set; }
  /** Global spot price; null when only the actual rate is known. */
  @AuraEnabled
  public Decimal spotPerGram { get; set; }
  /** The local rate entered by hand; null when there is none. */
  @AuraEnabled
  public Decimal actualPerGram { get; set; }
  /** The rate to show: the actual one, or spot plus the local adjustment. */
  @AuraEnabled
  public Decimal ratePerGram { get; set; }
  @AuraEnabled
  public Boolean isEstimated { get; set; }
  @AuraEnabled
  public String source { get; set; }
  @AuraEnabled
  public Datetime fetchedAt { get; set; }

  public MetalRateData(Metal_Rate__c rec, Decimal adjustmentPercent) {
    this.metal = rec.Metal__c;
    this.rateDate = rec.Rate_Date__c;
    this.spotPerGram = rec.Spot_Per_Gram__c;
    this.actualPerGram = rec.Actual_Per_Gram__c;
    this.isEstimated = rec.Actual_Per_Gram__c == null;
    this.ratePerGram = this.isEstimated
      ? (rec.Spot_Per_Gram__c * (1 + adjustmentPercent / 100)).setScale(2)
      : rec.Actual_Per_Gram__c;
    this.source = rec.Source__c;
    this.fetchedAt = rec.Fetched_At__c;
  }
}
