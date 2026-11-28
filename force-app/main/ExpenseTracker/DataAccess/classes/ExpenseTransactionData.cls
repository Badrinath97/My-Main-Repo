/**
 * Data class (DTO) for one transaction.
 *
 * The only shape the UI sees or sends: it decouples the LWC from the
 * Expense_Transaction__c field API names. Read-only fields (names, derived
 * flags) are ignored when saving.
 *
 * Amounts are always positive; the direction comes from the transaction
 * type's cash flow. That keeps entry simple (type "500", pick Expense) and
 * avoids sign mistakes, and lets one type be re-classified in config without
 * rewriting stored amounts.
 */
public class ExpenseTransactionData {
  @AuraEnabled
  public Id id { get; set; }
  @AuraEnabled
  public String description { get; set; }
  @AuraEnabled
  public Date transactionDate { get; set; }
  @AuraEnabled
  public Decimal amount { get; set; }
  @AuraEnabled
  public String transactionType { get; set; }
  @AuraEnabled
  public String category { get; set; }
  @AuraEnabled
  public String paymentMethod { get; set; }
  @AuraEnabled
  public Id accountId { get; set; }
  @AuraEnabled
  public Id toAccountId { get; set; }
  @AuraEnabled
  public String tag { get; set; }
  @AuraEnabled
  public String notes { get; set; }

  // ------------------------------------------------------ read-only (display)
  // Flattened from the lookups so the LWC needs no extra queries or
  // relationship paths to show account names.
  @AuraEnabled
  public String accountName { get; set; }
  @AuraEnabled
  public String accountType { get; set; }
  @AuraEnabled
  public String toAccountName { get; set; }
  @AuraEnabled
  public Datetime createdDate { get; set; }
  @AuraEnabled
  public Datetime lastModifiedDate { get; set; }

  // ---------------------------------------- derived from configuration
  // Computed once on the server so the ledger, day totals and summary all
  // classify a row the same way, and the LWC never re-derives the rules.
  /** Inflow, Outflow or Transfer. */
  @AuraEnabled
  public String cashFlow { get; set; }
  /** income, spent, saved, transfer or separate - see ExpenseConfigData.kindOf. */
  @AuraEnabled
  public String kind { get; set; }
  /** For separate entries: the summary tile they count in (e.g. Home-Salary). */
  @AuraEnabled
  public String summaryTile { get; set; }
  /** Paid with a credit payment method or from a credit account. */
  @AuraEnabled
  public Boolean isCredit { get; set; }

  /** Used when the LWC sends a transaction to save (Aura deserialisation needs a no-arg constructor). */
  public ExpenseTransactionData() {
    this.isCredit = false;
  }

  /**
   * Maps a queried record. Safe navigation (?.) on the lookups because a
   * transaction may have no account, and the relationship is then null.
   */
  public ExpenseTransactionData(Expense_Transaction__c rec) {
    this.id = rec.Id;
    this.description = rec.Name;
    this.transactionDate = rec.Transaction_Date__c;
    this.amount = rec.Amount__c;
    this.transactionType = rec.Transaction_Type__c;
    this.category = rec.Category__c;
    this.paymentMethod = rec.Payment_Method__c;
    this.accountId = rec.Account__c;
    this.accountName = rec.Account__r?.Name;
    this.accountType = rec.Account__r?.Account_Type__c;
    this.toAccountId = rec.To_Account__c;
    this.toAccountName = rec.To_Account__r?.Name;
    this.tag = rec.Tag__c;
    this.notes = rec.Notes__c;
    this.createdDate = rec.CreatedDate;
    this.lastModifiedDate = rec.LastModifiedDate;
    this.isCredit = false;
  }

  /** Fills the derived fields from configuration; returns this for chaining. */
  public ExpenseTransactionData applyConfig(ExpenseConfigData config) {
    this.cashFlow = config.cashFlowOf(this.transactionType);
    // Category matters as well as type: e.g. an Expense in "Home" is
    // separate (Home-Salary), not spent.
    this.kind = config.kindOf(this.transactionType, this.category);
    this.summaryTile = this.kind == ExpenseOptionData.KIND_SEPARATE
      ? config.summaryTileOf(this.category)
      : null;
    // Credit if paid with a credit method OR from a credit account, so an
    // entry that only names the card (or only the method) still counts.
    this.isCredit =
      config.isCreditPaymentMethod(this.paymentMethod) ||
      config.isCreditAccountType(this.accountType);
    return this;
  }

  /**
   * Maps the DTO back to an SObject ready for DML (Id included when present).
   * Only editable fields are copied, so display/derived values sent back by
   * the client are ignored. Blank text becomes null so "" and "no value"
   * don't create two different groups in breakdowns and filters.
   */
  public Expense_Transaction__c toRecord() {
    return new Expense_Transaction__c(
      Id = this.id,
      Name = this.description?.trim(),
      Transaction_Date__c = this.transactionDate,
      Amount__c = this.amount,
      Transaction_Type__c = this.transactionType,
      Category__c = blankToNull(this.category),
      Payment_Method__c = blankToNull(this.paymentMethod),
      Account__c = this.accountId,
      To_Account__c = this.toAccountId,
      Tag__c = blankToNull(this.tag),
      Notes__c = blankToNull(this.notes)
    );
  }

  /** Maps query results with config applied; config is passed in so it is loaded once, not per row. */
  public static List<ExpenseTransactionData> fromRecords(
    List<Expense_Transaction__c> records,
    ExpenseConfigData config
  ) {
    List<ExpenseTransactionData> result = new List<ExpenseTransactionData>();
    for (Expense_Transaction__c rec : records) {
      result.add(new ExpenseTransactionData(rec).applyConfig(config));
    }
    return result;
  }

  private static String blankToNull(String value) {
    return String.isBlank(value) ? null : value.trim();
  }
}
