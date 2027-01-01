/**
 * Data class (DTO) for one of the user's own sightings. The LWC only sees
 * these camelCase properties, never field API names.
 */
public class CreatureSightingData {
  @AuraEnabled
  public Id id { get; set; }
  @AuraEnabled
  public String title { get; set; }
  /** A catalogue name, or anything the user typed. */
  @AuraEnabled
  public String creature { get; set; }
  @AuraEnabled
  public Date seenOn { get; set; }
  @AuraEnabled
  public String place { get; set; }
  /** An Evidence__c value. */
  @AuraEnabled
  public String evidence { get; set; }
  @AuraEnabled
  public String notes { get; set; }

  /** Used when the LWC sends a sighting to save. */
  public CreatureSightingData() {
  }

  /** Maps a queried record. */
  public CreatureSightingData(Creature_Sighting__c rec) {
    this.id = rec.Id;
    this.title = rec.Name;
    this.creature = rec.Creature__c;
    this.seenOn = rec.Sighting_Date__c;
    this.place = rec.Location__c;
    this.evidence = rec.Evidence__c;
    this.notes = rec.Notes__c;
  }

  /** Maps back to an SObject for DML; text is trimmed, blanks become null. */
  public Creature_Sighting__c toRecord() {
    return new Creature_Sighting__c(
      Id = this.id,
      Name = this.title?.trim(),
      Creature__c = this.creature?.trim(),
      Sighting_Date__c = this.seenOn,
      Location__c = this.place?.trim(),
      Evidence__c = this.evidence,
      Notes__c = String.isBlank(this.notes) ? null : this.notes.trim()
    );
  }
}
