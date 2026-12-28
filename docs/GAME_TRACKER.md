# Game Tracker

Keep every PC game you have claimed in one list: Epic Games, Amazon Luna, GOG Games, Microsoft Games and Legacy Games. For each game you record its name, platform, release year and whether you **claimed it for free**. Three optional prices, all in rupees, show what it is worth: the **actual cost**, the **regular sale price** and the **lowest sale price**.

## What you see

- **Stat tiles**: how many games and platforms you have, what you **saved** (the actual cost of the games you claimed for free), and what those games would cost at their lowest sale price. Only games with that price entered are counted; the tile says how many.
- **Platform chips**, a **Claimed free / Not free** filter and a search by name or release year.
- **Sort** by last added, name, newest release or highest cost.
- **One tile per game**, showing only its image and release year. Without an image (or if the link stops working) the tile shows the game's name instead.
- **Details window**: click a tile to see everything else you entered: name, platform, claimed for free and the three prices, with the discount of each sale price on the actual cost, e.g. `75% off`. **Edit** and **Delete** are here too.

**Save and add another** in the form keeps it open with the same platform, for entering a long list.

## Data model: `Game__c`

| Field                       | Type        | Notes                                                           |
| --------------------------- | ----------- | --------------------------------------------------------------- |
| Name                        | Text(80)    | Game name                                                       |
| `Image_URL__c`              | URL         | Optional https link to the cover image, up to 255 characters    |
| `Platform__c`               | Picklist    | Required. Epic Games, Amazon Luna, GOG, Microsoft, Legacy Games |
| `Release_Year__c`           | Text(4)     | Required, 1950 to this year. Text, so it never shows as "2,015" |
| `Claimed_Free__c`           | Checkbox    | On by default                                                   |
| `Actual_Cost_INR__c`        | Number(8,2) | Optional. Full price without a discount                         |
| `Regular_Sale_Price_INR__c` | Number(8,2) | Optional. What it usually costs on sale                         |
| `Lowest_Sale_Price_INR__c`  | Number(8,2) | Optional. The least it has ever cost on sale                    |

Prices cannot be negative, and when entered they must be in order: lowest sale ≤ regular sale ≤ actual cost. The form, `GameService` and the validation rules all check this.

## Architecture

The same layers as the other trackers, in `force-app/main/GameTracker`: the `gameTracker` and `gameForm` LWCs (and the read-only `gameDetail` window) call `GameTrackerController`, which passes each call to `GameService`. All queries are in `GameSelector`, run in user mode and return only games the running user owns.

## Setup

1. Deploy with `manifest/package.xml`.
2. Assign the **Game Tracker User** permission set.
3. Open the **My Trackers** app and pick the **Game Tracker** tab.

**Images from a new site:** Lightning only shows images from trusted sites. Add the image's site (e.g. `https://images.example.com`) in **Setup → Trusted URLs** with **img-src** ticked. The form warns you when an image can't be shown. These are already allowed: Fandom wikis (`https://static.wikia.nocookie.net`), the Epic Games Store (`https://cdn2.unrealengine.com`) and the Microsoft Store (`https://store-images.s-microsoft.com`).

For a Fandom image, change `/revision/latest?` in the link to `/revision/latest/scale-to-width-down/500?` to load a much smaller file.

**Another platform:** add a value to the **Platform** picklist on `Game__c` in Setup. It appears in the form without a code change, in grey until it gets a colour in `PLATFORM_COLOURS` (`gameTrackerUtils`).

## Tests

- Apex: `GameServiceTest`, `GameTrackerControllerTest`
- LWC: `npm run test:unit -- -- GameTracker`
