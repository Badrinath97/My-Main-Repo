/**
 * Savings Tracker service tests, run as the tracker user so sharing/CRUD apply.
 */
@IsTest
private class SavingsServiceTest {
  // The 1st of last month is always in the past, whatever day the tests run.
  private static final Date LAST_MONTH = Date.today()
    .toStartOfMonth()
    .addMonths(-1);

  @TestSetup
  static void setup() {
    SavingsTestDataFactory.createTrackerUser();
  }

  @IsTest
  static void depositCreatesItsMonthAndAddsUp() {
    System.runAs(SavingsTestDataFactory.getTrackerUser()) {
      SavingsDepositData deposit = SavingsTestDataFactory.buildDeposit(
        LAST_MONTH.addDays(4),
        4,
        3,
        25
      );
      deposit.notes200 = 2;
      deposit.notes10 = null; // blank counts are saved as 0
      deposit.remarks = '  Salary day  ';
      SavingsDepositData saved = SavingsService.saveDeposit(deposit);

      // 4 x 500 + 2 x 200 + 3 x 100 + 25 coins
      Assert.areEqual(2725, saved.amount, 'Amount comes from the notes');
      Assert.areEqual(0, saved.notes10);
      Assert.areEqual('Salary day', saved.remarks, 'Remarks are trimmed');
      Assert.isNotNull(saved.monthId, 'A month is created for the deposit');

      List<SavingsMonthData> months = SavingsService.getSavings();
      Assert.areEqual(1, months.size());
      Assert.areEqual(LAST_MONTH, months[0].monthStart);
      Assert.areEqual(
        SavingsService.monthName(LAST_MONTH),
        months[0].name,
        'Month is named like "December 2026"'
      );
      Assert.isNull(months[0].target, 'No goal until one is set');
      Assert.areEqual(2725, months[0].saved, 'Roll-up totals the deposits');
      Assert.areEqual(1, months[0].deposits.size());
    }
  }

  @IsTest
  static void goalIsOnePerMonthAndKeepsDeposits() {
    System.runAs(SavingsTestDataFactory.getTrackerUser()) {
      SavingsService.saveDeposit(
        SavingsTestDataFactory.buildDeposit(LAST_MONTH, 10, 0, 0)
      );
      SavingsMonthData goal = SavingsTestDataFactory.buildGoal(
        LAST_MONTH.addDays(10), // any day in the month finds the same month
        10000
      );
      goal.remarks = ' Emergency fund ';
      SavingsMonthData saved = SavingsService.saveGoal(goal);
      Assert.areEqual(10000, saved.target);
      Assert.areEqual('Emergency fund', saved.remarks);
      Assert.areEqual(5000, saved.saved);
      Assert.areEqual(1, SavingsService.getSavings().size(), 'Still one month');

      saved.target = 12000;
      Assert.areEqual(12000, SavingsService.saveGoal(saved).target);

      saved.target = null; // clearing the goal keeps a month that has deposits
      SavingsMonthData cleared = SavingsService.saveGoal(saved);
      Assert.isNull(cleared.target);
      Assert.areEqual(1, cleared.deposits.size());
    }
  }

  @IsTest
  static void emptyMonthsAreRemoved() {
    System.runAs(SavingsTestDataFactory.getTrackerUser()) {
      // A goal cleared on a month with no deposits leaves nothing behind.
      SavingsMonthData goal = SavingsService.saveGoal(
        SavingsTestDataFactory.buildGoal(LAST_MONTH, 5000)
      );
      goal.target = null;
      SavingsMonthData cleared = SavingsService.saveGoal(goal);
      Assert.isNull(cleared.id);
      Assert.areEqual(0, SavingsService.getSavings().size());

      // Deleting the last deposit of a month without a goal removes the month.
      SavingsDepositData deposit = SavingsService.saveDeposit(
        SavingsTestDataFactory.buildDeposit(LAST_MONTH, 1, 0, 0)
      );
      SavingsService.deleteDeposit(deposit.id);
      Assert.areEqual(0, SavingsService.getSavings().size());
    }
  }

  @IsTest
  static void changingTheDateMovesTheDeposit() {
    System.runAs(SavingsTestDataFactory.getTrackerUser()) {
      SavingsDepositData deposit = SavingsService.saveDeposit(
        SavingsTestDataFactory.buildDeposit(LAST_MONTH.addMonths(-1), 2, 0, 0)
      );
      deposit.savedOn = LAST_MONTH.addDays(1);
      SavingsDepositData moved = SavingsService.saveDeposit(deposit);

      List<SavingsMonthData> months = SavingsService.getSavings();
      Assert.areEqual(1, months.size(), 'The emptied month is removed');
      Assert.areEqual(LAST_MONTH, months[0].monthStart);
      Assert.areEqual(months[0].id, moved.monthId);
    }
  }

  @IsTest
  static void rejectsInvalidInput() {
    System.runAs(SavingsTestDataFactory.getTrackerUser()) {
      assertRejected(null, 'No deposit was provided.');
      assertRejected(
        SavingsTestDataFactory.buildDeposit(null, 1, 0, 0),
        'Enter the date you saved this money.'
      );
      assertRejected(
        SavingsTestDataFactory.buildDeposit(Date.today().addDays(1), 1, 0, 0),
        'The date cannot be in the future.'
      );
      assertRejected(
        SavingsTestDataFactory.buildDeposit(LAST_MONTH, -1, 0, 0),
        'Note counts and coins cannot be negative.'
      );
      assertRejected(
        SavingsTestDataFactory.buildDeposit(LAST_MONTH, 0, 0, 0),
        'Add at least one note or some coins.'
      );

      try {
        SavingsService.saveGoal(
          SavingsTestDataFactory.buildGoal(LAST_MONTH, -5)
        );
        Assert.fail('Negative goal should fail');
      } catch (SavingsService.SavingsException e) {
        Assert.areEqual('The savings goal cannot be negative.', e.getMessage());
      }
      try {
        SavingsService.saveGoal(new SavingsMonthData());
        Assert.fail('Goal without a month should fail');
      } catch (SavingsService.SavingsException e) {
        Assert.areEqual('Choose the month for this goal.', e.getMessage());
      }
    }
  }

  @IsTest
  static void cannotSeeOrChangeAnotherUsersSavings() {
    User other = SavingsTestDataFactory.createTrackerUser('OtherSaver');
    SavingsDepositData mine;
    System.runAs(SavingsTestDataFactory.getTrackerUser()) {
      mine = SavingsService.saveDeposit(
        SavingsTestDataFactory.buildDeposit(LAST_MONTH, 1, 0, 0)
      );
    }
    System.runAs(other) {
      Assert.areEqual(0, SavingsService.getSavings().size());
      try {
        SavingsService.deleteDeposit(mine.id);
        Assert.fail('Another user must not delete my deposit');
      } catch (SavingsService.SavingsException e) {
        Assert.areEqual(
          'Deposit not found or you do not have access to it.',
          e.getMessage()
        );
      }
      try {
        SavingsMonthData goal = new SavingsMonthData();
        goal.id = mine.monthId;
        goal.target = 1;
        SavingsService.saveGoal(goal);
        Assert.fail('Another user must not change my goal');
      } catch (SavingsService.SavingsException e) {
        Assert.areEqual(
          'Month not found or you do not have access to it.',
          e.getMessage()
        );
      }
    }
  }

  @IsTest
  static void withdrawalTakesNotesOutOfTheJar() {
    System.runAs(SavingsTestDataFactory.getTrackerUser()) {
      // ₹500 x 4, ₹100 x 3 and ₹25 in coins go in.
      SavingsDepositData deposit = SavingsService.saveDeposit(
        SavingsTestDataFactory.buildDeposit(LAST_MONTH, 4, 3, 25)
      );
      SavingsDepositData out = SavingsTestDataFactory.buildWithdrawal(
        LAST_MONTH.addDays(2),
        3,
        0,
        0
      );
      SavingsDepositData saved = SavingsService.saveDeposit(out);
      Assert.isTrue(saved.isWithdrawal);
      Assert.areEqual('Medical', saved.category);
      Assert.areEqual(1500, saved.amount);

      SavingsMonthData month = SavingsService.getSavings()[0];
      Assert.areEqual(2325, month.saved, 'Saved counts deposits only');
      Assert.areEqual(1500, month.withdrawn, 'Taken out is totalled apart');

      List<Decimal> jar = SavingsService.jarAfter(null, null);
      Assert.areEqual(1, jar[0], 'One ₹500 note is left');
      Assert.areEqual(3, jar[2]);
      Assert.areEqual(25, jar[6]);

      // An edit keeps the record's kind, even if the LWC says otherwise.
      saved.isWithdrawal = false;
      saved.notes500 = 2;
      SavingsDepositData edited = SavingsService.saveDeposit(saved);
      Assert.isTrue(edited.isWithdrawal, 'A withdrawal stays a withdrawal');
      Assert.areEqual(2, SavingsService.jarAfter(null, null)[0]);

      // The deposit cannot be shrunk below what was taken out.
      deposit.notes500 = 1;
      assertRejected(
        deposit,
        'Some of these ₹500 notes were already taken out of the jar. Change or delete that withdrawal first.'
      );
      try {
        SavingsService.deleteDeposit(deposit.id);
        Assert.fail('The deposit funds a withdrawal');
      } catch (SavingsService.SavingsException e) {
        Assert.isTrue(e.getMessage().startsWith('Some of these ₹500 notes'));
      }

      // Deleting the withdrawal puts the notes back.
      SavingsService.deleteDeposit(edited.id);
      Assert.areEqual(4, SavingsService.jarAfter(null, null)[0]);
    }
  }

  @IsTest
  static void withdrawalIsChecked() {
    System.runAs(SavingsTestDataFactory.getTrackerUser()) {
      SavingsService.saveDeposit(
        SavingsTestDataFactory.buildDeposit(LAST_MONTH, 2, 0, 10)
      );
      assertRejected(
        SavingsTestDataFactory.buildWithdrawal(LAST_MONTH, 3, 0, 0),
        'The jar only has 2 × ₹500 notes.'
      );
      assertRejected(
        SavingsTestDataFactory.buildWithdrawal(LAST_MONTH, 0, 0, 11),
        'The jar only has ₹10 in coins.'
      );
      SavingsDepositData noDate = SavingsTestDataFactory.buildWithdrawal(
        null,
        1,
        0,
        0
      );
      assertRejected(noDate, 'Enter the date you took this money out.');
      assertRejected(
        SavingsTestDataFactory.buildWithdrawal(LAST_MONTH, 0, 0, 0),
        'Choose the notes or coins you took out.'
      );
      SavingsDepositData noCategory = SavingsTestDataFactory.buildWithdrawal(
        LAST_MONTH,
        1,
        0,
        0
      );
      noCategory.category = null;
      assertRejected(noCategory, 'Choose what the money was used for.');
      SavingsDepositData noReason = SavingsTestDataFactory.buildWithdrawal(
        LAST_MONTH,
        1,
        0,
        0
      );
      noReason.remarks = '  ';
      assertRejected(
        noReason,
        'Add a few words about what the money was used for.'
      );
    }
  }

  private static void assertRejected(
    SavingsDepositData deposit,
    String expected
  ) {
    try {
      SavingsService.saveDeposit(deposit);
      Assert.fail('Expected: ' + expected);
    } catch (SavingsService.SavingsException e) {
      Assert.areEqual(expected, e.getMessage());
    }
  }
}
