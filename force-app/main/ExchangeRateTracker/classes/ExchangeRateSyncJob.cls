/**
 * Daily sync. A scheduled job cannot make callouts itself, so it queues Worker.
 * When Frankfurter is down the job shows as failed in Setup > Apex Jobs, and
 * the next run fills in the missing days.
 */
public with sharing class ExchangeRateSyncJob implements Schedulable {
  public void execute(SchedulableContext context) {
    System.enqueueJob(new Worker());
  }

  /** Separate, because one class cannot be both Schedulable and Queueable. */
  public with sharing class Worker implements Queueable, Database.AllowsCallouts {
    public void execute(QueueableContext context) {
      ExchangeRateService.sync();
    }
  }
}
