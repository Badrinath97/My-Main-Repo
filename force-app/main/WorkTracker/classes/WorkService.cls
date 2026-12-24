/**
 * Service layer for the Work Tracker: reads, validates and saves companies
 * and their revisions (appraisals / promotions). No SOQL (see the selectors)
 * and nothing UI-specific.
 *
 * The rules mirror experienceProblem and revisionProblem in
 * workTrackerUtils.js, so bad data cannot get in from any client. Companies
 * may overlap (a notice period, a side job); the LWC counts shared days once.
 */
public with sharing class WorkService {
  private static WorkExperienceSelector experienceSelector = new WorkExperienceSelector();
  private static WorkRevisionSelector revisionSelector = new WorkRevisionSelector();

  /** Business-rule failures; the message is shown to the user as is. */
  public class WorkException extends Exception {
  }

  // ------------------------------------------------------------ companies

  /** The running user's companies with their revisions, latest joined first. */
  public static List<WorkExperienceData> getExperiences() {
    List<WorkExperienceData> result = new List<WorkExperienceData>();
    for (Work_Experience__c rec : experienceSelector.selectMine()) {
      result.add(new WorkExperienceData(rec));
    }
    return result;
  }

  /** Creates or updates a company. Its revisions are saved on their own. */
  public static WorkExperienceData saveExperience(
    WorkExperienceData experience
  ) {
    validateExperience(experience);
    if (experience.id != null) {
      validateRevisionsStillFit(experience, requireExperience(experience.id));
    }
    Work_Experience__c rec = experience.toRecord();
    upsert as user rec;
    return new WorkExperienceData(requireExperience(rec.Id));
  }

  /** Deletes a company and, with it, its revisions. */
  public static void deleteExperience(Id recordId) {
    delete as user requireExperience(recordId);
  }

  // ------------------------------------------------------------ revisions

  /** Creates or updates an appraisal or promotion. */
  public static WorkRevisionData saveRevision(WorkRevisionData revision) {
    if (revision == null) {
      throw new WorkException('No appraisal was provided.');
    }
    // An existing revision stays with its company, whatever the client sent.
    if (revision.id != null) {
      revision.experienceId = requireRevision(revision.id).Work_Experience__c;
    }
    validateRevision(revision, requireExperience(revision.experienceId));
    Work_Revision__c rec = revision.toRecord();
    upsert as user rec;
    return new WorkRevisionData(requireRevision(rec.Id));
  }

  public static void deleteRevision(Id recordId) {
    delete as user requireRevision(recordId);
  }

  // ------------------------------------------------------------ validation

  private static void validateExperience(WorkExperienceData experience) {
    if (experience == null) {
      throw new WorkException('No company was provided.');
    }
    if (String.isBlank(experience.company)) {
      throw new WorkException('Enter the company name.');
    }
    if (String.isBlank(experience.designation)) {
      throw new WorkException('Enter the designation you joined with.');
    }
    if (experience.joiningDate == null) {
      throw new WorkException('Enter your joining date.');
    }
    if (isFuture(experience.joiningDate)) {
      throw new WorkException('The joining date cannot be in the future.');
    }
    if (
      experience.relievingDate != null &&
      experience.relievingDate < experience.joiningDate
    ) {
      throw new WorkException(
        'The relieving date cannot be before the joining date.'
      );
    }
    validateSalary(experience.annualCtc, experience.monthlyTakeHome);
  }

  /** New company dates must not leave a saved revision outside them. */
  private static void validateRevisionsStillFit(
    WorkExperienceData experience,
    Work_Experience__c saved
  ) {
    for (Work_Revision__c revision : saved.Revisions__r) {
      if (
        !isDuring(
          revision.Effective_Date__c,
          experience.joiningDate,
          experience.relievingDate
        )
      ) {
        throw new WorkException(
          'An appraisal at this company falls outside these dates. Change or delete it first.'
        );
      }
    }
  }

  private static void validateRevision(
    WorkRevisionData revision,
    Work_Experience__c experience
  ) {
    if (revision.effectiveDate == null) {
      throw new WorkException('Enter the date it took effect.');
    }
    if (isFuture(revision.effectiveDate)) {
      throw new WorkException('The effective date cannot be in the future.');
    }
    if (
      !isDuring(
        revision.effectiveDate,
        experience.Joining_Date__c,
        experience.Relieving_Date__c
      )
    ) {
      throw new WorkException(
        'The effective date must be after you joined and not after you left.'
      );
    }
    if (
      String.isBlank(revision.designation) &&
      revision.annualCtc == null &&
      revision.monthlyTakeHome == null
    ) {
      throw new WorkException('Enter a new designation or a revised salary.');
    }
    validateSalary(revision.annualCtc, revision.monthlyTakeHome);
    // Two on one day would leave it unclear which salary came first.
    for (Work_Revision__c other : experience.Revisions__r) {
      if (
        other.Id != revision.id &&
        other.Effective_Date__c == revision.effectiveDate
      ) {
        throw new WorkException(
          'You already have an appraisal on this date. Edit that one instead.'
        );
      }
    }
  }

  private static void validateSalary(Decimal ctc, Decimal takeHome) {
    if ((ctc != null && ctc <= 0) || (takeHome != null && takeHome <= 0)) {
      throw new WorkException('Salary amounts must be more than zero.');
    }
  }

  // -------------------------------------------------------------- helpers

  /**
   * One day of slack: the browser's "today" can be ahead of the user's
   * Salesforce time zone.
   */
  private static Boolean isFuture(Date day) {
    return day > Date.today().addDays(1);
  }

  /** After the joining day, and no later than the relieving day (if any). */
  private static Boolean isDuring(Date day, Date joining, Date relieving) {
    return day > joining && (relieving == null || day <= relieving);
  }

  /** The running user's record, or an exception; another user's Id reads as "not found". */
  private static Work_Experience__c requireExperience(Id recordId) {
    Work_Experience__c rec = experienceSelector.selectById(recordId);
    if (rec == null) {
      throw new WorkException(
        'Company not found or you do not have access to it.'
      );
    }
    return rec;
  }

  private static Work_Revision__c requireRevision(Id recordId) {
    Work_Revision__c rec = revisionSelector.selectById(recordId);
    if (rec == null) {
      throw new WorkException(
        'Appraisal not found or you do not have access to it.'
      );
    }
    return rec;
  }
}
