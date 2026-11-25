/**
 * Service layer for transactions (expenses, income, investments, transfers).
 *
 * Owns validation rules driven by configuration (which categories fit which
 * type, which accounts a payment method can use, ...) and builds the
 * date-wise month view. Contains no SOQL and knows nothing about the UI -
 * controllers, flows, batch jobs or REST endpoints can all reuse it.
 */
public with sharing class ExpenseTransactionService {
  public static final Integer MAX_DESCRIPTION_LENGTH = 80;

  @TestVisible
  private static ExpenseTransactionSelector transactionSelector = new ExpenseTransactionSelector();

  public class ExpenseTransactionException extends Exception {
  }

  // ------------------------------------------------------------------ reads

  /**
   * Transactions for a period grouped by date, plus the period summary.
   * The summary covers the whole period within the configured scope; the
   * user's filters only narrow the list.
   */
  public static ExpenseMonthData getMonth(ExpenseFilterData filter) {
    ExpenseFilterData normalized = (filter ?? new ExpenseFilterData())
      .normalize();
    ExpenseConfigData config = ExpenseConfigService.getConfig();
    if (normalized.creditOnly) {
      normalized.creditPaymentMethods = config.creditPaymentMethods();
      normalized.creditAccountTypes = config.creditAccountTypes();
    }

    LoadResult listed = load(normalized, config);
    LoadResult scoped = normalized.hasUserFilters()
      ? load(normalized.scopeOnly(), config)
      : listed;

    ExpenseMonthData data = new ExpenseMonthData(normalized);
    data.days = ExpenseDayData.groupByDay(listed.transactions);
    data.totalCount = listed.transactions.size();
    data.isTruncated = listed.isTruncated;
    data.summary = ExpenseSummaryService.summarize(
      scoped.transactions,
      config,
      normalized.startDate,
      normalized.endDate,
      normalized.isSingleMonth()
    );
    data.summary.isPartial = scoped.isTruncated;
    return data;
  }

  public static ExpenseTransactionData getTransaction(Id recordId) {
    return new ExpenseTransactionData(requireRecord(recordId))
      .applyConfig(ExpenseConfigService.getConfig());
  }

  /** The running user's most used tags, most used first. */
  public static List<String> getTags(Integer maxTags) {
    List<String> tags = new List<String>();
    for (AggregateResult row : transactionSelector.selectTopTags(maxTags)) {
      tags.add((String) row.get('tag'));
    }
    return tags;
  }

  // ----------------------------------------------------------------- writes

  /** Creates or updates a transaction after validating it against configuration. */
  public static ExpenseTransactionData saveTransaction(
    ExpenseTransactionData txn
  ) {
    if (txn == null) {
      throw new ExpenseTransactionException('No transaction was provided.');
    }
    validateBasics(txn);

    ExpenseConfigData config = ExpenseConfigService.getConfig();
    ExpenseOptionData type = config.findTransactionType(txn.transactionType);
    if (type == null) {
      throw new ExpenseTransactionException('Choose a valid transaction type.');
    }
    validateCategory(txn, type, config);
    ExpenseOptionData method = validatePaymentMethod(txn, config);

    if (!type.usesToAccount) {
      txn.toAccountId = null;
    }
    validateAccounts(txn, type, method);
    if (txn.id != null) {
      requireRecord(txn.id); // ownership check
    }

    Expense_Transaction__c rec = txn.toRecord();
    upsert as user rec;
    return getTransaction(rec.Id);
  }

  public static void deleteTransaction(Id recordId) {
    delete as user requireRecord(recordId);
  }

  // ------------------------------------------------------------- validation

  private static void validateBasics(ExpenseTransactionData txn) {
    if (String.isBlank(txn.description)) {
      throw new ExpenseTransactionException('Description is required.');
    }
    if (txn.description.trim().length() > MAX_DESCRIPTION_LENGTH) {
      throw new ExpenseTransactionException(
        'Description can be at most ' +
          MAX_DESCRIPTION_LENGTH +
          ' characters. Put extra detail in Notes.'
      );
    }
    if (txn.transactionDate == null) {
      throw new ExpenseTransactionException('Date is required.');
    }
    if (txn.amount == null || txn.amount <= 0) {
      throw new ExpenseTransactionException(
        'Amount must be greater than zero.'
      );
    }
  }

  private static void validateCategory(
    ExpenseTransactionData txn,
    ExpenseOptionData type,
    ExpenseConfigData config
  ) {
    if (String.isBlank(txn.category)) {
      return;
    }
    ExpenseOptionData category = config.findCategory(txn.category);
    if (category == null) {
      throw new ExpenseTransactionException(
        'Category "' + txn.category + '" is not available.'
      );
    }
    if (!category.isAvailableFor(type.value)) {
      throw new ExpenseTransactionException(
        'Category "' +
          category.label +
          '" cannot be used for ' +
          type.label +
          ' transactions.'
      );
    }
  }

  private static ExpenseOptionData validatePaymentMethod(
    ExpenseTransactionData txn,
    ExpenseConfigData config
  ) {
    if (String.isBlank(txn.paymentMethod)) {
      return null;
    }
    ExpenseOptionData method = config.findPaymentMethod(txn.paymentMethod);
    if (method == null) {
      throw new ExpenseTransactionException(
        'Payment method "' + txn.paymentMethod + '" is not available.'
      );
    }
    return method;
  }

  private static void validateAccounts(
    ExpenseTransactionData txn,
    ExpenseOptionData type,
    ExpenseOptionData method
  ) {
    if (method != null && method.requiresAccount && txn.accountId == null) {
      throw new ExpenseTransactionException(
        'Choose which account was used for ' + method.label + '.'
      );
    }
    if (
      type.cashFlow == ExpenseOptionData.FLOW_TRANSFER &&
      txn.toAccountId == null
    ) {
      throw new ExpenseTransactionException(
        'Choose the account the money moved to.'
      );
    }
    if (txn.toAccountId != null && txn.toAccountId == txn.accountId) {
      throw new ExpenseTransactionException(
        'The "to" account must be different from the "from" account.'
      );
    }

    Set<Id> accountIds = new Set<Id>();
    if (txn.accountId != null) {
      accountIds.add(txn.accountId);
    }
    if (txn.toAccountId != null) {
      accountIds.add(txn.toAccountId);
    }
    if (accountIds.isEmpty()) {
      return;
    }
    Map<Id, Expense_Account__c> accounts = ExpenseAccountService.requireAccounts(
      accountIds
    );
    if (method != null && txn.accountId != null) {
      Expense_Account__c account = accounts.get(txn.accountId);
      if (!method.isAvailableFor(account.Account_Type__c)) {
        throw new ExpenseTransactionException(
          '"' +
            account.Name +
            '" (' +
            account.Account_Type__c +
            ') cannot be used with ' +
            method.label +
            '.'
        );
      }
    }
  }

  // ---------------------------------------------------------------- helpers

  private static Expense_Transaction__c requireRecord(Id recordId) {
    if (recordId == null) {
      throw new ExpenseTransactionException('A record Id is required.');
    }
    Expense_Transaction__c rec = transactionSelector.selectById(recordId);
    if (rec == null) {
      throw new ExpenseTransactionException(
        'Transaction not found or you do not have access to it.'
      );
    }
    return rec;
  }

  /** Loads up to maxRecords transactions and notes whether more matched. */
  private static LoadResult load(
    ExpenseFilterData filter,
    ExpenseConfigData config
  ) {
    List<Expense_Transaction__c> records = transactionSelector.selectByFilter(
      filter
    );
    LoadResult result = new LoadResult();
    result.isTruncated = records.size() > filter.maxRecords;
    if (result.isTruncated) {
      List<Expense_Transaction__c> kept = new List<Expense_Transaction__c>();
      for (Integer i = 0; i < filter.maxRecords; i++) {
        kept.add(records[i]);
      }
      records = kept;
    }
    result.transactions = ExpenseTransactionData.fromRecords(records, config);
    return result;
  }

  private class LoadResult {
    public List<ExpenseTransactionData> transactions;
    public Boolean isTruncated = false;
  }
}
