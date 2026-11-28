/**
 * Service layer for transactions (expenses, income, investments, transfers).
 *
 * Owns validation rules driven by configuration (which categories fit which
 * type, which accounts a payment method can use, ...) and builds the
 * date-wise month view. Contains no SOQL and knows nothing about the UI -
 * controllers, flows, batch jobs or REST endpoints can all reuse it.
 *
 * Why no SOQL here: every query lives in ExpenseTransactionSelector so
 * security (USER_MODE, owner filter, bind variables) is enforced in one
 * place, and the selector can be swapped in tests via the @TestVisible field.
 *
 * Why validation is config-driven: which categories fit a type, which
 * accounts a payment method may use and whether a "to" account is needed
 * all come from Expense_Option_Config__mdt. New types/methods then work
 * without code changes, and the server enforces the same rules the form
 * shows (the form alone could be bypassed via the API).
 */
public with sharing class ExpenseTransactionService {
  /** Name field length; checked here to give a friendlier message than the DML error. */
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
    // "Credit only" is resolved from configuration (methods/account types
    // flagged Is_Credit) rather than hard-coding 'Credit Card', so a new
    // credit method such as Pay Later is picked up automatically.
    if (normalized.creditOnly || normalized.excludeCredit) {
      normalized.creditPaymentMethods = config.creditPaymentMethods();
      normalized.creditAccountTypes = config.creditAccountTypes();
    }

    // Two loads at most: the filtered list, and - only when the user has
    // narrowed it - the whole (scoped) period for the summary. The tiles must
    // always show the full month, otherwise clicking "Spent" would make the
    // Income tile drop to zero. Without user filters one query serves both.
    LoadResult listed = load(normalized, config);
    LoadResult scoped = normalized.hasUserFilters()
      ? load(normalized.scopeOnly(), config)
      : listed;

    ExpenseMonthData data = new ExpenseMonthData(normalized);
    data.days = ExpenseDayData.groupByDay(listed.transactions);
    data.totalCount = listed.transactions.size();
    data.isTruncated = listed.isTruncated;
    // Summarised from the rows already loaded (not separate aggregate
    // queries): one query feeds the list and every breakdown, and the
    // summary logic stays reusable for any list of transactions.
    // Budgets only apply to whole calendar months.
    data.summary = ExpenseSummaryService.summarize(
      scoped.transactions,
      config,
      normalized.startDate,
      normalized.endDate,
      normalized.isSingleMonth()
    );
    // Tell the UI when totals are built from a cut list, so it never shows
    // a partial total as if it were complete.
    data.summary.isPartial = scoped.isTruncated;
    return data;
  }

  /** One of the running user's transactions with derived values (kind, credit). */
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

    // A stale "to" account (e.g. left over after switching from Transfer
    // to Expense in the form) would silently move money into an account,
    // so it is cleared for types that do not use one.
    if (!type.usesToAccount) {
      txn.toAccountId = null;
    }
    validateAccounts(txn, type, method);
    if (txn.id != null) {
      requireRecord(txn.id); // ownership check
    }

    Expense_Transaction__c rec = txn.toRecord();
    // "as user" enforces CRUD/FLS for the running user on top of sharing.
    upsert as user rec;
    // Re-read so the caller gets lookups' names and derived values.
    return getTransaction(rec.Id);
  }

  /** Deletes one of the running user's transactions (ownership checked first). */
  public static void deleteTransaction(Id recordId) {
    delete as user requireRecord(recordId);
  }

  // ------------------------------------------------------------- validation

  /**
   * Required fields and sane values. Amounts are always positive: the
   * transaction type (via its cash flow) decides the direction, so totals
   * never depend on the sign the user typed.
   */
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

  /**
   * Category is optional, but when set it must exist (active) and fit the
   * type per its Applies To, e.g. "Salary" cannot be an Expense.
   */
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

  /** Payment method is optional; when set it must be an active configured value. */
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

  /**
   * Account rules, all from configuration:
   *  - Requires Account methods (e.g. Credit Card) need the card picked, or
   *    per-card outstanding and the credit split could not be tracked.
   *  - Transfers need a "to" account different from the "from" account.
   *  - Both accounts must belong to the running user.
   *  - The from-account's type must be allowed for the method (Applies To),
   *    e.g. "Credit Card" cannot be paid from a Savings account.
   */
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
    // One query for both accounts; throws if either is not the user's own,
    // so a forged Id from the client cannot touch someone else's account.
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

  /**
   * The running user's transaction, or an exception. The selector is
   * owner-scoped, so "not found" also covers "belongs to someone else"
   * without revealing that the record exists.
   */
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

  /**
   * Loads up to maxRecords transactions and notes whether more matched.
   * The selector returns maxRecords + 1 rows: the extra row is the cheapest
   * way to know "there is more" without a separate COUNT() query.
   */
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

  /** Rows plus whether the list was cut at maxRecords. */
  private class LoadResult {
    public List<ExpenseTransactionData> transactions;
    public Boolean isTruncated = false;
  }
}
