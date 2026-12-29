# Exchange Rate Tracker

Shows the daily USD to INR rate, the change since the day before, a trend chart (7 days up to **since 1995**) and a converter that works both ways.

## Setup

1. Deploy with `manifest/package.xml`.
2. Assign the **Exchange Rate Tracker User** permission set, to administrators too.
3. Open the **My Trackers** app and pick the **USD to INR** tab. The first visit loads the last year of rates.
4. Optional: to update the rate every day even when nobody opens the page, run this once in the Developer Console (**Debug → Open Execute Anonymous Window**), as a user with the permission set:

   ```apex
   System.schedule('Exchange rate sync', '0 0 22 * * ?', new ExchangeRateSyncJob());
   ```

   It runs at 10 pm in that user's time zone. For India this is after the day's rate normally comes out.

Without the schedule, the rate updates when you open the page and the last check is more than 6 hours old, or when you click **Refresh now**. Days in between are filled in either way.

To stop the daily sync, delete **Exchange rate sync** in **Setup → Scheduled Jobs**. Salesforce may also ask you to do this before deploying a change to the sync's Apex classes; schedule it again afterwards.

## Limits

- The rate comes from [Frankfurter](https://frankfurter.dev), which is free and needs no key. It is **one indicative rate per day**, not a live price, so Google can differ by a few paise.
- Up to 1 year, the chart shows daily rates saved in Salesforce. For 5 years, 10 years and since 1995 it shows **monthly averages** from the US Federal Reserve (through Frankfurter), ending with the latest daily rate. These are read when you choose the period and are not saved: daily records since 1995 would need about 16 MB, and a Developer Edition org has 5 MB.
- Weekends and bank holidays have no rate. The page shows the last one with its date.
- It is not the official Indian (FBIL/RBI) rate. Do not use it for accounting, invoices or trading.
- If Frankfurter is down, the saved rates stay and the page says why. Periods over 1 year are not available until it is back.

## Data model

`Exchange_Rate__c`: one record per day, shared by all users. `Rate_Key__c` (e.g. `USD-INR|2026-12-29`) is unique, so a repeated sync updates a day instead of adding it twice. Each sync also reads the last 7 days again, in case a rate was corrected.

## Architecture

The same layers as the other trackers, in `force-app/main/ExchangeRateTracker`: the `exchangeRateTracker` LWC calls `ExchangeRateTrackerController`, which passes each call to `ExchangeRateService`. That reads Frankfurter through `ExchangeRateApi` and Salesforce through `ExchangeRateSelector`. `ExchangeRateSyncJob` runs the same sync on a schedule.

To use another provider, change `ExchangeRateApi` and the `Frankfurter_API` remote site setting.

## Tests

- Apex: `ExchangeRateServiceTest`, `ExchangeRateTrackerControllerTest`
- LWC: `npm run test:unit -- -- ExchangeRateTracker`
