/**
 * Service tests: the leave rules (policy, leave year, half days, overlap)
 * and that every leave is private to its owner.
 */
@IsTest
private class LeaveServiceTest {
  @TestSetup
  static void setup() {
    LeaveTestDataFactory.createTrackerUser();
  }

  private static void expectFailure(LeaveData leave, String expected) {
    try {
      LeaveService.saveLeave(leave);
      Assert.fail('Expected: ' + expected);
    } catch (LeaveService.LeaveException e) {
      Assert.isTrue(
        e.getMessage().contains(expected),
        'Got: ' + e.getMessage()
      );
    }
  }

  @IsTest
  static void savesUpdatesListsAndDeletesALeave() {
    System.runAs(LeaveTestDataFactory.getTrackerUser()) {
      LeaveData leave = LeaveTestDataFactory.build(
        'Planned',
        Date.newInstance(2025, 3, 3),
        Date.newInstance(2025, 3, 5),
        3
      );
      leave.notes = '  Trip home  ';
      LeaveData saved = LeaveService.saveLeave(leave);
      Assert.isNotNull(saved.id);
      Assert.isTrue(saved.name.startsWith('LV-'));
      Assert.areEqual('Trip home', saved.notes);

      saved.days = 2.5;
      saved.notes = ' ';
      LeaveData updated = LeaveService.saveLeave(saved);
      Assert.areEqual(2.5, updated.days);
      Assert.isNull(updated.notes);

      LeaveTestDataFactory.create(
        'General',
        Date.newInstance(2026, 5, 4),
        Date.newInstance(2026, 5, 4),
        1
      );
      List<LeaveData> mine = LeaveService.getLeaves();
      Assert.areEqual(2, mine.size());
      Assert.areEqual('General', mine[0].leaveType, 'Newest first');

      LeaveService.deleteLeave(updated.id);
      Assert.areEqual(1, LeaveService.getLeaves().size());
    }
  }

  @IsTest
  static void typeMustMatchThePolicyOnTheFirstDay() {
    System.runAs(LeaveTestDataFactory.getTrackerUser()) {
      expectFailure(
        LeaveTestDataFactory.build(
          'General',
          Date.newInstance(2026, 3, 2),
          Date.newInstance(2026, 3, 2),
          1
        ),
        'Planned, Sick'
      );
      expectFailure(
        LeaveTestDataFactory.build(
          'Sick',
          Date.newInstance(2026, 4, 1),
          Date.newInstance(2026, 4, 1),
          1
        ),
        'General, Privilege, My Day'
      );
      expectFailure(
        LeaveTestDataFactory.build(
          'Planned',
          Date.newInstance(2022, 12, 30),
          Date.newInstance(2022, 12, 30),
          1
        ),
        'No leave policy'
      );
      // Last day of the old policy and first day of the new one both work.
      LeaveTestDataFactory.create(
        'Sick',
        Date.newInstance(2026, 3, 31),
        Date.newInstance(2026, 3, 31),
        1
      );
      LeaveTestDataFactory.create(
        'My Day',
        Date.newInstance(2026, 4, 1),
        Date.newInstance(2026, 4, 1),
        1
      );
    }
  }

  @IsTest
  static void aLeaveStaysInsideOneLeaveYear() {
    System.runAs(LeaveTestDataFactory.getTrackerUser()) {
      expectFailure(
        LeaveTestDataFactory.build(
          'Planned',
          Date.newInstance(2024, 12, 30),
          Date.newInstance(2025, 1, 2),
          4
        ),
        'cannot cross'
      );
      expectFailure(
        LeaveTestDataFactory.build(
          'Planned',
          Date.newInstance(2026, 3, 30),
          Date.newInstance(2026, 4, 2),
          4
        ),
        'cannot cross'
      );
      expectFailure(
        LeaveTestDataFactory.build(
          'Privilege',
          Date.newInstance(2027, 3, 31),
          Date.newInstance(2027, 4, 1),
          2
        ),
        'cannot cross'
      );
    }
    Assert.areEqual(
      Date.newInstance(2026, 1, 1),
      LeaveService.cycleStart(Date.newInstance(2026, 3, 31))
    );
    Assert.areEqual(
      Date.newInstance(2026, 4, 1),
      LeaveService.cycleStart(Date.newInstance(2027, 3, 31))
    );
  }

  @IsTest
  static void daysAreWholeOrHalfAndFitTheDates() {
    System.runAs(LeaveTestDataFactory.getTrackerUser()) {
      Date day = Date.newInstance(2026, 6, 1);
      expectFailure(
        LeaveTestDataFactory.build('General', day, day, 0),
        'how many days'
      );
      expectFailure(
        LeaveTestDataFactory.build('General', day, day.addDays(1), 1.25),
        'half days'
      );
      expectFailure(
        LeaveTestDataFactory.build('General', day, day, 2),
        'more days'
      );
      expectFailure(
        LeaveTestDataFactory.build('General', day, day.addDays(-1), 1),
        'cannot be before'
      );
      expectFailure(
        LeaveTestDataFactory.build('General', null, day, 1),
        'first and last day'
      );
      expectFailure(LeaveTestDataFactory.build(null, day, day, 1), 'Choose');
    }
  }

  @IsTest
  static void leavesCannotOverlapExceptTwoHalfDays() {
    System.runAs(LeaveTestDataFactory.getTrackerUser()) {
      LeaveData first = LeaveTestDataFactory.create(
        'Privilege',
        Date.newInstance(2026, 7, 6),
        Date.newInstance(2026, 7, 8),
        3
      );
      expectFailure(
        LeaveTestDataFactory.build(
          'General',
          Date.newInstance(2026, 7, 8),
          Date.newInstance(2026, 7, 9),
          2
        ),
        'overlaps'
      );
      // Editing a leave does not clash with itself.
      first.days = 2.5;
      LeaveService.saveLeave(first);

      Date day = Date.newInstance(2026, 8, 3);
      LeaveTestDataFactory.create('General', day, day, 0.5);
      LeaveTestDataFactory.create('Privilege', day, day, 0.5);
      Assert.areEqual(3, LeaveService.getLeaves().size());
    }
  }

  @IsTest
  static void otherUsersLeavesAreNotFound() {
    User other = LeaveTestDataFactory.createTrackerUser('OtherLeaveUser');
    LeaveData theirs;
    System.runAs(other) {
      theirs = LeaveTestDataFactory.create(
        'General',
        Date.newInstance(2026, 9, 1),
        Date.newInstance(2026, 9, 1),
        1
      );
    }
    System.runAs(LeaveTestDataFactory.getTrackerUser()) {
      Assert.areEqual(0, LeaveService.getLeaves().size());
      try {
        LeaveService.deleteLeave(theirs.id);
        Assert.fail('Another user\'s leave should not be found');
      } catch (LeaveService.LeaveException e) {
        Assert.areEqual(
          'Leave not found or you do not have access to it.',
          e.getMessage()
        );
      }
      // Same day as theirs is fine: overlap is only checked against my leaves.
      LeaveTestDataFactory.create(
        'General',
        Date.newInstance(2026, 9, 1),
        Date.newInstance(2026, 9, 1),
        1
      );
    }
  }

  @IsTest
  static void rejectsNoLeave() {
    System.runAs(LeaveTestDataFactory.getTrackerUser()) {
      expectFailure(null, 'No leave was provided.');
    }
  }
}
