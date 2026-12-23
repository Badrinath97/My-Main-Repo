# Age Tracker

Add the people you care about with their date of birth and how they are related to you. Each person's card shows their exact age in **years, months and days**. The card updates itself every day, and also shows how many days they have lived and a countdown to their next birthday.

## Folder layout

```
force-app/main/AgeTracker/
  objects/Age_Profile__c/        Person: Name, Date of Birth, Relationship, Notes
  DataAccess/classes/            AgeProfileData (DTO), AgeProfileSelector (all SOQL)
  classes/                       AgeProfileService, AgeTrackerController, tests
  lwc/ageTracker/                the card grid (App Builder component)
  lwc/ageProfileForm/            add / edit modal
  lwc/ageCompareModal/           compare two people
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

Open the **Age Tracker** app from the App Launcher, or drag **Age Tracker** onto any App, Home or Record page in Lightning App Builder.

1. Click **Add person**.
2. Enter whose birthday it is, choose how they are related to you, and type the day, month and year of birth. The form shows the age as you type, and rejects dates that do not exist (31 April) or are in the future.
3. Search, filter by relation, or sort by next birthday, name, oldest or youngest.

### Comparing two people

Click **Compare ages** next to **Add person**, or choose **Compare with...** in a card's ⋮ menu to open the dialog with that person already chosen. Then pick two people. The dialog shows:

- who is older, and by exactly how many years, months and days (`ageGap` in `ageTrackerUtils`, using the same month rules as the cards)
- the difference in days, weeks and months
- how old the older person was when the younger one was born, and how many times older they are now

Two people born on the same day are shown as the same age. The button is disabled until there are two people. The comparison uses the records already on the page, so it makes no server call.

### Component properties

| Property        | Default     | Meaning                                    |
| --------------- | ----------- | ------------------------------------------ |
| Title           | Age Tracker | Card title                                 |
| Default order   | birthday    | `birthday`, `name`, `oldest` or `youngest` |
| Hide Add button | false       | For read-only placements, e.g. a Home page |

## Configuration (no code)

To offer more relations, add values to the **Relationship** picklist (`Age_Profile__c.Relationship__c`) in Setup. The form reads them from the field, so no code change is needed.

## Tests

- Apex: `AgeProfileServiceTest`, `AgeTrackerControllerTest` (test data from `AgeTestDataFactory`). They run as a Standard User with the permission set, so CRUD, FLS and private sharing are enforced, including "cannot see or edit another user's people".
- LWC Jest: `npm run test:unit`. `ageTrackerUtils` covers month-end and 29 February edge cases. The container test fakes the clock to check how the cards render and how they roll over to a new day.
