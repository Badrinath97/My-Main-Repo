/**
 * Selector for Game__c. Every query against the object lives here.
 *
 * Same rules as the other trackers' selectors:
 *  - USER_MODE: the platform enforces object/field permissions and sharing.
 *  - OwnerId = running user: a personal list, even for an admin with View All.
 *  - inherited sharing: the calling service decides sharing.
 */
public inherited sharing class GameSelector {
  /** The running user's games, most recently added first. */
  public List<Game__c> selectMine() {
    return [
      SELECT
        Id,
        Name,
        Image_URL__c,
        Platform__c,
        Release_Year__c,
        Claimed_Free__c,
        Actual_Cost_INR__c,
        Regular_Sale_Price_INR__c,
        Lowest_Sale_Price_INR__c
      FROM Game__c
      WHERE OwnerId = :UserInfo.getUserId()
      WITH USER_MODE
      ORDER BY CreatedDate DESC, Name ASC, Id ASC
    ];
  }

  /** One of the running user's games, or null if missing or someone else's. */
  public Game__c selectById(Id recordId) {
    if (recordId == null) {
      return null;
    }
    List<Game__c> records = [
      SELECT
        Id,
        Name,
        Image_URL__c,
        Platform__c,
        Release_Year__c,
        Claimed_Free__c,
        Actual_Cost_INR__c,
        Regular_Sale_Price_INR__c,
        Lowest_Sale_Price_INR__c
      FROM Game__c
      WHERE Id = :recordId AND OwnerId = :UserInfo.getUserId()
      WITH USER_MODE
      LIMIT 1
    ];
    return records.isEmpty() ? null : records[0];
  }
}
