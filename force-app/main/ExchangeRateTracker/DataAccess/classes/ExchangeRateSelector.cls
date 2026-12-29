/**
 * Selector for Exchange_Rate__c, in user mode. Unlike the other trackers it is
 * not limited to the running user's records: rates are the same for everyone.
 */
public inherited sharing class ExchangeRateSelector {
  /** Oldest first. */
  public List<Exchange_Rate__c> selectSince(Date firstDay) {
    return [
      SELECT Id, Rate_Date__c, Rate__c, Source__c, Fetched_At__c
      FROM Exchange_Rate__c
      WHERE Rate_Date__c >= :firstDay
      WITH USER_MODE
      ORDER BY Rate_Date__c ASC
      LIMIT 1000
    ];
  }

  /** The newest day with a rate, or null when nothing is saved yet. */
  public Date selectNewestDay() {
    List<Exchange_Rate__c> records = [
      SELECT Rate_Date__c
      FROM Exchange_Rate__c
      WITH USER_MODE
      ORDER BY Rate_Date__c DESC
      LIMIT 1
    ];
    return records.isEmpty() ? null : records[0].Rate_Date__c;
  }
}
