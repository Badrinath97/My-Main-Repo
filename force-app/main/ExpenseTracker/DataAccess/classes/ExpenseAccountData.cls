/**
 * Data class (DTO) for a financial account: a bank account, credit card,
 * cash wallet, savings fund or investment account.
 *
 * Balances are derived from the account's transactions:
 *   regular account : balance     = opening + money in - money out
 *   credit account  : outstanding = opening + money out - money in
 *                     (balance = -outstanding, utilisation = outstanding / limit)
 */
public class ExpenseAccountData {
  @AuraEnabled
  public Id id { get; set; }
  @AuraEnabled
  public String name { get; set; }
  @AuraEnabled
  public String accountType { get; set; }
  @AuraEnabled
  public String institution { get; set; }
  /** Credit accounts: amount owed when the account was added. */
  @AuraEnabled
  public Decimal openingBalance { get; set; }
  @AuraEnabled
  public Decimal creditLimit { get; set; }
  @AuraEnabled
  public Integer statementDay { get; set; }
  @AuraEnabled
  public Integer paymentDueDay { get; set; }
  @AuraEnabled
  public Boolean isActive { get; set; }
  @AuraEnabled
  public String description { get; set; }

  // ---------------------------------------- derived (read-only)
  @AuraEnabled
  public String iconName { get; set; }
  @AuraEnabled
  public String color { get; set; }
  @AuraEnabled
  public Boolean isCredit { get; set; }
  @AuraEnabled
  public Boolean isSavings { get; set; }
  /** Money available (negative = owed). */
  @AuraEnabled
  public Decimal balance { get; set; }
  /** Credit accounts: amount owed. */
  @AuraEnabled
  public Decimal outstanding { get; set; }
  @AuraEnabled
  public Decimal availableCredit { get; set; }
  /** Credit accounts: outstanding / limit, 0-n. */
  @AuraEnabled
  public Decimal utilisationPercent { get; set; }
  /** Money out of this account during the selected month. */
  @AuraEnabled
  public Decimal monthOutflow { get; set; }
  /** Money into this account during the selected month. */
  @AuraEnabled
  public Decimal monthInflow { get; set; }
  @AuraEnabled
  public Date nextDueDate { get; set; }

  public ExpenseAccountData() {
    this.isActive = true;
  }

  public ExpenseAccountData(Expense_Account__c rec) {
    this.id = rec.Id;
    this.name = rec.Name;
    this.accountType = rec.Account_Type__c;
    this.institution = rec.Institution__c;
    this.openingBalance = rec.Opening_Balance__c;
    this.creditLimit = rec.Credit_Limit__c;
    this.statementDay = rec.Statement_Day__c?.intValue();
    this.paymentDueDay = rec.Payment_Due_Day__c?.intValue();
    this.isActive = rec.Is_Active__c == true;
    this.description = rec.Description__c;
    this.balance = this.openingBalance ?? 0;
    this.monthInflow = 0;
    this.monthOutflow = 0;
  }

  public ExpenseAccountData applyConfig(ExpenseConfigData config) {
    ExpenseOptionData option = config.findAccountType(this.accountType);
    this.iconName = option?.iconName ?? ExpenseOptionData.DEFAULT_ICON;
    this.color = option?.color ?? ExpenseOptionData.DEFAULT_COLOR;
    this.isCredit = option?.isCredit == true;
    this.isSavings = option?.isSavings == true;
    return this;
  }

  /**
   * Fills balances from money moved in and out of the account (all time)
   * and during the selected month.
   */
  public ExpenseAccountData applyMovements(
    Decimal totalIn,
    Decimal totalOut,
    Decimal monthIn,
    Decimal monthOut,
    Date today
  ) {
    Decimal opening = this.openingBalance ?? 0;
    this.monthInflow = monthIn ?? 0;
    this.monthOutflow = monthOut ?? 0;
    if (this.isCredit == true) {
      this.outstanding = opening + (totalOut ?? 0) - (totalIn ?? 0);
      this.balance = -this.outstanding;
      if (this.creditLimit != null && this.creditLimit > 0) {
        this.availableCredit = this.creditLimit - this.outstanding;
        Decimal owed = this.outstanding > 0 ? this.outstanding : 0;
        this.utilisationPercent = (owed /
          this.creditLimit *
          100)
          .setScale(1, System.RoundingMode.HALF_UP);
      }
    } else {
      this.balance = opening + (totalIn ?? 0) - (totalOut ?? 0);
    }
    this.nextDueDate = nextDueDate(this.paymentDueDay, today);
    return this;
  }

  public Expense_Account__c toRecord() {
    return new Expense_Account__c(
      Id = this.id,
      Name = this.name?.trim(),
      Account_Type__c = this.accountType,
      Institution__c = String.isBlank(this.institution)
        ? null
        : this.institution.trim(),
      Opening_Balance__c = this.openingBalance,
      Credit_Limit__c = this.creditLimit,
      Statement_Day__c = this.statementDay,
      Payment_Due_Day__c = this.paymentDueDay,
      Is_Active__c = this.isActive != false,
      Description__c = this.description
    );
  }

  /** The next date on or after today that falls on dueDay (clamped to short months). */
  @TestVisible
  private static Date nextDueDate(Integer dueDay, Date today) {
    if (dueDay == null || today == null) {
      return null;
    }
    Date candidate = safeDate(today.year(), today.month(), dueDay);
    if (candidate < today) {
      Date nextMonth = today.toStartOfMonth().addMonths(1);
      candidate = safeDate(nextMonth.year(), nextMonth.month(), dueDay);
    }
    return candidate;
  }

  private static Date safeDate(Integer year, Integer month, Integer day) {
    return Date.newInstance(
      year,
      month,
      Math.min(Math.max(day, 1), Date.daysInMonth(year, month))
    );
  }
}
