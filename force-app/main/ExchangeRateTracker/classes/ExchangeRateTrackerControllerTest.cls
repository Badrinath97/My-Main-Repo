/** Controller tests: delegation works and failures reach the LWC readably. */
@IsTest
private class ExchangeRateTrackerControllerTest {
  @TestSetup
  static void setup() {
    ExchangeRateApiMock.createTrackerUser();
  }

  @IsTest
  static void delegatesToTheService() {
    Test.setMock(HttpCalloutMock.class, new ExchangeRateApiMock());
    System.runAs(ExchangeRateApiMock.getTrackerUser()) {
      Assert.areEqual(0, ExchangeRateTrackerController.getRates().size());
      Test.startTest();
      Assert.areEqual(2, ExchangeRateTrackerController.refresh().size());
      Test.stopTest();
      Assert.areEqual(2, ExchangeRateTrackerController.getRates().size());
    }
  }

  @IsTest
  static void monthlyHistoryDelegatesAndReportsFailures() {
    ExchangeRateApiMock mock = new ExchangeRateApiMock();
    mock.body = '[{"date":"1995-01-01","base":"USD","quote":"INR","rate":31.374}]';
    Test.setMock(HttpCalloutMock.class, mock);
    System.runAs(ExchangeRateApiMock.getTrackerUser()) {
      Test.startTest();
      Assert.areEqual(
        1,
        ExchangeRateTrackerController.getMonthlyHistory().size()
      );
      mock.statusCode = 500;
      try {
        ExchangeRateTrackerController.getMonthlyHistory();
        Assert.fail('A failed callout should be reported');
      } catch (AuraHandledException e) {
        Assert.isTrue(e.getMessage().contains('status 500'), e.getMessage());
      }
      Test.stopTest();
    }
  }

  @IsTest
  static void failuresBecomeReadableAuraExceptions() {
    ExchangeRateApiMock mock = new ExchangeRateApiMock();
    mock.statusCode = 500;
    Test.setMock(HttpCalloutMock.class, mock);
    System.runAs(ExchangeRateApiMock.getTrackerUser()) {
      Test.startTest();
      try {
        ExchangeRateTrackerController.refresh();
        Assert.fail('A failed callout should be reported');
      } catch (AuraHandledException e) {
        Assert.isTrue(e.getMessage().contains('status 500'), e.getMessage());
      }
      Test.stopTest();
    }
  }

  @IsTest
  static void dmlErrorsShowOnlyTheRuleMessage() {
    try {
      insert new Exchange_Rate__c();
      Assert.fail('A rate needs a key and a date');
    } catch (DmlException e) {
      Assert.areEqual(
        e.getDmlMessage(0),
        ExchangeRateTrackerController.toAuraException(e).getMessage()
      );
    }
  }
}
