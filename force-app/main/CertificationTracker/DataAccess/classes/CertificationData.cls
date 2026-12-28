/**
 * Data class (DTO) for one certification in the Certification Tracker.
 *
 * The LWC only sees these camelCase properties, never field API names, so
 * fields can be renamed or added without touching the UI.
 *
 * Costs: costUsd is the listed price in US dollars, costInr what it really
 * cost in rupees (card conversion and taxes included). Both are plain
 * Numbers rather than Currency fields so they always mean dollars and
 * rupees, whatever the org's currency is. A free certification has neither.
 *
 * Reimbursed: a paid certification someone paid you back for. The amounts
 * are kept as entered (they are still the price of the certification), but
 * it costs you nothing, so totals count it as zero. A free one is never
 * reimbursed.
 *
 * Regular price: a free certification can record what it costs once its
 * free period ends (optional). A paid one never has it: its cost is the price.
 *
 * To-do (planned): a certification you plan to take next. It has no earnedOn
 * date (targetDate, optional, is when you aim to take it), its cost is the
 * expected price (costInr optional) and it is never reimbursed. Untick
 * planned and enter earnedOn once you pass.
 */
public class CertificationData {
  public static final String FREE = 'Free';
  public static final String PAID = 'Paid';

  @AuraEnabled
  public Id id { get; set; }
  /** e.g. "Salesforce Certified Platform Developer I". */
  @AuraEnabled
  public String name { get; set; }
  /** Platform__c value, e.g. Salesforce, AWS. */
  @AuraEnabled
  public String platform { get; set; }
  /** Area_of_Expertise__c value, e.g. Development. */
  @AuraEnabled
  public String areaOfExpertise { get; set; }
  /** Role__c value, e.g. Developer. */
  @AuraEnabled
  public String role { get; set; }
  /** Level__c value, e.g. Associate. */
  @AuraEnabled
  public String level { get; set; }
  /** Empty while the certification is on the To-do list. */
  @AuraEnabled
  public Date earnedOn { get; set; }
  /** True for a certification on the To-do list (not taken yet). */
  @AuraEnabled
  public Boolean planned { get; set; }
  /** To-do only, optional: the date you aim to take it by. */
  @AuraEnabled
  public Date targetDate { get; set; }
  /** 'Free' or 'Paid'. */
  @AuraEnabled
  public String costType { get; set; }
  @AuraEnabled
  public Decimal costUsd { get; set; }
  @AuraEnabled
  public Decimal costInr { get; set; }
  /** True when a paid certification was paid back to you. */
  @AuraEnabled
  public Boolean reimbursed { get; set; }
  /** Optional https link to the badge image shown on the card. */
  @AuraEnabled
  public String badgeImageUrl { get; set; }
  /**
   * Free certifications only, optional: the price in US dollars once the
   * free period ends, i.e. what taking it for free saved you.
   */
  @AuraEnabled
  public Decimal regularPriceUsd { get; set; }

  /** Used when the LWC sends a certification to save. */
  public CertificationData() {
  }

  /** Maps a queried record. */
  public CertificationData(Certification__c rec) {
    this.id = rec.Id;
    this.name = rec.Name;
    this.platform = rec.Platform__c;
    this.areaOfExpertise = rec.Area_of_Expertise__c;
    this.role = rec.Role__c;
    this.level = rec.Level__c;
    this.earnedOn = rec.Earned_On__c;
    this.planned = rec.Planned__c == true;
    this.targetDate = rec.Target_Date__c;
    this.costType = rec.Cost_Type__c;
    this.costUsd = rec.Cost_USD__c;
    this.costInr = rec.Cost_INR__c;
    this.reimbursed = rec.Reimbursed__c == true;
    this.badgeImageUrl = rec.Badge_Image_URL__c;
    this.regularPriceUsd = rec.Regular_Price_USD__c;
  }

  public Boolean isPaid() {
    return this.costType == PAID;
  }

  public Boolean isPlanned() {
    return this.planned == true;
  }

  /**
   * Maps back to an SObject for DML. The name is trimmed; a free
   * certification's amounts and Reimbursed are cleared so a Paid -> Free
   * edit cannot leave a stale price or reimbursement behind. Likewise a
   * To-do certification keeps no earned date or reimbursement, and an
   * earned one no target date.
   */
  public Certification__c toRecord() {
    Boolean paid = isPaid();
    Boolean todo = isPlanned();
    return new Certification__c(
      Id = this.id,
      Name = this.name?.trim(),
      Platform__c = this.platform,
      Area_of_Expertise__c = this.areaOfExpertise,
      Role__c = this.role,
      Level__c = this.level,
      Planned__c = todo,
      Earned_On__c = todo ? null : this.earnedOn,
      Target_Date__c = todo ? this.targetDate : null,
      Cost_Type__c = this.costType,
      Cost_USD__c = paid ? this.costUsd?.setScale(2) : null,
      Cost_INR__c = paid ? this.costInr?.setScale(2) : null,
      Reimbursed__c = paid && !todo && this.reimbursed == true,
      Regular_Price_USD__c = paid ? null : this.regularPriceUsd?.setScale(2),
      Badge_Image_URL__c = String.isBlank(this.badgeImageUrl)
        ? null
        : this.badgeImageUrl.trim()
    );
  }
}
