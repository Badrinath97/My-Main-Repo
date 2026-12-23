/**
 * Service layer for the Leave Tracker: reads, validates and saves leaves.
 * No SOQL (see LeaveSelector) and nothing UI-specific.
 *
 * Balances are worked out in the LWC (see LeaveData for why). This class
 * owns the rules a saved leave must follow, so a bad leave cannot get in
 * from any client:
 *  - it falls inside a leave policy and inside one leave year;
 *  - its type belongs to the policy in force on its first day;
 *  - its days are whole or half days, no more than the dates allow;
 *  - it does not share a day with another leave (two half days on the same
 *    single date may).
 *
 * THE POLICY DATES AND TYPES below mirror POLICIES in leaveTrackerUtils.js:
 * change both together.
 */
public with sharing class LeaveService {
  @TestVisible
  private static LeaveSelector selector = new LeaveSelector();

  /** First day any policy covers. */
  @TestVisible
  private static final Date POLICY_START = Date.newInstance(2023, 1, 1);
  /** First day of the half-yearly policy (Apr - Mar leave years). */
  @TestVisible
  private static final Date HALF_YEARLY_START = Date.newInstance(2026, 4, 1);

  private static final List<String> QUARTERLY_TYPES = new List<String>{
    'Planned',
    'Sick'
  };
  private static final List<String> HALF_YEARLY_TYPES = new List<String>{
    'General',
    'Privilege',
    'My Day'
  };

  /** Business-rule failures; the message is shown to the user as is. */
  public class LeaveException extends Exception {
  }

  /** The running user's leaves, newest first. */
  public static List<LeaveData> getLeaves() {
    List<LeaveData> result = new List<LeaveData>();
    for (Leave__c rec : selector.selectMine()) {
      result.add(new LeaveData(rec));
    }
    return result;
  }

  /**
   * Creates or updates a leave. Checked here (as well as by the required
   * fields and validation rules) so the user gets one clear message instead
   * of a generic DML error.
   */
  public static LeaveData saveLeave(LeaveData leave) {
    validateFields(leave);
    if (leave.id != null) {
      requireLeave(leave.id);
    }
    validateOverlap(leave);
    Leave__c rec = leave.toRecord();
    upsert as user rec;
    return new LeaveData(requireLeave(rec.Id));
  }

  /** Deletes one of the running user's leaves. */
  public static void deleteLeave(Id recordId) {
    delete as user requireLeave(recordId);
  }

  // ------------------------------------------------------------ validation

  private static void validateFields(LeaveData leave) {
    if (leave == null) {
      throw new LeaveException('No leave was provided.');
    }
    if (leave.startDate == null || leave.endDate == null) {
      throw new LeaveException('Enter the first and last day of the leave.');
    }
    if (leave.endDate < leave.startDate) {
      throw new LeaveException('The last day cannot be before the first day.');
    }
    if (leave.startDate < POLICY_START) {
      throw new LeaveException(
        'No leave policy before 1 Jan 2023, so the leave cannot be counted.'
      );
    }
    if (cycleStart(leave.startDate) != cycleStart(leave.endDate)) {
      throw new LeaveException(
        'A leave cannot cross into the next leave year. Add it as two leaves.'
      );
    }
    List<String> allowed = leave.startDate < HALF_YEARLY_START
      ? QUARTERLY_TYPES
      : HALF_YEARLY_TYPES;
    if (String.isBlank(leave.leaveType) || !allowed.contains(leave.leaveType)) {
      throw new LeaveException(
        'Choose a leave type of the policy in force: ' +
          String.join(allowed, ', ') +
          '.'
      );
    }
    Integer span = leave.startDate.daysBetween(leave.endDate) + 1;
    if (leave.days == null || leave.days <= 0) {
      throw new LeaveException('Enter how many days of leave this is.');
    }
    if (leave.days * 2 != (leave.days * 2).round(System.RoundingMode.DOWN)) {
      throw new LeaveException(
        'Days must be in whole or half days (e.g. 1, 1.5, 2).'
      );
    }
    if (leave.days > span) {
      throw new LeaveException(
        'That is more days than the ' + span + ' between the dates.'
      );
    }
  }

  /** No two leaves on the same day, except two half days on one date. */
  private static void validateOverlap(LeaveData leave) {
    Boolean halfDay = leave.startDate == leave.endDate && leave.days == 0.5;
    for (
      Leave__c other : selector.selectMineBetween(
        leave.startDate,
        leave.endDate
      )
    ) {
      if (other.Id == leave.id) {
        continue;
      }
      Boolean otherHalfDay =
        other.Start_Date__c == other.End_Date__c &&
        other.Days__c == 0.5;
      if (halfDay && otherHalfDay) {
        continue;
      }
      throw new LeaveException(
        'This overlaps your ' +
          other.Leave_Type__c +
          ' leave from ' +
          other.Start_Date__c.format() +
          ' to ' +
          other.End_Date__c.format() +
          '.'
      );
    }
  }

  /**
   * First day of the leave year a date falls in: 1 Jan up to Mar 2026
   * (Jan - Mar 2026 being a short last year), 1 Apr from Apr 2026.
   */
  @TestVisible
  private static Date cycleStart(Date day) {
    if (day < HALF_YEARLY_START) {
      return Date.newInstance(day.year(), 1, 1);
    }
    Integer year = day.month() >= 4 ? day.year() : day.year() - 1;
    return Date.newInstance(year, 4, 1);
  }

  // -------------------------------------------------------------- helpers

  /** The running user's record, or an exception; another user's Id reads as "not found". */
  @TestVisible
  private static Leave__c requireLeave(Id recordId) {
    Leave__c rec = selector.selectById(recordId);
    if (rec == null) {
      throw new LeaveException(
        'Leave not found or you do not have access to it.'
      );
    }
    return rec;
  }
}
