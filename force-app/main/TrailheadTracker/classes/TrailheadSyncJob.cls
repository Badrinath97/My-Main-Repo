/**
 * Syncs the profile of the user who scheduled it. A scheduled job cannot make
 * callouts itself, so it queues Worker to do the sync.
 */
public with sharing class TrailheadSyncJob implements Schedulable {
  public void execute(SchedulableContext context) {
    System.enqueueJob(new Worker());
  }

  /** Separate, because one class cannot be both Schedulable and Queueable. */
  public with sharing class Worker implements Queueable, Database.AllowsCallouts {
    public void execute(QueueableContext context) {
      TrailheadSyncService.sync();
    }
  }
}
