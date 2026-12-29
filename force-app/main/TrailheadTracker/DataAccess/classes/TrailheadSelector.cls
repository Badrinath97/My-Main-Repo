/**
 * Selector for Trailhead_Profile__c and Trailhead_Award__c. Same rules as the
 * other trackers' selectors: user mode, and only the running user's records.
 */
public inherited sharing class TrailheadSelector {
  /** The running user's profile, or null when none is connected yet. */
  public Trailhead_Profile__c selectMyProfile() {
    List<Trailhead_Profile__c> records = [
      SELECT
        Id,
        Name,
        Points__c,
        Badges__c,
        Superbadges__c,
        Trails__c,
        Rank__c,
        Rank_Image_URL__c,
        Next_Rank__c,
        Next_Rank_Points__c,
        Next_Rank_Badges__c,
        Skills__c,
        Last_Synced__c,
        Last_Sync_Error__c
      FROM Trailhead_Profile__c
      WHERE OwnerId = :UserInfo.getUserId()
      WITH USER_MODE
      ORDER BY CreatedDate, Id
      LIMIT 1
    ];
    return records.isEmpty() ? null : records[0];
  }

  /** The awards of a profile, in Trailhead's order (newest badge first). */
  public List<Trailhead_Award__c> selectAwards(Id profileId) {
    return [
      SELECT
        Id,
        Name,
        Award_Key__c,
        Type__c,
        Image_URL__c,
        Web_URL__c,
        Description__c,
        Earned_On__c,
        Maintenance_Due_On__c,
        Status__c,
        Product__c
      FROM Trailhead_Award__c
      WHERE
        Trailhead_Profile__c = :profileId
        AND Trailhead_Profile__r.OwnerId = :UserInfo.getUserId()
      WITH USER_MODE
      ORDER BY Sort_Order__c ASC, Name ASC
    ];
  }
}
