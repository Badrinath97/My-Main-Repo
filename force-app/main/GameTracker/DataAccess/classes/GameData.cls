/**
 * Data class (DTO) for one game in the Game Tracker.
 *
 * The LWC only sees these camelCase properties, never field API names, so
 * fields can be renamed or added without touching the UI.
 *
 * All three prices are optional and in Indian rupees.
 */
public class GameData {
  @AuraEnabled
  public Id id { get; set; }
  @AuraEnabled
  public String name { get; set; }
  /** Optional https link to the cover image. */
  @AuraEnabled
  public String imageUrl { get; set; }
  /** Platform__c value, e.g. Epic Games. */
  @AuraEnabled
  public String platform { get; set; }
  @AuraEnabled
  public Integer releaseYear { get; set; }
  @AuraEnabled
  public Boolean claimedFree { get; set; }
  /** Full price, without any discount. */
  @AuraEnabled
  public Decimal actualCost { get; set; }
  /** What it usually costs when it is on sale. */
  @AuraEnabled
  public Decimal regularSalePrice { get; set; }
  /** The least it has ever cost in a sale. */
  @AuraEnabled
  public Decimal lowestSalePrice { get; set; }

  /** Used when the LWC sends a game to save. */
  public GameData() {
  }

  /** Maps a queried record. */
  public GameData(Game__c rec) {
    this.id = rec.Id;
    this.name = rec.Name;
    this.imageUrl = rec.Image_URL__c;
    this.platform = rec.Platform__c;
    this.releaseYear = Integer.valueOf(rec.Release_Year__c);
    this.claimedFree = rec.Claimed_Free__c;
    this.actualCost = rec.Actual_Cost_INR__c;
    this.regularSalePrice = rec.Regular_Sale_Price_INR__c;
    this.lowestSalePrice = rec.Lowest_Sale_Price_INR__c;
  }

  /** Maps back to an SObject for DML. */
  public Game__c toRecord() {
    return new Game__c(
      Id = this.id,
      Name = this.name?.trim(),
      Image_URL__c = String.isBlank(this.imageUrl)
        ? null
        : this.imageUrl.trim(),
      Platform__c = this.platform,
      Release_Year__c = String.valueOf(this.releaseYear),
      Claimed_Free__c = this.claimedFree == true,
      Actual_Cost_INR__c = this.actualCost?.setScale(2),
      Regular_Sale_Price_INR__c = this.regularSalePrice?.setScale(2),
      Lowest_Sale_Price_INR__c = this.lowestSalePrice?.setScale(2)
    );
  }
}
