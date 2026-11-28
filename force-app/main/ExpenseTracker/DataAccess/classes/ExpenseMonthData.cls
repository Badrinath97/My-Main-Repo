/**
 * Data class for the month (or any period) view: the date-wise ledger plus
 * the period summary.
 *
 * Why one payload: the list and the tiles always change together (month
 * switch, save, delete), so returning both from one Apex call avoids a second
 * round trip and keeps them consistent with each other.
 */
public class ExpenseMonthData {
  @AuraEnabled
  public Integer year { get; set; }
  @AuraEnabled
  public Integer month { get; set; }
  @AuraEnabled
  public Date startDate { get; set; }
  @AuraEnabled
  public Date endDate { get; set; }
  /** Transactions matching the filter, grouped by date. */
  @AuraEnabled
  public List<ExpenseDayData> days { get; set; }
  /** Totals for the whole (scoped) period, ignoring the user's filters. */
  @AuraEnabled
  public ExpenseSummaryData summary { get; set; }
  /** Number of transactions in days. */
  @AuraEnabled
  public Integer totalCount { get; set; }
  /**
   * True when more transactions matched than maxRecords, so the UI can say
   * the list is partial instead of silently hiding entries.
   */
  @AuraEnabled
  public Boolean isTruncated { get; set; }

  /** Echoes the normalized period back, so the UI shows what was actually loaded. */
  public ExpenseMonthData(ExpenseFilterData filter) {
    this.year = filter.year;
    this.month = filter.month;
    this.startDate = filter.startDate;
    this.endDate = filter.endDate;
    this.days = new List<ExpenseDayData>();
    this.totalCount = 0;
    this.isTruncated = false;
  }
}
