/**
 * Service, client and job tests. User-facing calls run as a Standard User with
 * only the tracker's permission set.
 */
@IsTest
private class MetalRateServiceTest {
  private static final Date TODAY = MetalRateService.today();

  private static void useServices(
    MetalRateTestDataFactory.PriceServices services
  ) {
    Test.setMock(HttpCalloutMock.class, services);
  }

  @IsTest
  static void estimatesFromTheSettingUntilAnActualRateExists() {
    Decimal percent = Metal_Rate_Setting__mdt.getInstance('Gold')
      .Local_Adjustment_Percent__c;
    System.runAs(MetalRateTestDataFactory.createTrackerUser()) {
      MetalRateTestDataFactory.saveGold(0, 10000, null);
      MetalRateData rate = MetalRateService.getRates()[0];
      Assert.isTrue(rate.isEstimated);
      Assert.areEqual(10000 * (1 + percent / 100), rate.ratePerGram);
    }
  }

  @IsTest
  static void actualRatesCorrectTheEstimatesAroundThem() {
    System.runAs(MetalRateTestDataFactory.createTrackerUser()) {
      MetalRateTestDataFactory.saveGold(4, 10000, null);
      MetalRateTestDataFactory.saveGold(3, 10000, 11000);
      MetalRateTestDataFactory.saveGold(2, 20000, null);
      MetalRateTestDataFactory.saveGold(1, 10000, 12000);
      MetalRateTestDataFactory.saveGold(0, 20000, null);
      List<Integer> rates = new List<Integer>();
      for (MetalRateData rate : MetalRateService.getRates()) {
        rates.add(rate.ratePerGram.intValue());
      }
      Assert.areEqual(
        new List<Integer>{ 11000, 11000, 22000, 12000, 24000 },
        rates
      );
    }
  }

  @IsTest
  static void refreshSavesTodayAndLoadsHistoryOnce() {
    MetalRateTestDataFactory.PriceServices services = new MetalRateTestDataFactory.PriceServices();
    services.unpublishedDay = TODAY.addDays(-5);
    services.dayWithoutPlatinum = TODAY.addDays(-2);
    useServices(services);
    System.runAs(MetalRateTestDataFactory.createTrackerUser()) {
      Test.startTest();
      Assert.isTrue(MetalRateService.refresh(), 'history should be loading');
      Test.stopTest();
      // 30 past days plus today for three metals, less the four unpublished.
      Assert.areEqual(89, MetalRateService.getRates().size());
      Assert.areEqual(
        new Map<Date, Set<String>>{
          TODAY.addDays(-2) => new Set<String>{ 'Platinum' },
          TODAY.addDays(-5) => new Set<String>{ 'Gold', 'Silver', 'Platinum' }
        },
        MetalRateService.missingPrices()
      );
    }
    Metal_Rate__c silver = [
      SELECT Spot_Per_Gram__c, Source__c
      FROM Metal_Rate__c
      WHERE Metal__c = 'Silver' AND Rate_Date__c = :TODAY
      WITH SYSTEM_MODE
    ];
    Assert.areEqual(100, silver.Spot_Per_Gram__c);
    Assert.areEqual(MetalRateClient.LIVE_SOURCE, silver.Source__c);
  }

  @IsTest
  static void refreshKeepsTheActualRateAndSkipsHistoryWhenComplete() {
    useServices(new MetalRateTestDataFactory.PriceServices());
    MetalRateTestDataFactory.saveGold(0, 9000, 11000);
    List<Metal_Rate__c> history = new List<Metal_Rate__c>();
    for (Integer i = 1; i <= MetalRateService.HISTORY_DAYS; i++) {
      history.addAll(
        MetalRateService.toRecords(
          TODAY.addDays(-i),
          new Map<String, Decimal>{
            'Gold' => 1,
            'Silver' => 1,
            'Platinum' => 1
          },
          'test'
        )
      );
    }
    MetalRateService.saveSpot(history);
    Test.startTest();
    Assert.isFalse(MetalRateService.refresh());
    Test.stopTest();
    Metal_Rate__c gold = [
      SELECT Spot_Per_Gram__c, Actual_Per_Gram__c
      FROM Metal_Rate__c
      WHERE Metal__c = 'Gold' AND Rate_Date__c = :TODAY
      WITH SYSTEM_MODE
    ];
    Assert.areEqual(10000, gold.Spot_Per_Gram__c);
    Assert.areEqual(11000, gold.Actual_Per_Gram__c);
  }

  @IsTest
  static void scheduledRunSavesWhatItCan() {
    MetalRateTestDataFactory.PriceServices services = new MetalRateTestDataFactory.PriceServices();
    services.liveStatus = 500;
    useServices(services);
    Test.startTest();
    new MetalRateScheduler().execute(null);
    Test.stopTest();
    Assert.areEqual(90, [SELECT COUNT() FROM Metal_Rate__c]);
    Assert.areEqual(
      0,
      [SELECT COUNT() FROM Metal_Rate__c WHERE Rate_Date__c = :TODAY]
    );
  }

  @IsTest
  static void dailyServiceDownStillSavesToday() {
    MetalRateTestDataFactory.PriceServices services = new MetalRateTestDataFactory.PriceServices();
    services.dailyStatus = 503;
    useServices(services);
    Test.startTest();
    System.enqueueJob(new MetalRateSyncJob());
    Test.stopTest();
    Assert.areEqual(3, [SELECT COUNT() FROM Metal_Rate__c]);
  }

  @IsTest
  static void badRepliesAreNeverSaved() {
    MetalRateTestDataFactory.PriceServices services = new MetalRateTestDataFactory.PriceServices();
    useServices(services);
    Test.startTest();
    services.liveCurrency = 'USD';
    assertRefreshFails('unexpected reply');
    for (
      String body : new List<String>{
        '<html>',
        '{"currency":"INR"}',
        '{"currency":"INR","price":0}'
      }
    ) {
      services.liveBody = body;
      assertRefreshFails('unexpected reply');
    }
    services.liveStatus = 429;
    assertRefreshFails('status 429');
    Test.stopTest();
    Assert.areEqual(0, [SELECT COUNT() FROM Metal_Rate__c]);
  }

  private static void assertRefreshFails(String expected) {
    try {
      MetalRateService.refresh();
      Assert.fail('Expected a failure: ' + expected);
    } catch (MetalRateClient.ClientException e) {
      Assert.isTrue(e.getMessage().contains(expected), e.getMessage());
    }
  }

  @IsTest
  static void actualRatesCanBeAddedChangedAndRemoved() {
    System.runAs(MetalRateTestDataFactory.createTrackerUser()) {
      MetalRateService.saveActual('Silver', TODAY, null);
      Assert.areEqual(0, MetalRateService.getRates().size());
      MetalRateService.saveActual('Silver', TODAY, 165);
      MetalRateService.saveActual('Silver', TODAY, 166.5);
      List<MetalRateData> rates = MetalRateService.getRates();
      Assert.areEqual(1, rates.size());
      Assert.areEqual(166.5, rates[0].ratePerGram);
      Assert.isFalse(rates[0].isEstimated);
      MetalRateService.saveActual('Silver', TODAY, null);
      Assert.areEqual(0, MetalRateService.getRates().size());
    }
  }

  @IsTest
  static void invalidActualRatesAreRejected() {
    System.runAs(MetalRateTestDataFactory.createTrackerUser()) {
      MetalRateTestDataFactory.saveGold(0, 10000, null);
      assertRejected('Copper', TODAY, 1, 'Choose gold, silver or platinum');
      assertRejected('Gold', null, 1, 'Enter the date');
      assertRejected('Gold', TODAY.addDays(1), 1, 'future');
      assertRejected('Gold', TODAY, 0, 'more than zero');
      assertRejected('Gold', TODAY, 127260, 'too far from the global price');
    }
  }

  private static void assertRejected(
    String metal,
    Date day,
    Decimal rate,
    String expected
  ) {
    try {
      MetalRateService.saveActual(metal, day, rate);
      Assert.fail('Expected a failure: ' + expected);
    } catch (MetalRateService.MetalRateException e) {
      Assert.isTrue(e.getMessage().contains(expected), e.getMessage());
    }
  }
}
