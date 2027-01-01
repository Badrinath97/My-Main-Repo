/**
 * Service layer for the user's own sightings: reads, validates and saves.
 * The built-in historical accounts are not here; they ship with the LWC
 * (see mysteryCatalog).
 */
public with sharing class CreatureSightingService {
  private static final CreatureSightingSelector SELECTOR = new CreatureSightingSelector();

  /** Business-rule failures; the message is shown to the user as is. */
  public class CreatureSightingException extends Exception {
  }

  /** The running user's sightings, newest first. */
  public static List<CreatureSightingData> getSightings() {
    List<CreatureSightingData> result = new List<CreatureSightingData>();
    for (Creature_Sighting__c rec : SELECTOR.selectMine()) {
      result.add(new CreatureSightingData(rec));
    }
    return result;
  }

  /** Evidence__c values, in picklist order. */
  public static List<String> getEvidenceOptions() {
    List<String> result = new List<String>();
    for (
      Schema.PicklistEntry entry : Creature_Sighting__c.Evidence__c.getDescribe()
        .getPicklistValues()
    ) {
      if (entry.isActive()) {
        result.add(entry.getValue());
      }
    }
    return result;
  }

  /** Creates or updates one of the user's sightings. */
  public static CreatureSightingData saveSighting(
    CreatureSightingData sighting
  ) {
    validate(sighting);
    if (sighting.id != null) {
      requireMine(sighting.id);
    }
    Creature_Sighting__c rec = sighting.toRecord();
    upsert as user rec;
    return new CreatureSightingData(requireMine(rec.Id));
  }

  public static void deleteSighting(Id recordId) {
    delete as user requireMine(recordId);
  }

  private static void validate(CreatureSightingData sighting) {
    if (sighting == null) {
      throw new CreatureSightingException('No sighting was provided.');
    }
    if (String.isBlank(sighting.creature)) {
      throw new CreatureSightingException('Choose or type what was seen.');
    }
    if (String.isBlank(sighting.title)) {
      throw new CreatureSightingException('Give the sighting a title.');
    }
    if (sighting.seenOn == null) {
      throw new CreatureSightingException('Enter the date it was seen.');
    }
    if (sighting.seenOn > Date.today()) {
      throw new CreatureSightingException(
        'The date seen cannot be in the future.'
      );
    }
    if (String.isBlank(sighting.place)) {
      throw new CreatureSightingException('Enter where it was seen.');
    }
    if (!getEvidenceOptions().contains(sighting.evidence)) {
      throw new CreatureSightingException(
        'Choose what the sighting is based on.'
      );
    }
  }

  private static Creature_Sighting__c requireMine(Id recordId) {
    Creature_Sighting__c rec = SELECTOR.selectById(recordId);
    if (rec == null) {
      throw new CreatureSightingException(
        'Sighting not found or you do not have access to it.'
      );
    }
    return rec;
  }
}
