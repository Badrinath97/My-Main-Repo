/** Data class (DTO) for one badge or certification in the Trailhead Tracker. */
public class TrailheadAwardData {
  public static final String CERTIFICATION = 'CERTIFICATION';

  @AuraEnabled
  public Id id { get; set; }
  @AuraEnabled
  public String name { get; set; }
  /** Trailhead's own type, e.g. MODULE, or CERTIFICATION. */
  @AuraEnabled
  public String type { get; set; }
  @AuraEnabled
  public String imageUrl { get; set; }
  @AuraEnabled
  public String webUrl { get; set; }
  @AuraEnabled
  public String description { get; set; }
  /** Certifications only, like the three below. */
  @AuraEnabled
  public Date earnedOn { get; set; }
  @AuraEnabled
  public Date maintenanceDueOn { get; set; }
  @AuraEnabled
  public String status { get; set; }
  /** Trailhead's category, e.g. Platform or Service. */
  @AuraEnabled
  public String product { get; set; }

  public TrailheadAwardData(Trailhead_Award__c rec) {
    this.id = rec.Id;
    this.name = rec.Name;
    this.type = rec.Type__c;
    this.imageUrl = rec.Image_URL__c;
    this.webUrl = rec.Web_URL__c;
    this.description = rec.Description__c;
    this.earnedOn = rec.Earned_On__c;
    this.maintenanceDueOn = rec.Maintenance_Due_On__c;
    this.status = rec.Status__c;
    this.product = rec.Product__c;
  }
}
