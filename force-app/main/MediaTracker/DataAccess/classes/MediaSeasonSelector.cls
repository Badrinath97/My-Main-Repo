/**
 * Selector for Media_Season__c. All queries run in USER_MODE; access to a
 * season follows access to its parent Media_Item__c (master-detail).
 */
public inherited sharing class MediaSeasonSelector {
  /** Seasons of the given items, ordered by item then season number. */
  public List<Media_Season__c> selectByMediaItemIds(Set<Id> mediaItemIds) {
    if (mediaItemIds == null || mediaItemIds.isEmpty()) {
      return new List<Media_Season__c>();
    }
    return [
      SELECT
        Id,
        Name,
        Entry_Type__c,
        Media_Item__c,
        Season_Number__c,
        Episode_Count__c,
        Episodes_Watched__c,
        Aired_Date__c,
        Completed_Date__c,
        Collection__c,
        Collection__r.Name,
        Collection_Order__c
      FROM Media_Season__c
      WHERE Media_Item__c IN :mediaItemIds
      WITH USER_MODE
      ORDER BY Media_Item__c, Season_Number__c ASC
    ];
  }

  /** Same as selectByMediaItemIds, grouped by parent item Id. */
  public Map<Id, List<Media_Season__c>> selectGroupedByMediaItem(
    Set<Id> mediaItemIds
  ) {
    Map<Id, List<Media_Season__c>> grouped = new Map<Id, List<Media_Season__c>>();
    for (Media_Season__c season : selectByMediaItemIds(mediaItemIds)) {
      if (!grouped.containsKey(season.Media_Item__c)) {
        grouped.put(season.Media_Item__c, new List<Media_Season__c>());
      }
      grouped.get(season.Media_Item__c).add(season);
    }
    return grouped;
  }

  /**
   * Ids of the running user's items that have a season or movie filed under
   * one of the given collections (a collection of its own, not the item's).
   */
  public Set<Id> selectItemIdsByCollections(Set<Id> collectionIds) {
    Set<Id> result = new Set<Id>();
    if (collectionIds == null || collectionIds.isEmpty()) {
      return result;
    }
    for (Media_Season__c season : [
      SELECT Media_Item__c
      FROM Media_Season__c
      WHERE
        Collection__c IN :collectionIds
        AND Media_Item__r.OwnerId = :UserInfo.getUserId()
      WITH USER_MODE
      LIMIT 2000
    ]) {
      result.add(season.Media_Item__c);
    }
    return result;
  }

  /**
   * The running user's seasons and movies that have a collection of their
   * own, with what is needed to count them (and tell if they are complete).
   */
  public List<Media_Season__c> selectWithOwnCollection() {
    return [
      SELECT Id, Collection__c, Episode_Count__c, Episodes_Watched__c
      FROM Media_Season__c
      WHERE
        Collection__c != NULL
        AND Media_Item__r.OwnerId = :UserInfo.getUserId()
      WITH USER_MODE
      LIMIT 5000
    ];
  }
}
