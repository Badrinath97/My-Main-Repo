/** Data class (DTO) for the USD to INR rate of one day, or one month's average. */
public class ExchangeRateData {
  @AuraEnabled
  public Date rateDate { get; set; }
  /** Rupees for one dollar. */
  @AuraEnabled
  public Decimal rate { get; set; }
  @AuraEnabled
  public String source { get; set; }
  @AuraEnabled
  public Datetime fetchedAt { get; set; }

  public ExchangeRateData(Exchange_Rate__c record) {
    this.rateDate = record.Rate_Date__c;
    this.rate = record.Rate__c;
    this.source = record.Source__c;
    this.fetchedAt = record.Fetched_At__c;
  }

  /** A month's average, dated the first of the month. It is never saved. */
  public ExchangeRateData(Date month, Decimal averageRate) {
    this.rateDate = month;
    this.rate = averageRate;
  }
}
