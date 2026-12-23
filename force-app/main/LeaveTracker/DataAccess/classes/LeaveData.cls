/**
 * Data class (DTO) for a leave tracked by the Leave Tracker.
 *
 * Why the balances are not here: they depend on "today" (credits arrive at
 * the start of each quarter or half, and a booked leave becomes a taken one
 * on its first day). The LWC works them out in the browser from the leaves
 * and the policies in leaveTrackerUtils, so the page rolls over at the
 * user's local midnight without a server call or a scheduled job.
 *
 * Why a DTO at all: the LWC only sees these camelCase properties, never
 * field API names, so fields can be renamed or added without touching the UI.
 */
public class LeaveData {
  @AuraEnabled
  public Id id { get; set; }
  /** The auto number, e.g. LV-00012. Read only. */
  @AuraEnabled
  public String name { get; set; }
  /** A Leave_Type__c value: Planned, Sick, General, Privilege or My Day. */
  @AuraEnabled
  public String leaveType { get; set; }
  /** First day of the leave; decides the leave year it counts against. */
  @AuraEnabled
  public Date startDate { get; set; }
  /** Last day of the leave (same as startDate for one day). */
  @AuraEnabled
  public Date endDate { get; set; }
  /** Leave days used, in whole or half days. */
  @AuraEnabled
  public Decimal days { get; set; }
  @AuraEnabled
  public String notes { get; set; }

  /** Used when the LWC sends a leave to save. */
  public LeaveData() {
  }

  /** Maps a queried record. */
  public LeaveData(Leave__c rec) {
    this.id = rec.Id;
    this.name = rec.Name;
    this.leaveType = rec.Leave_Type__c;
    this.startDate = rec.Start_Date__c;
    this.endDate = rec.End_Date__c;
    this.days = rec.Days__c;
    this.notes = rec.Notes__c;
  }

  /** Maps back to an SObject for DML; notes are trimmed, blank becomes null. */
  public Leave__c toRecord() {
    return new Leave__c(
      Id = this.id,
      Leave_Type__c = this.leaveType,
      Start_Date__c = this.startDate,
      End_Date__c = this.endDate,
      Days__c = this.days,
      Notes__c = String.isBlank(this.notes) ? null : this.notes.trim()
    );
  }
}
