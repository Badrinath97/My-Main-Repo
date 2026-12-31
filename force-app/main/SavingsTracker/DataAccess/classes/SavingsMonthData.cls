/**
 * Data class (DTO) for one month of savings: the goal, what was saved and
 * the deposits that make it up (newest first).
 */
public class SavingsMonthData {
  @AuraEnabled
  public Id id { get; set; }
  /** First day of the month, e.g. 2026-12-01. */
  @AuraEnabled
  public Date monthStart { get; set; }
  /** e.g. "December 2026" (read only). */
  @AuraEnabled
  public String name { get; set; }
  /** The savings goal; null when no goal has been set. */
  @AuraEnabled
  public Decimal target { get; set; }
  /** Read only: total of the deposits, withdrawals excluded (Saved_Amount__c roll-up). */
  @AuraEnabled
  public Decimal saved { get; set; }
  /** Read only: total taken out of the jar this month (Withdrawn_Amount__c roll-up). */
  @AuraEnabled
  public Decimal withdrawn { get; set; }
  /** What the money is for, e.g. "Emergency fund". */
  @AuraEnabled
  public String remarks { get; set; }
  @AuraEnabled
  public List<SavingsDepositData> deposits { get; set; }

  /** Used when the LWC sends a goal to save. */
  public SavingsMonthData() {
    this.deposits = new List<SavingsDepositData>();
  }

  /** Maps a queried record, with its Deposits__r if they were queried. */
  public SavingsMonthData(Savings_Month__c rec) {
    this.id = rec.Id;
    this.monthStart = rec.Month_Start__c;
    this.name = rec.Name;
    this.target = rec.Target_Amount__c;
    this.saved = rec.Saved_Amount__c == null ? 0 : rec.Saved_Amount__c;
    this.withdrawn = rec.Withdrawn_Amount__c == null
      ? 0
      : rec.Withdrawn_Amount__c;
    this.remarks = rec.Remarks__c;
    this.deposits = new List<SavingsDepositData>();
    for (Savings_Deposit__c deposit : rec.Deposits__r) {
      this.deposits.add(new SavingsDepositData(deposit));
    }
  }
}
