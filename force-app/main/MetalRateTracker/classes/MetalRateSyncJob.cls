/**
 * Fetches today's live price and fills in missing past days. Runs daily from
 * MetalRateScheduler, and from the tracker when there is no history yet.
 *
 * A service being down does not fail the job: whatever was fetched is saved
 * and the next run fills in the rest.
 */
public with sharing class MetalRateSyncJob implements Queueable, Database.AllowsCallouts {
  /** Callouts may take 120 seconds in total; three more can take 30. */
  private static final Integer MAX_MS = 80000;

  public void execute(QueueableContext context) {
    Long startedAt = System.currentTimeMillis();
    // All callouts come first: none are allowed after a save.
    List<Metal_Rate__c> records = new List<Metal_Rate__c>();
    try {
      records.addAll(
        MetalRateService.toRecords(
          MetalRateService.today(),
          MetalRateClient.fetchLive(),
          MetalRateClient.LIVE_SOURCE
        )
      );
    } catch (MetalRateClient.ClientException e) {
      System.debug(LoggingLevel.ERROR, e.getMessage());
    }
    try {
      Map<Date, Set<String>> missing = MetalRateService.missingPrices();
      for (Date day : missing.keySet()) {
        if (System.currentTimeMillis() - startedAt > MAX_MS) {
          break;
        }
        records.addAll(
          MetalRateService.toRecords(
            day,
            MetalRateClient.fetchForDay(day, missing.get(day)),
            MetalRateClient.DAILY_SOURCE
          )
        );
      }
    } catch (MetalRateClient.ClientException e) {
      System.debug(LoggingLevel.ERROR, e.getMessage());
    }
    MetalRateService.saveSpot(records);
  }
}
