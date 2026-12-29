/**
 * Reads USD to INR rates from Frankfurter (free, no key; nothing about the org
 * is sent). No DML and no SOQL. To change provider, change only this class and
 * the remote site setting.
 */
public with sharing class ExchangeRateApi {
  public static final String SOURCE = 'Frankfurter';
  private static final String ENDPOINT = 'https://api.frankfurter.dev/';
  private static final Integer TIMEOUT_MS = 20000;

  /** Rates could not be read; the message is shown to the user. */
  public class ExchangeRateException extends Exception {
  }

  /** Mirrors the JSON of the daily rates. */
  private class Response {
    String base;
    Map<String, Map<String, Decimal>> rates;
  }

  /**
   * Rupees per dollar for each day from the given one until the newest.
   * Weekends and bank holidays have no rate, so they are not included.
   */
  public static Map<Date, Decimal> fetchSince(Date firstDay) {
    return parse(
      get('v1/' + String.valueOf(firstDay) + '..?base=USD&symbols=INR')
    );
  }

  /**
   * The average rate of each month from the given one until now, keyed by the
   * first day of the month. Uses the US Federal Reserve's rates, because the
   * ones behind fetchSince start in 2000.
   */
  public static Map<Date, Decimal> fetchMonthlySince(Date firstMonth) {
    return parseMonthly(
      get(
        'v2/rates?base=USD&quotes=INR&providers=FRED&group=month&from=' +
        String.valueOf(firstMonth)
      )
    );
  }

  private static String get(String path) {
    HttpRequest request = new HttpRequest();
    request.setMethod('GET');
    request.setEndpoint(ENDPOINT + path);
    request.setTimeout(TIMEOUT_MS);
    HttpResponse response;
    try {
      response = new Http().send(request);
    } catch (CalloutException e) {
      throw new ExchangeRateException(
        'Could not reach ' + SOURCE + '. ' + e.getMessage()
      );
    }
    if (response.getStatusCode() != 200) {
      throw new ExchangeRateException(
        SOURCE +
          ' is not available right now (status ' +
          response.getStatusCode() +
          '). Try again later.'
      );
    }
    return response.getBody();
  }

  private static Map<Date, Decimal> parse(String body) {
    Map<Date, Decimal> rateByDay = new Map<Date, Decimal>();
    try {
      Response parsed = (Response) JSON.deserialize(body, Response.class);
      if (parsed.base == 'USD') {
        for (String day : parsed.rates.keySet()) {
          rateByDay.put(
            Date.valueOf(day),
            checked(parsed.rates.get(day).get('INR'))
          );
        }
      }
    } catch (Exception e) {
      throw unexpected();
    }
    if (rateByDay.isEmpty()) {
      throw unexpected();
    }
    return rateByDay;
  }

  private static Map<Date, Decimal> parseMonthly(String body) {
    Map<Date, Decimal> rateByMonth = new Map<Date, Decimal>();
    try {
      for (Object item : (List<Object>) JSON.deserializeUntyped(body)) {
        Map<String, Object> month = (Map<String, Object>) item;
        if (month.get('base') == 'USD' && month.get('quote') == 'INR') {
          rateByMonth.put(
            Date.valueOf((String) month.get('date')),
            // Through text, because a whole number arrives as an Integer.
            checked(Decimal.valueOf(String.valueOf(month.get('rate'))))
          );
        }
      }
    } catch (Exception e) {
      throw unexpected();
    }
    if (rateByMonth.isEmpty()) {
      throw unexpected();
    }
    return rateByMonth;
  }

  private static Decimal checked(Decimal rate) {
    if (rate == null || rate <= 0) {
      throw unexpected();
    }
    return rate;
  }

  private static ExchangeRateException unexpected() {
    return new ExchangeRateException(SOURCE + ' sent an unexpected reply.');
  }
}
