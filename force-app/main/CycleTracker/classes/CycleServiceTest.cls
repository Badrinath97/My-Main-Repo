/**
 * Service tests: every rule a saved period must follow, and that each user
 * only ever sees and changes their own periods.
 */
@IsTest
private class CycleServiceTest {
  private static final Date TODAY = Date.today();

  @TestSetup
  static void setup() {
    CycleTestDataFactory.createTrackerUser();
  }

  @IsTest
  static void savesReadsAndDeletesPeriods() {
    System.runAs(CycleTestDataFactory.getTrackerUser()) {
      CycleData older = CycleTestDataFactory.create(
        TODAY.addDays(-60),
        TODAY.addDays(-56)
      );
      CycleData input = CycleTestDataFactory.build(TODAY.addDays(-31), null);
      input.flow = 'Medium';
      input.notes = '  Cramps on day 1  ';
      CycleData saved = CycleService.saveCycle(input);

      Assert.isNotNull(saved.id);
      Assert.isTrue(saved.name.startsWith('CYC-'));
      Assert.isNull(saved.endDate, 'An ongoing period has no end');
      Assert.areEqual('Medium', saved.flow);
      Assert.areEqual('Cramps on day 1', saved.notes);

      List<CycleData> all = CycleService.getCycles();
      Assert.areEqual(2, all.size());
      Assert.areEqual(saved.id, all[0].id, 'Newest first');

      saved.endDate = TODAY.addDays(-27);
      saved.notes = ' ';
      CycleData updated = CycleService.saveCycle(saved);
      Assert.areEqual(TODAY.addDays(-27), updated.endDate);
      Assert.isNull(updated.notes, 'Blank notes are cleared');

      CycleService.deleteCycle(older.id);
      Assert.areEqual(1, CycleService.getCycles().size());
    }
  }

  @IsTest
  static void rejectsInvalidDates() {
    System.runAs(CycleTestDataFactory.getTrackerUser()) {
      assertRejected(null, 'No period was provided.');
      assertRejected(
        CycleTestDataFactory.build(null, null),
        'Enter the day your period started.'
      );
      assertRejected(
        CycleTestDataFactory.build(TODAY.addDays(5), null),
        'The start date cannot be in the future.'
      );
      assertRejected(
        CycleTestDataFactory.build(TODAY.addDays(-5), TODAY.addDays(-6)),
        'The end date cannot be before the start date.'
      );
      assertRejected(
        CycleTestDataFactory.build(TODAY.addDays(-20), TODAY.addDays(-5)),
        'A period can be at most 15 days. Check the dates.'
      );
      // 15 days exactly is allowed.
      Assert.isNotNull(
        CycleTestDataFactory.create(TODAY.addDays(-20), TODAY.addDays(-6)).id
      );
    }
  }

  @IsTest
  static void rejectsOverlappingPeriods() {
    System.runAs(CycleTestDataFactory.getTrackerUser()) {
      CycleData first = CycleTestDataFactory.create(
        TODAY.addDays(-40),
        TODAY.addDays(-36)
      );
      CycleData open = CycleTestDataFactory.create(TODAY.addDays(-10), null);

      assertOverlap(
        CycleTestDataFactory.build(TODAY.addDays(-37), TODAY.addDays(-33))
      );
      // An open period blocks its start day...
      assertOverlap(
        CycleTestDataFactory.build(TODAY.addDays(-12), TODAY.addDays(-10))
      );
      // ...but not the days after it.
      Assert.isNotNull(
        CycleTestDataFactory.create(TODAY.addDays(-9), TODAY.addDays(-8)).id
      );

      // Editing a period never clashes with itself.
      first.endDate = TODAY.addDays(-35);
      Assert.areEqual(
        TODAY.addDays(-35),
        CycleService.saveCycle(first).endDate
      );
      Assert.isNotNull(open.id);
    }
  }

  @IsTest
  static void usersOnlySeeTheirOwnPeriods() {
    User other = CycleTestDataFactory.createTrackerUser('OtherCycleUser');
    CycleData theirs;
    System.runAs(other) {
      theirs = CycleTestDataFactory.create(
        TODAY.addDays(-3),
        TODAY.addDays(-1)
      );
    }
    System.runAs(CycleTestDataFactory.getTrackerUser()) {
      Assert.areEqual(0, CycleService.getCycles().size());
      // The same dates are fine for a different user.
      Assert.isNotNull(
        CycleTestDataFactory.create(TODAY.addDays(-3), TODAY.addDays(-1)).id
      );
      try {
        CycleService.deleteCycle(theirs.id);
        Assert.fail('Another user\'s period must not be deletable');
      } catch (CycleService.CycleException e) {
        Assert.areEqual(
          'Period not found or you do not have access to it.',
          e.getMessage()
        );
      }
      try {
        theirs.notes = 'Changed';
        CycleService.saveCycle(theirs);
        Assert.fail('Another user\'s period must not be editable');
      } catch (CycleService.CycleException e) {
        Assert.areEqual(
          'Period not found or you do not have access to it.',
          e.getMessage()
        );
      }
    }
  }

  private static void assertRejected(CycleData cycle, String message) {
    try {
      CycleService.saveCycle(cycle);
      Assert.fail('Expected: ' + message);
    } catch (CycleService.CycleException e) {
      Assert.areEqual(message, e.getMessage());
    }
  }

  private static void assertOverlap(CycleData cycle) {
    try {
      CycleService.saveCycle(cycle);
      Assert.fail('Overlap expected');
    } catch (CycleService.CycleException e) {
      Assert.isTrue(
        e.getMessage().startsWith('This overlaps the period you logged'),
        e.getMessage()
      );
    }
  }
}
