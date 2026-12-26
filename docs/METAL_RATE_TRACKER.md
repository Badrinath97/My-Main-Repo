# Metal Rate Tracker

Daily gold (24K, 22K, 18K), silver and platinum rates, with estimated Hyderabad prices, a trend chart and past rates.

## Setup

1. Deploy the components listed in `manifest/package.xml`.
2. Assign the **Metal Rate Tracker User** permission set, to administrators too.
3. Run `scripts/apex/post-deploy/schedule-metal-rates.apex` once as anonymous Apex. It loads the last 30 days and schedules the daily run for 5:30 pm in your time zone.
4. Open the **Metal Rates** tab in the My Trackers app.

## Where the prices come from

| Price       | Source                                                      | Used by                     |
| ----------- | ----------------------------------------------------------- | --------------------------- |
| Today, live | [gold-api.com](https://gold-api.com/docs)                   | Daily job and Refresh now   |
| Past days   | [exchange-api](https://github.com/fawazahmed0/exchange-api) | Daily job, for missing days |

Both are free and need no key. They give the global spot price, not the local retail rate.

Today's real local gold and silver rates come from the free [Nebula Metals widget](https://metals.nebulaapi.com/widget), shown at the top. Its terms require the credit link to stay visible and do not allow reading or saving its numbers, so the cards, chart and history do not use it. To remove it, select **Hide today's local rates** in the Lightning App Builder.

## How rates are estimated

`rate = spot price x (1 + local difference)`

- The local difference comes from the latest actual rate entered on or before that day. Days before the first actual rate use the first one.
- Until an actual rate is entered, it comes from the **Metal Rate Setting** custom metadata (gold 17.06%, silver 29.55%, platinum -0.5%, measured on 26 Dec 2026).
- 22K and 18K are 22/24 and 18/24 of the 24K rate.

Enter the actual rate now and then, because import duty and local premiums change. The day of a correction can show a jump that is not a market move.

## Troubleshooting

- **A day is missing:** exchange-api sometimes skips a day, platinum more often than the others. The chart leaves a space for it.
- **Prices stopped updating:** check **Setup > Apex Jobs** and **Scheduled Jobs**. A service being down does not fail the job; missing days are filled on the next run, up to 30 days back.
- **`MetalRateScheduler` cannot be deployed:** delete its scheduled job first, then run the script again. The other classes are not blocked.
