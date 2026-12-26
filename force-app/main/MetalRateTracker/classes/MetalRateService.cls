/**
 * Service layer for the Metal Rate Tracker: works out the local rates, fetches
 * new prices and saves the actual rates entered by hand.
 *
 * A day without an actual rate is estimated as spot price + local adjustment.
 * The adjustment is how far the actual rate was above spot on the latest day,
 * up to that one, that has both. Days before the first such day use the first;
 * with none at all, it comes from Metal_Rate_Setting__mdt.
 */
public with sharing class MetalRateService {
  /**
   * Days of history the sync keeps complete. One callout per metal and day:
   * three metals for 30 days stays under Salesforce's limit of 100.
   */
  public static final Integer HISTORY_DAYS = 30;
  /**
   * A refresh by a user also loads history when more days than this are
   * missing. Odd days are never published, so a few gaps are normal.
   */
  private static final Integer NORMAL_GAPS = 7;
  private static final Integer DAYS_SHOWN = 365;

  private static MetalRateSelector selector = new MetalRateSelector();

  /** Business-rule failures; the message is shown to the user as is. */
  public class MetalRateException extends Exception {
  }

  // -------------------------------------------------------------- reading

  /** The last year of rates for every metal, oldest first. */
  public static List<MetalRateData> getRates() {
    List<Metal_Rate__c> calibrations = selector.selectCalibrations();
    List<MetalRateData> result = new List<MetalRateData>();
    for (
      Metal_Rate__c rec : selector.selectSince(today().addDays(-DAYS_SHOWN))
    ) {
      result.add(new MetalRateData(rec, adjustmentFor(rec, calibrations)));
    }
    return result;
  }

  private static Decimal adjustmentFor(
    Metal_Rate__c rec,
    List<Metal_Rate__c> calibrations
  ) {
    Metal_Rate__c best;
    // Latest first, so this stops at the first one on or before the day, or
    // is left with the earliest one after it.
    for (Metal_Rate__c calibration : calibrations) {
      if (calibration.Metal__c != rec.Metal__c) {
        continue;
      }
      best = calibration;
      if (calibration.Rate_Date__c <= rec.Rate_Date__c) {
        break;
      }
    }
    return best == null
      ? selector.selectDefaultAdjustment(rec.Metal__c)
      : (best.Actual_Per_Gram__c / best.Spot_Per_Gram__c - 1) * 100;
  }

  // ------------------------------------------------------------- fetching

  /**
   * Fetches today's live price. Returns true when it also started loading
   * missing history in the background.
   */
  public static Boolean refresh() {
    saveSpot(
      toRecords(
        today(),
        MetalRateClient.fetchLive(),
        MetalRateClient.LIVE_SOURCE
      )
    );
    if (missingPrices().size() <= NORMAL_GAPS) {
      return false;
    }
    AsyncOptions options = new AsyncOptions();
    options.DuplicateSignature = QueueableDuplicateSignature.Builder()
      .addString('MetalRateSyncJob')
      .build();
    try {
      System.enqueueJob(new MetalRateSyncJob(), options);
    } catch (DuplicateMessageException e) {
      // Already queued by an earlier click: its result is just as good.
    }
    return true;
  }

  /**
   * The metals without a spot price on each past day in the history window,
   * newest day first. Complete days are left out.
   */
  public static Map<Date, Set<String>> missingPrices() {
    Date today = today();
    Set<String> known = selector.selectKeysWithSpot(
      today.addDays(-HISTORY_DAYS)
    );
    Map<Date, Set<String>> missing = new Map<Date, Set<String>>();
    for (Integer i = 1; i <= HISTORY_DAYS; i++) {
      Date day = today.addDays(-i);
      Set<String> metals = new Set<String>();
      for (String metal : MetalRateClient.SYMBOLS.keySet()) {
        if (!known.contains(keyOf(metal, day))) {
          metals.add(metal);
        }
      }
      if (!metals.isEmpty()) {
        missing.put(day, metals);
      }
    }
    return missing;
  }

  public static List<Metal_Rate__c> toRecords(
    Date day,
    Map<String, Decimal> prices,
    String source
  ) {
    List<Metal_Rate__c> records = new List<Metal_Rate__c>();
    for (String metal : prices.keySet()) {
      records.add(
        new Metal_Rate__c(
          Rate_Key__c = keyOf(metal, day),
          Metal__c = metal,
          Rate_Date__c = day,
          Spot_Per_Gram__c = prices.get(metal),
          Source__c = source,
          Fetched_At__c = Datetime.now()
        )
      );
    }
    return records;
  }

  /**
   * Creates or updates the days by key, leaving any actual rate alone. System
   * mode: these are prices the tracker fetched, not user input, and the
   * scheduled job must not depend on the scheduler's field access.
   */
  public static void saveSpot(List<Metal_Rate__c> records) {
    Database.upsert(
      records,
      Metal_Rate__c.Rate_Key__c,
      true,
      AccessLevel.SYSTEM_MODE
    );
  }

  // --------------------------------------------------------- actual rates

  /** Saves the real local rate for a day; a null rate removes it. */
  public static void saveActual(String metal, Date day, Decimal ratePerGram) {
    if (!MetalRateClient.SYMBOLS.containsKey(metal)) {
      throw new MetalRateException('Choose gold, silver or platinum.');
    }
    if (day == null) {
      throw new MetalRateException('Enter the date of the rate.');
    }
    if (day > today()) {
      throw new MetalRateException('The date cannot be in the future.');
    }
    if (ratePerGram != null && ratePerGram <= 0) {
      throw new MetalRateException('The rate must be more than zero.');
    }
    Metal_Rate__c existing = selector.selectByKey(keyOf(metal, day));
    if (existing == null && ratePerGram == null) {
      return;
    }
    // Catches a price for 10 grams or a kilo, which would spoil later estimates.
    Decimal spot = existing?.Spot_Per_Gram__c;
    if (
      spot != null &&
      ratePerGram != null &&
      (ratePerGram < spot * 0.5 ||
      ratePerGram > spot * 2)
    ) {
      throw new MetalRateException(
        'That is too far from the global price of ₹' +
          spot.setScale(0).format() +
          ' per gram. Enter the rate for 1 gram' +
          (metal == MetalRateClient.GOLD ? ' of 24K gold.' : '.')
      );
    }
    Metal_Rate__c rec = existing == null
      ? new Metal_Rate__c(
          Rate_Key__c = keyOf(metal, day),
          Metal__c = metal,
          Rate_Date__c = day
        )
      : new Metal_Rate__c(Id = existing.Id);
    rec.Actual_Per_Gram__c = ratePerGram;
    upsert as user rec;
  }

  // -------------------------------------------------------------- helpers

  /** Today in India, whatever the user's or the server's time zone. */
  public static Date today() {
    return Date.valueOf(Datetime.now().format('yyyy-MM-dd', 'Asia/Kolkata'));
  }

  public static String keyOf(String metal, Date day) {
    return metal + '|' + String.valueOf(day);
  }
}
