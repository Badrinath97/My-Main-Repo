/**
 * Data class holding every configurable option the Expense Tracker uses,
 * plus lookup helpers so services can ask "is this a credit payment method?"
 * without knowing any option by name.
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

  /** Lazily built value -> option indexes (not serialised to the UI). */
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

  /** Inflow, Outflow or Transfer. Unknown types count as Outflow. */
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
   */
  public String kindOf(String transactionType) {
    String flow = cashFlowOf(transactionType);
    Boolean savings = findTransactionType(transactionType)?.isSavings == true;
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

  /** Categories that have their own summary tile. */
  public List<String> separateCategories() {
    List<String> result = new List<String>();
    for (ExpenseOptionData category : this.categories) {
      if (category.summaryTile != null) {
        result.add(category.value);
      }
    }
    return result;
  }

  public Boolean isCreditPaymentMethod(String paymentMethod) {
    return findPaymentMethod(paymentMethod)?.isCredit == true;
  }

  public Boolean isCreditAccountType(String accountType) {
    return findAccountType(accountType)?.isCredit == true;
  }

  public Boolean isSavingsAccountType(String accountType) {
    return findAccountType(accountType)?.isSavings == true;
  }

  public List<String> creditPaymentMethods() {
    return valuesWhereCredit(this.paymentMethods);
  }

  public List<String> creditAccountTypes() {
    return valuesWhereCredit(this.accountTypes);
  }

  /** Sets the derived kind on every transaction type option. */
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
