/**
 * Service layer for the Cycle Tracker: reads, validates and saves periods.
 * No SOQL (see CycleSelector) and nothing UI-specific.
 *
 * Predictions are worked out in the LWC (see CycleData for why). This class
 * owns the rules a saved period must follow, so a bad one cannot get in from
 * any client (they mirror periodProblem in cycleTrackerUtils.js):
 *  - it has a start date that is not in the future;
 *  - its end, when given, is not before the start and at most
 *    MAX_PERIOD_DAYS later;
 *  - it does not share a day with another logged period (a period without
 *    an end date counts as its start day only).
 */
public with sharing class CycleService {
  @TestVisible
  private static CycleSelector selector = new CycleSelector();

  /** Longest period accepted, both ends included. */
  @TestVisible
  private static final Integer MAX_PERIOD_DAYS = 15;

  /** Business-rule failures; the message is shown to the user as is. */
  public class CycleException extends Exception {
  }

  /** The running user's periods, newest first. */
  public static List<CycleData> getCycles() {
    List<CycleData> result = new List<CycleData>();
    for (Menstrual_Cycle__c rec : selector.selectMine()) {
      result.add(new CycleData(rec));
    }
    return result;
  }

  /**
   * Creates or updates a period. Checked here (as well as by the required
   * field and validation rules) so the user gets one clear message instead
   * of a generic DML error.
   */
  public static CycleData saveCycle(CycleData cycle) {
    validateFields(cycle);
    if (cycle.id != null) {
      requireCycle(cycle.id);
    }
    validateOverlap(cycle);
    Menstrual_Cycle__c rec = cycle.toRecord();
    upsert as user rec;
    return new CycleData(requireCycle(rec.Id));
  }

  /** Deletes one of the running user's periods. */
  public static void deleteCycle(Id recordId) {
    delete as user requireCycle(recordId);
  }

  // ------------------------------------------------------------ validation

  private static void validateFields(CycleData cycle) {
    if (cycle == null) {
      throw new CycleException('No period was provided.');
    }
    if (cycle.startDate == null) {
      throw new CycleException('Enter the day your period started.');
    }
    // One day of slack: the browser's "today" can be ahead of the user's
    // Salesforce time zone.
    if (cycle.startDate > Date.today().addDays(1)) {
      throw new CycleException('The start date cannot be in the future.');
    }
    if (cycle.endDate != null) {
      if (cycle.endDate < cycle.startDate) {
        throw new CycleException(
          'The end date cannot be before the start date.'
        );
      }
      if (cycle.startDate.daysBetween(cycle.endDate) + 1 > MAX_PERIOD_DAYS) {
        throw new CycleException(
          'A period can be at most ' +
            MAX_PERIOD_DAYS +
            ' days. Check the dates.'
        );
      }
    }
  }

  /** No two periods on the same day. */
  private static void validateOverlap(CycleData cycle) {
    Date lastDay = cycle.endDate != null ? cycle.endDate : cycle.startDate;
    for (
      Menstrual_Cycle__c other : selector.selectMineBetween(
        cycle.startDate,
        lastDay
      )
    ) {
      if (other.Id == cycle.id) {
        continue;
      }
      Date otherEnd = other.End_Date__c != null
        ? other.End_Date__c
        : other.Start_Date__c;
      throw new CycleException(
        'This overlaps the period you logged from ' +
          other.Start_Date__c.format() +
          ' to ' +
          otherEnd.format() +
          '.'
      );
    }
  }

  // -------------------------------------------------------------- helpers

  /** The running user's record, or an exception; another user's Id reads as "not found". */
  @TestVisible
  private static Menstrual_Cycle__c requireCycle(Id recordId) {
    Menstrual_Cycle__c rec = selector.selectById(recordId);
    if (rec == null) {
      throw new CycleException(
        'Period not found or you do not have access to it.'
      );
    }
    return rec;
  }
}
