/**
 * Controller tests: delegation works end to end and failures reach the LWC
 * with a readable message.
 */
@IsTest
private class MetalRateTrackerControllerTest {
  @IsTest
  static void delegatesToTheService() {
    Test.setMock(
      HttpCalloutMock.class,
      new MetalRateTestDataFactory.PriceServices()
    );
    System.runAs(MetalRateTestDataFactory.createTrackerUser()) {
      Test.startTest();
      Assert.isTrue(MetalRateTrackerController.refresh());
      Test.stopTest();
      MetalRateTrackerController.saveActual(
        'Gold',
        MetalRateService.today(),
        11800
      );
      Assert.areEqual(93, MetalRateTrackerController.getRates().size());
    }
  }

  @IsTest
  static void failuresBecomeReadableAuraExceptions() {
    MetalRateTestDataFactory.PriceServices services = new MetalRateTestDataFactory.PriceServices();
    services.liveStatus = 500;
    Test.setMock(HttpCalloutMock.class, services);
    try {
      MetalRateTrackerController.refresh();
      Assert.fail('Expected a failure');
    } catch (AuraHandledException e) {
      Assert.isTrue(e.getMessage().contains('not available right now'));
    }
    try {
      MetalRateTrackerController.saveActual('Gold', null, 1);
      Assert.fail('Expected a failure');
    } catch (AuraHandledException e) {
      Assert.areEqual('Enter the date of the rate.', e.getMessage());
    }
  }
}
