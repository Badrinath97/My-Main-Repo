# Mystery Tracker

Browse recorded sightings of mysterious creatures and beings, and keep a private log of your own. The catalogue has 67 beings and 156 accounts: creatures and spirits from folklore, and beings from Greek, Norse and Indian mythology.

## Folder layout

```
force-app/main/MysteryTracker/
  objects/Creature_Sighting__c/   your own sightings: Title, Creature, Date Seen, Place, Evidence, What Happened
  DataAccess/classes/             CreatureSightingData (DTO), CreatureSightingSelector (all SOQL)
  classes/                        CreatureSightingService, MysteryTrackerController, MysteryTrackerTest
  lwc/mysteryTracker/             the main component (App Builder)
  lwc/mysteryDetail/              dialog with one being and its accounts
  lwc/mysterySightingForm/        dialog to log or edit a sighting
  lwc/mysteryCatalog/             the built-in beings and accounts
  lwc/mysteryTrackerStyles/       accent and verdict colours (CSS only)
  flexipages, layouts, permissionsets, tabs
```

The dialogs and the main component also import `c/ageTrackerDialogStyles`, so the Age Tracker must be in the org.

## Setup

1. Deploy `manifest/package.xml`.
2. Assign the **Mystery Tracker User** permission set, to yourself as well. Without it the catalogue works but the log does not.
3. Open the **Mystery Tracker** tab in the My Trackers app.

## Views

- **Beings**: a card for each being. Open one to read its accounts.
- **Timeline**: every account, oldest first.
- **Map**: accounts with a known place. Salesforce maps allow 100 markers, so with no filter only the 100 most recent are shown. Positions are approximate.
- **My sightings**: your own log. Only you can see it here.

## Verdicts

| Verdict          | Meaning                                          |
| ---------------- | ------------------------------------------------ |
| Unresolved       | Reported as real, and never settled              |
| Explained        | A natural or human cause is known or very likely |
| Hoax             | Faked, or almost certainly faked                 |
| Folklore         | Traditional or historical belief, told as true   |
| Myth & scripture | From a sacred text, epic or myth                 |
| Fiction          | Made up as entertainment                         |

## Adding a being or an account

Edit the file for its tradition in `lwc/mysteryCatalog/` (`folklore.js`, `greek.js`, `norse.js` or `indian.js`) and copy an existing entry. Use a negative year for BCE. Leave out the coordinates if the place is unknown. The unit tests check that every entry is complete.
