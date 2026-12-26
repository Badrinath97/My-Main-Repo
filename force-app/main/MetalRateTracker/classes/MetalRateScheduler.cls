/**
 * Runs MetalRateSyncJob on a schedule (see
 * scripts/apex/post-deploy/schedule-metal-rates.apex).
 *
 * The job is looked up by name on purpose: Salesforce blocks changes to every
 * class a scheduled class refers to, and this keeps the rest of the tracker
 * deployable while the schedule is active.
 */
public with sharing class MetalRateScheduler implements Schedulable {
  public void execute(SchedulableContext context) {
    System.enqueueJob(
      (Queueable) Type.forName('MetalRateSyncJob').newInstance()
    );
  }
}
