/** Controller tests: delegation works and failures reach the LWC readably. */
@IsTest
private class TrailheadTrackerControllerTest {
  @TestSetup
  static void setup() {
    TrailheadApiMock.createTrackerUser();
  }

  @IsTest
  static void delegatesToTheService() {
    Test.setMock(HttpCalloutMock.class, new TrailheadApiMock());
    System.runAs(TrailheadApiMock.getTrackerUser()) {
      Assert.isNull(TrailheadTrackerController.syncNow());
      Test.startTest();
      Assert.areEqual(
        'jane',
        TrailheadTrackerController.connectProfile('jane').slug
      );
      Test.stopTest();
      Assert.areEqual('Ranger', TrailheadTrackerController.getProfile().rank);
    }
  }

  @IsTest
  static void failuresBecomeReadableAuraExceptions() {
    System.runAs(TrailheadApiMock.getTrackerUser()) {
      try {
        TrailheadTrackerController.connectProfile('');
        Assert.fail('A blank link should fail');
      } catch (AuraHandledException e) {
        Assert.isTrue(e.getMessage().startsWith('Enter your Trailhead'));
      }
    }
  }

  @IsTest
  static void dmlErrorsShowOnlyTheRuleMessage() {
    try {
      insert new Trailhead_Award__c(Name = 'No profile');
      Assert.fail('An award needs a profile');
    } catch (DmlException e) {
      Assert.areEqual(
        e.getDmlMessage(0),
        TrailheadTrackerController.toAuraException(e).getMessage()
      );
    }
  }
}
