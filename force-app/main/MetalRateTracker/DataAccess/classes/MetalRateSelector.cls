/**
 * Selector for Metal_Rate__c and its settings. Rates are shared market data,
 * so unlike the other trackers there is no "mine" filter. Reads for a user run
 * in USER_MODE; the sync reads in system mode because it also runs for whoever
 * scheduled it, with or without the permission set.
 */
public inherited sharing class MetalRateSelector {
  /** Days that have a price, oldest first. */
  public List<Metal_Rate__c> selectSince(Date firstDay) {
    return [
      SELECT
        Metal__c,
        Rate_Date__c,
        Spot_Per_Gram__c,
        Actual_Per_Gram__c,
        Source__c,
        Fetched_At__c
      FROM Metal_Rate__c
      WHERE
        Rate_Date__c >= :firstDay
        AND (Spot_Per_Gram__c != NULL
        OR Actual_Per_Gram__c != NULL)
      WITH USER_MODE
      ORDER BY Rate_Date__c
      LIMIT 2000
    ];
  }

  /** Days with both prices, latest first: they show the local adjustment. */
  public List<Metal_Rate__c> selectCalibrations() {
    return [
      SELECT Metal__c, Rate_Date__c, Spot_Per_Gram__c, Actual_Per_Gram__c
      FROM Metal_Rate__c
      WHERE Spot_Per_Gram__c != NULL AND Actual_Per_Gram__c != NULL
      WITH USER_MODE
      ORDER BY Rate_Date__c DESC
      LIMIT 2000
    ];
  }

  /** The record for a metal and day, or null. */
  public Metal_Rate__c selectByKey(String rateKey) {
    List<Metal_Rate__c> records = [
      SELECT Id, Spot_Per_Gram__c
      FROM Metal_Rate__c
      WHERE Rate_Key__c = :rateKey
      WITH USER_MODE
      LIMIT 1
    ];
    return records.isEmpty() ? null : records[0];
  }

  /** Keys that already have a spot price. */
  public Set<String> selectKeysWithSpot(Date firstDay) {
    Set<String> keys = new Set<String>();
    for (Metal_Rate__c rec : [
      SELECT Rate_Key__c
      FROM Metal_Rate__c
      WHERE Rate_Date__c >= :firstDay AND Spot_Per_Gram__c != NULL
      WITH SYSTEM_MODE
      LIMIT 2000
    ]) {
      keys.add(rec.Rate_Key__c);
    }
    return keys;
  }

  /** The starting adjustment from custom metadata; 0 when not set up. */
  public Decimal selectDefaultAdjustment(String metal) {
    Metal_Rate_Setting__mdt setting = Metal_Rate_Setting__mdt.getInstance(
      metal
    );
    return setting == null ? 0 : setting.Local_Adjustment_Percent__c;
  }
}
