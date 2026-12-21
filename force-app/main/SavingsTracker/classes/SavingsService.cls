/**
 * Service layer for the Savings Tracker: reads, validates and saves monthly
 * goals and deposits. No SOQL (see the selectors) and nothing UI-specific.
 *
 * A deposit always belongs to the month of its date. The service finds that
 * month, or creates it (with no goal) the first time you save in it, so you
 * can put money aside before setting a goal. A month that is left with no
 * goal and no deposits is removed, so it does not show up as an empty month.
 */
public with sharing class SavingsService {
  @TestVisible
  private static SavingsMonthSelector monthSelector = new SavingsMonthSelector();
  @TestVisible
  private static SavingsDepositSelector depositSelector = new SavingsDepositSelector();

  private static final List<String> MONTH_NAMES = new List<String>{
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December'
  };

  /** Business-rule failures; the message is shown to the user as is. */
  public class SavingsException extends Exception {
  }

  /** The running user's months, newest first, each with its deposits. */
  public static List<SavingsMonthData> getSavings() {
    List<SavingsMonthData> result = new List<SavingsMonthData>();
    for (Savings_Month__c rec : monthSelector.selectMine()) {
      result.add(new SavingsMonthData(rec));
    }
    return result;
  }

  /**
   * Sets (or clears, with a null target) the goal for a month. Without an id
   * the month is found by its start date, so there is only ever one record
   * per month. With an id only the goal and remarks change, never the month.
   */
  public static SavingsMonthData saveGoal(SavingsMonthData goal) {
    if (goal == null) {
      throw new SavingsException('No month was provided.');
    }
    if (goal.id == null && goal.monthStart == null) {
      throw new SavingsException('Choose the month for this goal.');
    }
    if (goal.target != null && goal.target < 0) {
      throw new SavingsException('The savings goal cannot be negative.');
    }
    Id monthId = goal.id != null
      ? requireMonth(goal.id).Id
      : findOrCreateMonth(goal.monthStart.toStartOfMonth());
    // A fresh SObject, so only these two fields are written.
    update as user new Savings_Month__c(
      Id = monthId,
      Target_Amount__c = goal.target == null ? null : goal.target.setScale(2),
      Remarks__c = String.isBlank(goal.remarks) ? null : goal.remarks.trim()
    );
    if (goal.target == null) {
      removeIfEmpty(monthId); // goal cleared on a month with no deposits
    }
    Savings_Month__c saved = monthSelector.selectById(monthId);
    if (saved == null) {
      SavingsMonthData cleared = new SavingsMonthData();
      cleared.monthStart = goal.monthStart;
      return cleared;
    }
    return new SavingsMonthData(saved);
  }

  /**
   * Creates or updates a deposit. Checked here (as well as by the validation
   * rules) so the user gets one clear message instead of a DML error.
   */
  public static SavingsDepositData saveDeposit(SavingsDepositData deposit) {
    if (deposit == null) {
      throw new SavingsException('No deposit was provided.');
    }
    if (deposit.savedOn == null) {
      throw new SavingsException('Enter the date you saved this money.');
    }
    // Date.today() is in the user's time zone, like the validation rule.
    if (deposit.savedOn > Date.today()) {
      throw new SavingsException('The deposit date cannot be in the future.');
    }
    if (deposit.hasNegative()) {
      throw new SavingsException('Note counts and coins cannot be negative.');
    }
    if (deposit.total() <= 0) {
      throw new SavingsException('Add at least one note or some coins.');
    }
    Id previousMonthId = deposit.id == null
      ? null
      : requireDeposit(deposit.id).Savings_Month__c; // ownership check
    Id monthId = findOrCreateMonth(deposit.savedOn.toStartOfMonth());
    Savings_Deposit__c rec = deposit.toRecord(monthId);
    upsert as user rec;
    if (previousMonthId != null && previousMonthId != monthId) {
      removeIfEmpty(previousMonthId); // the date moved to another month
    }
    return new SavingsDepositData(requireDeposit(rec.Id));
  }

  /** Deletes one of the running user's deposits. */
  public static void deleteDeposit(Id recordId) {
    Savings_Deposit__c rec = requireDeposit(recordId);
    delete as user rec;
    removeIfEmpty(rec.Savings_Month__c);
  }

  /** "December 2026" for any date in December 2026. */
  @TestVisible
  private static String monthName(Date day) {
    return MONTH_NAMES[day.month() - 1] + ' ' + day.year();
  }

  private static Id findOrCreateMonth(Date monthStart) {
    Savings_Month__c existing = monthSelector.selectByMonthStart(monthStart);
    if (existing != null) {
      return existing.Id;
    }
    Savings_Month__c created = new Savings_Month__c(
      Name = monthName(monthStart),
      Month_Start__c = monthStart
    );
    insert as user created;
    return created.Id;
  }

  /** Deletes a month that has neither a goal nor any deposits left. */
  private static void removeIfEmpty(Id monthId) {
    Savings_Month__c month = monthSelector.selectById(monthId);
    if (
      month != null &&
      month.Target_Amount__c == null &&
      month.Deposits__r.isEmpty()
    ) {
      delete as user month;
    }
  }

  /** The running user's month, or an exception; another user's Id reads as "not found". */
  @TestVisible
  private static Savings_Month__c requireMonth(Id recordId) {
    Savings_Month__c rec = monthSelector.selectById(recordId);
    if (rec == null) {
      throw new SavingsException(
        'Month not found or you do not have access to it.'
      );
    }
    return rec;
  }

  @TestVisible
  private static Savings_Deposit__c requireDeposit(Id recordId) {
    Savings_Deposit__c rec = depositSelector.selectById(recordId);
    if (rec == null) {
      throw new SavingsException(
        'Deposit not found or you do not have access to it.'
      );
    }
    return rec;
  }
}
