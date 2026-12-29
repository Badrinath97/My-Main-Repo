/**
 * Test double for Trailhead, plus the test user. Badges are served in two
 * pages, in the same JSON shape as the real API.
 */
@IsTest
public class TrailheadApiMock implements HttpCalloutMock {
  public static final String TEST_USER_LAST_NAME = 'TrailheadTrackerTestUser';

  public Integer statusCode = 200;
  /** When set, returned for every request. */
  public String body;
  public String badgeOneTitle = 'Apex Basics';
  /** False: the second badge arrives without details, as Trailhead sometimes does. */
  public Boolean hasBadgeTwoDetails = true;
  public Boolean hasBadgeTwo = true;
  public Boolean hasCredential = true;

  public HttpResponse respond(HttpRequest request) {
    HttpResponse response = new HttpResponse();
    response.setStatusCode(statusCode);
    response.setBody(body ?? bodyFor(request.getBody()));
    return response;
  }

  private String bodyFor(String requestBody) {
    if (!requestBody.contains('earnedAwards')) {
      return profileBody();
    }
    Map<String, Object> payload = (Map<String, Object>) JSON.deserializeUntyped(
      requestBody
    );
    Map<String, Object> variables = (Map<String, Object>) payload.get(
      'variables'
    );
    if (variables.get('cursor') == null) {
      return awardsBody(
        '{"node":{"id":"a1","award":{"title":"' +
          badgeOneTitle +
          '","type":"MODULE","icon":"https://res.cloudinary.com/a1.png","content":null}}}',
        hasBadgeTwo
      );
    }
    Assert.areEqual('next', variables.get('cursor'));
    return awardsBody(
      '{"node":{"id":"a2","award":' +
        (hasBadgeTwoDetails
          ? '{"title":"Apex Specialist","type":"SUPERBADGE","icon":"http://insecure.example.com/a2.png","content":{"webUrl":"https://trailhead.salesforce.com/a2","description":"Prove it."}}'
          : 'null') +
        '}}',
      false
    );
  }

  private static String awardsBody(String edges, Boolean hasNextPage) {
    return '{"data":{"profile":{"earnedAwards":{"edges":[' +
      edges +
      '],"pageInfo":{"endCursor":"next","hasNextPage":' +
      hasNextPage +
      '}}}}}';
  }

  private String profileBody() {
    return '{"data":{"profile":{"trailheadStats":{"earnedPointsSum":74575,"earnedBadgesCount":102,"superbadgeCount":2,"completedTrailCount":13,' +
      '"rank":{"title":"Ranger","imageUrl":"https://res.cloudinary.com/ranger.png"},' +
      '"nextRank":{"title":"Double Star Ranger","requiredPointsSum":100000,"requiredBadgesCount":200}},' +
      '"earnedSkills":[{"earnedPointsSum":12535,"skill":{"name":"Apex"}}],' +
      '"credential":' +
      (hasCredential
        ? '{"certifications":[{"title":"Salesforce Certified Platform Developer","product":"Platform","publicDescription":"Builds apps.","logoUrl":"https://drm.my.salesforce.com/logo","infoUrl":"https://trailheadacademy.salesforce.com/x","dateCompleted":"2026-4-18","maintenanceDueDate":"2027-12-3","status":{"title":"Active"}}]}'
        : 'null') +
      '}}}';
  }

  /** A Standard User whose access comes only from the permission set. */
  public static void createTrackerUser() {
    String unique = String.valueOf(Math.abs(Crypto.getRandomLong()));
    User u = new User(
      LastName = TEST_USER_LAST_NAME,
      Alias = 'trailtrk',
      Email = 'trailheadtracker' + unique + '@example.com',
      Username = 'trailheadtracker' + unique + '@example.com.test',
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
        WHERE Name = 'Trailhead_Tracker_User'
        LIMIT 1
      ]
      .Id
    );
  }

  public static User getTrackerUser() {
    return [SELECT Id FROM User WHERE LastName = :TEST_USER_LAST_NAME LIMIT 1];
  }
}
