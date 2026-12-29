/** Tests the sync end to end: API, service, selector and scheduled job. */
@IsTest
private class ExchangeRateServiceTest {
  @TestSetup
  static void setup() {
    ExchangeRateApiMock.createTrackerUser();
  }

  @IsTest
  static void firstSyncLoadsTheLastYear() {
    ExchangeRateApiMock mock = new ExchangeRateApiMock();
    Test.setMock(HttpCalloutMock.class, mock);
    System.runAs(ExchangeRateApiMock.getTrackerUser()) {
      Test.startTest();
      List<ExchangeRateData> rates = ExchangeRateService.sync();
      Test.stopTest();

      Assert.areEqual(2, rates.size());
      Assert.areEqual(Date.today().addDays(-1), rates[0].rateDate);
      Assert.areEqual(93.58, rates[1].rate, 'The newest rate comes last');
      Assert.areEqual('Frankfurter', rates[1].source);
      Assert.isNotNull(rates[1].fetchedAt);
    }
    String firstDay = String.valueOf(
      Date.today().addDays(-ExchangeRateService.HISTORY_DAYS)
    );
    Assert.areEqual(
      'https://api.frankfurter.dev/v1/' + firstDay + '..?base=USD&symbols=INR',
      mock.endpoint
    );
  }

  @IsTest
  static void laterSyncAsksOnlyForRecentDaysAndUpdatesThem() {
    ExchangeRateApiMock mock = new ExchangeRateApiMock();
    Test.setMock(HttpCalloutMock.class, mock);
    System.runAs(ExchangeRateApiMock.getTrackerUser()) {
      insertRate(Date.today().addDays(-1), 90);

      Test.startTest();
      List<ExchangeRateData> rates = ExchangeRateService.sync();
      Test.stopTest();

      Assert.areEqual(2, rates.size(), 'The saved day is not added twice');
      Assert.areEqual(92.89, rates[0].rate, 'A corrected rate is updated');
    }
    String firstDay = String.valueOf(
      Date.today().addDays(-1 - ExchangeRateService.OVERLAP_DAYS)
    );
    Assert.isTrue(mock.endpoint.contains('/' + firstDay + '..'), mock.endpoint);
  }

  @IsTest
  static void ratesOlderThanAYearAreNotShown() {
    ExchangeRateApiMock mock = new ExchangeRateApiMock();
    Test.setMock(HttpCalloutMock.class, mock);
    System.runAs(ExchangeRateApiMock.getTrackerUser()) {
      insertRate(Date.today().addDays(-500), 85);
      Assert.areEqual(0, ExchangeRateService.getRates().size());

      Test.startTest();
      Assert.areEqual(2, ExchangeRateService.sync().size());
      Test.stopTest();
    }
    String firstDay = String.valueOf(
      Date.today().addDays(-ExchangeRateService.HISTORY_DAYS)
    );
    Assert.isTrue(mock.endpoint.contains('/' + firstDay + '..'), mock.endpoint);
  }

  @IsTest
  static void failuresAreReadable() {
    ExchangeRateApiMock mock = new ExchangeRateApiMock();
    Test.setMock(HttpCalloutMock.class, mock);
    System.runAs(ExchangeRateApiMock.getTrackerUser()) {
      Test.startTest();
      mock.statusCode = 503;
      assertSyncFails('status 503');

      mock.statusCode = 200;
      for (
        String body : new List<String>{
          'not json',
          '{}',
          '{"base":"USD","rates":{}}',
          '{"base":"EUR","rates":{"2026-12-29":{"INR":99.9}}}',
          '{"base":"USD","rates":{"2026-12-29":{"INR":0}}}',
          '{"base":"USD","rates":{"2026-12-29":{"GBP":0.74}}}'
        }
      ) {
        mock.body = body;
        assertSyncFails('unexpected reply');
      }

      mock.isUnreachable = true;
      assertSyncFails('Could not reach Frankfurter');
      Test.stopTest();
      Assert.areEqual(0, ExchangeRateService.getRates().size());
    }
  }

  @IsTest
  static void monthlyHistoryStartsIn1995AndIsNotSaved() {
    ExchangeRateApiMock mock = new ExchangeRateApiMock();
    mock.body =
      '[{"date":"1995-02-01","base":"USD","quote":"INR","rate":31},' +
      '{"date":"1995-01-01","base":"USD","quote":"INR","rate":31.374}]';
    Test.setMock(HttpCalloutMock.class, mock);
    System.runAs(ExchangeRateApiMock.getTrackerUser()) {
      Test.startTest();
      List<ExchangeRateData> rates = ExchangeRateService.getMonthlyHistory();
      Test.stopTest();

      Assert.areEqual(2, rates.size());
      Assert.areEqual(Date.newInstance(1995, 1, 1), rates[0].rateDate);
      Assert.areEqual(31.374, rates[0].rate);
      Assert.areEqual(31, rates[1].rate, 'Whole numbers are read too');
      Assert.areEqual(0, [SELECT COUNT() FROM Exchange_Rate__c]);
    }
    Assert.isTrue(mock.endpoint.endsWith('from=1995-01-01'), mock.endpoint);
  }

  @IsTest
  static void unexpectedMonthlyRepliesAreReadable() {
    ExchangeRateApiMock mock = new ExchangeRateApiMock();
    Test.setMock(HttpCalloutMock.class, mock);
    Test.startTest();
    for (
      String body : new List<String>{
        'not json',
        '[]',
        '[{"date":"1995-01-01","base":"EUR","quote":"INR","rate":38}]',
        '[{"date":"1995-01-01","base":"USD","quote":"INR","rate":0}]',
        '[{"date":"1995-01-01","base":"USD","quote":"INR"}]'
      }
    ) {
      mock.body = body;
      try {
        ExchangeRateService.getMonthlyHistory();
        Assert.fail('Expected an error for: ' + body);
      } catch (ExchangeRateApi.ExchangeRateException e) {
        Assert.isTrue(e.getMessage().contains('unexpected reply'), body);
      }
    }
    Test.stopTest();
  }

  @IsTest
  static void scheduledJobQueuesTheSync() {
    Test.setMock(HttpCalloutMock.class, new ExchangeRateApiMock());
    System.runAs(ExchangeRateApiMock.getTrackerUser()) {
      Test.startTest();
      new ExchangeRateSyncJob().execute(null);
      Test.stopTest();
      Assert.areEqual(2, ExchangeRateService.getRates().size());
    }
  }

  private static void insertRate(Date day, Decimal rate) {
    insert as user new Exchange_Rate__c(
      Rate_Key__c = 'USD-INR|' + String.valueOf(day),
      Rate_Date__c = day,
      Rate__c = rate
    );
  }

  private static void assertSyncFails(String expected) {
    try {
      ExchangeRateService.sync();
      Assert.fail('Expected an error with: ' + expected);
    } catch (ExchangeRateApi.ExchangeRateException e) {
      Assert.isTrue(e.getMessage().contains(expected), e.getMessage());
    }
  }
}
