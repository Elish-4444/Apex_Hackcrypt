# Police crowd safety system — updated user flow

## 1. Purpose and reading guide

This document is the navigation and task flow for the new UI. The video shows a
hand drawn set of screens, arrows, a map / floor plan at the beginning and end,
a central overview, several detail screens, and a separate diagram / preview
branch that returns to the overview. The three supplied screenshots show the
current map alert, critical surge popup, and hospital floor view. The precise
handwritten labels in the video are hard to read; the short labels below are
the proposed final labels, not transcriptions. Where the drawing does not
settle a behaviour, this document makes an explicit design choice.

The main user is a police officer in a control room. Their immediate questions:

1. Where is the problem?
2. How serious is it, and is the information fresh?
3. What should we do now?
4. Who has been told, and what happened next?

An officer should be able to reach an active alert from the home screen in one
click, see a suggested action in one more click, and record a decision without
leaving that incident.

### Words used throughout the UI

| Use this | Meaning | Avoid on officer screens |
| --- | --- | --- |
| Busy | People are gathering, but movement is possible. | Nominal density |
| Crowded | Movement is slow; watch this area. | Elevated density |
| Very crowded | People may be stuck; act now. | People per square metre |
| People moving in | More people are entering than leaving. | Positive inflow rate |
| People moving out | More people are leaving than entering. | Negative inflow rate |
| Time left | Estimated time before an area may become unsafe. | Time to hazard breach |
| Information needs checking | A sensor or report is unclear. | Low confidence / causal differential |
| Route blocked | A road, door, or passage cannot be used. | Vehicular gridlock / choke |
| Open | A route is usable. | Nominal |
| Needs checking | A route has not been confirmed by an officer. | Modelled safe |

The colours always have text beside them: red **Act now**, amber **Watch**, green
**Open / OK**, grey **Unknown**. Do not treat an estimate as a confirmed fact.

## 2. Whole product at a glance

The screen names in brackets are IDs used by `updated_design.md`.

```text
  +----------------------+            +----------------------------+
  | Sign in [S0]         |----------->| Live map / floor plan [S1] |
  +----------------------+            +----+--------+---------+----+
                                         |        |         |
                                    alert|        |overview |prepare site
                                         v        v         v
                                   +-----+--+ +---+-----+ +----+--------+
                                   | Alert  | | Duty    | | Site setup  |
                                   | [S3]   | | [S14]   | | [S9]        |
                                   +--+-----+ +---+----+ +----+--------+
                                      |           |           |
                                      |           v           v
                                      |      Alerts [S2]  Mark [S10]
                                      |           |           |
                                      |           +---> [S3]   v
                                      |                  Check [S11]
                                      v                       |
                                 Evidence [S4]               |
                                      |                       v
                                      +---> [S3]       Live map [S1]

  Alert [S3] -> Plan [S5] -> Review / send [S6] -> Track [S7] -> Close [S8]

  Live map [S1] -> Indoor floor [S12] -> Zone [S13] -> Alert [S3]
```

The live path and preparation path meet at the same map / floor plan. Do not
make officers start from a technical dashboard, a raw graph, or a large popup.

## 3. The navigation rules

```text
TOP BAR:  [Logo] [Duty area v] [Live map] [Duty overview] [Alerts] [Sites]
          [Updated 20:45] [Help] [Officer name]

LIVE VIEW:        map / floor plan (largest area) | selected item panel
INCIDENT WORK:    one incident header stays visible on every step
SITE SETUP:       steps on left | drawing / map in centre | tools on right
SMALL SCREEN:     map / drawing first; selected item opens as a full page
```

- Keep the selected duty area, site, alert, and back destination when navigating.
- `Back` returns to the last screen and keeps map position, filters, and zoom.
- Every alert has one permanent incident ID; show it on the alert and plan.
- Alerts and sites are separate things: a site can have many alerts.
- A police officer may view plans, but only an authorised officer sends orders.
- Prepared site layouts are drafts until an authorised officer makes them live.
- The live map and duty overview must still work if there are no alerts.
- Show `Last updated 20:45` beside live data; if delayed, say `Data is old`.

## 4. First use and normal duty

### 4.1 Sign in and pick the area [S0]

```text
+------------------------------------------------------------+
| Police Crowd Safety                                       |
| Sign in with your work account                            |
| Work ID              [Enter your work ID             ]     |
| Password             [Enter your password            ]     |
|                         [ Sign in ]                        |
|                                                            |
| Choose your duty area [Nashik City                 v]       |
|                         [ Open live map ]             |
+------------------------------------------------------------+
```

If a person has only one duty area, select it automatically. If the connection
is lost, show `Cannot connect right now. Try again.` Do not say a login worked
until the server confirms it.

### 4.2 Live map: start with place and urgency [S1]

```text
+--------------------------------------------------------------------------+
| Nashik City v | LIVE  Updated 20:45 | Duty overview | Alerts (3) | Officer |
+----------------------------------------------+---------------------------+
| [Search a place or alert ID...]  [Map|Floor]  | ACT NOW                 |
|                                              | Ramkund Ghat            |
|               LIVE MAP / FLOOR PLAN          | Very crowded           |
|                                              | Time left: about 8 min |
|   [red alert]     [amber area]               | [ Open alert ]         |
|                                              +---------------------------+
| [Layers] [Zoom + -] [My area]                 | WATCH                   |
|                                              | Panchavati Gate        |
|                                              | [ Open alert ]         |
+----------------------------------------------+---------------------------+
| [Duty overview] [All alerts] [Prepare a site] [Help]                    |
+--------------------------------------------------------------------------+
```

Map pins and list rows show the same alerts. Selecting either highlights both.
`Map | Floor` appears when a prepared indoor plan exists. When no plan exists,
show `Floor plan not added` and a link to site setup, never an empty canvas.

**Branch A:** select a red alert pin/card -> alert detail [S3].

**Branch B:** select `Duty overview` -> summary [S14] -> `All alerts` -> [S2].

**Branch B2:** select `All alerts` directly -> alert list [S2].

**Branch C:** select a hospital / venue -> indoor view [S12].

**Branch D:** select `Prepare a site` -> site setup [S9].

### 4.2a Duty overview: short summary before the list [S14]

The second upper screen in the sketch reads as a card based overview. It is a
simple summary of the selected duty area; every card opens its place or alert.

```text
+--------------------------------------------------------------------------+
| < Live map | Duty overview | Nashik City | Updated 20:45               |
+--------------------------------------------------------------------------+
| [ ACT NOW: 1 ]       [ WATCH: 2 ]       [ ROUTES TO CHECK: 1 ]          |
| [ Open alerts ]      [ Open alerts ]    [ See on map ]                 |
|                                                                          |
| TOP ALERTS                             | QUICK MAP                     |
| Ramkund Ghat      Very crowded          | [red pin] Ramkund            |
| Panchavati Gate  Crowded                | [amber pin] Panchavati       |
| [ All alerts ]                         | [ Open live map ]            |
|                                                                          |
| SITES                                    ACTIONS                        |
| City Hospital [Open floor plan]          [Prepare a site]              |
+--------------------------------------------------------------------------+
```

If there is no reliable route count, show `Routes need checking` without a
number. The duty overview is reachable from the live map and top navigation.


### 4.3 Alert list for more than one problem [S2]

```text
+--------------------------------------------------------------------------+
| Alerts | [Search place or alert ID...] [All v] [Newest v]  [Back to map]  |
+--------------------------------------------+-----------------------------+
| [ACT NOW] Ramkund Ghat  20:45              | Small map of selected area  |
| Very crowded | About 8 min left            |                             |
| [Open alert]                               | Pin and nearby roads        |
|--------------------------------------------|                             |
| [WATCH] Panchavati Gate  20:42             | Last updated 20:45          |
| Crowded | [Open alert]                     |                             |
|--------------------------------------------|                             |
| [INFO] Hospital route  20:38               |                             |
| Route blocked | [Open alert]               |                             |
+--------------------------------------------+-----------------------------+
```

Default sort is `Act now` first, then `Watch`, then newest. Filters: `All`,
`Act now`, `Watch`, `Closed`; optional `Site`. Search by place, alert ID, or
road. Clicking a row opens [S3]. Closing an alert in the list requires opening
its detail and recording a reason; no dismiss by accidental swipe.

## 5. Live incident: assess, decide, act, check

### 5.1 Open an alert [S3]

```text
+--------------------------------------------------------------------------+
| < Alerts  | ACT NOW  | Ramkund Ghat | ID INC-... | Updated 20:45          |
+----------------------------------------------+---------------------------+
| MAP / FLOOR PLAN: highlighted area           | WHAT IS HAPPENING         |
| crowd direction arrows; open/blocked routes  | Very crowded             |
| camera marker; a clear scale / legend        | More people moving in    |
|                                              | About 8 min left*        |
|                                              |                           |
|                                              | Why we think this:       |
|                                              | Camera + officer report  |
|                                              | [ See proof ]            |
|                                              |                           |
|                                              | [ See suggested plan ]   |
|                                              | [ Mark information wrong]|
+----------------------------------------------+---------------------------+
| * Estimate only. Confirm conditions on the ground.                       |
+--------------------------------------------------------------------------+
```

The number of people may be shown as a second line (`About 18,400 people`) if
reliable, but the simple status appears first. The time estimate is hidden if
there is insufficient data; show `Time left: Cannot estimate` instead. Do not
show false precision such as `8.3 minutes`.

`See proof` -> [S4]. `See suggested plan` -> [S5]. `Mark information wrong`
opens a reason form with `What is wrong?`, `What did you see?`, and `Submit`;
the report is logged, not silently overwritten.

### 5.2 Check proof without leaving the incident [S4]

```text
+--------------------------------------------------------------------------+
| < Back to alert | Proof for Ramkund Ghat | Updated 20:45                 |
+----------------------------------------+---------------------------------+
| [Live camera if allowed]               | WHY THIS ALERT?                 |
| If unavailable: Camera is not working. | Camera: Crowd looks very full.  |
| Last working image: 20:41              | Gate count: More entering.      |
|                                        | Officer report: Awaiting check. |
| [Camera] [Gate count] [Officer report] |                                 |
|                                        | [Mark a source wrong]           |
+----------------------------------------+---------------------------------+
| [ Back to alert ]          [ See suggested plan ]                         |
+--------------------------------------------------------------------------+
```

Show source time and status separately; no invented stream, sensor result, or
AI percentage. A missing feed says `Camera is not working` / `No camera added`.
If sources disagree, show `Reports do not match. Check the area before acting.`
The officer can still call for a ground check.

### 5.3 See a suggested plan [S5]

```text
+--------------------------------------------------------------------------+
| < Alert | Suggested plan | Ramkund Ghat | DRAFT                            |
+-------------------------------------------+------------------------------+
| STEP 1  Slow entry at Gate 2              | MAP / FLOOR PLAN             |
| Suggested for: Gate team                  | Gate 2 [marked]             |
| [ ] Confirm gate is safe to control       | Open exit [marked]          |
|-------------------------------------------| Blocked road [marked]       |
| STEP 2  Keep the open exit clear          |                              |
| Suggested for: Route team                 | Route check: Needed         |
| [ ] Confirm the exit is open              |                              |
|-------------------------------------------|                              |
| STEP 3  Ask nearby team to check area     |                              |
| [ ] Confirm people can move out safely    |                              |
+-------------------------------------------+------------------------------+
| [ Change plan ] [ Review and send ]                                      |
+--------------------------------------------------------------------------+
```

A suggestion is not an order. Each step contains plain language, one place,
the responsible team, and a required check. If a route is not confirmed open,
mark it `Needs checking`; do not call it safe. `Change plan` allows editing the
step text and selected place and logs the change.

### 5.4 Approve and send orders [S6]

```text
+--------------------------------------------------------------------------+
| Review plan | Ramkund Ghat | ID INC-...                                 |
+--------------------------------------------------------------------------+
| 3 actions             2 routes checked       1 route needs checking    |
| [!] Gate 2 has not been checked on the ground.                         |
|                                                                          |
| Send to [Select team v]  (required)                                     |
| Message [Slow entry at Gate 2. Keep the east exit clear.          ]     |
|         [Please report back when done.                              ]     |
|                                                                          |
| [ ] I checked the place and route details.                              |
| [ ] I understand this will send an order to the selected team.         |
|                                                                          |
| [ Back to plan ]                          [ Send order ]               |
+--------------------------------------------------------------------------+
```

Only an authorised user sees an enabled `Send order`. A second confirmation
names the team and exact action. Sending creates an audit record with sender,
time, recipients, plan version, and delivery status. If sending fails, keep the
draft and say `Order was not sent. Try again.` Never show `Sent` based on a
button click alone.

### 5.5 Track and close [S7 -> S8]

```text
+--------------------------------------------------------------------------+
| Response in progress | Ramkund Ghat | Last updated 20:49               |
+--------------------------------------------+-----------------------------+
| 20:47 Order sent to Gate Team               | LIVE MAP / FLOOR PLAN       |
| 20:48 Gate Team received it                 | Team and route markers      |
| 20:49 Gate 2 checked: open                  |                             |
| [Ask for update] [Add note]                 | [Open alert]                |
| [Change plan] [Close incident]              |                             |
+--------------------------------------------+-----------------------------+
```

If there is no reply: `No reply from Gate Team yet`; offer `Call team` only if
a number is available and the product actually supports calls. A changed plan
goes through review and approval again. `Close incident` [S8] requires an
outcome and short reason, e.g. `Crowd cleared`, `Handed to another team`, or
`False alert`, plus free text `What happened?`. A closed incident is read only;
reopening must be explicit and logged. A short report can then be downloaded.

## 6. Indoor place: building and zones

```text
Live map [S1] -> select a building -> Indoor view [S12]
                                              |
                            select a zone ---+--> Zone details [S13]
                                              |
                       if zone has an alert --+--> Alert detail [S3]
```

```text
+--------------------------------------------------------------------------+
| < Live map | City Hospital | Floor [Ground floor v] | Updated 20:45     |
+--------------------+----------------------------------+------------------+
| AREAS              | FLOOR PLAN                       | SELECTED AREA    |
| Ambulance entry    | [A] Ambulance entry              | Waiting area     |
| Waiting area  (!)  |  -> clear passage -> [B]          | Crowded          |
| Emergency passage  | [B] Waiting area                 | Camera: Working  |
|                    | doors, exits, cameras, routes    | [Open alert]     |
+--------------------+----------------------------------+------------------+
```

Select the floor, then zone. [S13] shows `Area name`, `Status`, `People now`
only if reliable, `Last checked`, `Camera`, `Open exits`, `Blocked exits`,
`Current alert`, and a `Back to floor` action. If a zone has no capacity set,
say `Safe limit: Not added`, never `0 people`.

## 7. Prepare a site: drawing branch of the video

The hand drawn flow shows a separate diagram editor and a preview feeding the
main overview. Treat this as site preparation. It can start before an event or
be updated by an authorised officer during an event. Live changes require
another review.

### 7.1 Create site [S9]

```text
Sites -> [Prepare a site] -> Enter place -> Add map / floor plan
                                  |                 |
                                  |                 v
                                  |       Mark areas and routes [S10]
                                  |                 |
                                  v                 v
                              Draft saved -> Check layout [S11]
                                                     |
                              Needs changes <--------+--------> Make live
                                                                   |
                                                                   v
                                                           Live map [S1]
```

Required fields: `Site name`, `City / district`, `Type of place` (`Open area`,
`Building`, `Both`), `Duty area`, and one map location or floor plan. For a
building, add `Floor name`. Optional: event name, date and time, contact team.
Auto save drafts with clear `Saved at 20:45` / `Not saved` status.

### 7.2 Mark the layout [S10]

```text
+--------------------------------------------------------------------------+
| < Sites  | Step 2 of 3: Mark the layout | Site: City Hospital | DRAFT  |
+--------------------+------------------------------------+----------------+
| ITEMS              | MAP / FLOOR PLAN                   | ADD OR EDIT    |
| Areas (2)          | [Area A] -- route --> [Area B]      | [Add area]     |
| Gates (1)          |   [Gate]      [Exit]                | [Add gate]     |
| Exits (1)          | [Camera]                            | [Add exit]     |
| Routes (1)         |                                    | [Draw route]   |
| Cameras (1)        | [Zoom] [Undo] [Redo]              | [Add camera]   |
+--------------------+------------------------------------+----------------+
| [Save draft]                                    [Check layout]           |
+--------------------------------------------------------------------------+
```

Each item needs a name and a location on the drawing. A route needs a start,
end, direction (`Both ways`, `Entry only`, `Exit only`), and status (`Open`,
`Blocked`, `Needs checking`). The editor must not invent a path between
disconnected items. Officers can add and edit items from a visible list as well
as by clicking the drawing; do not require precise drawing skills.

### 7.3 Check and publish [S11]

```text
+--------------------------------------------------------------------------+
| Check layout | City Hospital | DRAFT                                   |
| [PASS] Site name and place added                                       |
| [PASS] 2 areas and 1 exit marked                                       |
| [CHECK] Is the exit open?                                               |
| [CHECK] Does every public area have a way out?                          |
|                                                                          |
| Small preview of map / floor plan with item names                       |
|                                                                          |
| [Back and change]                     [Make site live]                  |
+--------------------------------------------------------------------------+
```

`Make site live` is enabled only after required fields and checks are done and
an authorised officer confirms. The live map opens on this site. A future
edit creates a draft revision; the existing live map remains until the revision
is approved. If the video intended the diagram as a generic workflow builder,
the same draft -> check -> live pattern still applies, but its node types and
execution rules must be confirmed before implementation.

## 8. Important non-happy paths

| Situation | What the officer sees | Safe next step |
| --- | --- | --- |
| No alerts | `No active alerts in this area.` | Continue monitoring; open map. |
| No site layout | `No floor plan has been added.` | `Prepare a site`. |
| Unknown crowd level | `Crowd level: Unknown.` | `Ask team to check`. |
| Old or missing camera | `Camera not available. Last image at 20:41.` | Look at other proof; request a check. |
| Reports conflict | `Reports do not match.` | Verify with a person on site. |
| No verified exit | `No exit has been confirmed open.` | Check a route before sending an evacuation order. |
| Connection lost | `You are offline. Live data may be old.` | Do not show stale values as live; retry. |
| Send failed | `Order was not sent.` | Retry; draft and notes remain. |
| No permission | `You can view this plan. Only a duty officer can send orders.` | Ask a duty officer to review. |
| No estimate | `Time left: Cannot estimate.` | Act on the visible alert and ground report. |

## 9. Navigation and acceptance checks

1. An officer can go `Live map -> alert -> proof -> alert -> plan -> send
   -> response -> close` without losing the incident or map position.
2. An officer can go `Live map -> indoor building -> floor -> zone -> alert`.
3. An authorised user can go `Sites -> create -> mark -> check -> make live ->
   live map` and can return to a saved draft.
4. Every map marker has a matching text row. Every route state is written in
   words. A colour alone never carries the message.
5. A missing value never becomes `0`, `safe`, `open`, or `live` by default.
6. A plan is always visibly `DRAFT` until a human reviews and sends it.
7. Each meaningful action records the person, time, site, incident, and change.
8. The current UI's camera placeholder never pretends to be a live stream.
9. Labels and steps are short enough to understand without specialist training.

See `updated_design.md` for exact fields, controls, copy, states, and layouts.
