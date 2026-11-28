/**
 * Data class (DTO) for a financial account: a bank account, credit card,
 * cash wallet, savings fund or investment account.
 *
 * Balances are derived from the account's transactions:
 *   regular account : balance     = opening + money in - money out
 *   credit account  : outstanding = opening + money out - money in
 *                     (balance = -outstanding, utilisation = outstanding / limit)
 *
 * Why balances are derived rather than stored: a stored running balance
 * drifts as soon as a transaction is edited, deleted or back-dated. Summing
 * the transactions every time keeps balances correct with no triggers.
 *
 * Why a credit account is inverted: on a card, spending increases what you
 * owe and a bill payment (a Transfer whose To account is the card) reduces
 * it - the opposite of a bank account.
 *
 * Why a DTO at all: the LWC only ever sees these camelCase properties, never
 * field API names, so fields can be renamed or added without touching the UI.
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
  // Filled by applyConfig / applyMovements. toRecord() ignores them, so a
  // client sending them back on save cannot change anything.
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

  /** Used when the LWC sends an account to save; new accounts start active. */
  public ExpenseAccountData() {
    this.isActive = true;
  }

  /** Maps a queried record. Balances start at the opening amount until applyMovements runs. */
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

  /**
   * Behaviour comes from the account TYPE's configuration (custom metadata),
   * not from the account's name, so a new type such as "Loan" can be marked
   * as credit without code changes. Returns this for chaining.
   */
  public ExpenseAccountData applyConfig(ExpenseConfigData config) {
    // Unknown / unconfigured types fall back to defaults instead of failing.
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
   *
   * The service computes the sums with aggregate queries and passes them in,
   * so this class stays free of SOQL and is easy to unit test. "today" is a
   * parameter (not Date.today()) for the same reason.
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
      // For a card the opening amount is what was owed when it was added.
      this.outstanding = opening + (totalOut ?? 0) - (totalIn ?? 0);
      // Negative balance keeps "money available" meaningful across all accounts.
      this.balance = -this.outstanding;
      // Without a limit, available credit / utilisation are meaningless: leave null.
      if (this.creditLimit != null && this.creditLimit > 0) {
        this.availableCredit = this.creditLimit - this.outstanding;
        // An overpaid card (negative outstanding) shows 0% rather than a negative bar.
        // A ternary is used instead of Math.max(0, Decimal), which has no
        // Integer/Decimal overload in Apex.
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

  /**
   * Maps back to an SObject for DML. Only user-editable fields are copied;
   * derived values (balance, utilisation...) never reach the database.
   * Is_Active__c defaults to true unless explicitly false.
   */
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
    // Already passed this month: the next due date is in the following month.
    if (candidate < today) {
      Date nextMonth = today.toStartOfMonth().addMonths(1);
      candidate = safeDate(nextMonth.year(), nextMonth.month(), dueDay);
    }
    return candidate;
  }

  /**
   * Date.newInstance would roll day 31 in a 30-day month over into the next
   * month, so the day is clamped to the month's length (and to at least 1).
   */
  private static Date safeDate(Integer year, Integer month, Integer day) {
    return Date.newInstance(
      year,
      month,
      Math.min(Math.max(day, 1), Date.daysInMonth(year, month))
    );
  }
}
