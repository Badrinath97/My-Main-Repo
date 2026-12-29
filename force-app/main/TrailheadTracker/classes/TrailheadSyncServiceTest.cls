/**
 * Sync tests. A test cannot make a callout after its own DML, so tests that
 * need an earlier sync insert its records in seed() before Test.startTest().
 */
@IsTest
private class TrailheadSyncServiceTest {
  @TestSetup
  static void setup() {
    TrailheadApiMock.createTrackerUser();
  }

  /** A profile with both badges and the certification already synced. */
  private static Trailhead_Profile__c seed(String slug) {
    Trailhead_Profile__c profile = new Trailhead_Profile__c(
      Name = slug,
      Points__c = 1
    );
    insert as user profile;
    List<Trailhead_Award__c> awards = new List<Trailhead_Award__c>();
    for (
      String key : new List<String>{
        'a1',
        'a2',
        'Salesforce Certified Platform Developer'
      }
    ) {
      awards.add(
        new Trailhead_Award__c(
          Name = 'Old ' + key.left(10),
          Trailhead_Profile__c = profile.Id,
          Award_Key__c = profile.Id + ':' + key,
          Type__c = key.length() > 2 ? 'CERTIFICATION' : 'MODULE'
        )
      );
    }
    insert as user awards;
    return profile;
  }

  @IsTest
  static void connectCopiesTheWholeProfile() {
    Test.setMock(HttpCalloutMock.class, new TrailheadApiMock());
    System.runAs(TrailheadApiMock.getTrackerUser()) {
      Assert.isNull(TrailheadSyncService.getProfile());
      Test.startTest();
      TrailheadProfileData data = TrailheadSyncService.connect(
        'https://www.salesforce.com/trailblazer/jane?ref=x'
      );
      Test.stopTest();

      Assert.areEqual('jane', data.slug);
      Assert.areEqual(74575, data.points);
      Assert.areEqual(102, data.badges);
      Assert.areEqual(2, data.superbadges);
      Assert.areEqual(13, data.trails);
      Assert.areEqual('Ranger', data.rank);
      Assert.areEqual('Double Star Ranger', data.nextRank);
      Assert.areEqual(100000, data.nextRankPoints);
      Assert.areEqual(200, data.nextRankBadges);
      Assert.isNotNull(data.lastSynced);
      Assert.isNull(data.syncError);
      Assert.areEqual('Apex', data.skills[0].name);
      Assert.areEqual(12535, data.skills[0].points);

      Assert.areEqual(2, data.awards.size(), 'Both pages are read');
      Assert.areEqual('Apex Basics', data.awards[0].name);
      Assert.areEqual('Apex Specialist', data.awards[1].name);
      Assert.isNull(data.awards[1].imageUrl, 'Only https links are kept');

      Assert.areEqual(1, data.certifications.size());
      Assert.areEqual('Platform', data.certifications[0].product);
      Assert.areEqual(
        Date.newInstance(2026, 4, 18),
        data.certifications[0].earnedOn
      );
      Assert.areEqual(
        Date.newInstance(2027, 12, 3),
        data.certifications[0].maintenanceDueOn
      );
    }
  }

  @IsTest
  static void syncUpdatesInsteadOfDuplicating() {
    TrailheadApiMock mock = new TrailheadApiMock();
    mock.badgeOneTitle = 'Apex Basics (new title)';
    Test.setMock(HttpCalloutMock.class, mock);
    System.runAs(TrailheadApiMock.getTrackerUser()) {
      seed('jane');
      Test.startTest();
      TrailheadProfileData data = TrailheadSyncService.sync();
      Test.stopTest();
      Assert.areEqual(74575, data.points);
      Assert.areEqual(2, data.awards.size());
      Assert.areEqual('Apex Basics (new title)', data.awards[0].name);
      Assert.areEqual(1, data.certifications.size());
    }
  }

  @IsTest
  static void badgesNoLongerOnTrailheadAreDeleted() {
    TrailheadApiMock mock = new TrailheadApiMock();
    mock.hasBadgeTwo = false;
    Test.setMock(HttpCalloutMock.class, mock);
    System.runAs(TrailheadApiMock.getTrackerUser()) {
      seed('jane');
      Test.startTest();
      TrailheadProfileData data = TrailheadSyncService.sync();
      Test.stopTest();
      Assert.areEqual(1, data.awards.size());
      Assert.areEqual('Apex Basics', data.awards[0].name);
    }
  }

  @IsTest
  static void detailsThatTrailheadLeavesOutAreNotLost() {
    TrailheadApiMock mock = new TrailheadApiMock();
    mock.hasBadgeTwoDetails = false;
    mock.hasCredential = false;
    Test.setMock(HttpCalloutMock.class, mock);
    System.runAs(TrailheadApiMock.getTrackerUser()) {
      seed('jane');
      Test.startTest();
      TrailheadProfileData data = TrailheadSyncService.sync();
      Test.stopTest();
      Assert.areEqual(2, data.awards.size());
      Assert.areEqual(1, data.certifications.size());
    }
  }

  @IsTest
  static void switchingProfileReplacesTheOldBadges() {
    TrailheadApiMock mock = new TrailheadApiMock();
    mock.hasBadgeTwoDetails = false;
    mock.hasCredential = false;
    Test.setMock(HttpCalloutMock.class, mock);
    System.runAs(TrailheadApiMock.getTrackerUser()) {
      seed('someone-else');
      Test.startTest();
      TrailheadProfileData data = TrailheadSyncService.connect('jane');
      Test.stopTest();
      Assert.areEqual('jane', data.slug);
      Assert.areEqual(1, data.awards.size());
      Assert.areEqual(0, data.certifications.size());
      Assert.areEqual(1, [SELECT COUNT() FROM Trailhead_Profile__c]);
    }
  }

  @IsTest
  static void failedSyncKeepsTheEarlierData() {
    TrailheadApiMock mock = new TrailheadApiMock();
    mock.statusCode = 503;
    Test.setMock(HttpCalloutMock.class, mock);
    System.runAs(TrailheadApiMock.getTrackerUser()) {
      seed('jane');
      Test.startTest();
      TrailheadProfileData data = TrailheadSyncService.sync();
      Test.stopTest();
      Assert.areEqual(1, data.points);
      Assert.areEqual(2, data.awards.size());
      Assert.isTrue(data.syncError.contains('503'), data.syncError);
    }
  }

  @IsTest
  static void unreadableProfilesAreExplained() {
    Map<String, String> messageByBody = new Map<String, String>{
      '{"errors":[{"extensions":{"code":"NOT_FOUND"}}],"data":null}' => 'No Trailhead profile was found',
      '{"data":{"profile":{}}}' => 'set to public',
      '{"errors":[{"message":"Query is too complex"}]}' => 'unexpected answer',
      '<html>' => 'unexpected answer'
    };
    System.runAs(TrailheadApiMock.getTrackerUser()) {
      Test.startTest();
      for (String body : messageByBody.keySet()) {
        TrailheadApiMock mock = new TrailheadApiMock();
        mock.body = body;
        Test.setMock(HttpCalloutMock.class, mock);
        try {
          TrailheadSyncService.connect('jane');
          Assert.fail('Should fail for ' + body);
        } catch (TrailheadApi.TrailheadException e) {
          Assert.isTrue(
            e.getMessage().contains(messageByBody.get(body)),
            e.getMessage()
          );
        }
      }
      Test.stopTest();
      Assert.isNull(TrailheadSyncService.getProfile(), 'Nothing is saved');
    }
  }

  @IsTest
  static void readsTheNameFromALink() {
    for (
      String link : new List<String>{
        'jane-doe',
        ' https://www.salesforce.com/trailblazer/jane-doe/ ',
        'https://www.salesforce.com/trailblazer/jane-doe#badges'
      }
    ) {
      Assert.areEqual('jane-doe', TrailheadSyncService.slugFrom(link));
    }
    for (String link : new List<String>{ null, '', 'jane doe', 'x"}' }) {
      try {
        TrailheadSyncService.slugFrom(link);
        Assert.fail('Should reject ' + link);
      } catch (TrailheadApi.TrailheadException e) {
        Assert.isTrue(e.getMessage().startsWith('Enter your Trailhead'));
      }
    }
  }

  @IsTest
  static void queuedJobSyncs() {
    Test.setMock(HttpCalloutMock.class, new TrailheadApiMock());
    System.runAs(TrailheadApiMock.getTrackerUser()) {
      seed('jane');
      Test.startTest();
      System.enqueueJob(new TrailheadSyncJob.Worker());
      Test.stopTest();
      Assert.areEqual(74575, TrailheadSyncService.getProfile().points);
    }
  }

  @IsTest
  static void scheduledJobQueuesTheSync() {
    Test.setMock(HttpCalloutMock.class, new TrailheadApiMock());
    System.runAs(TrailheadApiMock.getTrackerUser()) {
      seed('jane');
      Test.startTest();
      new TrailheadSyncJob().execute((SchedulableContext) null);
      Test.stopTest();
      Assert.areEqual(74575, TrailheadSyncService.getProfile().points);
    }
  }
}
