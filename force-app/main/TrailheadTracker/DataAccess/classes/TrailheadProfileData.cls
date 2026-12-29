/** Data class (DTO) for the synced profile shown in the Trailhead Tracker. */
public class TrailheadProfileData {
  /** The last part of the profile link, e.g. "jane" in .../trailblazer/jane. */
  @AuraEnabled
  public String slug { get; set; }
  @AuraEnabled
  public Integer points { get; set; }
  @AuraEnabled
  public Integer badges { get; set; }
  @AuraEnabled
  public Integer superbadges { get; set; }
  @AuraEnabled
  public Integer trails { get; set; }
  @AuraEnabled
  public String rank { get; set; }
  @AuraEnabled
  public String rankImageUrl { get; set; }
  /** Null at the highest rank, like the two below. */
  @AuraEnabled
  public String nextRank { get; set; }
  @AuraEnabled
  public Integer nextRankPoints { get; set; }
  @AuraEnabled
  public Integer nextRankBadges { get; set; }
  @AuraEnabled
  public Datetime lastSynced { get; set; }
  /** Why the latest sync failed; null when it worked. */
  @AuraEnabled
  public String syncError { get; set; }
  @AuraEnabled
  public List<Skill> skills { get; set; }
  /** Badges, newest first. */
  @AuraEnabled
  public List<TrailheadAwardData> awards { get; set; }
  @AuraEnabled
  public List<TrailheadAwardData> certifications { get; set; }

  public class Skill {
    @AuraEnabled
    public String name { get; set; }
    @AuraEnabled
    public Integer points { get; set; }

    public Skill(String name, Integer points) {
      this.name = name;
      this.points = points;
    }
  }

  public TrailheadProfileData(
    Trailhead_Profile__c rec,
    List<Trailhead_Award__c> awardRecords
  ) {
    this.slug = rec.Name;
    this.points = Integer.valueOf(rec.Points__c);
    this.badges = Integer.valueOf(rec.Badges__c);
    this.superbadges = Integer.valueOf(rec.Superbadges__c);
    this.trails = Integer.valueOf(rec.Trails__c);
    this.rank = rec.Rank__c;
    this.rankImageUrl = rec.Rank_Image_URL__c;
    this.nextRank = rec.Next_Rank__c;
    this.nextRankPoints = Integer.valueOf(rec.Next_Rank_Points__c);
    this.nextRankBadges = Integer.valueOf(rec.Next_Rank_Badges__c);
    this.lastSynced = rec.Last_Synced__c;
    this.syncError = rec.Last_Sync_Error__c;
    this.skills = String.isBlank(rec.Skills__c)
      ? new List<Skill>()
      : (List<Skill>) JSON.deserialize(rec.Skills__c, List<Skill>.class);
    this.awards = new List<TrailheadAwardData>();
    this.certifications = new List<TrailheadAwardData>();
    for (Trailhead_Award__c award : awardRecords) {
      if (award.Type__c == TrailheadAwardData.CERTIFICATION) {
        this.certifications.add(new TrailheadAwardData(award));
      } else {
        this.awards.add(new TrailheadAwardData(award));
      }
    }
  }
}
