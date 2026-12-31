/**
 * Service layer for the Savings Tracker: reads, validates and saves monthly
 * goals and deposits. No SOQL (see the selectors) and nothing UI-specific.
 *
 * A deposit always belongs to the month of its date. The service finds that
 * month, or creates it (with no goal) the first time you save in it, so you
 * can put money aside before setting a goal. A month that is left with no
 * goal and no deposits is removed, so it does not show up as an empty month.
 *
 * A withdrawal is a deposit record with Is_Withdrawal__c checked: the notes
 * taken out of the jar, with what they were used for. The jar can never hold
 * fewer than zero notes of any kind, so a withdrawal cannot take out notes
 * that are not there, and a deposit whose notes were already taken out
 * cannot be shrunk or deleted below that.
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

  /** Labels for the counts, in SavingsDepositData.counts() order. */
  private static final List<String> NOTE_LABELS = new List<String>{
    '₹500',
    '₹200',
    '₹100',
    '₹50',
    '₹20',
    '₹10',
    'coins'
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
   * Creates or updates a deposit or a withdrawal. Checked here (as well as by
   * the validation rules) so the user gets one clear message instead of a
   * DML error. An existing record keeps its kind: a deposit cannot be turned
   * into a withdrawal by editing it.
   */
  public static SavingsDepositData saveDeposit(SavingsDepositData deposit) {
    if (deposit == null) {
      throw new SavingsException('No deposit was provided.');
    }
    Savings_Deposit__c existing = deposit.id == null
      ? null
      : requireDeposit(deposit.id); // ownership check
    if (existing != null) {
      deposit.isWithdrawal = existing.Is_Withdrawal__c == true;
    }
    Boolean out = deposit.withdrawal();
    if (deposit.savedOn == null) {
      throw new SavingsException(
        out
          ? 'Enter the date you took this money out.'
          : 'Enter the date you saved this money.'
      );
    }
    // Date.today() is in the user's time zone, like the validation rule.
    if (deposit.savedOn > Date.today()) {
      throw new SavingsException('The date cannot be in the future.');
    }
    if (deposit.hasNegative()) {
      throw new SavingsException('Note counts and coins cannot be negative.');
    }
    if (deposit.total() <= 0) {
      throw new SavingsException(
        out
          ? 'Choose the notes or coins you took out.'
          : 'Add at least one note or some coins.'
      );
    }
    if (out && String.isBlank(deposit.category)) {
      throw new SavingsException('Choose what the money was used for.');
    }
    if (out && String.isBlank(deposit.remarks)) {
      throw new SavingsException(
        'Add a few words about what the money was used for.'
      );
    }
    checkJar(deposit.id, deposit);
    Id previousMonthId = existing == null ? null : existing.Savings_Month__c;
    Id monthId = findOrCreateMonth(deposit.savedOn.toStartOfMonth());
    Savings_Deposit__c rec = deposit.toRecord(monthId);
    upsert as user rec;
    if (previousMonthId != null && previousMonthId != monthId) {
      removeIfEmpty(previousMonthId); // the date moved to another month
    }
    return new SavingsDepositData(requireDeposit(rec.Id));
  }

  /** Deletes one of the running user's deposits or withdrawals. */
  public static void deleteDeposit(Id recordId) {
    Savings_Deposit__c rec = requireDeposit(recordId);
    checkJar(recordId, null);
    delete as user rec;
    removeIfEmpty(rec.Savings_Month__c);
  }

  /**
   * The notes left in the jar (per denomination, then the coin value) once
   * the record changedId is replaced by replacement (null: removed).
   */
  @TestVisible
  private static List<Decimal> jarAfter(
    Id changedId,
    SavingsDepositData replacement
  ) {
    List<Decimal> jar = new List<Decimal>{ 0, 0, 0, 0, 0, 0, 0 };
    List<SavingsDepositData> records = new List<SavingsDepositData>();
    for (Savings_Month__c month : monthSelector.selectMine()) {
      for (Savings_Deposit__c rec : month.Deposits__r) {
        if (changedId == null || rec.Id != changedId) {
          records.add(new SavingsDepositData(rec));
        }
      }
    }
    if (replacement != null) {
      records.add(replacement);
    }
    for (SavingsDepositData rec : records) {
      Integer sign = rec.withdrawal() ? -1 : 1;
      List<Integer> counts = rec.counts();
      for (Integer i = 0; i < jar.size(); i++) {
        jar[i] += sign * counts[i];
      }
    }
    return jar;
  }

  /** Stops any change that would leave fewer than zero notes of a kind in the jar. */
  private static void checkJar(Id changedId, SavingsDepositData replacement) {
    List<Decimal> jar = jarAfter(changedId, replacement);
    for (Integer i = 0; i < jar.size(); i++) {
      if (jar[i] >= 0) {
        continue;
      }
      Boolean coins = i == jar.size() - 1;
      if (replacement != null && replacement.withdrawal()) {
        Decimal inJar = jar[i] + replacement.counts()[i];
        throw new SavingsException(
          coins
            ? 'The jar only has ₹' + inJar.intValue() + ' in coins.'
            : 'The jar only has ' +
              inJar.intValue() +
              ' × ' +
              NOTE_LABELS[i] +
              ' notes.'
        );
      }
      throw new SavingsException(
        'Some of these ' +
          (coins ? 'coins' : NOTE_LABELS[i] + ' notes') +
          ' were already taken out of the jar. Change or delete that withdrawal first.'
      );
    }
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
