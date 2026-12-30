# Updated UI design — police crowd safety system

## A. What this specification is for

Build the screens below in the sequence and with the words shown here. The
officer-facing UI must be understandable by someone who does not know technical
English. Use short sentences, familiar place names, big status words, and
clear next actions. Internal code can keep precise metrics and source names.

The video contains a hand drawn navigation sketch with a map / floor plan,
summary cards, a list / detail path, a diagram editor, a preview, and a return
to the main view. The screenshots show the old UI only: a map with a narrow
incident panel, a technical surge popup, and a hospital floor plan full of
technical labels. This is the proposed implementable design for that sketch.
The tiny handwritten captions and spoken words cannot be recovered precisely
from the supplied visual frames, so product labels below are intentional UI
copy, not claimed quotations from the video.

**Primary device:** desktop control room display. **Secondary:** laptop or
tablet. **Main role:** on-duty police officer. **Other role:** duty officer who
can approve orders and publish site changes. Every screen ID here matches
`userflow.md`.

## B. Non-negotiable design rules

1. Put `Act now`, `Watch`, `Open`, `Blocked`, `Unknown` in text, not only colour.
2. Put place name, last update time, and incident ID on incident screens.
3. Show status before a number. Say `Very crowded` before `18,400 people`.
4. Never show `0` for missing counts, safe limits, or camera data. Say `Not
   available` or `Not added`.
5. All predictions say `Estimate`. Use `About 8 min`, not `~8 min to Level 4`.
6. `AI suggested` does not mean confirmed. A person must check routes and send
   orders. The UI must record who approved and sent them.
7. Never draw an evacuation arrow as safe unless a responsible person has
   checked the route. Use `Needs checking` until then.
8. All live panels show a source time and a stale state. Do not use a black
   rectangle labelled `LIVE` when there is no camera feed.
9. Keep the main map / floor plan prominent. Put details in a side panel or
   full incident page, not a blocking popup over the map.
10. The minimum supported text size should be easy to read on a control-room
    display; buttons must be large enough for touch on a tablet.
11. Use the same names everywhere. Do not switch among `sector`, `zone`,
    `surface`, and `area` for the same thing. Use `area`.
12. Errors tell the officer what happened and what they can do next.

### Exact vocabulary for UI content

| Technical data or old text | Exact officer-facing copy |
| --- | --- |
| `153.3% Capacity Utilization (Over Safe Limit)` | `Very crowded. Above the safe limit.` |
| `+85 people / min` | `More people are entering than leaving.` |
| `~8 minutes to hazard breach` | `About 8 min left (estimate).` |
| `Level 4 Structural Crush & Trample Hazard` | `People may be pushed or trapped. Act now.` |
| `88% confidence` | `Information needs checking` if uncertain; otherwise show sources. |
| `3.9 ppl/m2`, `Density: HIGH` | `Very crowded` |
| `Vehicular gridlock` | `Road blocked` |
| `Optical turnstiles: 1 online` | `Gate counter: Working` |
| `AI model: YOLO...` | Hide from main UI; show under `Data details` for admins. |
| `Causal differential` | `Why this alert?` |
| `Recommended evacuation corridor` | `Suggested exit route — check before use` |
| `Current occupancy: 0`, where unavailable | `People now: Not available` |
| `Safe capacity limit: 0`, where unset | `Safe limit: Not added` |
| `30 FPS optical vector flow` | `Camera: Working`, with last updated time. |

Examples use Nashik place names from the old screenshots only as realistic
sample content. Real screens must use actual site and incident data.

## C. Shared layout, display states, and interaction

### C1. Desktop shell

```text
+------------------------------------------------------------------------------+
| [Logo] Crowd Safety | [Duty area: Nashik City v] | Live map | Duty overview  |
|                       Alerts (3) | Sites | Help | Updated 20:45 | [Officer v]|
+------------------------------------------------------------------------------+
| Page title                 One-line explanation / current place               |
+--------------------------------------------------------+---------------------+
| MAIN WORK AREA                                         | CONTEXT PANEL       |
| Large map, floor plan, editor, list, or evidence       | Selected place,     |
|                                                       | facts, and actions  |
|                                                       |                     |
+--------------------------------------------------------+---------------------+
| Status message, source time, or step actions                                |
+------------------------------------------------------------------------------+
```

The left work area should use roughly two thirds of the width for map and
editor screens. The panel should scroll inside itself. The top bar, page name,
main action, and map zoom stay reachable. On laptop widths the context panel
can open over the map with a visible `Close details` button. On tablets, list
and detail become separate views with a persistent `Back to map` button.

### C2. Common controls

| Control | Visible text | Behaviour |
| --- | --- | --- |
| Duty area | `Duty area: Nashik City` | Changes map, summary, alerts, and sites together. Confirm if leaving an unsaved edit. |
| Live status | `Updated 20:45` | Shows age and source. Switch to `Data is old` when the feed is late. |
| Search | `Search place or alert ID` | Finds places and incident IDs; show `No matching place or alert`. |
| Help | `Help` | Opens a short guide and emergency phone numbers only if configured. |
| Back | `Back to ...` | Restores scroll, selected area, map zoom, and filters. |
| Save | `Save draft` | Shows `Saved at 20:45` or `Not saved. Try again.` |
| Close dialog | `Close` | Only for small confirmations; incident work uses pages/panels. |

Use 24-hour local time with `IST` where a date or audit entry is shown. When a
clock time is from yesterday, include the date. Prefer an absolute time plus a
short age if space allows: `Updated 20:45 (2 min ago)`.

### C3. Badges, legend, and status rules

```text
[ACT NOW]       red; immediate human review
[WATCH]         amber; observe and prepare
[OK]            green; recently verified normal
[BLOCKED]       red; confirmed unavailable route
[NEEDS CHECKING] amber; ground status not confirmed
[UNKNOWN]       grey; no reliable recent information
[DRAFT]         grey; saved but not sent or published
[SENT]          blue; server confirms that an order was sent
[CLOSED]        grey; archived with reason
```

Never use green for `No data`. A prediction must have an estimate label and
should disappear if required data is missing. A recently verified route shows
`Checked by <name> at <time>`; after the configured freshness window expires,
it returns to `Needs checking`.

### C4. Universal empty, loading, failure states

| State | Exact message | Action |
| --- | --- | --- |
| Loading live information | `Getting the latest information...` | Wait indicator; keep old data marked old. |
| No alerts | `No active alerts in this duty area.` | `View live map`. |
| No results | `No matching place or alert.` | `Clear search`. |
| No floor plan | `No floor plan has been added for this place.` | `Prepare a site` if permitted. |
| Camera unavailable | `Camera is not working. Last image: 20:41.` | `See other proof`. |
| No previous camera image | `No camera image is available.` | `See other proof`. |
| Server offline | `Cannot connect. Live information may be old.` | `Try again`. |
| Lost connection while ordering | `Order was not sent. Check the connection and try again.` | `Try again`; never duplicate silently. |
| Permission denied | `Only a duty officer can send orders.` | `Ask duty officer to review`. |

## D. Screen specifications

### S0 — Sign in and choose duty area

**Goal:** open the correct live view. **Entry:** app start or expired session.
**Exit:** `Open live map` -> S1.

```text
+-------------------------------------------------------------+
|                       Crowd Safety                          |
|             Sign in with your work account                  |
|                                                             |
| Work ID          [Enter your work ID                  ]      |
| Password         [Enter your password                 ]      |
|                  [Show password]                             |
|                                 [ Sign in ]                  |
|                                                             |
| After sign in:                                               |
| Your duty area  [Nashik City                        v]       |
|                                 [ Open live map ]            |
+-------------------------------------------------------------+
```

| Field | Required | Placeholder / values | Validation |
| --- | --- | --- | --- |
| Work ID | Yes | `Enter your work ID` | `Enter your work ID.` |
| Password | Yes | `Enter your password` | `Enter your password.` |
| Duty area | Yes if several | `Choose duty area` | `Choose a duty area.` |

Show only duty areas assigned to the signed-in user. Sign-in errors say
`Work ID or password is incorrect.` Never reveal whether a particular ID exists.

### S1 — Live map / floor plan: main screen

**Goal:** notice a problem, find its place, and open it. **Entry:** after sign
in, after a site is made live, or from top navigation. **Exits:** S14, S2, S3,
S9, S12. The first screen in the video is a map / floor plan with a side rail;
keep that form, but simplify the rail.

```text
+------------------------------------------------------------------------------+
| Crowd Safety | Duty area: Nashik City v | Live map | Duty overview | Alerts(3)|
+------------------------------------------------------------------------------+
| Search place or alert ID [____________________] [Map | Floor plan] [Layers] |
+---------------------------------------------------------+--------------------+
|                                                         | NEEDS ATTENTION    |
|                    MAP / FLOOR PLAN                     |                    |
|                                                         | [ACT NOW]          |
|   [!] Ramkund Ghat                [!] Hospital           | Ramkund Ghat       |
|                                                         | Very crowded       |
|   [!] Panchavati Gate                                   | About 8 min left   |
|                                                         | [ Open alert ]     |
|                                                         +--------------------+
| [ + ] [ - ] [My area]                                    | [WATCH]            |
|                                                         | Panchavati Gate    |
|                                                         | [ Open alert ]     |
+---------------------------------------------------------+--------------------+
| [ All alerts ] [ Duty overview ] [ Prepare a site ] | Updated 20:45      |
+------------------------------------------------------------------------------+
```

**Map requirements:** selected duty boundary, place labels, alert markers,
building markers, route status on demand, camera markers on demand, zoom,
pan, recenter, accessible text list for markers, legend. Do not cover the map
with dozens of unrelated red medical pins as in the current screenshot. Use
clustering at low zoom, with count and severity shown in words. Clicking a
marker highlights the matching alert card; clicking the card opens S3.

**Side panel fields, in order:** `Needs attention`, top 3 alerts sorted by
urgency, each with status, place, one short reason, `Updated HH:MM`, and `Open
alert`; then `See all alerts`. If no alerts, show C4 empty state. `Floor plan`
is selectable only where one has been added. When a location has multiple
floors, show `Floor [Ground floor v]`.

**Filters under Layers:** `Alerts` (on), `Routes` (off), `Cameras` (off),
`Teams` (off if no team tracking). Do not include a nonfunctional toggle.

### S14 — Duty overview: summary card screen

**Goal:** scan the duty area before opening a detailed list. **Entry:** `Duty
overview` in top bar / S1. **Exits:** S1, S2, S3, S9, S12.

```text
+------------------------------------------------------------------------------+
| < Live map | Duty overview | Nashik City | Updated 20:45                  |
+------------------------------------------------------------------------------+
| [ ACT NOW: 1          ] [ WATCH: 2            ] [ ROUTES TO CHECK: 1     ] |
| [ Open urgent alerts  ] [ Open watch alerts   ] [ See routes on map      ] |
+--------------------------------------+---------------------------------------+
| TOP ALERTS                           | SMALL MAP                             |
| [ACT NOW] Ramkund Ghat                | [!] Ramkund Ghat                     |
| Very crowded | [Open alert]           | [!] Panchavati Gate                 |
| [WATCH] Panchavati Gate               | [ Open full map ]                    |
| Crowded | [Open alert]                |                                       |
| [ All alerts ]                       |                                       |
+--------------------------------------+---------------------------------------+
| SITES: [City Hospital - Open floor plan]  [Prepare a site]                |
+------------------------------------------------------------------------------+
```

Counts are counts of actual active alerts / recently checked route records,
not estimates. Replace an unreliable count with `Routes need checking`.
Clicking a count filters S2; `See routes on map` opens S1 with Routes enabled.
The summary cards must never be the only way to discover an alert.

### S2 — Alert list

**Goal:** choose among several alerts. **Entry:** top `Alerts`, S1, or S14.
**Exit:** row -> S3; `Back to map` -> S1.

```text
+------------------------------------------------------------------------------+
| Alerts in Nashik City | Search place or alert ID [____________]           |
| [All v] [Newest v] [Site: All v]                       [Back to map]      |
+---------------------------------------------------+--------------------------+
| [ACT NOW] Ramkund Ghat | 20:45                   | SELECTED PLACE           |
| Very crowded | About 8 min left (estimate)      | Small map and pin        |
| [ Open alert ]                                    | Updated 20:45            |
|---------------------------------------------------|                          |
| [WATCH] Panchavati Gate | 20:42                |                          |
| Crowded | [ Open alert ]                          |                          |
|---------------------------------------------------|                          |
| [INFO] Hospital road | 20:38                  |                          |
| Road blocked | [ Open alert ]                     |                          |
+---------------------------------------------------+--------------------------+
```

**Row fields:** status, place, short reason, last updated, optional time left,
one `Open alert` button. **Filters:** `All`, `Act now`, `Watch`, `Closed`; site
selection; sort `Most urgent`, `Newest`, `Oldest`. Default `Most urgent`.
Never require opening a popup to see the reason. A closed alert has a `Closed`
tag and closing time. Show `No alerts match these filters. Clear filters.`

### S3 — Alert detail

**Goal:** understand one alert and decide what to check next. **Entry:** map
pin, S2 row, S14 alert, or S13 zone. **Exits:** S4, S5, S7, S1.

```text
+------------------------------------------------------------------------------+
| < Back to alerts | [ACT NOW] Ramkund Ghat | INC-2026-0924-A1 | 20:45 IST  |
+--------------------------------------------------------+---------------------+
|                 MAP / FLOOR PLAN                       | WHAT IS HAPPENING  |
|  highlighted area; crowd movement; known route states | Very crowded       |
|                                                       | More people moving |
|                                                       | in than leaving.   |
|                                                       | About 8 min left  |
|                                                       | (estimate)         |
|                                                       |                     |
|                                                       | Why this alert?     |
|                                                       | Camera + gate count |
|                                                       | [ See proof ]      |
|                                                       | [ Suggested plan ] |
|                                                       | [ Report a mistake]|
+--------------------------------------------------------+---------------------+
| Estimate only. Check conditions at the place before giving an order.       |
+------------------------------------------------------------------------------+
```

**Exact display order:** status; place; incident ID; latest update; short
reason; human-friendly crowd level; movement trend; time estimate if valid;
source summary; two main actions. A count can be in `More details` with its
measurement time. If the incident is indoor, replace map with selected floor
and highlighted zone; keep the same actions. `Report a mistake` opens a form:

| Field | Input | Placeholder / choices |
| --- | --- | --- |
| What is wrong? | Select, required | `Wrong place`, `Crowd level is wrong`, `Route is wrong`, `Other` |
| What did you see? | Text, required | `Write what you saw on the ground` |
| When? | Time, defaults now | `Choose time` |
| Action | Button | `Send correction` |

Confirmation: `Correction sent to the duty officer.` The alert remains open
unless a duty officer changes its status.

### S4 — Proof / evidence

**Goal:** see what supports the alert and what is missing. **Entry:** S3
`See proof`. **Exit:** `Back to alert` or `Suggested plan`.

```text
+------------------------------------------------------------------------------+
| < Back to alert | Proof for Ramkund Ghat | Updated 20:45                 |
+--------------------------------------------+---------------------------------+
| [Camera] [Gate count] [Officer report]    | WHY THIS ALERT?                 |
|                                            | Camera: Area looks very full.  |
| +----------------------------------------+ | Gate count: More entering.      |
| | Live camera, ONLY if actually working  | | Officer report: Not received.  |
| | Otherwise: Camera is not working.      | |                                 |
| | Last image: 20:41                      | | Reports do not match?          |
| +----------------------------------------+ | Say so clearly.                 |
|                                            | [ Report wrong information ]    |
+--------------------------------------------+---------------------------------+
| [ Back to alert ]                                      [ Suggested plan ]   |
+------------------------------------------------------------------------------+
```

Each source card: source name in normal words, observed result, status
`Working` / `Not working` / `Not received`, observed time, optional
`See image` or `See report`. Source names such as actual sensor IDs and model
versions appear behind a small `Data details` section restricted to trained
users. Do not claim source agreement if there is no matching evidence. If only
one source exists, say `Only one source is available. Please check on site.`

### S5 — Suggested plan

**Goal:** turn an alert into a clear draft response. **Entry:** S3 or S4.
**Exit:** S6 after review; back to S3.

```text
+------------------------------------------------------------------------------+
| < Alert | Suggested plan for Ramkund Ghat | [DRAFT]                       |
+-----------------------------------------------+------------------------------+
| 1. Slow entry at Gate 2                       | MAP OF THE AREA              |
|    Team: Gate team                            | [Gate 2] [East exit]         |
|    [ ] Gate 2 has been checked.               | [Road blocked]               |
|    [Edit action]                              |                              |
|-----------------------------------------------| Exit: Needs checking         |
| 2. Keep the east exit clear                   | Checked by: Not yet          |
|    Team: Route team                           |                              |
|    [ ] East exit is open. [Edit action]       |                              |
|-----------------------------------------------|                              |
| 3. Ask a team to check people on the ground   |                              |
|    Team: On-site team [Edit action]           |                              |
+-----------------------------------------------+------------------------------+
| [Back to alert]          [Save draft]                  [Review and send]    |
+------------------------------------------------------------------------------+
```

**Each action record:** order number, action text, place / marked object,
target team, route status if relevant, `Check needed` flag, last editor/time.
Use `Add action` and `Remove action` with undo. Edit fields: `What should the
team do?` (placeholder `Write one clear action`), `Where?` (select from mapped
places; placeholder `Choose a place`), `Which team?` (`Choose a team`), and
`When?` (`Now` / `Choose time`). An officer can save a draft even when some
checks remain; S6 warns and applies required approval rules. Avoid words such
as `generative`, `optimization`, or `tactical AI` in the plan itself.

### S6 — Review and send

**Goal:** one final human check before an order leaves the system. **Entry:**
S5 `Review and send`. **Exit:** after confirmed send -> S7.

```text
+------------------------------------------------------------------------------+
| < Suggested plan | Review before sending | Ramkund Ghat                 |
+------------------------------------------------------------------------------+
| YOU ARE ABOUT TO SEND:                                                    |
| 1. Slow entry at Gate 2 -> Gate team                                      |
| 2. Keep the east exit clear -> Route team                                 |
| 3. Check people on the ground -> On-site team                             |
|                                                                          |
| [!] East exit: Needs checking. Do not call it safe yet.                  |
| Send to          [Choose teams v]                                        |
| Message          [Please do the actions above and report back.      ]   |
| [ ] I checked the place and route details.                               |
| [ ] I understand this will send an order.                                |
|                                             [Back] [Send order]           |
+------------------------------------------------------------------------------+
```

**Fields:** recipient team(s) required; message required, prefilled with a
plain-language summary; two confirmation checkboxes required. Show delivery
method only if real (`In-app`, `SMS`, etc.). If a proposed step depends on an
unverified route, require that check or remove/alter the unsafe step before
sending. Only a duty officer can complete sending. Confirmation dialog:
`Send these 3 actions to Gate Team and Route Team?` buttons `Cancel` and
`Yes, send order`. After server confirmation show `Order sent at 20:47`.
Every retry uses the same order ID to avoid duplicate orders.

### S7 — Response tracking and timeline

**Goal:** know if teams received and completed the order. **Entry:** S6 after
send, or `Response` tab on an open incident. **Exit:** S5 to change, S8 to
close, S3 back to alert.

```text
+------------------------------------------------------------------------------+
| < Alert | Response in progress | Ramkund Ghat | Updated 20:49          |
+------------------------------------------+-----------------------------------+
| 20:47 Order sent to Gate Team             | MAP / FLOOR PLAN                  |
| 20:48 Gate Team received it               | Gate and route markers            |
| 20:49 Gate 2 checked: Open                |                                   |
| No reply from Route Team yet              | [Show team's latest known place]  |
|                                          | Only if tracking is available.    |
| [Ask for update] [Add note]               |                                   |
| [Change plan] [Close incident]            |                                   |
+------------------------------------------+-----------------------------------+
```

Timeline item fields: time, person / team, action, delivery state, optional
note and proof. `Add note` -> text field `Write a short update` (required),
optional `Add photo` if enabled, `Save update`. `Ask for update` selects team
and sends `Please send an update for <place>`, if messaging exists. If there
is no team tracking, hide location button and show `Team location not shared`.
An edited plan becomes a new draft and requires a new review and send.

### S8 — Close incident and report

**Goal:** record a result and make a readable incident report. **Entry:** S7
`Close incident`. **Exit:** S2 / S1, or report view.

```text
+--------------------------------------------------------------+
| Close incident | Ramkund Ghat | INC-2026-0924-A1           |
|                                                              |
| What happened? [Crowd cleared                     v]          |
| Short note      [Write what happened...             ]         |
| Closed at       [Today, 21:10 IST]                           |
|                                                              |
| [Back to response]                   [Close incident]         |
+--------------------------------------------------------------+
After close:
+--------------------------------------------------------------+
| [CLOSED] Ramkund Ghat | Closed by Officer Name at 21:10    |
| Result: Crowd cleared                                       |
| [View report] [Download report] [Back to live map]          |
+--------------------------------------------------------------+
```

**Result choices:** `Crowd cleared`, `Handed to another team`, `False alert`,
`Other`. Require `Short note` for every choice (placeholder `Write what
happened`). The report includes ID, place, start/end times, alert reason,
sources available, plan versions, approvals, orders, team updates, route
checks, and outcome. `Reopen incident` is a separate authorised action with
reason and audit entry. Do not destroy original records.

### S9 — Sites / start site setup

**Goal:** prepare a place before monitoring it. **Entry:** top `Sites`, S1
`Prepare a site`, or S14. **Exit:** S10. A site can be `Draft`, `Live`, or
`Needs update`.

```text
+------------------------------------------------------------------------------+
| Sites in Nashik City | Search site [_____________] | [Prepare a site]     |
+------------------------------------------------------------------------------+
| City Hospital   [LIVE]  Ground floor + 1       [Open floor plan] [Edit]  |
| Ramkund Ghat    [LIVE]  Outdoor map             [Open map]        [Edit]  |
| New venue       [DRAFT] Layout not finished     [Continue setup]        |
+------------------------------------------------------------------------------+
| NEW SITE: Site name [Enter site name                      ]             |
| City / district  [Enter city or district                ]             |
| Type of place   [Open area v]  / Open area, Building, Both           |
| Duty area       [Nashik City v]  Event name [Optional event name   ]   |
| Event date      [Choose date]  Contact team [Choose team v]           |
|                                                   [Save and continue]  |
+------------------------------------------------------------------------------+
```

Required: site name, city / district, place type, duty area. For buildings
require a floor name when adding the plan. `Event name`, `Event date`, and
`Contact team` are optional unless local operations require them. Validation
messages: `Enter site name.`, `Enter city or district.`, `Choose type of
place.`, `Choose duty area.` On save: `Draft saved.` Duplicate name in same
duty area: `This site name is already used. Choose another name.`

**Add base map / plan step:** For open area, search a place or put a marker on
the map. Field `Place on map`, placeholder `Search for the place`. For building,
`Floor name` placeholder `Example: Ground floor`, `Upload floor plan` accepts
PNG, JPG, PDF if supported; show allowed file types/size from configuration.
Upload state `Adding floor plan...`, then `Floor plan added` with preview and
`Replace file`. Reject unreadable files with `Cannot open this floor plan.
Choose another file.` Do not show fabricated geometry if no plan exists.

### S10 — Mark areas, gates, exits, cameras, and routes

**Goal:** turn a map or floor plan into a usable place layout. **Entry:** S9
after adding the base map / plan, or `Edit` on a live site (creates a draft
revision). **Exit:** S11.

```text
+------------------------------------------------------------------------------+
| < Sites | Step 2 of 3: Mark the layout | City Hospital | DRAFT           |
+-------------------+-------------------------------------+--------------------+
| ITEMS             | MAP / FLOOR PLAN                    | ADD ITEM           |
| Areas (2)         | [Area A] ---- [Passage] ---- [B]    | [Add area]         |
| Gates (1)         |    [Gate 1]     [Exit 1]           | [Add gate]         |
| Exits (1)         |       [Camera 1]                    | [Add exit]         |
| Routes (1)        |                                     | [Draw route]       |
| Cameras (1)       | [Zoom + -] [Undo] [Redo]           | [Add camera]      |
|                   |                                     |                    |
| [Choose item]     | Tap item to edit                    | ITEM DETAILS       |
|                   |                                     | Name [__________]  |
|                   |                                     | [Save item]        |
+-------------------+-------------------------------------+--------------------+
| Saved at 20:45 | [Save draft]                       [Check layout]        |
+------------------------------------------------------------------------------+
```

**Area fields:** `Area name` (required, placeholder `Example: Waiting area`),
`Type` (`Public area`, `Staff area`, `Road`, `Other`), `Safe limit` (optional
positive whole number; placeholder `Add safe limit if known`), `Notes`
(optional; `Example: Narrow steps`). An unset limit displays `Not added`.

**Gate fields:** `Gate name` (required; `Example: Gate 2`), `Use` (`Entry`,
`Exit`, `Both ways`), `Status` (`Open`, `Blocked`, `Needs checking`), `Checked by`
and `Checked at` when status is verified. Never infer `Open` from a drawn gate.

**Exit fields:** `Exit name` (required; `Example: East exit`), `Status`
(`Needs checking` default), `Who checked?` and `When?` when marked `Open`.

**Route fields:** `Route name` (required; `Example: East passage`), `From`
(required place), `To` (required place), `Direction` (`Both ways`, `Entry only`,
`Exit only`), `Status` (`Needs checking` default; `Open`, `Blocked` only with
reason / verification), `Notes` optional. A line on a picture alone does not
confirm that two areas connect in real life.

**Camera fields:** `Camera name` (`Example: Camera 1`), `Covers` (choose area),
`Feed` (select configured camera only). Without a linked working feed, show
`Camera not linked` or `Camera not working`, not a live black box.

**Editor actions:** single click to select item; plain text buttons to add;
click map to position; list selection mirrors map selection; edit and delete
require confirmation if used by a live site; undo/redo for drawing actions;
autosave with visible outcome; `Back` preserves draft. Keyboard access to
add/select items via the list is required; drawing must not be the only input.

### S11 — Check layout and make site live

**Goal:** see all important gaps before publishing. **Entry:** S10 `Check
layout`. **Exit:** S10 `Back and change`; after publish -> S1 at this site.

```text
+------------------------------------------------------------------------------+
| < Mark layout | Step 3 of 3: Check layout | City Hospital | DRAFT         |
+--------------------------------------------+---------------------------------+
| CHECKS                                     | PREVIEW                         |
| [OK] Place and plan added                  | Floor plan with names          |
| [OK] 2 areas marked                       | Area A, Gate 1, Exit 1         |
| [!] Exit 1 needs checking                  | Route marked NEEDS CHECKING    |
| [!] Public area has no checked exit        |                                 |
|                                            |                                 |
| [Back and change]                          |                                 |
+--------------------------------------------+---------------------------------+
| [ ] I checked this layout against the real place.                        |
|                                                     [Make site live]     |
+------------------------------------------------------------------------------+
```

At minimum require a real location / floor plan, at least one area, names for
all saved objects, and confirmation by an authorised officer. Unchecked exits
may remain visible as `Needs checking`, but do not describe the site as ready
for evacuation routing if no verified exit exists. Block impossible route
connections and unresolved drawing errors. Confirmation dialog:
`Make this site live for officers in Nashik City?` Buttons `Back` and
`Yes, make live`. On success `Site is live.` and open S1 centred on the site.
On failure `Site was not made live. Your draft is saved.`

### S12 — Indoor floor view

**Goal:** monitor one building floor and pick a zone. **Entry:** a building
marker on S1 or `Open floor plan` on S9 / S14. **Exit:** S13 or S3; `Back to
live map` -> S1.

```text
+------------------------------------------------------------------------------+
| < Live map | City Hospital | Floor [Ground floor v] | Updated 20:45       |
+---------------------+------------------------------------+-------------------+
| AREAS               | FLOOR PLAN                         | SELECTED AREA     |
| Ambulance entry     | +---------------+ +--------------+ | Waiting area      |
| Waiting area [WATCH]| | Ambulance entry| | Waiting area | | Crowded           |
| Emergency passage   | | [Camera 1]     | | [Camera 2]   | | Camera: Working   |
|                     | +-------+-------+ +-------+------+ | [Open zone]       |
|                     |    Exit: Needs checking           | [Open alert]      |
+---------------------+------------------------------------+-------------------+
| [Show routes] [Show cameras] | Last updated 20:45                         |
+------------------------------------------------------------------------------+
```

Show drawn area names, status, camera icons, gates, and route states. The old
hospital screenshot contains a `0 people` / `0 safe capacity` zone, technical
`ppl/m2`, and a route arrow presented as recommended; replace these with
`Not available`, `Not added`, plain crowd terms, and unverified route text.
When a floor has no current measurements, the floor plan still works, but its
zones show `Crowd level: Unknown`.

### S13 — Indoor zone details

**Goal:** see one selected area without losing the floor. **Entry:** tap area
in S12 list or drawing. **Exit:** S3 if an alert exists; `Back to floor` S12.

```text
+------------------------------------------------------------+
| < Back to floor | Waiting area | [WATCH]                  |
| Crowd level       Crowded                                   |
| People now        Not available                             |
| Safe limit        Not added                                 |
| Last checked      20:40 by Officer Patil                   |
| Camera            Working | Last image 20:45               |
| Exit              Needs checking                            |
| Current alert     Waiting area is crowded                 |
| [Open alert] [See camera] [Report wrong information]        |
+------------------------------------------------------------+
```

The `People now` value is shown only when sourced and recent; if it is an
estimate, prefix `About`. If no alert exists, say `No active alert for this
area` and hide `Open alert`. `See camera` opens S4 with the same place context.
`Report wrong information` uses the S3 correction form.

## E. Relationships and behaviour an implementing AI must preserve

```text
Duty area 1 -> many Sites
Site 1 -> many Floors or map areas
Floor 1 -> many Areas, Gates, Exits, Routes, Cameras
Site 1 -> many Incidents
Incident 1 -> many Evidence records
Incident 1 -> many Plan versions
Plan version 1 -> many Actions -> one or more Teams
Incident 1 -> many Timeline entries -> zero or one Closure
```

### Minimum data fields

| Object | Store at least |
| --- | --- |
| Site | ID, name, duty area, city, type, map position, floor plan(s), draft/live state, revision, created/approved by and at. |
| Area | ID, site/floor ID, name, geometry, status, optional safe limit, source, last observed time. |
| Route / exit | ID, name, endpoints/position, direction, status, verified by and at, status reason. |
| Incident | Permanent ID, site, selected area, urgency, short reason, opened/updated/closed times, current state, source quality. |
| Evidence | Type, source ID, observed time, received time, status, finding, link to media/report, missing or conflicting flag. |
| Plan | Version, incident ID, draft/approved/sent state, action list, editor, approver, timestamps, route checks. |
| Order | Stable order ID, plan version, recipient teams, message, delivery state and time, acknowledgements. |
| Timeline | Actor/team, time, action, note, associated order or evidence. |
| Closure | Outcome, short reason, officer, time, report reference. |

### Status and state transitions

```text
Site:      Draft -> Checked -> Live -> New draft revision -> Live
Incident:  Act now / Watch -> In response -> Closed -> Reopened (logged)
Plan:      Draft -> Reviewed -> Sent -> New draft version if changed
Order:     Pending -> Sent -> Received -> Done / Failed
Route:     Needs checking -> Open / Blocked -> Needs checking when old
```

Do not silently skip `Reviewed` or turn `Pending` into `Sent` merely because
the button was pressed. A failed network request is an unknown or failed
delivery state until confirmed. Preserve history when the state changes.

### What belongs under `Data details`, not on the main screen

Model names, people-per-area figures, raw sensor IDs, camera frame rate, flow
vectors, calibration information, and confidence numbers are for specialist
review. Main screens use a clear summary and source times. The underlying
system must still retain raw values, units, algorithm version, and provenance
for audit and for correcting wrong alerts.

## F. Text inventory for consistent implementation

Use these exact headings/buttons unless the language team later localises the
whole interface. Keep full translations together; do not mix English and
Hindi fragments in a single sentence.

| Place | Heading | Primary action | Secondary action |
| --- | --- | --- | --- |
| S0 | `Sign in with your work account` | `Sign in` / `Open live map` | `Show password` |
| S1 | `Live map` | `Open alert` | `Duty overview` |
| S14 | `Duty overview` | `Open urgent alerts` | `Open full map` |
| S2 | `Alerts in <area>` | `Open alert` | `Back to map` |
| S3 | `What is happening` | `Suggested plan` | `See proof` |
| S4 | `Proof for <place>` | `Suggested plan` | `Back to alert` |
| S5 | `Suggested plan for <place>` | `Review and send` | `Save draft` |
| S6 | `Review before sending` | `Send order` | `Back` |
| S7 | `Response in progress` | `Ask for update` | `Add note` |
| S8 | `Close incident` | `Close incident` | `Back to response` |
| S9 | `Sites in <area>` | `Prepare a site` | `Continue setup` |
| S10 | `Mark the layout` | `Check layout` | `Save draft` |
| S11 | `Check layout` | `Make site live` | `Back and change` |
| S12 | `<site> — <floor>` | `Open zone` | `Back to live map` |
| S13 | `<area name>` | `Open alert` if present | `Back to floor` |

## G. Design review checklist

1. Follow both branches in `userflow.md` with a keyboard and with a mouse.
2. On every page, ask: where am I, what changed, and what do I do next?
3. Replace all placeholder data from the old screenshot with actual data or
   honest `Not available` / `Not added` / `Needs checking` copy.
4. Test three scenarios: crowded outdoor ghat; crowded hospital waiting area;
   quiet site with no alerts or working camera.
5. Test a delayed feed, conflicting reports, unverified exit, failed order,
   saved draft, and permission denied.
6. Check that no `AI` suggestion is presented as a police order before human
   review; check that closed reports preserve their history.
