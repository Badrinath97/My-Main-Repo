/**
 * Data class (DTO) for an appraisal or promotion in the Work Tracker.
 *
 * Only what changed is stored: a blank designation, CTC or take-home means
 * "same as before". The previous salary, hike percentage and hike amount are
 * worked out in the LWC (workTrackerUtils), so they can never disagree with
 * the salaries themselves.
 */
public class WorkRevisionData {
  @AuraEnabled
  public Id id { get; set; }
  /** The company (Work_Experience__c) it belongs to. */
  @AuraEnabled
  public Id experienceId { get; set; }
  @AuraEnabled
  public Date effectiveDate { get; set; }
  /** New designation; null when it did not change. */
  @AuraEnabled
  public String designation { get; set; }
  /** Revised yearly CTC in rupees; null when it did not change. */
  @AuraEnabled
  public Decimal annualCtc { get; set; }
  /** Revised monthly take-home in rupees; null when not given. */
  @AuraEnabled
  public Decimal monthlyTakeHome { get; set; }
  @AuraEnabled
  public String notes { get; set; }

  /** Used when the LWC sends a revision to save. */
  public WorkRevisionData() {
  }

  /** Maps a queried record. */
  public WorkRevisionData(Work_Revision__c rec) {
    this.id = rec.Id;
    this.experienceId = rec.Work_Experience__c;
    this.effectiveDate = rec.Effective_Date__c;
    this.designation = rec.Designation__c;
    this.annualCtc = rec.Annual_CTC__c;
    this.monthlyTakeHome = rec.Monthly_Take_Home__c;
    this.notes = rec.Notes__c;
  }

  /** Maps back to an SObject for DML; blank text becomes null. */
  public Work_Revision__c toRecord() {
    Work_Revision__c rec = new Work_Revision__c(
      Id = this.id,
      Effective_Date__c = this.effectiveDate,
      Designation__c = String.isBlank(this.designation)
        ? null
        : this.designation.trim(),
      Annual_CTC__c = this.annualCtc,
      Monthly_Take_Home__c = this.monthlyTakeHome,
      Notes__c = String.isBlank(this.notes) ? null : this.notes.trim()
    );
    // The company can only be set on create (not a reparentable relationship).
    if (this.id == null) {
      rec.Work_Experience__c = this.experienceId;
    }
    return rec;
  }
}
