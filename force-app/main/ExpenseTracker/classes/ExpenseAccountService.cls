/**
 * Service layer for financial accounts (bank accounts, credit cards, cash,
 * savings and investment accounts).
 *
 * Owns balance / credit utilisation rules and account validation. Contains
 * no SOQL (see the selectors) and knows nothing about the UI.
 */
public with sharing class ExpenseAccountService {
  @TestVisible
  private static ExpenseAccountSelector accountSelector = new ExpenseAccountSelector();
  @TestVisible
  private static ExpenseTransactionSelector transactionSelector = new ExpenseTransactionSelector();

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

    Date today = Date.today();
    for (Expense_Account__c rec : records) {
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

  public static ExpenseAccountData getAccount(Id recordId) {
    return new ExpenseAccountData(requireAccount(recordId))
      .applyConfig(ExpenseConfigService.getConfig());
  }

  // ----------------------------------------------------------------- writes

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

  /** The running user's account, or an exception. */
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

  /** The running user's accounts by Id; fails if any is missing. */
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

  private static Movement movementFor(Map<Id, Movement> movements, Id key) {
    Movement movement = movements.get(key);
    if (movement == null) {
      movement = new Movement();
      movements.put(key, movement);
    }
    return movement;
  }

  private class Movement {
    public Decimal moneyIn = 0;
    public Decimal moneyOut = 0;
  }
}
