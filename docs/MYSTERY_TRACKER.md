# Mystery Tracker

Browse recorded sightings of mysterious creatures and beings, conspiracy theories and predictions, and keep a private log of your own. There are two kinds of account:

- **Notable accounts**: cases from folklore, history and Greek, Norse and Indian mythology, each with a verdict and a source.
- **Witness reports**: over 96,000 reports from three public databases, for Bigfoot, Ghosts and Aliens.

No list of sightings is ever complete. Most were never recorded, and some registers (such as the Loch Ness one) are not published as open data.

## Folder layout

```
force-app/main/MysteryTracker/
  objects/Creature_Sighting__c/   your own sightings: Title, Creature, Date Seen, Place, Evidence, What Happened
  DataAccess/classes/             CreatureSightingData (DTO), CreatureSightingSelector (all SOQL)
  classes/                        CreatureSightingService, MysteryTrackerController, MysteryTrackerTest
  lwc/mysteryTracker/             the main component (App Builder)
  lwc/mysteryDetail/              dialog with one being and its accounts
  lwc/mysterySightingForm/        dialog to log or edit a sighting
  lwc/mysteryCatalog/             the beings and their notable accounts
  lwc/mysteryReports/             loads and searches the public databases
  lwc/mysteryMap/                 world map for any number of points
  lwc/mysteryAccounts/            a list of accounts
  staticresources/                the databases and the map outlines
  lwc/mysteryTrackerStyles/       accent and verdict colours (CSS only)
  flexipages, layouts, permissionsets, tabs
```

The dialogs and the main component also import `c/ageTrackerDialogStyles`, so the Age Tracker must be in the org.

## Setup

1. Deploy `manifest/package.xml`.
2. Assign the **Mystery Tracker User** permission set, to yourself as well. Without it the catalogue works but the log does not.
3. Open the **Mystery Tracker** tab in the My Trackers app.

## Views

- **Beings & theories**: a card for each being, theory or source of predictions. Open one for its map, notable accounts and witness reports, all searchable by place, year or word.
- **Timeline**: every notable account, oldest first.
- **Map**: every account with a known place. Drag to move, use the buttons, double click or Ctrl + wheel to zoom, and click a dot to read about it. Positions are approximate.
- **My sightings**: your own log. Only you can see it here.

## Verdicts

| Verdict               | Meaning                                                          |
| --------------------- | ---------------------------------------------------------------- |
| Unresolved            | Reported as real, and never settled                              |
| Witness report        | Sent in by the public, not checked one by one                    |
| Explained             | A natural or human cause is known or very likely                 |
| Hoax                  | Faked, or almost certainly faked                                 |
| Folklore              | Traditional or historical belief, told as true                   |
| Myth & scripture      | From a sacred text, epic or myth                                 |
| Fiction               | Made up as entertainment                                         |
| On record             | A documented event, shown by official records, courts or science |
| No evidence           | Claimed as true, but nothing reliable supports it                |
| Said to have happened | A prediction that believers or fans match to a real event        |
| Yet to happen         | A prediction that is still expected                              |
| Date passed           | A prediction whose own date went by without it                   |
| Named in files        | Has a documented link in files or reports. Not proof of a crime  |

## Conspiracy theories and predictions

`conspiracy.js` and `prophecy.js` in `lwc/mysteryCatalog/` hold these two groups. They have no "Log a sighting" button.

- **Kalagnanam**: texts differ between sources. "Said to have happened" and "Yet to happen" follow the cited page. Exact dates from the devotional blog are that author's own calculation. Undated predictions use the year `UNDATED`, so they come last. When a dated prediction passes, change `awaited` to `matched` or `missed`; a unit test looks for this up to 2027.
- **Vishnu, Garuda and Brahma Purana** (`vishnuPurana.js`, `garudaPurana.js`, `brahmaPurana.js`): what each book says about the future and life after death, in our own words, from full English translations. `source` gives the chapter in that edition; other editions number differently. "Said to have happened" marks kings known from history, whom historians think were added after they ruled. The years shown for them are history's, not the book's.
- **Epstein files**: what courts and officials put on record, plus the main open questions.
- **Epstein files: people named** (`epsteinPeople.js`): public figures with a documented link, with their answer where known. Never add victims or private individuals, and check the court cases from time to time, as they change.

## The public databases

| Being   | Source                           | Reports | Covers                                  |
| ------- | -------------------------------- | ------- | --------------------------------------- |
| Bigfoot | BFRO (bfro.net)                  | 5,021   | USA and Canada, to November 2021        |
| Ghosts  | Shadowlands Haunted Places Index | 10,955  | USA, undated                            |
| Aliens  | NUFORC (nuforc.org)              | 80,332  | Worldwide, mostly USA, 1906 to May 2014 |

They were compiled by Timothy Renner and Sigmond Axel and shared through TidyTuesday. Country outlines are from Natural Earth (public domain). The reports belong to the organisations that collected them, so check their terms before using them outside this org.

To rebuild the files, run `node scripts/mystery-data/build.js`. It removes entries the index withdrew, and clears positions that fall far outside the report's own US state. If a total changes, update it in `mysteryReports.js`; a unit test checks this.

## Adding a being or an account

Edit the files in `lwc/mysteryCatalog/`. The `more*.js` files hold further accounts by being id, and `newBeings*.js` holds further mythological beings. Use a negative year for BCE. Leave out the coordinates if the place is unknown. Keep each file under 128 KB. The unit tests check that every entry is complete.
