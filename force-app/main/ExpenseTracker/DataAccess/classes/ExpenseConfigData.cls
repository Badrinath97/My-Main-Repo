/**
 * Data class holding every configurable option the Expense Tracker uses,
 * plus lookup helpers so services can ask "is this a credit payment method?"
 * without knowing any option by name.
 *
 * Why: nothing in Apex or the LWC hard-codes values like "Credit Card" or
 * "Investment". Behaviour hangs off flags in Expense_Option_Config__mdt, so
 * new categories, payment methods, account types or transaction types work
 * by adding a picklist value and a metadata record - no code change.
 *
 * The same object is sent to the LWC (getConfig), so client and server make
 * decisions from identical rules.
 */
public class ExpenseConfigData {
  @AuraEnabled
  public List<ExpenseOptionData> transactionTypes { get; set; }
  @AuraEnabled
  public List<ExpenseOptionData> categories { get; set; }
  @AuraEnabled
  public List<ExpenseOptionData> paymentMethods { get; set; }
  @AuraEnabled
  public List<ExpenseOptionData> accountTypes { get; set; }

  /**
   * Lazily built value -> option indexes (not serialised to the UI).
   * Summaries look options up once per transaction, so a map avoids
   * scanning the lists thousands of times. It is private and not
   * @AuraEnabled, so it never bloats the payload sent to the LWC.
   */
  private Map<String, Map<String, ExpenseOptionData>> indexes;

  public ExpenseConfigData() {
    this.transactionTypes = new List<ExpenseOptionData>();
    this.categories = new List<ExpenseOptionData>();
    this.paymentMethods = new List<ExpenseOptionData>();
    this.accountTypes = new List<ExpenseOptionData>();
  }

  // ---------------------------------------------------------------- lookups

  public ExpenseOptionData findTransactionType(String value) {
    return find('type', this.transactionTypes, value);
  }

  public ExpenseOptionData findCategory(String value) {
    return find('category', this.categories, value);
  }

  public ExpenseOptionData findPaymentMethod(String value) {
    return find('method', this.paymentMethods, value);
  }

  public ExpenseOptionData findAccountType(String value) {
    return find('account', this.accountTypes, value);
  }

  // -------------------------------------------------------------- behaviour

  /**
   * Inflow, Outflow or Transfer. Unknown types count as Outflow: a new
   * picklist value without a config record is far more likely to be some
   * kind of spending, and counting it as spent is the safer mistake.
   */
  public String cashFlowOf(String transactionType) {
    String flow = findTransactionType(transactionType)?.cashFlow;
    return String.isBlank(flow) ? ExpenseOptionData.FLOW_OUTFLOW : flow;
  }

  /**
   * How a transaction type counts in totals:
   *   savings type (not an inflow) -> saved
   *   Inflow                       -> income
   *   Transfer                     -> transfer (not counted as income or spending)
   *   otherwise                    -> spent
   *
   * Why two flags instead of a "kind" field: cash flow says which way money
   * moves (it drives account balances), while the savings flag says how the
   * money should be reported. An Investment leaves your bank (Outflow) but is
   * not spending, so it needs both pieces of information.
   */
  public String kindOf(String transactionType) {
    String flow = cashFlowOf(transactionType);
    Boolean savings = findTransactionType(transactionType)?.isSavings == true;
    // Savings is checked first so an Outflow savings type counts as saved, not
    // spent. An Inflow flagged as savings (money coming back) stays income.
    if (savings && flow != ExpenseOptionData.FLOW_INFLOW) {
      return ExpenseOptionData.KIND_SAVED;
    }
    if (flow == ExpenseOptionData.FLOW_INFLOW) {
      return ExpenseOptionData.KIND_INCOME;
    }
    if (flow == ExpenseOptionData.FLOW_TRANSFER) {
      return ExpenseOptionData.KIND_TRANSFER;
    }
    return ExpenseOptionData.KIND_SPENT;
  }

  /**
   * Kind of a transaction: the type's kind, except that spending or saving
   * in a category with its own summary tile counts as separate.
   *
   * Why: some money (e.g. the Home category -> "Home-Salary" tile) leaves
   * the account but should not inflate Spent. Keying this off the category's
   * Summary Tile setting keeps it configurable. Income and transfers are never
   * moved, because a tile is only meant to split outgoing money.
   */
  public String kindOf(String transactionType, String category) {
    String kind = kindOf(transactionType);
    if (
      (kind == ExpenseOptionData.KIND_SPENT ||
      kind == ExpenseOptionData.KIND_SAVED) && summaryTileOf(category) != null
    ) {
      return ExpenseOptionData.KIND_SEPARATE;
    }
    return kind;
  }

  /** Name of the category's own summary tile, or null. */
  public String summaryTileOf(String category) {
    return String.isBlank(category)
      ? null
      : findCategory(category)?.summaryTile;
  }

  /** Categories that have their own summary tile (used to exclude them from Spent / Saved lists). */
  public List<String> separateCategories() {
    List<String> result = new List<String>();
    for (ExpenseOptionData category : this.categories) {
      if (category.summaryTile != null) {
        result.add(category.value);
      }
    }
    return result;
  }

  // A transaction is "on credit" when EITHER its payment method or its
  // account type is flagged credit, so entries without an account (only a
  // payment method) are still counted.
  public Boolean isCreditPaymentMethod(String paymentMethod) {
    return findPaymentMethod(paymentMethod)?.isCredit == true;
  }

  public Boolean isCreditAccountType(String accountType) {
    return findAccountType(accountType)?.isCredit == true;
  }

  public Boolean isSavingsAccountType(String accountType) {
    return findAccountType(accountType)?.isSavings == true;
  }

  /** Values for the creditOnly filter: the selector needs plain lists to bind in SOQL. */
  public List<String> creditPaymentMethods() {
    return valuesWhereCredit(this.paymentMethods);
  }

  public List<String> creditAccountTypes() {
    return valuesWhereCredit(this.accountTypes);
  }

  /**
   * Sets the derived kind on every transaction type option, so the LWC can
   * match summary tiles to types ("which types count as spent?") without
   * re-implementing kindOf in JavaScript.
   */
  public ExpenseConfigData deriveKinds() {
    for (ExpenseOptionData type : this.transactionTypes) {
      if (String.isBlank(type.cashFlow)) {
        type.cashFlow = ExpenseOptionData.FLOW_OUTFLOW;
      }
      type.kind = kindOf(type.value);
    }
    return this;
  }

  // ---------------------------------------------------------------- helpers

  /**
   * Looks an option up by value, building that list's index on first use.
   * Indexes are built lazily because the object is also deserialised from the
   * LWC / cache, where a constructor-built index would not exist.
   */
  private ExpenseOptionData find(
    String indexName,
    List<ExpenseOptionData> options,
    String value
  ) {
    if (String.isBlank(value)) {
      return null;
    }
    if (this.indexes == null) {
      this.indexes = new Map<String, Map<String, ExpenseOptionData>>();
    }
    Map<String, ExpenseOptionData> index = this.indexes.get(indexName);
    if (index == null) {
      index = new Map<String, ExpenseOptionData>();
      for (ExpenseOptionData option : options) {
        index.put(option.value, option);
      }
      this.indexes.put(indexName, index);
    }
    return index.get(value);
  }

  private static List<String> valuesWhereCredit(
    List<ExpenseOptionData> options
  ) {
    List<String> result = new List<String>();
    for (ExpenseOptionData option : options) {
      if (option.isCredit == true) {
        result.add(option.value);
      }
    }
    return result;
  }
}
