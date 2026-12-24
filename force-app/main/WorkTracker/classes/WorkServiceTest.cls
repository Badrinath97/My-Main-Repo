/**
 * Service tests: every rule a saved company or revision must follow, and
 * that each user only ever sees and changes their own data.
 */
@IsTest
private class WorkServiceTest {
  private static final Date TODAY = Date.today();
  private static final Date JOINED = TODAY.addDays(-800);

  @TestSetup
  static void setup() {
    WorkTestDataFactory.createTrackerUser();
  }

  @IsTest
  static void savesReadsAndDeletesCompaniesWithRevisions() {
    System.runAs(WorkTestDataFactory.getTrackerUser()) {
      WorkService.saveExperience(
        WorkTestDataFactory.buildExperience(
          JOINED.addDays(-400),
          JOINED.addDays(-1)
        )
      );
      WorkExperienceData input = WorkTestDataFactory.buildExperience(
        JOINED,
        null
      );
      input.company = '  Globex ';
      input.notes = ' ';
      WorkExperienceData saved = WorkService.saveExperience(input);
      Assert.areEqual('Globex', saved.company);
      Assert.isNull(saved.relievingDate, 'Still working there');
      Assert.isNull(saved.notes, 'Blank notes are cleared');
      Assert.areEqual(600000, saved.annualCtc);

      WorkService.saveRevision(
        WorkTestDataFactory.buildRevision(saved.id, JOINED.addDays(700))
      );
      WorkRevisionData promotion = WorkTestDataFactory.buildRevision(
        saved.id,
        JOINED.addDays(365)
      );
      promotion.designation = ' Senior Developer ';
      promotion.monthlyTakeHome = 47000;
      promotion = WorkService.saveRevision(promotion);
      Assert.areEqual('Senior Developer', promotion.designation);
      Assert.areEqual(saved.id, promotion.experienceId);

      List<WorkExperienceData> all = WorkService.getExperiences();
      Assert.areEqual(2, all.size());
      Assert.areEqual(saved.id, all[0].id, 'Latest joined first');
      Assert.areEqual(2, all[0].revisions.size());
      Assert.areEqual(
        promotion.id,
        all[0].revisions[0].id,
        'Oldest revision first'
      );

      promotion.annualCtc = 700000;
      Assert.areEqual(
        700000,
        WorkService.saveRevision(promotion).annualCtc,
        'Editing does not clash with itself'
      );

      WorkService.deleteRevision(promotion.id);
      Assert.areEqual(1, WorkService.getExperiences()[0].revisions.size());
      WorkService.deleteExperience(saved.id);
      Assert.areEqual(1, WorkService.getExperiences().size());
    }
  }

  @IsTest
  static void rejectsInvalidCompanies() {
    System.runAs(WorkTestDataFactory.getTrackerUser()) {
      assertRejected((WorkExperienceData) null, 'No company was provided.');
      WorkExperienceData data = WorkTestDataFactory.buildExperience(
        JOINED,
        null
      );
      data.company = ' ';
      assertRejected(data, 'Enter the company name.');
      data.company = 'Acme';
      data.designation = null;
      assertRejected(data, 'Enter the designation you joined with.');
      data.designation = 'Developer';
      data.annualCtc = 0;
      assertRejected(data, 'Salary amounts must be more than zero.');
      assertRejected(
        WorkTestDataFactory.buildExperience(null, null),
        'Enter your joining date.'
      );
      assertRejected(
        WorkTestDataFactory.buildExperience(TODAY.addDays(5), null),
        'The joining date cannot be in the future.'
      );
      assertRejected(
        WorkTestDataFactory.buildExperience(JOINED, JOINED.addDays(-1)),
        'The relieving date cannot be before the joining date.'
      );
    }
  }

  @IsTest
  static void rejectsInvalidRevisions() {
    System.runAs(WorkTestDataFactory.getTrackerUser()) {
      WorkExperienceData company = WorkService.saveExperience(
        WorkTestDataFactory.buildExperience(JOINED, JOINED.addDays(500))
      );
      String outside = 'The effective date must be after you joined and not after you left.';
      assertRejected((WorkRevisionData) null, 'No appraisal was provided.');
      assertRejected(
        WorkTestDataFactory.buildRevision(null, JOINED.addDays(10)),
        'Company not found or you do not have access to it.'
      );
      assertRejected(
        WorkTestDataFactory.buildRevision(company.id, null),
        'Enter the date it took effect.'
      );
      assertRejected(
        WorkTestDataFactory.buildRevision(company.id, TODAY.addDays(5)),
        'The effective date cannot be in the future.'
      );
      assertRejected(
        WorkTestDataFactory.buildRevision(company.id, JOINED),
        outside
      );
      assertRejected(
        WorkTestDataFactory.buildRevision(company.id, JOINED.addDays(501)),
        outside
      );
      WorkRevisionData empty = WorkTestDataFactory.buildRevision(
        company.id,
        JOINED.addDays(365)
      );
      empty.annualCtc = null;
      assertRejected(empty, 'Enter a new designation or a revised salary.');
      empty.monthlyTakeHome = -1;
      assertRejected(empty, 'Salary amounts must be more than zero.');

      WorkService.saveRevision(
        WorkTestDataFactory.buildRevision(company.id, JOINED.addDays(365))
      );
      assertRejected(
        WorkTestDataFactory.buildRevision(company.id, JOINED.addDays(365)),
        'You already have an appraisal on this date. Edit that one instead.'
      );

      // Moving the relieving date before the appraisal would orphan it.
      company.relievingDate = JOINED.addDays(300);
      assertRejected(
        company,
        'An appraisal at this company falls outside these dates. Change or delete it first.'
      );
    }
  }

  @IsTest
  static void usersOnlySeeTheirOwnData() {
    User other = WorkTestDataFactory.createTrackerUser('OtherWorkUser');
    WorkExperienceData theirs;
    WorkRevisionData theirRevision;
    System.runAs(other) {
      theirs = WorkService.saveExperience(
        WorkTestDataFactory.buildExperience(JOINED, null)
      );
      theirRevision = WorkService.saveRevision(
        WorkTestDataFactory.buildRevision(theirs.id, JOINED.addDays(365))
      );
    }
    System.runAs(WorkTestDataFactory.getTrackerUser()) {
      Assert.areEqual(0, WorkService.getExperiences().size());
      assertRejected(
        theirs,
        'Company not found or you do not have access to it.'
      );
      assertRejected(
        theirRevision,
        'Appraisal not found or you do not have access to it.'
      );
      try {
        WorkService.deleteExperience(theirs.id);
        Assert.fail('Another user\'s company must not be deletable');
      } catch (WorkService.WorkException e) {
        Assert.isTrue(e.getMessage().startsWith('Company not found'));
      }
      try {
        WorkService.deleteRevision(theirRevision.id);
        Assert.fail('Another user\'s appraisal must not be deletable');
      } catch (WorkService.WorkException e) {
        Assert.isTrue(e.getMessage().startsWith('Appraisal not found'));
      }
    }
  }

  private static void assertRejected(WorkExperienceData data, String message) {
    try {
      WorkService.saveExperience(data);
    } catch (WorkService.WorkException e) {
      Assert.areEqual(message, e.getMessage());
      return;
    }
    Assert.fail('Expected: ' + message);
  }

  private static void assertRejected(WorkRevisionData data, String message) {
    try {
      WorkService.saveRevision(data);
    } catch (WorkService.WorkException e) {
      Assert.areEqual(message, e.getMessage());
      return;
    }
    Assert.fail('Expected: ' + message);
  }
}
