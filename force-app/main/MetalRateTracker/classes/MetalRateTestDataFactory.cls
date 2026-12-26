/**
 * Test data for the Metal Rate Tracker tests: a Standard User with the
 * Metal_Rate_Tracker_User permission set, saved rates and a fake of both
 * price services.
 */
@IsTest
public class MetalRateTestDataFactory {
  /** One troy ounce in grams, so a price of N * this is N rupees a gram. */
  public static final Decimal OUNCE = 31.1034768;

  public static User createTrackerUser() {
    Profile standardProfile = [
      SELECT Id
      FROM Profile
      WHERE Name = 'Standard User'
      LIMIT 1
    ];
    String unique = String.valueOf(Math.abs(Crypto.getRandomLong()));
    User u = new User(
      LastName = 'MetalRateTestUser',
      Alias = 'mtltrk',
      Email = 'metalrate' + unique + '@example.com',
      Username = 'metalrate' + unique + '@example.com.test',
      ProfileId = standardProfile.Id,
      TimeZoneSidKey = 'Asia/Kolkata',
      LocaleSidKey = 'en_IN',
      EmailEncodingKey = 'UTF-8',
      LanguageLocaleKey = 'en_US'
    );
    insert u;
    PermissionSet ps = [
      SELECT Id
      FROM PermissionSet
      WHERE Name = 'Metal_Rate_Tracker_User'
      LIMIT 1
    ];
    insert new PermissionSetAssignment(
      AssigneeId = u.Id,
      PermissionSetId = ps.Id
    );
    return u;
  }

  /** Saves a day `daysAgo` with a gold spot price and optional actual rate. */
  public static void saveGold(Integer daysAgo, Decimal spot, Decimal actual) {
    Date day = MetalRateService.today().addDays(-daysAgo);
    insert as system new Metal_Rate__c(
      Rate_Key__c = MetalRateService.keyOf('Gold', day),
      Metal__c = 'Gold',
      Rate_Date__c = day,
      Spot_Per_Gram__c = spot,
      Actual_Per_Gram__c = actual
    );
  }

  /** Gold is 10,000, silver 100 and platinum 4,000 rupees a gram, every day. */
  public class PriceServices implements HttpCalloutMock {
    public Integer liveStatus = 200;
    public Integer dailyStatus = 200;
    public String liveCurrency = 'INR';
    /** Replaces the live reply's body when set. */
    public String liveBody;
    /** The daily service has nothing for this day. */
    public Date unpublishedDay;
    /** The daily service has no platinum for this day. */
    public Date dayWithoutPlatinum;

    public HttpResponse respond(HttpRequest request) {
      String url = request.getEndpoint();
      String symbol = url.containsIgnoreCase('xau')
        ? 'xau'
        : (url.containsIgnoreCase('xag') ? 'xag' : 'xpt');
      Decimal perOunce =
        new Map<String, Integer>{ 'xau' => 10000, 'xag' => 100, 'xpt' => 4000 }
          .get(symbol) * OUNCE;
      HttpResponse response = new HttpResponse();
      if (url.startsWith('https://api.gold-api.com/')) {
        response.setStatusCode(liveStatus);
        response.setBody(
          liveBody != null
            ? liveBody
            : JSON.serialize(
                new Map<String, Object>{
                  'currency' => liveCurrency,
                  'price' => perOunce
                }
              )
        );
        return response;
      }
      Boolean isMissing =
        isFor(url, unpublishedDay) ||
        (symbol == 'xpt' && isFor(url, dayWithoutPlatinum));
      response.setStatusCode(isMissing ? 404 : dailyStatus);
      response.setBody(
        JSON.serialize(
          new Map<String, Object>{
            symbol => new Map<String, Object>{ 'inr' => perOunce }
          }
        )
      );
      return response;
    }

    private Boolean isFor(String url, Date day) {
      return day != null && url.contains(String.valueOf(day));
    }
  }
}
