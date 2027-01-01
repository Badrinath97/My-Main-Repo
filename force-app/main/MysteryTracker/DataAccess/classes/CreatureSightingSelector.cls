/**
 * Selector for Creature_Sighting__c. Every query against the object lives
 * here. USER_MODE enforces permissions and sharing, and the owner filter
 * keeps the log personal even for an admin with View All.
 */
public inherited sharing class CreatureSightingSelector {
  /** The running user's sightings, newest first. */
  public List<Creature_Sighting__c> selectMine() {
    return [
      SELECT
        Id,
        Name,
        Creature__c,
        Sighting_Date__c,
        Location__c,
        Evidence__c,
        Notes__c
      FROM Creature_Sighting__c
      WHERE OwnerId = :UserInfo.getUserId()
      WITH USER_MODE
      ORDER BY Sighting_Date__c DESC, CreatedDate DESC
      LIMIT 2000
    ];
  }

  /** One of the running user's sightings, or null if missing or someone else's. */
  public Creature_Sighting__c selectById(Id recordId) {
    List<Creature_Sighting__c> records = [
      SELECT
        Id,
        Name,
        Creature__c,
        Sighting_Date__c,
        Location__c,
        Evidence__c,
        Notes__c
      FROM Creature_Sighting__c
      WHERE Id = :recordId AND OwnerId = :UserInfo.getUserId()
      WITH USER_MODE
      LIMIT 1
    ];
    return records.isEmpty() ? null : records[0];
  }
}
