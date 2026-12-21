/**
 * Data class (DTO) for a person tracked by the Age Tracker.
 *
 * Why the age is not here: it changes every day. The LWC calculates years,
 * months and days from birthDate in the browser, so the card rolls over at
 * the user's local midnight without a server call, a scheduled job or a
 * formula field that would only be "today" in the org's time zone.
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
  /** How the person is related to the user, a Relationship__c value. */
  @AuraEnabled
  public String relationship { get; set; }
  @AuraEnabled
  public String notes { get; set; }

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
  }

  /** Maps back to an SObject for DML; text is trimmed, blank notes become null. */
  public Age_Profile__c toRecord() {
    return new Age_Profile__c(
      Id = this.id,
      Name = this.name?.trim(),
      Birth_Date__c = this.birthDate,
      Relationship__c = this.relationship,
      Notes__c = String.isBlank(this.notes) ? null : this.notes.trim()
    );
  }
}
