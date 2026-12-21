/**
 * Data class (DTO) for one deposit: money set aside on one day, recorded as
 * the number of notes of each denomination plus the value of loose coins.
 *
 * The amount is never typed in. It is worked out from the counts (by the
 * Amount__c formula on save, and by total() for validation) so the rupees
 * always match the notes in the jar.
 *
 * The LWC only sees these camelCase properties, never field API names.
 */
public class SavingsDepositData {
  @AuraEnabled
  public Id id { get; set; }
  /** The Savings Month this deposit belongs to (read only: set from savedOn). */
  @AuraEnabled
  public Id monthId { get; set; }
  @AuraEnabled
  public Date savedOn { get; set; }
  @AuraEnabled
  public Integer notes500 { get; set; }
  @AuraEnabled
  public Integer notes200 { get; set; }
  @AuraEnabled
  public Integer notes100 { get; set; }
  @AuraEnabled
  public Integer notes50 { get; set; }
  @AuraEnabled
  public Integer notes20 { get; set; }
  @AuraEnabled
  public Integer notes10 { get; set; }
  /** Value of loose coins in whole rupees (not the number of coins). */
  @AuraEnabled
  public Integer coins { get; set; }
  /** Read only: the Amount__c formula. */
  @AuraEnabled
  public Decimal amount { get; set; }
  @AuraEnabled
  public String remarks { get; set; }

  /** Used when the LWC sends a deposit to save. */
  public SavingsDepositData() {
  }

  /** Maps a queried record; blank counts read as 0. */
  public SavingsDepositData(Savings_Deposit__c rec) {
    this.id = rec.Id;
    this.monthId = rec.Savings_Month__c;
    this.savedOn = rec.Saved_On__c;
    this.notes500 = toInt(rec.Notes_500__c);
    this.notes200 = toInt(rec.Notes_200__c);
    this.notes100 = toInt(rec.Notes_100__c);
    this.notes50 = toInt(rec.Notes_50__c);
    this.notes20 = toInt(rec.Notes_20__c);
    this.notes10 = toInt(rec.Notes_10__c);
    this.coins = toInt(rec.Coins__c);
    this.amount = rec.Amount__c;
    this.remarks = rec.Remarks__c;
  }

  /** The counts in denomination order (500 down to 10), then coins. */
  public List<Integer> counts() {
    return new List<Integer>{
      orZero(notes500),
      orZero(notes200),
      orZero(notes100),
      orZero(notes50),
      orZero(notes20),
      orZero(notes10),
      orZero(coins)
    };
  }

  public Boolean hasNegative() {
    for (Integer value : counts()) {
      if (value < 0) {
        return true;
      }
    }
    return false;
  }

  /** Same sum as the Amount__c formula. */
  public Decimal total() {
    return 500 * orZero(notes500) +
      200 * orZero(notes200) +
      100 * orZero(notes100) +
      50 * orZero(notes50) +
      20 * orZero(notes20) +
      10 * orZero(notes10) +
      orZero(coins);
  }

  /** Maps back to an SObject for DML under the given month. */
  public Savings_Deposit__c toRecord(Id monthId) {
    return new Savings_Deposit__c(
      Id = this.id,
      Savings_Month__c = monthId,
      Saved_On__c = this.savedOn,
      Notes_500__c = orZero(notes500),
      Notes_200__c = orZero(notes200),
      Notes_100__c = orZero(notes100),
      Notes_50__c = orZero(notes50),
      Notes_20__c = orZero(notes20),
      Notes_10__c = orZero(notes10),
      Coins__c = orZero(coins),
      Remarks__c = String.isBlank(this.remarks) ? null : this.remarks.trim()
    );
  }

  private static Integer orZero(Integer value) {
    return value == null ? 0 : value;
  }

  private static Integer toInt(Decimal value) {
    return value == null ? 0 : value.intValue();
  }
}
