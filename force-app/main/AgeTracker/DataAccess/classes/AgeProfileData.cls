/**
 * Data class (DTO) for a person tracked by the Age Tracker.
 *
 * Why the age is not here: it changes every day. The LWC calculates years,
 * months and days from birthDate in the browser, so the card rolls over at
 * the user's local midnight without a server call, a scheduled job or a
 * formula field that would only be "today" in the org's time zone.
 *
 * Why the relation to me is not stored as a name: it is worked out in the
 * LWC (ageKinship) from the father / mother / spouse links, so adding one
 * person never leaves other people's relations out of date. `relationship`
 * holds "Self" for me, the kind of connection for people who are not family
 * (Friend, Colleague...), and for family a broad category kept for list
 * views and reports.
 *
 * Why a DTO at all: the LWC only sees these camelCase properties, never
 * field API names, so fields can be renamed or added without touching the UI.
 */
public class AgeProfileData {
  @AuraEnabled
  public Id id { get; set; }
  /** Who the birthday belongs to. */
  @AuraEnabled
  public String name { get; set; }
  @AuraEnabled
  public Date birthDate { get; set; }
  /** A Relationship__c value. */
  @AuraEnabled
  public String relationship { get; set; }
  @AuraEnabled
  public String notes { get; set; }
  /** Male, Female or null. */
  @AuraEnabled
  public String gender { get; set; }
  @AuraEnabled
  public Id fatherId { get; set; }
  @AuraEnabled
  public Id motherId { get; set; }
  @AuraEnabled
  public Id spouseId { get; set; }
  /** Passed away. Their age stops at deathDate (when known). */
  @AuraEnabled
  public Boolean deceased { get; set; }
  /** Optional, only kept when deceased. */
  @AuraEnabled
  public Date deathDate { get; set; }
  /**
   * Input only. When not null, exactly these people get this person as
   * their father (or mother, by gender) on save; others lose the link.
   * Null leaves everyone's parent links alone.
   */
  @AuraEnabled
  public List<Id> childIds { get; set; }

  /** Used when the LWC sends a person to save. */
  public AgeProfileData() {
  }

  /** Maps a queried record. */
  public AgeProfileData(Age_Profile__c rec) {
    this.id = rec.Id;
    this.name = rec.Name;
    this.birthDate = rec.Birth_Date__c;
    this.relationship = rec.Relationship__c;
    this.notes = rec.Notes__c;
    this.gender = rec.Gender__c;
    this.fatherId = rec.Father__c;
    this.motherId = rec.Mother__c;
    this.spouseId = rec.Spouse__c;
    this.deceased = rec.Deceased__c;
    this.deathDate = rec.Death_Date__c;
  }

  /** Maps back to an SObject for DML; text is trimmed, blanks become null. */
  public Age_Profile__c toRecord() {
    return new Age_Profile__c(
      Id = this.id,
      Name = this.name?.trim(),
      Birth_Date__c = this.birthDate,
      Relationship__c = this.relationship,
      Notes__c = String.isBlank(this.notes) ? null : this.notes.trim(),
      Gender__c = String.isBlank(this.gender) ? null : this.gender,
      Father__c = this.fatherId,
      Mother__c = this.motherId,
      Spouse__c = this.spouseId,
      Deceased__c = this.deceased == true,
      // A date of death only makes sense for someone who has passed away.
      Death_Date__c = this.deceased == true ? this.deathDate : null
    );
  }
}
