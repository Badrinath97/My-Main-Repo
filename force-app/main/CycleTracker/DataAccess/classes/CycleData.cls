/**
 * Data class (DTO) for a period logged in the Cycle Tracker.
 *
 * Why the predictions are not here: cycle day, next period, ovulation and
 * the fertile window depend on "today" and on every logged period. The LWC
 * works them out in the browser (cycleTrackerUtils), so the page rolls over
 * at the user's local midnight without a server call or a scheduled job.
 *
 * Why a DTO at all: the LWC only sees these camelCase properties, never
 * field API names, so fields can be renamed or added without touching the UI.
 */
public class CycleData {
  @AuraEnabled
  public Id id { get; set; }
  /** The auto number, e.g. CYC-00012. Read only. */
  @AuraEnabled
  public String name { get; set; }
  /** First day of the period. */
  @AuraEnabled
  public Date startDate { get; set; }
  /** Last day of the period; null while it is still going on. */
  @AuraEnabled
  public Date endDate { get; set; }
  /** A Flow__c value: Spotting, Light, Medium or Heavy (optional). */
  @AuraEnabled
  public String flow { get; set; }
  @AuraEnabled
  public String notes { get; set; }

  /** Used when the LWC sends a period to save. */
  public CycleData() {
  }

  /** Maps a queried record. */
  public CycleData(Menstrual_Cycle__c rec) {
    this.id = rec.Id;
    this.name = rec.Name;
    this.startDate = rec.Start_Date__c;
    this.endDate = rec.End_Date__c;
    this.flow = rec.Flow__c;
    this.notes = rec.Notes__c;
  }

  /** Maps back to an SObject for DML; blank text becomes null. */
  public Menstrual_Cycle__c toRecord() {
    return new Menstrual_Cycle__c(
      Id = this.id,
      Start_Date__c = this.startDate,
      End_Date__c = this.endDate,
      Flow__c = String.isBlank(this.flow) ? null : this.flow,
      Notes__c = String.isBlank(this.notes) ? null : this.notes.trim()
    );
  }
}
