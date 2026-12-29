/** Service layer for the Exchange Rate Tracker: saves and reads daily rates. */
public with sharing class ExchangeRateService {
  /** Covers the longest chart period, one year, on the first sync. */
  @TestVisible
  private static final Integer HISTORY_DAYS = 366;
  /** Read again on every sync, in case a recent rate was corrected. */
  @TestVisible
  private static final Integer OVERLAP_DAYS = 7;
  private static final Date FIRST_MONTH = Date.newInstance(1995, 1, 1);
  private static ExchangeRateSelector selector = new ExchangeRateSelector();

  /** The saved rates of the last year, oldest first. No callout. */
  public static List<ExchangeRateData> getRates() {
    List<ExchangeRateData> rates = new List<ExchangeRateData>();
    for (
      Exchange_Rate__c record : selector.selectSince(
        Date.today().addDays(-HISTORY_DAYS)
      )
    ) {
      rates.add(new ExchangeRateData(record));
    }
    return rates;
  }

  /**
   * Monthly averages since 1995, oldest first. Read live and not saved: daily
   * records for these years would fill the storage of a small org.
   */
  public static List<ExchangeRateData> getMonthlyHistory() {
    Map<Date, Decimal> rateByMonth = ExchangeRateApi.fetchMonthlySince(
      FIRST_MONTH
    );
    List<Date> months = new List<Date>(rateByMonth.keySet());
    months.sort();
    List<ExchangeRateData> rates = new List<ExchangeRateData>();
    for (Date month : months) {
      rates.add(new ExchangeRateData(month, rateByMonth.get(month)));
    }
    return rates;
  }

  /**
   * Fetches the rates that are missing, or the whole last year the first time.
   * When they cannot be read, nothing changes and the exception says why.
   */
  public static List<ExchangeRateData> sync() {
    Date oldest = Date.today().addDays(-HISTORY_DAYS);
    Date firstDay = selector.selectNewestDay()?.addDays(-OVERLAP_DAYS);
    if (firstDay == null || firstDay < oldest) {
      firstDay = oldest;
    }
    Map<Date, Decimal> rateByDay = ExchangeRateApi.fetchSince(firstDay);
    List<Exchange_Rate__c> records = new List<Exchange_Rate__c>();
    for (Date day : rateByDay.keySet()) {
      records.add(
        new Exchange_Rate__c(
          Rate_Key__c = 'USD-INR|' + String.valueOf(day),
          Rate_Date__c = day,
          Rate__c = rateByDay.get(day),
          Source__c = ExchangeRateApi.SOURCE,
          Fetched_At__c = System.now()
        )
      );
    }
    // The key is unique, so a repeated sync updates a day, never doubles it.
    Database.upsert(
      records,
      Exchange_Rate__c.Rate_Key__c,
      AccessLevel.USER_MODE
    );
    return getRates();
  }
}
