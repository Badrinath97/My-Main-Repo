/**
 * Reads a public Trailhead profile. No DML and no SOQL.
 *
 * This is the API behind the public profile page. It needs no login, but
 * Salesforce does not document it, so it can change without notice.
 */
public with sharing class TrailheadApi {
  private static final String ENDPOINT = 'https://profile.api.trailhead.com/graphql';
  private static final Integer TIMEOUT_MS = 20000;
  /** Above 50 per page, Trailhead returns some badges without their details. */
  private static final Integer PAGE_SIZE = 25;
  /** Stays below the limit of 100 callouts per transaction. */
  private static final Integer MAX_PAGES = 90;

  private static final String PROFILE_QUERY =
    'query($slug: String) { profile(slug: $slug) { ... on PublicProfile {' +
    ' trailheadStats { earnedPointsSum earnedBadgesCount superbadgeCount completedTrailCount' +
    ' rank { title imageUrl }' +
    ' nextRank { title requiredPointsSum requiredBadgesCount } }' +
    ' earnedSkills { earnedPointsSum skill { name } }' +
    ' credential { certifications { title product publicDescription logoUrl infoUrl' +
    ' dateCompleted maintenanceDueDate status { title } } }' +
    ' } } }';
  private static final String AWARDS_QUERY =
    'query($slug: String, $count: Int, $cursor: String) {' +
    ' profile(slug: $slug) { ... on PublicProfile {' +
    ' earnedAwards(first: $count, after: $cursor) {' +
    ' edges { node { id award { title type icon content { webUrl description } } } }' +
    ' pageInfo { endCursor hasNextPage } } } } }';

  /** Trailhead could not be read; the message is shown to the user. */
  public class TrailheadException extends Exception {
  }

  // The classes below mirror the JSON that Trailhead returns.
  private class Response {
    Data data;
    List<ResponseError> errors;
  }
  private class ResponseError {
    ErrorDetails extensions;
  }
  private class ErrorDetails {
    String code;
  }
  private class Data {
    PublicProfile profile;
  }
  public class PublicProfile {
    public Stats trailheadStats;
    public List<EarnedSkill> earnedSkills;
    public Credential credential;
    public AwardPage earnedAwards;
  }
  public class Stats {
    public Integer earnedPointsSum;
    public Integer earnedBadgesCount;
    public Integer superbadgeCount;
    public Integer completedTrailCount;
    public Rank rank;
    public Rank nextRank;
  }
  public class Rank {
    public String title;
    public String imageUrl;
    public Integer requiredPointsSum;
    public Integer requiredBadgesCount;
  }
  public class EarnedSkill {
    public Integer earnedPointsSum;
    public Skill skill;
  }
  public class Skill {
    public String name;
  }
  public class Credential {
    public List<Certification> certifications;
  }
  public class Certification {
    public String title;
    public String product;
    public String publicDescription;
    public String logoUrl;
    public String infoUrl;
    /** Not zero-padded, e.g. 2026-7-4. */
    public String dateCompleted;
    public String maintenanceDueDate;
    public CertificationStatus status;
  }
  public class CertificationStatus {
    public String title;
  }
  public class AwardPage {
    public List<AwardEdge> edges;
    public PageInfo pageInfo;
  }
  public class AwardEdge {
    public EarnedAward node;
  }
  public class PageInfo {
    public String endCursor;
    public Boolean hasNextPage;
  }
  public class EarnedAward {
    public String id;
    /** Null when Trailhead left the details out. */
    public Award award;
  }
  public class Award {
    public String title;
    public String type;
    public String icon;
    public AwardContent content;
  }
  public class AwardContent {
    public String webUrl;
    public String description;
  }

  /** Everything read in one sync. */
  public class Snapshot {
    public PublicProfile profile;
    /** Every badge, newest first. */
    public List<EarnedAward> awards = new List<EarnedAward>();
  }

  public static Snapshot fetch(String slug) {
    Snapshot result = new Snapshot();
    result.profile = send(
      PROFILE_QUERY,
      new Map<String, Object>{ 'slug' => slug }
    );
    // A private profile matches no "PublicProfile" fields.
    if (result.profile.trailheadStats == null) {
      throw new TrailheadException(
        'Trailhead did not share this profile. Check that it is set to public.'
      );
    }
    String cursor;
    for (Integer i = 0; i < MAX_PAGES; i++) {
      AwardPage page = send(
          AWARDS_QUERY,
          new Map<String, Object>{
            'slug' => slug,
            'count' => PAGE_SIZE,
            'cursor' => cursor
          }
        )
        .earnedAwards;
      if (page?.edges == null || page.pageInfo == null) {
        throw unexpected();
      }
      for (AwardEdge edge : page.edges) {
        if (edge.node?.id != null) {
          result.awards.add(edge.node);
        }
      }
      if (page.pageInfo.hasNextPage != true) {
        return result;
      }
      cursor = page.pageInfo.endCursor;
    }
    // A partial list would make the sync delete the badges that are missing.
    throw new TrailheadException('This profile has too many badges to sync.');
  }

  private static PublicProfile send(
    String query,
    Map<String, Object> variables
  ) {
    HttpRequest request = new HttpRequest();
    request.setMethod('POST');
    request.setEndpoint(ENDPOINT);
    request.setTimeout(TIMEOUT_MS);
    request.setHeader('Content-Type', 'application/json');
    request.setBody(
      JSON.serialize(
        new Map<String, Object>{ 'query' => query, 'variables' => variables }
      )
    );
    HttpResponse response;
    try {
      response = new Http().send(request);
    } catch (CalloutException e) {
      throw new TrailheadException(
        'Could not reach Trailhead. ' + e.getMessage()
      );
    }
    if (response.getStatusCode() != 200) {
      throw new TrailheadException(
        'Trailhead refused the request (status ' +
          response.getStatusCode() +
          '). Try again later.'
      );
    }
    Response parsed;
    try {
      parsed = (Response) JSON.deserialize(response.getBody(), Response.class);
    } catch (Exception e) {
      throw unexpected();
    }
    if (parsed?.data?.profile != null) {
      return parsed.data.profile;
    }
    if (parsed?.errors != null) {
      for (ResponseError error : parsed.errors) {
        if (error.extensions?.code == 'NOT_FOUND') {
          throw new TrailheadException(
            'No Trailhead profile was found with this link.'
          );
        }
      }
    }
    throw unexpected();
  }

  private static TrailheadException unexpected() {
    return new TrailheadException(
      'Trailhead sent an unexpected answer. Its API may have changed.'
    );
  }
}
