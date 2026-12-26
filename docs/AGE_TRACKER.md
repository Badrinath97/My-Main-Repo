# Age Tracker

Add the people you care about with their date of birth and how they are related to you. Each person's card shows their exact age in **years, months and days**. The card updates itself every day, and also shows how many days they have lived and a countdown to their next birthday.

## Folder layout

```
force-app/main/AgeTracker/
  objects/Age_Profile__c/        Person: Name, Date of Birth, Relationship, Notes, Passed Away, Date of Death,
                                 Gender, Father, Mother, Spouse (links to other people)
  DataAccess/classes/            AgeProfileData (DTO), AgeProfileSelector (all SOQL)
  classes/                       AgeProfileService, AgeTrackerController, tests
  lwc/ageTracker/                the card grid (App Builder component)
  lwc/ageProfileForm/            add / edit modal
  lwc/ageCompareModal/           compare two people
  lwc/ageKinship/                works out how each person is related to you (Telugu + English)
  lwc/ageFamilyTree/             the family tree (Family Tree tab, App / Home pages)
  lwc/ageFamilyChartModal/       the tree as a dialog (no longer used by the tracker)
  lwc/ageTrackerDialogStyles/    shared dark dialog styles (CSS only)
  lwc/ageTrackerUtils/           age maths (pure functions, unit tested)
  applications, tabs, flexipages, layouts, permissionsets
```

## Architecture

It follows the same layers as the other trackers: the LWC calls a thin `AgeTrackerController`, which passes each call to `AgeProfileService`. All queries are in `AgeProfileSelector`. They run in `USER_MODE` and only return records the running user owns.

**The age is calculated in the browser, not stored.** It changes every day, so a stored value would always be out of date, and a formula field would use the org's "today" rather than yours. `ageTracker` keeps `today` as state and refreshes it:

- at local midnight, with a timer that resets itself each night
- whenever the tab becomes visible again, because browsers pause timers in background tabs and on sleeping laptops

A page left open therefore moves every card to the new day by itself, with no server call.

### How the age is counted

`calculateAge(birth, today)` in `ageTrackerUtils` works like this:

- A month is complete on the same day of the month as the birth day. If the month is too short to have that day, it is complete on the month's last day. For example, someone born on 31 January completes a month on 28 February.
- **Days** are counted from the last completed month. They are never negative.
- Someone born on 29 February turns a year older on 28 February in non-leap years. The birthday countdown uses the same rule.
- The calculation uses calendar dates (via `Date.UTC`), so time zones and daylight-saving changes cannot shift a birth date.

## Setup

```bash
sf project deploy start --source-dir force-app/main/AgeTracker --target-org <alias>
sf org assign permset --name Age_Tracker_User --target-org <alias>
```

Open the **My Trackers** app from the App Launcher and pick the **Age Tracker** tab, or drag **Age Tracker** onto any App, Home or Record page in Lightning App Builder.

1. Click **Add person**.
2. Enter whose birthday it is and choose **Me**, **Family** or **Not family** (for family, pick their gender and link them to someone already added; see below), and type the day, month and year of birth. The form shows the age as you type, and rejects dates that do not exist (31 April) or are in the future.
3. Search, filter by relation, or sort by next birthday, name, oldest or youngest.

### Comparing two people

Click **Compare ages** next to **Add person**, or choose **Compare with...** in a card's ⋮ menu to open the dialog with that person already chosen. Then pick two people. The dialog shows:

- who is older, and by exactly how many years, months and days (`ageGap` in `ageTrackerUtils`, using the same month rules as the cards)
- the difference in days, weeks and months
- how old the older person was when the younger one was born, and how many times older they are now

Two people born on the same day are shown as the same age. The button is disabled until there are two people. The comparison uses the records already on the page, so it makes no server call.

### Family links and the family tree

Nobody types "uncle" or "cousin". Each person stores only who their **Father**, **Mother** and **Spouse** are (lookups to other people), plus their **Gender**. The relation to you is worked out from those links:

1. Add yourself first and choose **Me**.
2. Add your parents and choose **Family**. Either pick them as Father / Mother on your own record, or tick yourself under **Children** on theirs. Both ways save the same link.
3. Keep going outwards. For example, add your father's brother with Father = your grandfather. The form shows **Babai · Father's younger brother** as soon as the links are chosen. Add his daughter with Father = him, and she shows as **Chelli · Cousin · father's brother's daughter**.

`ageKinship` searches outwards from you along parent, child and spouse links and names the shortest path. Elder or younger is decided from the birth dates (Peddananna / Babai, Anna / Tammudu). Cousins follow Telugu custom: children of your father's brother or mother's sister are called by sibling terms (Anna, Akka...), and children of your father's sister or mother's brother are Bava, Bavamaridi, Vadina or Maradalu. Longer chains still get a Telugu word where family custom gives one:
your spouse's relatives are called what your spouse calls them (husband's mother's brother: Mavayya), grandparents' brothers and sisters are Thatha / Nanamma / Ammamma, parents' cousins are Peddananna / Babai / Atta / Mavayya / Peddamma / Pinni, brothers', sisters' and cousins' grandchildren are Manavadu / Manavaralu, children of cousins you call Anna or Akka are named like a sibling's children, a nephew's wife is Kodalu and a niece's husband Alludu, a cousin's or uncle's spouse takes the matching word (Vadina, Bava, Peddamma, Pinni...), and your child's spouse's parents are Viyyankudu / Viyyapuralu. The English line always spells out the chain. When there is no word at all, only the chain is shown, e.g. "Father's brother's wife's mother". The best matching **Relationship** value (Uncle, Cousin...) is still saved, so list views and reports keep working.

The server enforces the same rules as the form (`AgeProfileService.validateLinks`): a link must point to one of your own people, a father must not be female and a mother must not be male, nobody can be their own ancestor, and a spouse link is always saved on both people.

**Family chart** (next to Compare ages) shows the tree inside the tracker, in place of the upcoming birthdays and the cards; **Done** brings them back. The **Family Tree** tab shows it on its own page. The tree has one row per generation, couples side by side joined by a dashed line, your father's side on the left, your mother's side on the right and your spouse's family further right. Every card shows the name, the Telugu term, the English description and the age. Each couple has one connector in its own colour: a line drops from the middle of their marriage line to a bar over only their own children. Bars that would overlap run at different heights. Point at a person (or tab to them) to highlight their parents, brothers and sisters, spouse and children. Use − / + to zoom. People with no links to the tree (friends, or family not linked yet) are listed underneath.

#### How two people are related

Click **🔗 Find relation** above the tree (in the Family chart or on the Family Tree tab), then click any two people. The first gets an amber **A** badge, the second a teal **B**. A panel under the toolbar names the relation both ways, e.g. "Laxmi is Veerabhadram's mother-in-law **Attagaru**" and "Veerabhadram is Laxmi's son-in-law **Alludu**", and lists the people linking them ("Veerabhadram → his wife Alekhya → her mother Laxmi"). The route lights up on the tree and everyone else fades. Clicking a third person starts a new pair, clicking a picked person un-picks them, **Pick again** clears both, and **Stop finding** or Esc leaves. Tab to a card and press Enter to pick it with the keyboard.

The relation is worked out by `relationBetween` in `ageKinship`, using the same rules as relations to you but starting from person A (and from person B for the other direction). It follows the shortest chain. Pairs with no single word get the chain spelled out, the same as on the tree.

#### People whose date of birth you do not know

Tick **Don't know it yet** next to Date of birth to save someone without one. They appear in the family tree with "Age unknown". In the tracker they get a card marked "Date of birth unknown" with an **Add date** button, placed last when sorting by birthday or age. Upcoming birthdays, the birthday banner and Compare ages skip them.

Elder or younger needs both dates, so until the date is added the relation is named both ways: **Anna / Tammudu**, **Peddananna / Babai**, "Father's brother". Adding the date picks the right one.

#### People who have passed away

Tick **Passed away** under the date of birth, then enter the **Date of death**, or tick **Don't know it yet** if you don't know it. Their card then shows the **age at passing**, which stops updating, and an "In memory · passed away on …" panel instead of the birthday countdown. They are left out of Upcoming birthdays and the birthday banner. If a date is missing, the card has an **Add date** button. In the family tree their card is greyed with "In memory".

The server and the `Death_Date_Valid` validation rule make sure the date of death is not in the future, not before the date of birth, and only kept while Passed away is ticked.

#### Linking people you added before

`scripts/apex/linkAgeTrackerFamily.apex` fills the new fields for existing records from their stored Relationship value: gender, you ↔ spouse, father ↔ mother, you and your brothers and sisters → your parents, your children → you and your spouse, and your spouse → your parents-in-law. It only fills blank fields. It starts as a dry run that prints the plan. Set `APPLY = true` at the top to save:

```bash
sf apex run --file scripts/apex/linkAgeTrackerFamily.apex --target-org <alias>
```

Grandparents, uncles, aunts, cousins, nephews and nieces are listed but not linked, because the stored value does not say whose side they are on. Edit those people in the tracker.

### Component properties

| Property        | Default     | Meaning                                    |
| --------------- | ----------- | ------------------------------------------ |
| Title           | Age Tracker | Card title                                 |
| Default order   | birthday    | `birthday`, `name`, `oldest` or `youngest` |
| Hide Add button | false       | For read-only placements, e.g. a Home page |

## Configuration (no code)

To offer more relations, add values to the **Relationship** picklist (`Age_Profile__c.Relationship__c`) in Setup. The form reads them from the field, so no code change is needed.

## Tests

- Apex: `AgeProfileServiceTest`, `AgeTrackerControllerTest`, `AgeFamilyLinksTest` (test data from `AgeTestDataFactory`). They run as a Standard User with the permission set, so CRUD, FLS and private sharing are enforced, including "cannot see or edit another user's people".
- LWC Jest: `npm run test:unit`. `ageTrackerUtils` covers month-end and 29 February edge cases. The container test fakes the clock to check how the cards render and how they roll over to a new day. `ageKinship` covers the Telugu terms (elder/younger, parallel and cross cousins, in-laws), and `ageFamilyTree` checks the layout: rows, no overlaps, which side each branch is on.
