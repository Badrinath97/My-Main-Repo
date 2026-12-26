/**
 * Calls the two free price services (no key, nothing about the org is sent).
 * To change provider, change only this class and the remote site settings.
 *
 *   live     gold-api.com, the price right now
 *   by day   exchange-api (open source, CC0) through the jsDelivr CDN
 *
 * Both quote rupees per troy ounce; everything returned here is per gram,
 * keyed by metal.
 */
public inherited sharing class MetalRateClient {
  public static final String GOLD = 'Gold';
  public static final String SILVER = 'Silver';
  public static final String PLATINUM = 'Platinum';
  public static final Map<String, String> SYMBOLS = new Map<String, String>{
    GOLD => 'XAU',
    SILVER => 'XAG',
    PLATINUM => 'XPT'
  };
  public static final String LIVE_SOURCE = 'gold-api.com';
  public static final String DAILY_SOURCE = 'exchange-api';

  private static final Decimal GRAMS_PER_TROY_OUNCE = 31.1034768;
  private static final Integer TIMEOUT_MS = 10000;

  /** A price service could not be used; the message is shown to the user. */
  public class ClientException extends Exception {
  }

  public static Map<String, Decimal> fetchLive() {
    Map<String, Decimal> prices = new Map<String, Decimal>();
    for (String metal : SYMBOLS.keySet()) {
      Map<String, Object> body = get(
        'https://api.gold-api.com/price/' + SYMBOLS.get(metal) + '/INR',
        LIVE_SOURCE
      );
      // Guards against a price in dollars being stored as rupees.
      if (body?.get('currency') != 'INR') {
        throw unexpected(LIVE_SOURCE);
      }
      prices.put(metal, perGram(body.get('price'), LIVE_SOURCE));
    }
    return prices;
  }

  /**
   * Prices for one past day. A metal with nothing published for that day is
   * left out; this happens now and then, and to platinum more than the others.
   */
  public static Map<String, Decimal> fetchForDay(Date day, Set<String> metals) {
    Map<String, Decimal> prices = new Map<String, Decimal>();
    for (String metal : metals) {
      String symbol = SYMBOLS.get(metal).toLowerCase();
      Map<String, Object> body = get(
        'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@' +
          String.valueOf(day) +
          '/v1/currencies/' +
          symbol +
          '.json',
        DAILY_SOURCE
      );
      if (body == null) {
        continue;
      }
      Object rates = body.get(symbol);
      if (!(rates instanceof Map<String, Object>)) {
        throw unexpected(DAILY_SOURCE);
      }
      prices.put(
        metal,
        perGram(((Map<String, Object>) rates).get('inr'), DAILY_SOURCE)
      );
    }
    return prices;
  }

  /** The JSON body, or null for a 404. */
  private static Map<String, Object> get(String url, String source) {
    HttpRequest request = new HttpRequest();
    request.setMethod('GET');
    request.setEndpoint(url);
    request.setTimeout(TIMEOUT_MS);
    HttpResponse response;
    try {
      response = new Http().send(request);
    } catch (CalloutException e) {
      throw new ClientException(
        'Could not reach ' + source + '. ' + e.getMessage()
      );
    }
    if (response.getStatusCode() == 404) {
      return null;
    }
    if (response.getStatusCode() != 200) {
      throw new ClientException(
        source +
          ' is not available right now (status ' +
          response.getStatusCode() +
          '). Try again later.'
      );
    }
    try {
      return (Map<String, Object>) JSON.deserializeUntyped(response.getBody());
    } catch (Exception e) {
      throw unexpected(source);
    }
  }

  private static Decimal perGram(Object perOunce, String source) {
    Decimal price;
    try {
      price = Decimal.valueOf(String.valueOf(perOunce));
    } catch (Exception e) {
      throw unexpected(source);
    }
    if (price <= 0) {
      throw unexpected(source);
    }
    return price.divide(GRAMS_PER_TROY_OUNCE, 4);
  }

  private static ClientException unexpected(String source) {
    return new ClientException(source + ' sent an unexpected reply.');
  }
}
