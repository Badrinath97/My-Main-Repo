# Savings Tracker (Savings Jar)

Set a savings goal for each month, then record the money you put aside note by note: how many ₹500, ₹200, ₹100, ₹50, ₹20 and ₹10 notes, plus any loose coins. The **Savings Jar** component shows:

- **The green tile, in three panes:**
  - **Left: the month on screen against its goal.** A progress ring, how much is left, how many days are left, and how much to put aside per day or per week to get there. A status pill says whether you are on track, a little behind, or have reached the goal. Without a goal, the ring shows the amount saved and a short prompt invites you to set one.
  - **Middle: the month in numbers.** Four small tiles: how many deposits (and the date of the last one), how many notes were added (and which note you saved most), the change from the month before (green when up, amber when down), and the days left in the month, counting today. Below them, a bar shows how close the whole jar is to its next round total (for example ₹11,050 of ₹15,000, ₹3,950 to go). On medium screens this pane moves below the other two, with the four tiles in one row.
  - **Right: in the jar now.** Everything saved across all months minus everything taken out, with one row per note: its value, how many notes there are, and what they are worth (for example ₹500 · 22 notes · ₹11,000). A slim bar and a percentage under each row show how much of the jar's value is in that note. Coins appear as a separate row. Each note has a small swatch in its real colour. This half stays the same whichever month you look at.
- **Choosing a month.** The arrows move one month at a time. Click the month name to open the month picker: a grid of the twelve months (no days, since a month is what you plan). Click the year to switch to a grid of twelve years. Months with money put aside or taken out have a green dot, and months more than a year ahead can’t be picked. **This month** jumps back to today’s month.
- **Deposits.** A ledger of every time you saved, with its notes, an optional remark and the amount on the right next to its edit and delete buttons. When a month has more than one deposit, its notes are summed at the top (for example ₹500 × 6). You can edit or delete each one.
- **Withdrawals (Take out).** For when you need money from the jar, for example in an emergency. Pick the notes you took out (you can't take more than the jar holds, and each note shows how many are left), choose what the money was used for (Medical, Family, Home and repairs, Bills, Travel, Education or Other) and add a few words. Withdrawals are orange (red is kept for Delete and errors). A withdrawal shows in the month's ledger with − and its category. The ring splits into what was kept (green) and what was taken out (orange with ticks), with a small key under the amount; once savings pass the goal, the ring stands for the month's savings and a violet tick marks the goal. In the year chart each month's bar is stacked the same way, kept below and taken out (striped orange) on top, and the tooltip and table list the amount taken out. It lowers the jar total, its notes and the next milestone, but not the month's goal progress: the goal measures what you saved that month. The jar's "₹… saved · ₹… taken out" line keeps the total visible. Deleting a withdrawal puts its notes back. A deposit whose notes were already taken out can't be shrunk or deleted below that.
- **The year at a glance.** One bar per month with its goal marked, the total saved this year, your average in the months you saved, how many goals you met and your goal streak. Each figure has a one-line explanation, including what to do when there is nothing to show yet. Click a bar to open that month.

You can move back to past months, or ahead to plan up to 12 months in advance. Future months accept a goal but not deposits.

## Folder layout

```
force-app/main/SavingsTracker/
  objects/Savings_Month__c/      Month: Month Start, Savings Goal, Saved (roll-up), Saving For
  objects/Savings_Deposit__c/    Deposit (master-detail): Saved On, note counts, Coins, Amount (formula), Remarks
  DataAccess/classes/            SavingsMonthData, SavingsDepositData (DTOs), SavingsMonthSelector, SavingsDepositSelector (all SOQL)
  classes/                       SavingsService, SavingsTrackerController, tests
  lwc/savingsTracker/            the Savings Jar (App Builder component)
  lwc/savingsDepositForm/        add / edit deposit modal (note steppers)
  lwc/savingsGoalForm/           set / change / remove goal modal
  lwc/savingsMonthPicker/        month and year picker for the month bar
  lwc/savingsTrackerUtils/       money, notes and month maths (pure functions, unit tested)
  lwc/savingsTrackerStyles/      shared dark glass theme (CSS only), imported by the tracker and both dialogs
  lwc/savingsDatePicker/         dark calendar date field (DD-MM-YYYY), adapted from the Media Tracker's mediaDatePicker
  applications, tabs, flexipages, layouts, permissionsets
manifest/savingsTracker.xml      package.xml for just this tracker
```

## Look and feel

The Savings Jar uses the same glossy matte black theme as the Age Tracker. It has a black shell with a soft gloss and faint corner glows, smoked-glass cards, and "partial glass" buttons. Its accent is money green, where the Age Tracker uses pink, and violet marks goals.

The theme lives in `savingsTrackerStyles`. To retint everything, change `--accent` / `--accent-rgb` there. The tracker and both dialogs use plain HTML controls instead of `lightning-*` base components, because the base components draw light-theme internals that cannot be restyled. The dialogs therefore check their own input: the date is required and not in the future, note counts are whole numbers, and the goal is an amount above zero. The deposit date uses `savingsDatePicker`, a copy of the Media Tracker's date picker recoloured in emerald, with a `max` so days after today cannot be picked. It is a copy rather than a shared component so the Savings Tracker deploys on its own and the Media Tracker stays untouched.

## Architecture

It uses the same layers as the other trackers. The LWC calls a thin `SavingsTrackerController`, which passes each call to `SavingsService`. All queries live in the selectors. They run in `USER_MODE` and only return the running user's months. Deposits have no owner of their own, so "mine" means the deposit's month belongs to you.

**Amounts come from the notes, not from typing.** `Savings_Deposit__c.Amount__c` is a formula: `500 × ₹500 notes + … + 10 × ₹10 notes + coins`. `Savings_Month__c.Saved_Amount__c` is a roll-up of the deposits' amounts, and `Withdrawn_Amount__c` a roll-up of the withdrawals' (records with `Is_Withdrawal__c` checked, plus `Category__c` "Used For"). The jar is the sum of Saved minus the sum of Taken Out. The rupees therefore always match what is in the jar, and reports work without any code.

**One record per month, created when needed.** A deposit always belongs to the month of its date. The service finds that month, or creates it with no goal, the first time you save in it. You can therefore put money aside before setting a goal. If you change a deposit's date to another month, the deposit moves to that month. A month left with no goal and no deposits is deleted, so empty months never show up.

**Guarded twice.** The service checks every rule and returns one clear message. Validation rules enforce the same rules for edits made outside the component: no future dates, at least one note, no negative counts, the date inside its month, Month Start on the 1st, and a category and remarks on every withdrawal. Only the service can check the jar itself: no note can drop below zero, counting every deposit and withdrawal.

**"On track"** compares what you saved with what an even pace would have reached by today. For example, on 21 December you would expect 21/31 of the goal.

**Goal streak.** This counts consecutive months whose goal was reached. The current month counts once you reach its goal. Until then the streak carries on from last month, so it does not drop to zero on the 1st.

## Setup

```bash
sf project deploy start --source-dir force-app/main/SavingsTracker --target-org <alias>
sf org assign permset --name Savings_Tracker_User --target-org <alias>
```

Open the **My Trackers** app from the App Launcher and pick the **Savings Tracker** tab, or drag **Savings Jar** onto any App, Home or Record page in Lightning App Builder.

1. Click **Set goal** and enter how much you want to save this month. You can also pick a quick amount, and add what you are saving for.
2. Click **Add savings**, type the date as DD-MM-YYYY or pick it from the calendar (or tap **Today** / **Yesterday**), then tap a banknote once for each note you put aside. You can also use − / + or type the count. For a round amount, open **Split a round amount into notes**. The total stays pinned at the bottom of the dialog, and the button reads **Save ₹…** so you can see exactly what will be saved. When you edit a deposit, it also shows what the deposit was before.
3. If you need money from the jar, click **Take out**, pick the notes, choose what they were used for and add a few words. The button reads **Take out ₹…**, and the dialog shows what is left in the jar afterwards.
4. Watch the ring fill up, and check the year chart to compare months.

### Component properties

| Property      | Default     | Meaning                                               |
| ------------- | ----------- | ----------------------------------------------------- |
| Title         | Savings Jar | Card title                                            |
| Currency code | INR         | ISO code used to show amounts (Indian digit grouping) |

## Tests

- **Apex:** `SavingsServiceTest` and `SavingsTrackerControllerTest`, with test data from `SavingsTestDataFactory`. They run as a Standard User with the permission set and cover:
  - the amount and roll-up maths
  - one month per goal
  - removing empty months
  - moving a deposit to another month
  - every validation message
  - "cannot see or change another user's savings"
- **LWC Jest** (the deposit form test mocks the `lightning/modal` base class, which sfdx-lwc-jest does not stub): `npm run test:unit`. The utils tests cover the note maths, splitting an amount into notes, month arithmetic across year ends, pace and the streak. The container test fixes the clock at 21 Dec 2026 and checks:
  - the ring, status and pace
  - the total saved and every note in the jar across all months, and the month's notes above its deposits
  - the year summary
  - month navigation and planning future months
  - opening the forms, and deleting a deposit
