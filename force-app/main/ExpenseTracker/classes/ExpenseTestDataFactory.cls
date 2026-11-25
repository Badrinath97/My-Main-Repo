/**
 * Test data builders shared by all Expense Tracker test classes.
 * Uses the shipped picklist values / Expense_Option_Config__mdt records:
 *   types    Expense (Outflow), Income (Inflow), Investment (Outflow, savings), Transfer
 *   methods  Cash, UPI, Credit Card (credit, requires a Credit Card account)
 */
@IsTest
public class ExpenseTestDataFactory {
  public static final String TEST_USER_LAST_NAME = 'ExpenseTrackerTestUser';

  /** A Standard User with the Expense_Tracker_User permission set. */
  public static User createTrackerUser() {
    return createTrackerUser(TEST_USER_LAST_NAME);
  }

  public static User createTrackerUser(String lastName) {
    Profile standardProfile = [
      SELECT Id
      FROM Profile
      WHERE Name = 'Standard User'
      LIMIT 1
    ];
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

  public static User getTrackerUser() {
    return [SELECT Id FROM User WHERE LastName = :TEST_USER_LAST_NAME LIMIT 1];
  }

  public static ExpenseAccountData buildAccount(String name, String type) {
    ExpenseAccountData data = new ExpenseAccountData();
    data.name = name;
    data.accountType = type;
    return data;
  }

  /** Saves an account through the service (as the running user). */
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

  /** Inserts records directly (fast setup for read tests). */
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
