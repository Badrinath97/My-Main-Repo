# Expense Tracker

A reusable Lightning Web Component for tracking personal finances month by month and day by day: expenses, income, credit card spending and utilisation, and money set aside into savings and investments.

The design follows a monthly expense sheet. Each date groups its entries, the day shows its totals, and a side panel shows the month's income, spending, credit cards and savings. Here that panel becomes summary tiles, an Insights view, a Cards & Accounts view and a Year view.

## Folder layout

All the feature's metadata is in one self-contained folder. It has no dependency on the Media Tracker:

```
force-app/main/ExpenseTracker/
├─ DataAccess/
│  └─ classes/       Data classes (ExpenseTransactionData, ExpenseAccountData, ExpenseOptionData,
│                    ExpenseConfigData, ExpenseFilterData, ExpenseDayData, ExpenseMonthData,
│                    ExpenseSummaryData, ExpenseYearData)
│                    and selectors (ExpenseTransactionSelector, ExpenseAccountSelector,
│                    ExpenseOptionConfigSelector)
├─ classes/          ExpenseTransactionService, ExpenseAccountService, ExpenseSummaryService,
│                    ExpenseConfigService, ExpenseTrackerController, tests, ExpenseTestDataFactory
├─ lwc/              expenseTracker, expenseMonthSummary, expenseFilterBar, expenseLedger,
│                    expenseBreakdown, expenseCreditSplit, expenseAccountList, expenseYearView,
│                    expenseTransactionForm, expenseAccountForm,
│                    expenseTrackerUtils (shared JS), expenseTrackerStyles (shared CSS)
├─ objects/          Expense_Transaction__c, Expense_Account__c, Expense_Option_Config__mdt
├─ customMetadata/   Expense_Option_Config records (types, categories, payment methods, account types)
├─ permissionsets/   Expense_Tracker_User
├─ applications/     Expense_Tracker Lightning app
├─ flexipages/       Expense_Tracker app page hosting the expenseTracker component
├─ layouts/          Transaction and Financial Account layouts
└─ tabs/             Expense_Tracker (app page), Expense_Transaction__c, Expense_Account__c
```

## Architecture

```
LWC (UI)                              Apex
──────────────────────────────────    ─────────────────────────────────────────────────
expenseTracker  (container)     ───►  ExpenseTrackerController   thin @AuraEnabled facade
 ├─ expenseMonthSummary                     │
 ├─ expenseFilterBar                        ▼
 ├─ expenseLedger        (Daily)      ExpenseTransactionService  validation, month view
 ├─ expenseBreakdown ×n  (Insights)   ExpenseAccountService      balances, utilisation
 ├─ expenseAccountList   (Accounts)   ExpenseSummaryService      totals, breakdowns, year
 ├─ expenseYearView      (Year)       ExpenseConfigService       picklists + custom metadata
 ├─ expenseTransactionForm (modal)          │
 └─ expenseAccountForm     (modal)          ▼
expenseTrackerUtils / Styles          ExpenseTransactionSelector  all SOQL (USER_MODE,
                                      ExpenseAccountSelector      owner-scoped, bind variables)
                                      ExpenseOptionConfigSelector
                                            │
                                      Data classes (DTOs) - the only shapes the UI sees
```

- **Controller**: has no logic. It calls a service and turns exceptions into `AuraHandledException`s with readable messages.
- **Services**: hold all business rules and no SOQL, so flows, batch jobs or REST endpoints can reuse them.
- **Selectors**: hold every query. Each runs in `USER_MODE`, is limited to the running user's records, and binds user input as variables.
- **Data classes**: decouple the LWC from field API names.

## Data model

| Object                                   | Purpose                                                                   | Key fields                                                                                                                                                                                 |
| ---------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Expense_Transaction__c` (Transaction)   | One money movement                                                        | `Name` (description), `Transaction_Date__c`, `Amount__c` (always positive), `Transaction_Type__c`, `Category__c`, `Payment_Method__c`, `Account__c`, `To_Account__c`, `Tag__c`, `Notes__c` |
| `Expense_Account__c` (Financial Account) | Bank account, credit card, cash, wallet, savings fund, investment account | `Account_Type__c`, `Institution__c`, `Opening_Balance__c`, `Credit_Limit__c`, `Statement_Day__c`, `Payment_Due_Day__c`, `Is_Active__c`                                                     |
| `Expense_Option_Config__mdt`             | Behaviour of each picklist value                                          | see below                                                                                                                                                                                  |

Both objects are private: users see only their own records.

### How transactions count

Each transaction type has a **cash flow** and a **savings** flag in configuration. Together they decide its _kind_:

| Kind     | Rule                                                                     | Shipped type |
| -------- | ------------------------------------------------------------------------ | ------------ |
| income   | Cash flow = Inflow                                                       | Income       |
| spent    | Cash flow = Outflow, not savings                                         | Expense      |
| saved    | Savings flag set (not Inflow)                                            | Investment   |
| transfer | Cash flow = Transfer (between your own accounts, not income or spending) | Transfer     |

The month summary shows **Income**, **Spent**, **Saved & invested**, **On credit cards** (spending paid with a credit payment method or from a credit account) and **Left over** (income − all spending − saved − category tiles).

The **Spent** tile shows only spending paid by regular methods (cash, UPI, debit card and so on). Credit card spending appears on **On credit cards** instead, and clicking Spent lists only the non-card entries. Card spending still counts everywhere else: Left over, budgets, the Insights breakdowns, the Year view and the day totals in the list.

**Category tiles:** a category whose config record has a **Summary Tile** name (shipped: _Home_ → **Home-Salary**) gets its own tile. Its entries count as neither Spent nor Saved, so they are left out of Spent, spending by category and spending by tag, and the Spent filter. They still come off Left over, because the money did leave, and they still count towards credit card and payment-method totals. Categories with the same tile name share one tile. The Year view adds a column for them when a year has any.

### Account balances

Balances use every transaction ever recorded. Monthly in/out figures use only the selected month.

- **Regular account:** balance = opening + money in − money out.
- **Credit account:** outstanding = opening (amount owed when added) + money out − money in. Utilisation = outstanding ÷ limit.
- **Money in** = Inflow types on `Account__c`, plus anything where the account is the `To_Account__c` (e.g. a card bill payment or an SIP into a broker account).

To pay a credit card bill, record a **Transfer** from the bank account to the card.

An account with transactions cannot be deleted. Mark it inactive instead: its history stays, and it is no longer offered for new entries.

## Setup

```bash
sf project deploy start --source-dir force-app/main/ExpenseTracker --target-org <alias>
sf org assign permset --name Expense_Tracker_User --target-org <alias>
```

Open the **Expense Tracker** app from the App Launcher, or drag **Expense Tracker** onto any App, Home or Record page in Lightning App Builder.

Then:

1. **Cards & Accounts → Add account** for each card, bank account, cash wallet and savings/investment account. Enter the credit limit and due day for cards.
2. **Add** (or **+** on a date) to record entries. **Save & add another** keeps the date, type, payment method and account, so a whole day can be entered quickly.

### Using the tracker

- **Daily:** dates with their entries and day totals. Click a description to edit it, or use the row menu to duplicate or delete. Clicking a chip (category, payment method, account, tag) filters by it.
- **Summary tiles:** click Income, Spent, Saved or Credit to show only those entries. Click again or click **Left over** to show everything. Tiles always show the whole month, whatever the filters.
- **Credit card split:** while **On credit cards** is active, a panel lists each card with what was spent on it this month (and its share) and what is still **to repay** (outstanding), plus the due date and limit used. Click a card to see only its entries; click it again for all cards. Credit entries with no card picked appear as "Card not specified".
- **Insights:** spending by category (with budgets), by payment method, by account, savings and investments, income, and by tag. Clicking a row opens the Daily view filtered by it.
- **Cards & Accounts:** credit cards (outstanding, utilisation bar, available credit, next due date), savings and investments, and bank and cash.
- **Year:** income, spending and savings for each month. Click a month to open it.
- **Tags:** free text, e.g. a family member or a trip. Recent tags are offered in the form, and the Insights view totals spending per tag.

### Component properties

| Property                             | Default            | Notes                                                         |
| ------------------------------------ | ------------------ | ------------------------------------------------------------- |
| Title                                | My Expense Tracker |                                                               |
| Default view                         | daily              | `daily`, `insights`, `accounts`, `year`                       |
| Views to show                        | _(all)_            | Comma-separated subset, e.g. `daily,insights`                 |
| Limit to transaction types           | _(all)_            | e.g. `Investment` for an "Investments" page                   |
| Limit to payment methods             | _(all)_            | e.g. `Credit Card` for a "Credit cards" page                  |
| Currency code                        | _(user currency)_  | e.g. `INR`                                                    |
| Tags with their own tile             | _(none)_           | e.g. `Bujji`: a tile with the month's spending for that tag   |
| Order of dates                       | newest             | `newest` or `oldest` (sheet order)                            |
| Most transactions per month          | 2000               | Max 5000. Beyond it the list and totals say they are partial. |
| Hide summary tiles / Hide Add button | false              |                                                               |

Instance limits apply to the list, the summary and the year view. A page limited to `Credit Card` therefore shows credit card spending only.

## Configuration (no code)

Every option is a picklist value. A matching `Expense_Option_Config__mdt` record (Setup → Custom Metadata Types → Expense Option Config → Manage Records) adds behaviour on top. A value without a record still works, using defaults: a generic icon, Outflow, and allowed everywhere.

| Field                                | Used by                        | Meaning                                                                 |
| ------------------------------------ | ------------------------------ | ----------------------------------------------------------------------- |
| Option Set                           | all                            | `Transaction Type`, `Category`, `Payment Method` or `Account Type`      |
| Value                                | all                            | Must equal the picklist API value                                       |
| Icon Name, Color, Sort Order, Active | all                            | Display. Untick Active to hide a value.                                 |
| Cash Flow                            | Transaction Type               | Inflow, Outflow or Transfer                                             |
| Savings / Investment                 | Transaction Type, Account Type | Counted as saved, not spent. Account shown under Savings & investments. |
| Uses To Account                      | Transaction Type               | Shows the "To account" field (required for Transfer)                    |
| Applies To                           | Category                       | Transaction types the category is offered for, e.g. `Expense`           |
| Applies To                           | Payment Method                 | Account types it can be paid from, e.g. `Credit Card`                   |
| Requires Account                     | Payment Method                 | An account must be picked (which card was used)                         |
| Credit                               | Payment Method, Account Type   | Tracked as credit: outstanding and utilisation                          |
| Monthly Budget                       | Category                       | Shown against actual spending on the Insights view and Spent tile       |
| Summary Tile                         | Category                       | Own tile with this name, kept out of Spent/Saved (e.g. `Home-Salary`)   |

### Common changes

- **New category** (e.g. _Pets_): add it to the `Expense_Transaction__c.Category__c` picklist. Optionally add a config record with `Applies To = Expense`, an icon and a colour.
- **New payment method** (e.g. _Pay Later_): add it to `Payment_Method__c`. In its config record set `Credit = true`, `Requires Account = true`, `Applies To = Credit Card`.
- **New account type** (e.g. _Loan_): add it to `Expense_Account__c.Account_Type__c`. Set `Credit = true` in its config to track it as an amount owed.
- **New transaction type** (e.g. _Refund_): add it to `Transaction_Type__c`. Its config record needs `Cash Flow = Inflow`. Add the type to the `Applies To` of the categories it should use.
- **Budgets:** set `Monthly Budget` on category config records.
- **New Insights panel:** add an entry to `INSIGHT_PANELS` in `expenseTrackerUtils.js`. It names an `ExpenseSummaryData` breakdown and the filter to apply when a row is clicked.

## Tests

- Apex: `ExpenseTransactionServiceTest`, `ExpenseAccountServiceTest`, `ExpenseSummaryServiceTest`, `ExpenseConfigServiceTest`, `ExpenseTrackerControllerTest` (shared data comes from `ExpenseTestDataFactory`). They run as a Standard User with the permission set, so CRUD, FLS and sharing are enforced as in production. They rely on the shipped picklist values and config records.
- LWC Jest: `npm run test:unit`. The modals are mocked in the container test, because `lightning/modal` has no Jest stub.

## Limits

- One month loads up to 5000 transactions (2000 by default). Summaries are built in Apex from the loaded rows.
- Account balances use aggregate queries over all of a user's transactions. These count toward the 50,000 query-row limit, which is comfortable for personal use (tens of thousands of entries).
- `Tag__c` holds one tag per transaction.
