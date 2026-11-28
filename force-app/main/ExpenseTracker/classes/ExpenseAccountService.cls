/**
 * Service layer for financial accounts (bank accounts, credit cards, cash,
 * savings and investment accounts).
 *
 * Owns balance / credit utilisation rules and account validation. Contains
 * no SOQL (see the selectors) and knows nothing about the UI.
 *
 * Why balances are computed, not stored: a roll-up field would need a
 * trigger or a master-detail relationship (which would force the
 * transaction's sharing to follow the account). Computing from aggregate
 * queries keeps both objects independent, always correct after edits or
 * deletes, and easy to recalculate if the cash-flow config changes.
 */
public with sharing class ExpenseAccountService {
  // Selectors held in @TestVisible fields so tests can substitute them.
  @TestVisible
  private static ExpenseAccountSelector accountSelector = new ExpenseAccountSelector();
  @TestVisible
  private static ExpenseTransactionSelector transactionSelector = new ExpenseTransactionSelector();

  /** Business-rule failures; the message is shown to the user as is. */
  public class ExpenseAccountException extends Exception {
  }

  // ------------------------------------------------------------------ reads

  /**
   * The running user's accounts with balances (all time) and money in/out
   * during the given month (defaults to the current month).
   */
  public static List<ExpenseAccountData> getAccounts(
    Integer year,
    Integer month,
    Boolean includeInactive
  ) {
    // Validate the period first, so bad input fails the same way with or without accounts.
    // (Done before the early return below: otherwise month = 13 would be
    // silently accepted for a user who has no accounts yet.)
    ExpenseFilterData period = new ExpenseFilterData();
    period.year = year;
    period.month = month;
    period.normalize();

    List<Expense_Account__c> records = accountSelector.selectMine(
      includeInactive == true
    );
    List<ExpenseAccountData> result = new List<ExpenseAccountData>();
    if (records.isEmpty()) {
      return result;
    }

    ExpenseConfigData config = ExpenseConfigService.getConfig();
    Set<Id> accountIds = new Map<Id, Expense_Account__c>(records).keySet();

    // Two passes over the same aggregates: all time (balance / amount owed
    // right now) and the selected month (the "spent / paid this month"
    // figures). Four aggregate queries in total, whatever the account count.
    Map<Id, Movement> allTime = collectMovements(
      accountIds,
      null,
      null,
      config
    );
    Map<Id, Movement> inMonth = collectMovements(
      accountIds,
      period.startDate,
      period.endDate,
      config
    );

    // Taken once so every card's next due date is computed from the same day.
    Date today = Date.today();
    for (Expense_Account__c rec : records) {
      // Accounts with no transactions get an empty movement (zero in/out).
      Movement total = allTime.get(rec.Id) ?? new Movement();
      Movement monthly = inMonth.get(rec.Id) ?? new Movement();
      result.add(
        new ExpenseAccountData(rec)
          .applyConfig(config)
          .applyMovements(
            total.moneyIn,
            total.moneyOut,
            monthly.moneyIn,
            monthly.moneyOut,
            today
          )
      );
    }
    return result;
  }

  /** One account without balances (used after a save, where only the fields matter). */
  public static ExpenseAccountData getAccount(Id recordId) {
    return new ExpenseAccountData(requireAccount(recordId))
      .applyConfig(ExpenseConfigService.getConfig());
  }

  // ----------------------------------------------------------------- writes

  /**
   * Creates or updates an account. The type must be a configured account
   * type; a credit limit is kept only for credit types, so switching a card
   * to "Bank Account" does not leave a meaningless limit behind.
   */
  public static ExpenseAccountData saveAccount(ExpenseAccountData account) {
    if (account == null) {
      throw new ExpenseAccountException('No account was provided.');
    }
    if (String.isBlank(account.name)) {
      throw new ExpenseAccountException('Account name is required.');
    }
    ExpenseConfigData config = ExpenseConfigService.getConfig();
    if (config.findAccountType(account.accountType) == null) {
      throw new ExpenseAccountException('Choose a valid account type.');
    }
    if (account.id != null) {
      requireAccount(account.id); // ownership check
    }

    Expense_Account__c rec = account.toRecord();
    if (!config.isCreditAccountType(rec.Account_Type__c)) {
      rec.Credit_Limit__c = null; // a limit only means something for credit
    }
    upsert as user rec;
    return getAccount(rec.Id);
  }

  /**
   * Deletes an account that has no transactions. Accounts with history
   * should be marked inactive instead, so past months stay intact.
   *
   * The lookups use Restrict delete, so the platform would block it anyway;
   * checking first lets us say how many transactions use it and what to do
   * instead, rather than surfacing a generic DML error.
   */
  public static void deleteAccount(Id recordId) {
    Expense_Account__c rec = requireAccount(recordId);
    Integer used = transactionSelector.countByAccount(rec.Id);
    if (used > 0) {
      throw new ExpenseAccountException(
        '"' +
          rec.Name +
          '" is used by ' +
          used +
          (used == 1 ? ' transaction' : ' transactions') +
          '. Mark it inactive instead, so your history stays intact.'
      );
    }
    delete as user rec;
  }

  // ---------------------------------------------------------------- helpers

  /**
   * The running user's account, or an exception. Public because the
   * transaction service uses it to check that linked accounts are the
   * user's own. Owner-scoped, so another user's Id reads as "not found".
   */
  public static Expense_Account__c requireAccount(Id recordId) {
    if (recordId == null) {
      throw new ExpenseAccountException('An account Id is required.');
    }
    Expense_Account__c rec = accountSelector.selectById(recordId);
    if (rec == null) {
      throw new ExpenseAccountException(
        'Account not found or you do not have access to it.'
      );
    }
    return rec;
  }

  /** The running user's accounts by Id; fails if any is missing (one query for from + to). */
  public static Map<Id, Expense_Account__c> requireAccounts(Set<Id> recordIds) {
    Map<Id, Expense_Account__c> result = new Map<Id, Expense_Account__c>(
      accountSelector.selectByIds(recordIds)
    );
    for (Id recordId : recordIds) {
      if (!result.containsKey(recordId)) {
        throw new ExpenseAccountException(
          'Account not found or you do not have access to it.'
        );
      }
    }
    return result;
  }

  /**
   * Money in and out per account:
   *   from side (Account__c)  : Inflow types add, Outflow/Transfer types subtract
   *   to side (To_Account__c) : always adds
   *
   * "Money in/out" is from the account's point of view; ExpenseAccountData
   * then turns it into a balance (regular) or an amount owed (credit), so
   * the same numbers serve both account kinds. E.g. a card bill paid as a
   * Transfer bank -> card is money out of the bank and money in to the card,
   * which lowers what is owed on the card.
   */
  private static Map<Id, Movement> collectMovements(
    Set<Id> accountIds,
    Date startDate,
    Date endDate,
    ExpenseConfigData config
  ) {
    Map<Id, Movement> result = new Map<Id, Movement>();
    for (
      AggregateResult row : transactionSelector.sumByAccountAndType(
        accountIds,
        startDate,
        endDate
      )
    ) {
      Movement movement = movementFor(result, (Id) row.get('acc'));
      Decimal total = (Decimal) row.get('total') ?? 0;
      if (
        config.cashFlowOf((String) row.get('typ')) ==
        ExpenseOptionData.FLOW_INFLOW
      ) {
        movement.moneyIn += total;
      } else {
        movement.moneyOut += total;
      }
    }
    for (
      AggregateResult row : transactionSelector.sumByToAccount(
        accountIds,
        startDate,
        endDate
      )
    ) {
      Movement movement = movementFor(result, (Id) row.get('acc'));
      movement.moneyIn += (Decimal) row.get('total') ?? 0;
    }
    return result;
  }

  /** Get-or-create, so both aggregate passes can add to the same entry. */
  private static Movement movementFor(Map<Id, Movement> movements, Id key) {
    Movement movement = movements.get(key);
    if (movement == null) {
      movement = new Movement();
      movements.put(key, movement);
    }
    return movement;
  }

  /** Totals in/out of one account for a period. */
  private class Movement {
    public Decimal moneyIn = 0;
    public Decimal moneyOut = 0;
  }
}
