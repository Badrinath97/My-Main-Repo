# Trailhead Tracker

Copies your public Trailhead profile into Salesforce: rank and progress to the next one, points, superbadges, trails, certifications, points by skill and every badge.

The sync is **one way** (Trailhead to Salesforce) and **not instant**, because Trailhead does not tell Salesforce when you earn something. It runs:

- when you open the page and the saved data is more than 10 minutes old
- when you click **Sync now**
- every hour, once you schedule it (see Setup)

If a sync fails, the earlier data stays and the page says why.

## Setup

1. Deploy with `manifest/package.xml`.
2. Assign the **Trailhead Tracker User** permission set.
3. Open the **My Trackers** app, pick the **Trailhead Tracker** tab and enter your profile link. The profile must be public.
4. Optional: for the hourly sync, run this once in the Developer Console (**Debug → Open Execute Anonymous Window**), as the user who connected the profile:

   ```apex
   System.schedule('Trailhead sync', '0 0 * * * ?', new TrailheadSyncJob());
   ```

To stop the hourly sync, delete **Trailhead sync** in **Setup → Scheduled Jobs**. Salesforce may also ask you to do this before deploying a change to the sync's Apex classes; schedule it again afterwards.

## Limits

- The data comes from `https://profile.api.trailhead.com/graphql`, the API behind the public profile page. It needs no login, but Salesforce does not document it and can change it without notice. All calls to it are in `TrailheadApi`.
- Trailhead does not share the date a badge was earned. Badges keep Trailhead's order, newest first.
- Badges are read 25 at a time. Above 50, Trailhead returns some of them without their details.
- Certifications here are separate from the Certification Tracker, which you still fill in yourself.

## Data model

- `Trailhead_Profile__c`: one per user, with the totals, rank, skills and the result of the last sync.
- `Trailhead_Award__c`: one per badge or certification (`Type__c`). `Product__c` is the category of a certification, e.g. Platform. `Award_Key__c` is unique, so a repeated sync updates records instead of adding duplicates. An award that is no longer on Trailhead is deleted.

## Architecture

The same layers as the other trackers, in `force-app/main/TrailheadTracker`: the `trailheadTracker` LWC calls `TrailheadTrackerController`, which passes each call to `TrailheadSyncService`. That reads Trailhead through `TrailheadApi` and Salesforce through `TrailheadSelector`. `TrailheadSyncJob` runs the same sync on a schedule.

**Rank guide:** the list behind the **i** next to your rank is `RANKS` in `trailheadTrackerUtils`. Trailhead only shares your current and next rank, so update it there if Salesforce changes the ranks.

**Images:** Lightning only shows images from trusted sites. If a badge shows 🏅 instead of its image, add the image's site in **Setup → Trusted URLs** with **img-src** ticked.

## Tests

- Apex: `TrailheadSyncServiceTest`, `TrailheadTrackerControllerTest`
- LWC: `npm run test:unit -- -- TrailheadTracker`
