/**
 * Test data builders shared by all Expense Tracker test classes.
 * Uses the shipped picklist values / Expense_Option_Config__mdt records:
 *   types    Expense (Outflow), Income (Inflow), Investment (Outflow, savings), Transfer
 *   methods  Cash, UPI, Credit Card (credit, requires a Credit Card account)
 *
 * Why the shipped config and not stubs: custom metadata cannot be inserted
 * in tests, and the shipped records are part of the feature. Testing
 * against them proves the behaviour users actually get (e.g. that Home
 * really has a Home-Salary tile). If a shipped value is changed, the tests
 * that depend on it fail loudly instead of silently testing something else.
 */
@IsTest
public class ExpenseTestDataFactory {
  /** Lets @TestSetup create the user once and test methods find it again. */
  public static final String TEST_USER_LAST_NAME = 'ExpenseTrackerTestUser';

  /**
   * A Standard User with the Expense_Tracker_User permission set.
   * Tests run as this user (System.runAs) rather than as the admin running
   * them: the admin bypasses nothing in USER_MODE but has Modify All, so
   * only a normal user proves that CRUD/FLS come from the permission set and
   * that private sharing keeps each user to their own records.
   */
  public static User createTrackerUser() {
    return createTrackerUser(TEST_USER_LAST_NAME);
  }

  /** Overload for tests needing a second user (e.g. "cannot see others' data"). */
  public static User createTrackerUser(String lastName) {
    Profile standardProfile = [
      SELECT Id
      FROM Profile
      WHERE Name = 'Standard User'
      LIMIT 1
    ];
    // Usernames are unique across all orgs, so a random suffix avoids
    // DUPLICATE_USERNAME failures when tests run in parallel or repeatedly.
    String unique = String.valueOf(Math.abs(Crypto.getRandomLong()));
    User u = new User(
      LastName = lastName,
      Alias = 'xtrack',
      Email = 'expensetracker' + unique + '@example.com',
      Username = 'expensetracker' + unique + '@example.com.test',
      ProfileId = standardProfile.Id,
      TimeZoneSidKey = 'Asia/Kolkata',
      LocaleSidKey = 'en_IN',
      EmailEncodingKey = 'UTF-8',
      LanguageLocaleKey = 'en_US'
    );
    insert u;

    PermissionSet ps = [
      SELECT Id
      FROM PermissionSet
      WHERE Name = 'Expense_Tracker_User'
      LIMIT 1
    ];
    insert new PermissionSetAssignment(
      AssigneeId = u.Id,
      PermissionSetId = ps.Id
    );
    return u;
  }

  /** The user created in @TestSetup (static state does not survive into test methods). */
  public static User getTrackerUser() {
    return [SELECT Id FROM User WHERE LastName = :TEST_USER_LAST_NAME LIMIT 1];
  }

  /** An unsaved account DTO, for tests that call the service themselves. */
  public static ExpenseAccountData buildAccount(String name, String type) {
    ExpenseAccountData data = new ExpenseAccountData();
    data.name = name;
    data.accountType = type;
    return data;
  }

  /**
   * Saves an account through the service (as the running user), so the
   * account goes through the same validation as one created in the UI.
   */
  public static ExpenseAccountData createAccount(
    String name,
    String type,
    Decimal openingBalance,
    Decimal creditLimit
  ) {
    ExpenseAccountData data = buildAccount(name, type);
    data.openingBalance = openingBalance;
    data.creditLimit = creditLimit;
    return ExpenseAccountService.saveAccount(data);
  }

  /** An unsaved transaction DTO with the required fields; callers add the rest. */
  public static ExpenseTransactionData buildTransaction(
    String description,
    Date transactionDate,
    Decimal amount,
    String transactionType
  ) {
    ExpenseTransactionData data = new ExpenseTransactionData();
    data.description = description;
    data.transactionDate = transactionDate;
    data.amount = amount;
    data.transactionType = transactionType;
    return data;
  }

  /**
   * Inserts records directly (fast setup for read tests). Bypasses the
   * service on purpose: read tests should not fail because of save rules,
   * and this can also create data the service would reject.
   */
  public static Expense_Transaction__c insertTransaction(
    String description,
    Date transactionDate,
    Decimal amount,
    String transactionType,
    String category,
    String paymentMethod,
    Id accountId
  ) {
    Expense_Transaction__c rec = new Expense_Transaction__c(
      Name = description,
      Transaction_Date__c = transactionDate,
      Amount__c = amount,
      Transaction_Type__c = transactionType,
      Category__c = category,
      Payment_Method__c = paymentMethod,
      Account__c = accountId
    );
    insert rec;
    return rec;
  }

  /** A filter for the calendar month containing the given date. */
  public static ExpenseFilterData monthFilter(Date anyDay) {
    ExpenseFilterData filter = new ExpenseFilterData();
    filter.year = anyDay.year();
    filter.month = anyDay.month();
    return filter;
  }
}
