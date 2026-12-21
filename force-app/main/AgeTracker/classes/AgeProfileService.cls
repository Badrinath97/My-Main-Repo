/**
 * Service layer for the Age Tracker: reads, validates and saves people.
 * No SOQL (see AgeProfileSelector) and nothing UI-specific.
 *
 * The age itself is calculated in the LWC (see AgeProfileData for why).
 */
public with sharing class AgeProfileService {
  @TestVisible
  private static AgeProfileSelector selector = new AgeProfileSelector();

  /** Business-rule failures; the message is shown to the user as is. */
  public class AgeProfileException extends Exception {
  }

  /** The running user's people, by name. */
  public static List<AgeProfileData> getProfiles() {
    List<AgeProfileData> result = new List<AgeProfileData>();
    for (Age_Profile__c rec : selector.selectMine()) {
      result.add(new AgeProfileData(rec));
    }
    return result;
  }

  /**
   * Relationship__c values offered in the form, in picklist order. Read from
   * the field so adding a value in Setup needs no code change.
   */
  public static List<RelationshipOption> getRelationships() {
    List<RelationshipOption> result = new List<RelationshipOption>();
    for (
      Schema.PicklistEntry entry : Age_Profile__c.Relationship__c.getDescribe()
        .getPicklistValues()
    ) {
      if (entry.isActive()) {
        result.add(new RelationshipOption(entry.getLabel(), entry.getValue()));
      }
    }
    return result;
  }

  /**
   * Creates or updates a person. Checked here (as well as by the required
   * fields and validation rule) so the user gets one clear message instead
   * of a generic DML error.
   */
  public static AgeProfileData saveProfile(AgeProfileData profile) {
    if (profile == null) {
      throw new AgeProfileException('No person was provided.');
    }
    if (String.isBlank(profile.name)) {
      throw new AgeProfileException('Enter whose birthday this is.');
    }
    if (profile.birthDate == null) {
      throw new AgeProfileException('Enter a valid date of birth.');
    }
    // Date.today() is in the user's time zone, like the validation rule.
    if (profile.birthDate > Date.today()) {
      throw new AgeProfileException('Date of birth cannot be in the future.');
    }
    if (!isRelationship(profile.relationship)) {
      throw new AgeProfileException(
        'Choose how this person is related to you.'
      );
    }
    if (profile.id != null) {
      requireProfile(profile.id); // ownership check
    }
    Age_Profile__c rec = profile.toRecord();
    upsert as user rec;
    return new AgeProfileData(requireProfile(rec.Id));
  }

  /** Deletes one of the running user's people. */
  public static void deleteProfile(Id recordId) {
    delete as user requireProfile(recordId);
  }

  /** The running user's record, or an exception; another user's Id reads as "not found". */
  @TestVisible
  private static Age_Profile__c requireProfile(Id recordId) {
    Age_Profile__c rec = selector.selectById(recordId);
    if (rec == null) {
      throw new AgeProfileException(
        'Person not found or you do not have access to them.'
      );
    }
    return rec;
  }

  private static Boolean isRelationship(String value) {
    if (String.isBlank(value)) {
      return false;
    }
    for (RelationshipOption option : getRelationships()) {
      if (option.value == value) {
        return true;
      }
    }
    return false;
  }

  /** A label/value pair, shaped for lightning-combobox. */
  public class RelationshipOption {
    @AuraEnabled
    public String label;
    @AuraEnabled
    public String value;

    public RelationshipOption(String label, String value) {
      this.label = label;
      this.value = value;
    }
  }
}
