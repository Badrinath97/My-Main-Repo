/**
 * Data class (DTO) for a company in the Work Tracker, with its revisions.
 *
 * Durations and hikes are not here: they depend on "today" and on the other
 * companies, so the LWC works them out in the browser (workTrackerUtils).
 */
public class WorkExperienceData {
  @AuraEnabled
  public Id id { get; set; }
  @AuraEnabled
  public String company { get; set; }
  @AuraEnabled
  public Date joiningDate { get; set; }
  /** Last working day; null while still working there. */
  @AuraEnabled
  public Date relievingDate { get; set; }
  /** Designation on joining. */
  @AuraEnabled
  public String designation { get; set; }
  /** Yearly CTC on joining, in rupees. */
  @AuraEnabled
  public Decimal annualCtc { get; set; }
  /** Monthly take-home on joining, in rupees. */
  @AuraEnabled
  public Decimal monthlyTakeHome { get; set; }
  @AuraEnabled
  public String notes { get; set; }
  /** Appraisals and promotions, oldest first. Read only: saved one by one. */
  @AuraEnabled
  public List<WorkRevisionData> revisions { get; set; }

  /** Used when the LWC sends a company to save. */
  public WorkExperienceData() {
  }

  /** Maps a record queried by WorkExperienceSelector. */
  public WorkExperienceData(Work_Experience__c rec) {
    this.id = rec.Id;
    this.company = rec.Name;
    this.joiningDate = rec.Joining_Date__c;
    this.relievingDate = rec.Relieving_Date__c;
    this.designation = rec.Designation__c;
    this.annualCtc = rec.Annual_CTC__c;
    this.monthlyTakeHome = rec.Monthly_Take_Home__c;
    this.notes = rec.Notes__c;
    this.revisions = new List<WorkRevisionData>();
    for (Work_Revision__c revision : rec.Revisions__r) {
      this.revisions.add(new WorkRevisionData(revision));
    }
  }

  /** Maps back to an SObject for DML; blank text becomes null. */
  public Work_Experience__c toRecord() {
    return new Work_Experience__c(
      Id = this.id,
      Name = this.company.trim(),
      Joining_Date__c = this.joiningDate,
      Relieving_Date__c = this.relievingDate,
      Designation__c = this.designation.trim(),
      Annual_CTC__c = this.annualCtc,
      Monthly_Take_Home__c = this.monthlyTakeHome,
      Notes__c = String.isBlank(this.notes) ? null : this.notes.trim()
    );
  }
}
