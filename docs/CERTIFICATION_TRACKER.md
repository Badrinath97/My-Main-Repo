# Certification Tracker

Keep every certification you have earned in one place. For each one you record the name, platform, area of expertise, role, level and the date you earned it. You also record whether it was free or paid. For a paid certification you enter its price in **US dollars** and what you actually spent in **Indian rupees**. A free certification can optionally record its **regular price** (USD): what it costs once a free period ends. If someone paid you back for a paid one, for example your employer, tick **Reimbursed**. The amounts you entered are kept and shown in its details, but the certification counts as ₹0 / $0 in your totals.

## What you see

- **Stat tiles**: how many certifications you have and how many you earned this year, how many platforms they cover (and which has the most), free vs paid (with what free certifications saved you, from their regular prices), and the total you have spent in rupees, with the dollar total underneath. Reimbursed certifications are not part of the total spent. The tile lists them separately, e.g. `$300 in US dollars · ₹14,200 ($165) reimbursed`.
- **Platform chips**: one chip per platform with a count, such as `Salesforce (5)`. Click a chip to show only that platform's certifications.
- **Toolbar**: search by name, area, role or level, filter by level or by free / paid / reimbursed, and sort by newest, oldest, name or **most spent**. Most spent uses what you actually paid, so reimbursed certifications sort as ₹0.
- **Cards**: each card shows the certification's **badge image** when you have added a link to one (otherwise the platform initials and colour), the name, area and role tags, a level meter (Foundational to Expert), the date earned with how long ago it was ("1 year 9 months ago"), and one word for the cost: **Free**, **Paid** or **✓ Reimbursed**. A Salesforce certification with an exam score also shows its **overall score** (e.g. `Score 85.5%`). Certifications earned in the last 30 days have a **New** tag.
- **Details window**: click anywhere on a card or list row to open a mini window with everything entered for it: platform, area, role, level, the date earned or target date, and the full cost. For a paid certification that is the dollar price, the rupees spent, the effective rate ("₹85.75 per $1"), whether it was reimbursed and what came out of your pocket. For a free one it is the regular price and what you saved. The window has **Edit**, **Delete** and, for a To-do certification, **Mark as earned**. Cards have no ⋮ menu: these actions live in the window.
- **Exam score** (Salesforce certifications): the details window charts the score report. It shows the overall score (the average of the sections; Salesforce reports a percentage per section, not an overall one), one bar per section in exam order with its percentage, the highest and lowest sections named, and the time you took out of the exam length ("23 min 5 s of 105 min · 81 min 55 s to spare").
- **Year tabs** (Earned list): **All**, then one tab per year with its count, e.g. `All 10 · 2026 9 · 2025 1`. All shows every certification, grouped by year when sorted by date, like a timeline. Click a year to see only that year's certifications, so there is no long scroll. The counts follow the search and filters. The tabs are hidden on the To-do list and when every certification is from the same year.
- **Earned / To-do switch**: the **To-do** list holds certifications you plan to take next. Tick **Not taken yet? Add it to my To-do list** in the form (step 3). The date then becomes an optional **target date**, which can be in the future, and the cost becomes the **expected** cost: dollars are required if it is paid, rupees are an optional estimate, and there is no reimbursement. To-do cards are listed soonest target first, with a countdown ("in 3 weeks", or "2 days overdue" in red). **Mark as earned**, in the details window, opens the form with the box unticked and today as the earned date. To-do certifications have their own stat tiles (on your list, up next, expected cost, platforms) and never count in the earned totals or the spend.

## Folder layout

```
force-app/main/CertificationTracker/
  objects/Certification__c/      Certification: fields, list view, validation rules
  DataAccess/classes/            CertificationData (DTO), CertificationSelector (all SOQL)
  classes/                       CertificationService, CertificationTrackerController, tests
  lwc/certificationTracker/      the dashboard (App Builder component)
  lwc/certificationDetails/      details window (opens on a click on a card)
  lwc/certificationForm/         add / edit modal (with the exam score step)
  lwc/certificationTrackerUtils/ date, money and summary helpers (pure functions, unit tested)
  applications, tabs, flexipages, layouts, permissionsets
```

## Data model

| Field                      | Type         | Notes                                                                                              |
| -------------------------- | ------------ | -------------------------------------------------------------------------------------------------- |
| Name                       | Text(80)     | Certification name                                                                                 |
| `Platform__c`              | Picklist     | Salesforce, MuleSoft, Tableau, AWS, Microsoft, ... Other                                           |
| `Area_of_Expertise__c`     | Picklist     | Development, Architecture, Agentforce, Data 360, Service Cloud, ...                                |
| `Role__c`                  | Picklist     | Administrator, Developer, Architect, Consultant, ...                                               |
| `Level__c`                 | Picklist     | Foundational, Associate, Intermediate, Professional, Advanced, Expert, Specialty                   |
| `Earned_On__c`             | Date         | Required once earned (rule `Earned_On_Required`); cannot be in the future; empty on the To-do list |
| `Planned__c`               | Checkbox     | On To-do List: not taken yet. No earned date, never reimbursed, not counted in spend               |
| `Target_Date__c`           | Date         | Optional, To-do only: when you aim to take it. Cleared once earned                                 |
| `Cost_Type__c`             | Picklist     | Free / Paid                                                                                        |
| `Cost_USD__c`              | Number(8,2)  | Price in dollars. Required when Paid, empty when Free                                              |
| `Cost_INR__c`              | Number(10,2) | Rupees spent. Required when Paid (an optional estimate on the To-do list), empty when Free         |
| `Badge_Image_URL__c`       | URL          | Optional https link to the badge image shown on the card                                           |
| `Regular_Price_USD__c`     | Number(8,2)  | Optional, Free only: price after the free period. Empty when Paid                                  |
| `Reimbursed__c`            | Checkbox     | Paid back to you. Only for Paid; always unchecked when Free                                        |
| `Out_of_Pocket_USD__c`     | Formula      | `0` when reimbursed or on the To-do list, else `Cost_USD__c`. Use for spend reports                |
| `Out_of_Pocket_INR__c`     | Formula      | `0` when reimbursed or on the To-do list, else `Cost_INR__c`. Use for spend reports                |
| `Rupees_Per_Dollar__c`     | Formula      | `Cost_INR__c / Cost_USD__c`, for reports                                                           |
| `Overall_Score__c`         | Formula %    | Average of the exam section scores: `Section_Score_Total__c / Section_Count__c` (two roll-ups)     |
| `Time_Taken_Seconds__c`    | Number(5,0)  | Optional, earned only: how long the exam took. `Time_Taken__c` shows it as "23 min 5 s"            |
| `Exam_Duration_Minutes__c` | Number(3,0)  | Optional, earned only: the time the exam allows                                                    |

**Exam Section Score** (`Exam_Section_Score__c`, master-detail child of Certification): one row per section of the score report. `Name` is the section, `Score__c` the percentage (0–100%), `Sort_Order__c` its place in the exam outline. They show in the **Exam Section Scores** related list on the certification's record page, and the overall score stays correct when you edit them there.

The amounts are **Number** fields, not Currency fields. A Currency field follows the org's currency, but these two always mean dollars and rupees.

The rupee amount is what you were actually charged (card conversion and GST included), so it is entered, not converted. The effective rate shows how much those extras added.

## Architecture

It follows the same layers as the other trackers. The LWC calls a thin `CertificationTrackerController`, which passes each call to `CertificationService`. All queries are in `CertificationSelector`. They run in `USER_MODE` and return only records the running user owns.

- The form's choices come from the picklists in one cacheable call (`getFormOptions`), so a value added in Setup shows up without a code change.
- The service checks every rule and returns one clear message for each problem. The validation rules (`Earned_On_Required`, `Earned_On_Not_In_Future`, `Paid_Needs_Both_Costs`, `Free_Has_No_Cost`, `To_Do_Not_Earned_Yet`, `Target_Date_Only_On_To_Do`, `Time_Taken_Within_Exam_Length`, and `Score_Between_0_And_100` on the section scores) apply the same rules to edits made outside the component.
- When a certification changes from Paid to Free, its amounts and Reimbursed are cleared, so an old price or refund cannot be left behind. `Free_Has_No_Cost` also stops a free certification from being marked reimbursed.
- Reimbursed never changes the amounts you entered. Only totals and "Most spent" treat it as zero, in the component (`outOfPocket` in `certificationTrackerUtils`) and in reports (the Out of Pocket formula fields).

## Setup

```bash
sf project deploy start --source-dir force-app/main/CertificationTracker --target-org <alias>
sf org assign permset --name Certification_Tracker_User --target-org <alias>
```

Open the **My Trackers** app from the App Launcher and pick the **Certification Tracker** tab, or drag **Certification Tracker** onto any App, Home or Record page in Lightning App Builder.

1. Click **Add certification**.
2. Fill in the four steps:
   1. **Certification**: the name, platform and area of expertise. Optionally paste a **badge image URL**. A preview appears next to the box, and you get a warning if the link cannot be shown.
   2. **Role and level**: pick the level with one click.
   3. **Date earned**: type the day, month and year, or click **Today**. The form shows the date and how long ago it was, and rejects dates that do not exist or are in the future.
   4. **Cost**: choose Free or Paid. For a free certification you can optionally enter its **regular price after the free period**; the form shows what you saved. For Paid, enter the dollar price and the rupees you spent. The form shows the rate you paid as you type. Tick **This amount was reimbursed to me** if someone paid you back.
   5. **Exam score** (optional, earned Salesforce certifications): for a known exam (Platform Developer I and II, Platform Administrator, Data 360 Consultant, Agentforce Specialist, Agentforce Service Consultant) the sections and the exam length are filled in from the certification name. Type the percentage for each section from your score report and, if you like, the time you took. You can rename, add or remove sections. Leave every score empty to skip it.

### Component properties

| Property        | Default               | Meaning                                  |
| --------------- | --------------------- | ---------------------------------------- |
| Title           | Certification Tracker | Card title                               |
| Default order   | newest                | `newest`, `oldest`, `name` or `cost`     |
| Hide Add button | false                 | For read-only placements, e.g. Home page |

## Badge images

Paste any https link to an image into **Badge image URL**. Salesforce credential badges use links such as `https://drm.my.salesforce.com/servlet/servlet.ImageServer?id=...`.

Lightning only loads images from sites on its **Trusted URLs** list. This tracker ships one trusted site, `Salesforce_Credential_Badges` (`https://drm.my.salesforce.com`), which is allowed **only for images (img-src)**: no scripts, styles, frames or API calls.

To use images from another site, such as Credly or AWS, add it in **Setup → Trusted URLs** with only **img-src** ticked. Until then, those cards show the platform initials. The same happens if a link breaks: the card falls back to the platform initials, so it never shows a broken image.

The link must start with `https://`, have no spaces and be at most 255 characters. The form, the service and the `Badge_Image_URL_Must_Be_HTTPS` validation rule all check this.

## Configuration (no code)

To offer more choices, add values to the **Platform**, **Area of Expertise**, **Role** or **Level** picklists on `Certification__c` in Setup. The level meter (six dots) knows the seven shipped levels; any new level counts as one dot until it is added to `LEVEL_RANK` in `certificationTrackerUtils`.

## Tests

- Apex: `CertificationServiceTest`, `CertificationTrackerControllerTest` (test data from `CertificationTestDataFactory`). They run as a Standard User with the permission set, so CRUD, FLS and private sharing are enforced. They also check that one user cannot see or edit another user's certifications.
- LWC Jest: `npm run test:unit`. `certificationTrackerUtils` covers dates, "time ago", USD and INR formatting (Indian digit grouping), the exchange rate and the totals. The container test checks the tiles, the year grouping, the filters, sorting, and adding and deleting a certification.
