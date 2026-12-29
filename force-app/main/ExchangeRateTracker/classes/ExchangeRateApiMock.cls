/** Test double for Frankfurter, plus the test user. */
@IsTest
public class ExchangeRateApiMock implements HttpCalloutMock {
  public static final String TEST_USER_LAST_NAME = 'ExchangeRateTestUser';

  public Integer statusCode = 200;
  /** When set, returned instead of the rates. */
  public String body;
  public Boolean isUnreachable = false;
  public Map<Date, Decimal> rateByDay = new Map<Date, Decimal>{
    Date.today().addDays(-1) => 92.89,
    Date.today() => 93.58
  };
  /** The URL of the last request. */
  public String endpoint;

  public HttpResponse respond(HttpRequest request) {
    if (isUnreachable) {
      throw new CalloutException('Read timed out');
    }
    endpoint = request.getEndpoint();
    Map<String, Object> rates = new Map<String, Object>();
    for (Date day : rateByDay.keySet()) {
      rates.put(
        String.valueOf(day),
        new Map<String, Object>{ 'INR' => rateByDay.get(day) }
      );
    }
    HttpResponse response = new HttpResponse();
    response.setStatusCode(statusCode);
    response.setBody(
      body ??
        JSON.serialize(
          new Map<String, Object>{
            'amount' => 1.0,
            'base' => 'USD',
            'rates' => rates
          }
        )
    );
    return response;
  }

  /** A Standard User whose access comes only from the permission set. */
  public static void createTrackerUser() {
    String unique = String.valueOf(Math.abs(Crypto.getRandomLong()));
    User u = new User(
      LastName = TEST_USER_LAST_NAME,
      Alias = 'exchrate',
      Email = 'exchangerate' + unique + '@example.com',
      Username = 'exchangerate' + unique + '@example.com.test',
      ProfileId = [SELECT Id FROM Profile WHERE Name = 'Standard User' LIMIT 1]
      .Id,
      TimeZoneSidKey = 'Asia/Kolkata',
      LocaleSidKey = 'en_IN',
      EmailEncodingKey = 'UTF-8',
      LanguageLocaleKey = 'en_US'
    );
    insert u;
    insert new PermissionSetAssignment(
      AssigneeId = u.Id,
      PermissionSetId = [
        SELECT Id
        FROM PermissionSet
        WHERE Name = 'Exchange_Rate_Tracker_User'
        LIMIT 1
      ]
      .Id
    );
  }

  public static User getTrackerUser() {
    return [SELECT Id FROM User WHERE LastName = :TEST_USER_LAST_NAME LIMIT 1];
  }
}
