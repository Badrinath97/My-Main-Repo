/**
 * Service layer for the Certification Tracker: reads, validates and saves
 * certifications. No SOQL (see CertificationSelector) and nothing UI-specific.
 */
public with sharing class CertificationService {
  @TestVisible
  private static CertificationSelector selector = new CertificationSelector();

  /** Business-rule failures; the message is shown to the user as is. */
  public class CertificationException extends Exception {
  }

  /** The most topics an exam score can have. */
  @TestVisible
  private static final Integer MAX_SECTIONS = 20;
  /** The longest exam length accepted, in minutes. */
  @TestVisible
  private static final Integer MAX_EXAM_MINUTES = 600;

  /** The running user's certifications, most recently earned first, then the To-do list. */
  public static List<CertificationData> getCertifications() {
    List<CertificationData> result = new List<CertificationData>();
    for (Certification__c rec : selector.selectMine()) {
      result.add(new CertificationData(rec));
    }
    return result;
  }

  /**
   * The choices offered in the form, read from the picklist fields so a
   * value added in Setup appears without a code change.
   */
  public static FormOptions getFormOptions() {
    FormOptions options = new FormOptions();
    options.platforms = activeValues(Certification__c.Platform__c);
    options.areas = activeValues(Certification__c.Area_of_Expertise__c);
    options.roles = activeValues(Certification__c.Role__c);
    options.levels = activeValues(Certification__c.Level__c);
    return options;
  }

  /**
   * Creates or updates a certification. Checked here (as well as by the
   * required fields and validation rules) so the user gets one clear
   * message instead of a generic DML error.
   */
  public static CertificationData saveCertification(CertificationData cert) {
    if (cert == null) {
      throw new CertificationException('No certification was provided.');
    }
    if (String.isBlank(cert.name)) {
      throw new CertificationException('Enter the certification name.');
    }
    if (cert.name.trim().length() > 80) {
      throw new CertificationException(
        'Keep the certification name to 80 characters or fewer.'
      );
    }
    FormOptions options = getFormOptions();
    requireChoice(cert.platform, options.platforms, 'Choose a platform.');
    requireChoice(
      cert.areaOfExpertise,
      options.areas,
      'Choose an area of expertise.'
    );
    requireChoice(cert.role, options.roles, 'Choose a role.');
    requireChoice(cert.level, options.levels, 'Choose a level.');
    requireImageUrl(cert.badgeImageUrl);
    // A To-do certification has no earned date (its target date is
    // optional and may be any date); an earned one needs a past date.
    if (!cert.isPlanned()) {
      if (cert.earnedOn == null) {
        throw new CertificationException('Enter the date you earned it.');
      }
      // Date.today() is in the user's time zone, like the validation rule.
      if (cert.earnedOn > Date.today()) {
        throw new CertificationException(
          'The date you earned it cannot be in the future.'
        );
      }
    }
    if (cert.costType != CertificationData.FREE && !cert.isPaid()) {
      throw new CertificationException('Choose whether it was free or paid.');
    }
    if (
      !cert.isPaid() &&
      cert.regularPriceUsd != null &&
      cert.regularPriceUsd <= 0
    ) {
      throw new CertificationException(
        'Enter a regular price above 0, or leave it empty.'
      );
    }
    if (cert.isPaid()) {
      if (cert.costUsd == null || cert.costUsd <= 0) {
        throw new CertificationException(
          'Enter the cost in US dollars (more than 0).'
        );
      }
      // On the To-do list nothing is spent yet: rupees are an optional estimate.
      Boolean rupeesNeeded = !cert.isPlanned() || cert.costInr != null;
      if (rupeesNeeded && (cert.costInr == null || cert.costInr <= 0)) {
        throw new CertificationException(
          cert.isPlanned()
            ? 'Enter the expected amount in rupees (more than 0), or leave it empty.'
            : 'Enter the amount you spent in rupees (more than 0).'
        );
      }
    }
    requireExamScore(cert);
    // Ownership check; also gives the sections to replace.
    Certification__c existing = cert.id == null
      ? null
      : requireCertification(cert.id);
    Certification__c rec = cert.toRecord();
    Savepoint beforeSave = Database.setSavepoint();
    try {
      upsert as user rec;
      replaceSections(cert, existing, rec.Id);
    } catch (Exception e) {
      Database.rollback(beforeSave);
      throw e;
    }
    return new CertificationData(requireCertification(rec.Id));
  }

  /**
   * Swaps the stored section scores for the ones sent. Null sections leave
   * them alone; a To-do certification keeps none.
   */
  private static void replaceSections(
    CertificationData cert,
    Certification__c existing,
    Id certificationId
  ) {
    if (cert.sections == null && !cert.isPlanned()) {
      return;
    }
    if (existing != null && !existing.Exam_Section_Scores__r.isEmpty()) {
      delete as user existing.Exam_Section_Scores__r;
    }
    List<Exam_Section_Score__c> sections = cert.toSectionRecords(
      certificationId
    );
    if (!sections.isEmpty()) {
      insert as user sections;
    }
  }

  /**
   * Exam topics: each needs a name (once only) and a score from 0 to 100.
   * The exam time, when given, is above 0 and within the exam length.
   * A To-do certification's scores and times are ignored: it is not taken.
   */
  private static void requireExamScore(CertificationData cert) {
    if (cert.isPlanned()) {
      return;
    }
    if (cert.sections != null) {
      if (cert.sections.size() > MAX_SECTIONS) {
        throw new CertificationException(
          'Keep the exam score to ' + MAX_SECTIONS + ' sections or fewer.'
        );
      }
      Set<String> seen = new Set<String>();
      for (CertificationData.SectionScore section : cert.sections) {
        if (section == null || String.isBlank(section.name)) {
          throw new CertificationException('Give every section a name.');
        }
        String name = section.name.trim();
        if (name.length() > 80) {
          throw new CertificationException(
            'Keep section names to 80 characters or fewer.'
          );
        }
        if (!seen.add(name.toLowerCase())) {
          throw new CertificationException(
            'The section "' + name + '" is listed twice.'
          );
        }
        if (section.score == null || section.score < 0 || section.score > 100) {
          throw new CertificationException(
            'Enter a score from 0 to 100 for "' + name + '".'
          );
        }
      }
    }
    Integer minutes = cert.examDurationMinutes;
    if (minutes != null && (minutes <= 0 || minutes > MAX_EXAM_MINUTES)) {
      throw new CertificationException(
        'Enter the exam length in minutes (1 to ' + MAX_EXAM_MINUTES + ').'
      );
    }
    Integer seconds = cert.timeTakenSeconds;
    if (seconds != null && seconds <= 0) {
      throw new CertificationException(
        'Enter the time you took (more than 0), or leave it empty.'
      );
    }
    if (seconds != null && minutes != null && seconds > minutes * 60) {
      throw new CertificationException(
        'The time you took cannot be longer than the exam length.'
      );
    }
  }

  /** Deletes one of the running user's certifications. */
  public static void deleteCertification(Id recordId) {
    delete as user requireCertification(recordId);
  }

  /** The running user's record, or an exception; another user's Id reads as "not found". */
  @TestVisible
  private static Certification__c requireCertification(Id recordId) {
    Certification__c rec = selector.selectById(recordId);
    if (rec == null) {
      throw new CertificationException(
        'Certification not found or you do not have access to it.'
      );
    }
    return rec;
  }

  /**
   * The badge image link is optional. When given it must be https (Lightning
   * blocks http images on an https page) and fit the 255-character Url field.
   */
  private static void requireImageUrl(String url) {
    if (String.isBlank(url)) {
      return;
    }
    String trimmed = url.trim();
    if (
      !trimmed.toLowerCase().startsWith('https://') || trimmed.length() <= 8
    ) {
      throw new CertificationException(
        'The badge image link must start with https://'
      );
    }
    if (trimmed.containsWhitespace()) {
      throw new CertificationException(
        'The badge image link cannot contain spaces.'
      );
    }
    if (trimmed.length() > 255) {
      throw new CertificationException(
        'The badge image link is too long (255 characters at most).'
      );
    }
  }

  private static void requireChoice(
    String value,
    List<Option> allowed,
    String message
  ) {
    if (String.isNotBlank(value)) {
      for (Option option : allowed) {
        if (option.value == value) {
          return;
        }
      }
    }
    throw new CertificationException(message);
  }

  private static List<Option> activeValues(Schema.SObjectField field) {
    List<Option> result = new List<Option>();
    for (Schema.PicklistEntry entry : field.getDescribe().getPicklistValues()) {
      if (entry.isActive()) {
        result.add(new Option(entry.getLabel(), entry.getValue()));
      }
    }
    return result;
  }

  /** Every list of choices the form needs, in one cacheable call. */
  public class FormOptions {
    @AuraEnabled
    public List<Option> platforms;
    @AuraEnabled
    public List<Option> areas;
    @AuraEnabled
    public List<Option> roles;
    @AuraEnabled
    public List<Option> levels;
  }

  /** A label/value pair, shaped for lightning-combobox and lightning-radio-group. */
  public class Option {
    @AuraEnabled
    public String label;
    @AuraEnabled
    public String value;

    public Option(String label, String value) {
      this.label = label;
      this.value = value;
    }
  }
}
