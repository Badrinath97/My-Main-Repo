/**
 * Certification Tracker service tests, run as the tracker user so
 * sharing/CRUD apply.
 */
@IsTest
private class CertificationServiceTest {
  private static final String BADGE_URL = 'https://drm.my.salesforce.com/servlet/servlet.ImageServer?id=015Rf00000MAGlB&oid=00DF0000000gZsu&lastMod=17467806380000';
  @TestSetup
  static void setup() {
    CertificationTestDataFactory.createTrackerUser();
  }

  @IsTest
  static void createReadUpdateDelete() {
    System.runAs(CertificationTestDataFactory.getTrackerUser()) {
      CertificationData saved = CertificationTestDataFactory.save(
        CertificationTestDataFactory.buildPaid(
          '  Platform Developer I  ',
          200,
          17150.5
        )
      );
      Assert.isNotNull(saved.id, 'Saved certification should have an Id');
      Assert.areEqual('Platform Developer I', saved.name, 'Name is trimmed');
      Assert.areEqual('Salesforce', saved.platform);
      Assert.areEqual('Development', saved.areaOfExpertise);
      Assert.areEqual('Developer', saved.role);
      Assert.areEqual('Professional', saved.level);
      Assert.areEqual(CertificationTestDataFactory.EARNED, saved.earnedOn);
      Assert.areEqual('Paid', saved.costType);
      Assert.areEqual(200, saved.costUsd);
      Assert.areEqual(17150.5, saved.costInr);
      Assert.isFalse(saved.reimbursed, 'Not reimbursed unless ticked');

      saved.level = 'Advanced';
      CertificationData updated = CertificationService.saveCertification(saved);
      Assert.areEqual(saved.id, updated.id, 'Update keeps the same record');
      Assert.areEqual('Advanced', updated.level);

      CertificationData newer = CertificationTestDataFactory.buildFree(
        'AI Associate'
      );
      newer.earnedOn = Date.today();
      CertificationTestDataFactory.save(newer);
      List<CertificationData> certs = CertificationService.getCertifications();
      Assert.areEqual(2, certs.size());
      Assert.areEqual('AI Associate', certs[0].name, 'Newest first');

      CertificationService.deleteCertification(saved.id);
      Assert.areEqual(1, CertificationService.getCertifications().size());
    }
  }

  @IsTest
  static void switchingToFreeClearsTheAmounts() {
    System.runAs(CertificationTestDataFactory.getTrackerUser()) {
      CertificationData cert = CertificationTestDataFactory.save(
        CertificationTestDataFactory.buildPaid('Admin', 200, 16800)
      );
      cert.reimbursed = true;
      cert.costType = 'Free';
      CertificationData free = CertificationService.saveCertification(cert);
      Assert.areEqual('Free', free.costType);
      Assert.isNull(free.costUsd, 'A free certification has no USD cost');
      Assert.isNull(free.costInr, 'A free certification has no INR cost');
      Assert.isFalse(free.reimbursed, 'A free certification is not reimbursed');
    }
  }

  @IsTest
  static void reimbursedKeepsTheAmountsButCostsNothing() {
    System.runAs(CertificationTestDataFactory.getTrackerUser()) {
      CertificationData paid = CertificationTestDataFactory.buildPaid(
        'Architect',
        400,
        34500
      );
      paid.reimbursed = true;
      CertificationData saved = CertificationTestDataFactory.save(paid);
      Assert.isTrue(saved.reimbursed);
      Assert.areEqual(400, saved.costUsd, 'Entered USD cost is kept');
      Assert.areEqual(34500, saved.costInr, 'Entered INR cost is kept');

      Certification__c rec = [
        SELECT Out_of_Pocket_USD__c, Out_of_Pocket_INR__c
        FROM Certification__c
        WHERE Id = :saved.id
      ];
      Assert.areEqual(0, rec.Out_of_Pocket_USD__c, 'Reimbursed costs $0');
      Assert.areEqual(
        0,
        rec.Out_of_Pocket_INR__c,
        'Reimbursed costs nothing in INR'
      );

      saved.reimbursed = false;
      CertificationService.saveCertification(saved);
      rec = [
        SELECT Out_of_Pocket_INR__c
        FROM Certification__c
        WHERE Id = :saved.id
      ];
      Assert.areEqual(
        34500,
        rec.Out_of_Pocket_INR__c,
        'Not reimbursed: full cost'
      );
    }
  }

  @IsTest
  static void badgeImageUrlIsOptionalAndTrimmed() {
    System.runAs(CertificationTestDataFactory.getTrackerUser()) {
      CertificationData noImage = CertificationTestDataFactory.save(
        CertificationTestDataFactory.buildFree('No Image')
      );
      Assert.isNull(noImage.badgeImageUrl, 'The image is optional');

      CertificationData withImage = CertificationTestDataFactory.buildFree(
        'Platform Administrator'
      );
      withImage.badgeImageUrl = '  ' + BADGE_URL + '  ';
      CertificationData saved = CertificationTestDataFactory.save(withImage);
      Assert.areEqual(BADGE_URL, saved.badgeImageUrl, 'Link is trimmed');

      saved.badgeImageUrl = ' ';
      Assert.isNull(
        CertificationService.saveCertification(saved).badgeImageUrl,
        'Clearing the link removes the image'
      );
    }
  }

  @IsTest
  static void rejectsBadBadgeImageUrls() {
    System.runAs(CertificationTestDataFactory.getTrackerUser()) {
      CertificationData cert = CertificationTestDataFactory.buildFree('Cert');
      cert.badgeImageUrl = 'http://example.com/badge.png';
      assertRejected(cert, 'The badge image link must start with https://');
      cert.badgeImageUrl = 'badge.png';
      assertRejected(cert, 'The badge image link must start with https://');
      cert.badgeImageUrl = 'https://example.com/my badge.png';
      assertRejected(cert, 'The badge image link cannot contain spaces.');
      cert.badgeImageUrl = 'https://example.com/' + 'x'.repeat(240);
      assertRejected(
        cert,
        'The badge image link is too long (255 characters at most).'
      );
    }
  }

  @IsTest
  static void freeCertificationCanRecordItsRegularPrice() {
    System.runAs(CertificationTestDataFactory.getTrackerUser()) {
      CertificationData noPrice = CertificationTestDataFactory.save(
        CertificationTestDataFactory.buildFree('Always Free')
      );
      Assert.isNull(noPrice.regularPriceUsd, 'The regular price is optional');

      CertificationData promo = CertificationTestDataFactory.buildFree(
        'Agentforce Specialist'
      );
      promo.regularPriceUsd = 200;
      CertificationData saved = CertificationTestDataFactory.save(promo);
      Assert.areEqual(200, saved.regularPriceUsd);
      Assert.isNull(saved.costUsd, 'Still free: no cost');

      saved.costType = 'Paid';
      saved.costUsd = 200;
      saved.costInr = 17150;
      CertificationData paid = CertificationService.saveCertification(saved);
      Assert.isNull(
        paid.regularPriceUsd,
        'A paid certification keeps its cost, not a regular price'
      );

      CertificationData bad = CertificationTestDataFactory.buildFree('Bad');
      bad.regularPriceUsd = 0;
      assertRejected(bad, 'Enter a regular price above 0, or leave it empty.');
    }
  }

  @IsTest
  static void rejectsInvalidInput() {
    System.runAs(CertificationTestDataFactory.getTrackerUser()) {
      assertRejected(null, 'No certification was provided.');
      assertRejected(
        CertificationTestDataFactory.buildFree(' '),
        'Enter the certification name.'
      );
      assertRejected(
        CertificationTestDataFactory.buildFree('x'.repeat(81)),
        'Keep the certification name to 80 characters or fewer.'
      );

      CertificationData bad = CertificationTestDataFactory.buildFree('Cert');
      bad.platform = 'Made Up Academy';
      assertRejected(bad, 'Choose a platform.');

      bad = CertificationTestDataFactory.buildFree('Cert');
      bad.areaOfExpertise = null;
      assertRejected(bad, 'Choose an area of expertise.');

      bad = CertificationTestDataFactory.buildFree('Cert');
      bad.role = '';
      assertRejected(bad, 'Choose a role.');

      bad = CertificationTestDataFactory.buildFree('Cert');
      bad.level = 'Grandmaster';
      assertRejected(bad, 'Choose a level.');

      bad = CertificationTestDataFactory.buildFree('Cert');
      bad.earnedOn = null;
      assertRejected(bad, 'Enter the date you earned it.');

      bad = CertificationTestDataFactory.buildFree('Cert');
      bad.earnedOn = Date.today().addDays(1);
      assertRejected(bad, 'The date you earned it cannot be in the future.');

      bad = CertificationTestDataFactory.buildFree('Cert');
      bad.costType = 'Discounted';
      assertRejected(bad, 'Choose whether it was free or paid.');

      assertRejected(
        CertificationTestDataFactory.buildPaid('Cert', 0, 100),
        'Enter the cost in US dollars (more than 0).'
      );
      assertRejected(
        CertificationTestDataFactory.buildPaid('Cert', 200, null),
        'Enter the amount you spent in rupees (more than 0).'
      );
      Assert.areEqual(0, CertificationService.getCertifications().size());
    }
  }

  @IsTest
  static void cannotSeeOrChangeAnotherUsersCertifications() {
    User other = CertificationTestDataFactory.createTrackerUser(
      'CertTrackerOther'
    );
    CertificationData theirs;
    System.runAs(other) {
      theirs = CertificationTestDataFactory.save(
        CertificationTestDataFactory.buildFree('Their Cert')
      );
    }
    System.runAs(CertificationTestDataFactory.getTrackerUser()) {
      Assert.areEqual(
        0,
        CertificationService.getCertifications().size(),
        'Private sharing keeps certifications to their owner'
      );
      theirs.name = 'Hijacked';
      assertRejected(
        theirs,
        'Certification not found or you do not have access to it.'
      );
      try {
        CertificationService.deleteCertification(theirs.id);
        Assert.fail('Deleting another user\'s certification should fail');
      } catch (CertificationService.CertificationException e) {
        Assert.areEqual(
          'Certification not found or you do not have access to it.',
          e.getMessage()
        );
      }
    }
  }

  @IsTest
  static void formOptionsComeFromThePicklists() {
    System.runAs(CertificationTestDataFactory.getTrackerUser()) {
      CertificationService.FormOptions options = CertificationService.getFormOptions();
      Assert.areEqual('Salesforce', options.platforms[0].value);
      Assert.areEqual('Administration', options.areas[0].value);
      Assert.areEqual('Administrator', options.roles[0].value);
      Assert.areEqual(
        'Foundational',
        options.levels[0].value,
        'Picklist order is kept'
      );
    }
  }

  @IsTest
  static void intermediateIsALevel() {
    System.runAs(CertificationTestDataFactory.getTrackerUser()) {
      CertificationData cert = CertificationTestDataFactory.buildFree(
        'Intermediate Cert'
      );
      cert.level = 'Intermediate';
      Assert.areEqual(
        'Intermediate',
        CertificationTestDataFactory.save(cert).level
      );
      List<String> levels = new List<String>();
      for (
        CertificationService.Option option : CertificationService.getFormOptions()
          .levels
      ) {
        levels.add(option.value);
      }
      Assert.areEqual(
        'Foundational,Associate,Intermediate,Professional,Advanced,Expert,Specialty',
        String.join(levels, ','),
        'Levels are offered from entry level up'
      );
    }
  }

  @IsTest
  static void toDoCertificationHasATargetDateAndNoSpend() {
    System.runAs(CertificationTestDataFactory.getTrackerUser()) {
      CertificationData todo = CertificationTestDataFactory.buildPaid(
        'Data Cloud Consultant',
        200,
        null
      );
      todo.planned = true;
      todo.earnedOn = Date.today(); // ignored: not earned yet
      todo.targetDate = Date.today().addMonths(2); // the future is fine
      todo.reimbursed = true; // ignored: nothing paid yet
      CertificationData saved = CertificationTestDataFactory.save(todo);

      Assert.isTrue(saved.planned);
      Assert.isNull(saved.earnedOn, 'A To-do certification has no earned date');
      Assert.areEqual(Date.today().addMonths(2), saved.targetDate);
      Assert.areEqual(200, saved.costUsd, 'Expected price is kept');
      Assert.isNull(saved.costInr, 'Rupees are optional on the To-do list');
      Assert.isFalse(saved.reimbursed);
      Certification__c rec = [
        SELECT Out_of_Pocket_USD__c
        FROM Certification__c
        WHERE Id = :saved.id
      ];
      Assert.areEqual(0, rec.Out_of_Pocket_USD__c, 'Not paid yet: $0 spent');

      // Listed after the earned ones.
      CertificationTestDataFactory.save(
        CertificationTestDataFactory.buildFree('Earned One')
      );
      List<CertificationData> all = CertificationService.getCertifications();
      Assert.areEqual('Earned One', all[0].name);
      Assert.areEqual('Data Cloud Consultant', all[1].name);
    }
  }

  @IsTest
  static void markingAToDoAsEarnedNeedsTheDateAndRupees() {
    System.runAs(CertificationTestDataFactory.getTrackerUser()) {
      CertificationData todo = CertificationTestDataFactory.buildPaid(
        'Integration Architect',
        400,
        null
      );
      todo.planned = true;
      todo.earnedOn = null;
      todo.targetDate = Date.today().addDays(10);
      CertificationData saved = CertificationTestDataFactory.save(todo);

      saved.planned = false;
      assertRejected(saved, 'Enter the date you earned it.');
      saved.earnedOn = Date.today();
      assertRejected(
        saved,
        'Enter the amount you spent in rupees (more than 0).'
      );
      saved.costInr = 34500;
      CertificationData earned = CertificationService.saveCertification(saved);
      Assert.isFalse(earned.planned);
      Assert.areEqual(Date.today(), earned.earnedOn);
      Assert.isNull(
        earned.targetDate,
        'The target date is cleared once earned'
      );
    }
  }

  @IsTest
  static void toDoRejectsANonPositiveRupeeEstimate() {
    System.runAs(CertificationTestDataFactory.getTrackerUser()) {
      CertificationData todo = CertificationTestDataFactory.buildPaid(
        'Cert',
        200,
        0
      );
      todo.planned = true;
      assertRejected(
        todo,
        'Enter the expected amount in rupees (more than 0), or leave it empty.'
      );
    }
  }

  @IsTest
  static void validationRulesGuardTheToDoFields() {
    System.runAs(CertificationTestDataFactory.getTrackerUser()) {
      Certification__c earnedWithTarget = CertificationTestDataFactory.buildFree(
          'Cert'
        )
        .toRecord();
      earnedWithTarget.Target_Date__c = Date.today();
      assertRuleFails(earnedWithTarget, 'Target Date is only for');

      Certification__c noDate = CertificationTestDataFactory.buildFree('Cert')
        .toRecord();
      noDate.Earned_On__c = null;
      assertRuleFails(noDate, 'Enter the date you earned it');

      Certification__c todoWithDate = CertificationTestDataFactory.buildFree(
          'Cert'
        )
        .toRecord();
      todoWithDate.Planned__c = true;
      assertRuleFails(todoWithDate, 'not earned yet');
    }
  }

  @IsTest
  static void examScoreSavesTheSectionsInOrderWithTheirAverage() {
    System.runAs(CertificationTestDataFactory.getTrackerUser()) {
      CertificationData cert = CertificationTestDataFactory.buildPaid(
        'Platform Developer I',
        200,
        17150
      );
      cert.sections = sections(
        new List<String>{
          'Developer Fundamentals',
          'Process Automation and Logic',
          'User Interface',
          'Testing, Debugging, and Deployment'
        },
        new List<Decimal>{ 75, 88, 87, 92 }
      );
      cert.timeTakenSeconds = 1385;
      cert.examDurationMinutes = 105;
      CertificationData saved = CertificationTestDataFactory.save(cert);

      Assert.areEqual(4, saved.sections.size());
      Assert.areEqual('Developer Fundamentals', saved.sections[0].name);
      Assert.areEqual(75, saved.sections[0].score);
      Assert.areEqual(
        'Testing, Debugging, and Deployment',
        saved.sections[3].name,
        'Kept in exam order'
      );
      Assert.areEqual(85.5, saved.overallScore, 'Average of the sections');
      Assert.areEqual(1385, saved.timeTakenSeconds);
      Assert.areEqual(105, saved.examDurationMinutes);
      Certification__c rec = [
        SELECT Time_Taken__c
        FROM Certification__c
        WHERE Id = :saved.id
      ];
      Assert.areEqual('23 min 5 s', rec.Time_Taken__c);

      // Sent again: replaced, not added to.
      saved.sections = sections(
        new List<String>{ 'User Interface', 'Performance' },
        new List<Decimal>{ 90, 80.6 }
      );
      CertificationData replaced = CertificationService.saveCertification(
        saved
      );
      Assert.areEqual(2, replaced.sections.size());
      Assert.areEqual(81, replaced.sections[1].score, 'Rounded to a whole %');
      Assert.areEqual(85.5, replaced.overallScore);

      // Not sent: left alone.
      replaced.sections = null;
      replaced.level = 'Advanced';
      Assert.areEqual(
        2,
        CertificationService.saveCertification(replaced).sections.size()
      );

      // Empty: removed.
      replaced.sections = new List<CertificationData.SectionScore>();
      CertificationData cleared = CertificationService.saveCertification(
        replaced
      );
      Assert.isTrue(cleared.sections.isEmpty());
      Assert.isNull(cleared.overallScore, 'No sections, no overall score');
    }
  }

  @IsTest
  static void examScoreRejectsBadSectionsAndTimes() {
    System.runAs(CertificationTestDataFactory.getTrackerUser()) {
      CertificationData cert = CertificationTestDataFactory.buildFree('Admin');
      cert.sections = sections(
        new List<String>{ ' ' },
        new List<Decimal>{ 90 }
      );
      assertRejected(cert, 'Give every section a name.');

      cert.sections = sections(
        new List<String>{ 'User Interface', 'user interface ' },
        new List<Decimal>{ 90, 80 }
      );
      assertRejected(cert, 'The section "user interface" is listed twice.');

      cert.sections = sections(
        new List<String>{ 'Performance' },
        new List<Decimal>{ 101 }
      );
      assertRejected(cert, 'Enter a score from 0 to 100 for "Performance".');

      cert.sections = sections(
        new List<String>{ 'Performance' },
        new List<Decimal>{ null }
      );
      assertRejected(cert, 'Enter a score from 0 to 100 for "Performance".');

      cert.sections = sections(
        new List<String>{ 'x'.repeat(81) },
        new List<Decimal>{ 50 }
      );
      assertRejected(cert, 'Keep section names to 80 characters or fewer.');

      List<String> names = new List<String>();
      List<Decimal> scores = new List<Decimal>();
      for (Integer i = 0; i <= CertificationService.MAX_SECTIONS; i++) {
        names.add('Section ' + i);
        scores.add(50);
      }
      cert.sections = sections(names, scores);
      assertRejected(cert, 'Keep the exam score to 20 sections or fewer.');

      cert.sections = null;
      cert.examDurationMinutes = 0;
      assertRejected(cert, 'Enter the exam length in minutes (1 to 600).');
      cert.examDurationMinutes = 105;
      cert.timeTakenSeconds = 0;
      assertRejected(
        cert,
        'Enter the time you took (more than 0), or leave it empty.'
      );
      cert.timeTakenSeconds = 105 * 60 + 1;
      assertRejected(
        cert,
        'The time you took cannot be longer than the exam length.'
      );
      Assert.isTrue(CertificationService.getCertifications().isEmpty());
    }
  }

  @IsTest
  static void toDoCertificationKeepsNoExamScore() {
    System.runAs(CertificationTestDataFactory.getTrackerUser()) {
      CertificationData cert = CertificationTestDataFactory.buildFree('Admin');
      cert.sections = sections(
        new List<String>{ 'Configuration and Setup' },
        new List<Decimal>{ 91 }
      );
      cert.timeTakenSeconds = 600;
      cert.examDurationMinutes = 105;
      CertificationData saved = CertificationTestDataFactory.save(cert);
      Assert.areEqual(1, saved.sections.size());

      // Moved back to the To-do list: not taken, so no score or times.
      saved.planned = true;
      saved.earnedOn = null;
      CertificationData todo = CertificationService.saveCertification(saved);
      Assert.isTrue(todo.sections.isEmpty());
      Assert.isNull(todo.overallScore);
      Assert.isNull(todo.timeTakenSeconds);
      Assert.isNull(todo.examDurationMinutes);
      Assert.areEqual(
        0,
        [SELECT COUNT() FROM Exam_Section_Score__c],
        'Section records are deleted'
      );
    }
  }

  @IsTest
  static void validationRulesGuardTheExamScore() {
    System.runAs(CertificationTestDataFactory.getTrackerUser()) {
      CertificationData saved = CertificationTestDataFactory.save(
        CertificationTestDataFactory.buildFree('Admin')
      );
      try {
        insert as user new Exam_Section_Score__c(
          Certification__c = saved.id,
          Name = 'Performance',
          Score__c = 120
        );
        Assert.fail('A score above 100% should be blocked');
      } catch (DmlException e) {
        Assert.isTrue(
          e.getDmlMessage(0).contains('from 0% to 100%'),
          'Unexpected message: ' + e.getDmlMessage(0)
        );
      }

      Certification__c tooLong = CertificationTestDataFactory.buildFree('Cert')
        .toRecord();
      tooLong.Exam_Duration_Minutes__c = 105;
      tooLong.Time_Taken_Seconds__c = 105 * 60 + 1;
      assertRuleFails(tooLong, 'within the exam length');

      Certification__c fine = CertificationTestDataFactory.buildFree('Cert')
        .toRecord();
      insert as user fine; // no times at all is fine
      Assert.isNotNull(fine.Id);
    }
  }

  private static List<CertificationData.SectionScore> sections(
    List<String> names,
    List<Decimal> scores
  ) {
    List<CertificationData.SectionScore> result = new List<CertificationData.SectionScore>();
    for (Integer i = 0; i < names.size(); i++) {
      result.add(new CertificationData.SectionScore(names[i], scores[i]));
    }
    return result;
  }

  private static void assertRuleFails(Certification__c rec, String fragment) {
    try {
      insert as user rec;
      Assert.fail('Expected a validation rule to block: ' + fragment);
    } catch (DmlException e) {
      Assert.isTrue(
        e.getDmlMessage(0).contains(fragment),
        'Unexpected message: ' + e.getDmlMessage(0)
      );
    }
  }

  private static void assertRejected(CertificationData data, String message) {
    try {
      CertificationService.saveCertification(data);
      Assert.fail('Expected: ' + message);
    } catch (CertificationService.CertificationException e) {
      Assert.areEqual(message, e.getMessage());
    }
  }
}
