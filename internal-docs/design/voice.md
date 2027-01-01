# Survivor Pool voice guide

Version 1, 2026-12-12. Updated 2026-12-18 (format names, middle-dot metadata, empty Table title, Home and QR copy). Covers every word the product shows: screens, toasts, sheets, errors, push notifications and email. Visual rules are in `design-system.md`. Finding IDs (C1, CP6...) refer to `audit-2026-12-12.md`.

## 1. Tone

- **Plain and confident.** Say what happened and what to do next, then stop. Think of the friend who runs the pool well: knows the football, keeps it short, never hypes.
- **Calm about good and bad news.** A win is "+3 points", not "Great pick!". A loss is "No points this week", not "Unlucky!".
- **Talk to "you".** Never blame the user ("You entered an invalid code"); describe the situation ("That code doesn't match a pool").
- **British and Irish English.** colour, favourite, organise, cancelled, licence (noun). Football words as fans use them: match, kick-off, table, draw.
- **No filler.** No "Please", "successfully", "Oops", "Uh oh", "Whoops", "awesome", "journey", "start competing", "Let's go". No emoji.

## 2. Word list

| Use | Not | Notes |
|---|---|---|
| Survivor Pool | SurvivorPool, Survivor pool, survivorpool | The product. Two words, both capitalised. |
| pool | league, group, session | The thing people join. |
| Points (format) | league mode, league pool, points-only | The format where you score points. Format label everywhere: "Points". In a sentence: "a points pool". |
| Survivor (format) | lives pool, lives mode, elimination pool | The format with lives. Format label everywhere: "Survivor". In a sentence: "a survivor pool"; next to the product name prefer "survivor format" to avoid "Survivor Pool survivor pool". "Lives pool" is banned in UI, push and email (Michael, 2026-12-18). |
| invite code | session code, pool code, 6-character code | "Invite code" in labels, "code" on second mention. |
| admin | creator, owner, organiser | The person who created the pool. Pill: "Admin". |
| player | member, user, participant | People in a pool. "8 players". |
| pick (noun and verb) | selection, choice, select, submit | "Make your pick", "Pick saved", "Pick a team". |
| gameweek | game week, GW, round, matchweek | One word. Capital G when it starts a sentence or is followed by a number: "Gameweek 15", "this gameweek". "GW15" only in table column headers, pickers and Pick tab team cells ("1 left · GW31") where space forces it, never in sentences, toasts or push. |
| double week | Double Week, double-week, DW | Lower case, two words. "Double weeks left: 2". |
| table | standings, leaderboard, rankings | The ranked list of players. Tab label: "Table". |
| match | fixture, game | "That match has already kicked off". |
| kick-off (noun), kick off (verb) | KO, kickoff | "Kick-off 15:00", "Arsenal kick off at 15:00". |
| won, drew, lost | W, D, L in sentences | Letters only inside result badges. |
| missed pick | NP, no pick, skipped | "You missed Gameweek 15". |
| lives, life | hearts, health | "2 lives left", "1 life left". |
| out | eliminated, knocked out | Pill: "Out". Sentence: "You're out of PL Pool." |
| points, pts | pts in sentences | "pts" only in table columns and pills. |
| competition | league (for the thing you pick when creating) | "Premier League" is a competition. Users can still say league; the UI says competition so cups fit. |
| sign in, sign out, create account | log in, log out, login, sign up, register | |
| email | e-mail, Email address | |
| username | user name, display name | |
| Help | Help & FAQ, FAQ | |
| Terms of use | Terms of Service | Links to the hosted page. |
| Try again | Retry, Please try again | |
| picture (a pool's), photo (a person's) | pool image, logo, icon, avatar, pool photo | "Pool picture" for the image that stands for a pool (Michael, 2027-01-01); "Profile photo" for a person. The sources in the chooser stay "Take photo" / "Choose photo" for both; the remove option names the thing: "Remove picture" / "Remove photo". Rows and buttons: "Add picture" / "Change picture", matching "Add photo" / "Change photo". |

Team names: shown exactly as they are today (Michael, 2026-12-12). Full names stay full names, 3-letter codes stay codes. In sentences (toasts, push, email) use the full name from the API.

## 3. Capitalisation

- **Sentence case everywhere:** screen titles, tab labels, buttons, field labels, section headers, toasts, sheet titles, push titles, email subjects. "Change password", "Invite code", "Pick saved".
- **Proper nouns keep their capitals:** Survivor Pool, Premier League, League of Ireland, team names, "Gameweek 15", the days of the week.
- **Pool names and usernames are shown exactly as the user typed them** ("PL POOL", "nosa"). Never re-case them.
- **No ALL CAPS labels**, no letter-spaced overlines.

## 4. Punctuation and numbers

- **No exclamation marks.** Anywhere.
- **Full stops:** on full sentences (toast detail lines, body text, helper text, errors, push bodies, email). Not on titles, headings, buttons, labels, pills, or a toast title that is a fragment ("Code copied").
- **Dashes:** no dash as a separator or aside in sentences. Write two sentences instead. The en dash (–) appears only in scores, with no spaces: "2–1". Ranges are written out: "1 to 5".
- **Minus sign** (−, U+2212) for negative numbers in tables: "−3". Positive deltas keep "+".
- **Middle dot** (·, spaces either side) is the one separator for compact metadata lines of two or three short facts: "Survivor · 8 players", "3 lives left · 1st", "12 points · 3rd", "Premier League · Points". Never in sentences, toasts, push or email, and never a comma or dash in its place in these lines.
- **No typed bullets** (•) and no markdown asterisks. Lists are list rows.
- **Ellipsis:** the single character (…), only for text the system truncates. No "Loading…" text: skeletons and button spinners replace it (C20).
- **Apostrophes and quotes:** typographic in UI strings: ’ and “ ”. Straight quotes only in code.
- **Numbers:** always numerals ("2 lives", "1 point", "8 players"). Pluralise correctly: "1 point", "1 life", "1 double week".
- **Points:** "+3 points" for a gain, "No points" for zero, "37 pts" only in tables and pills.
- **Times:** follow the device's 12/24-hour setting. Examples here use 24-hour. Day format: "Sat 14 Dec", "Saturday at 12:30". In push notifications, times are UK and Ireland time (see 9.5).
- **Ordinals:** "1st", "2nd", ties "=2nd".
- **Ampersands:** not in copy. "Help", not "Help & FAQ".

## 5. Toasts

A toast reports something that just happened. It is never a question and never needs a reply. Specs: `specs/toast-and-confirm-sheet.md`.

**Structure:** title (what happened, a fragment, no full stop) + optional detail (one sentence, full stop) + optional action ("Undo").

| Type | When | Title pattern | Detail |
|---|---|---|---|
| Success | An action finished | Noun + past participle: "Pick saved", "Code copied", "Profile saved" | Only if it adds a fact: "Arsenal for Gameweek 15." |
| Undo | A reversible action finished | Same as success | Optional. Action label "Undo" |
| Error | An action failed | "Couldn't" + verb + object: "Couldn't save your pick" | The mapped reason from section 6: "That match has already kicked off. Pick another team." |
| Info | A neutral notice | Short fact: "Two picks max" | Optional sentence |

Examples:

| Situation | Title | Detail | Action |
|---|---|---|---|
| First pick saved | Pick saved | Arsenal for Gameweek 15. | - |
| Pick changed | Pick changed | Chelsea for Gameweek 15. | - |
| Pick moved from another gameweek | Pick moved | Liverpool for Gameweek 19. Gameweek 28 needs a new pick. | - |
| Pick removed (Remove pick) | Pick removed / Picks removed | Gameweek 19 has no pick. (none if a kicked-off pick stays) | Undo |
| Double week saved | Double week saved | Arsenal and Brighton for Gameweek 15. | - |
| Double week turned off | Double week off | Your second pick for Gameweek 15 is removed. | Undo (only while the removed pick's match hasn't kicked off) |
| Code copied | Code copied | - | - |
| Joined a pool | You joined PL Pool | - | - |
| Left a pool | You left PL Pool | - | - |
| Pool deleted | PL Pool deleted | - | - |
| Profile saved | Profile saved | - | - |
| Password changed | Password changed | - | - |
| Profile photo set or removed | Profile photo updated / Profile photo removed | - | - |
| Profile photo failed | Couldn’t save your photo / Couldn’t remove your photo | (mapped reason) | - |
| Pool picture set or removed (admin) | Pool picture updated / Pool picture removed | - | - |
| Pool picture failed (admin) | Couldn’t save the picture / Couldn’t remove the picture | (mapped reason) | - |
| Camera or library couldn't open | Couldn’t open your photos | Allow camera access for Survivor Pool in Settings. (only our own messages, never a library error) | - |
| Pool pinned or unpinned (holding a Home card) | PL Pool pinned / PL Pool unpinned | - | - |
| Pin failed | Couldn’t pin the pool / Couldn’t unpin the pool | (mapped reason) | - |
| Picture or photo reported | Report sent | Thanks for letting us know. | - |
| Notification setting failed | Couldn't update notifications | Check your connection and try again. | - |
| Pick failed, offline | Couldn't save your pick | Check your connection and try again. | - |
| Admin saved a pick | Pick saved for nosa | nosa now has 37 points. | - |

Rules:
- One toast per action. A successful navigation plus a toast is fine; two toasts is not.
- Validation never goes in a toast (section 6.1).
- Never show raw server text, status codes, "Error" or "[object Object]" (C6).

## 6. Errors

### 6.1 Inline validation

Shown under the field, after the user leaves it or submits. Short imperative sentence with a full stop, saying what to do.

| Field | Problem | Message |
|---|---|---|
| Email | Empty | Enter your email. |
| Email | Not an email | Enter a valid email, like name@example.com. |
| Password (sign in) | Empty | Enter your password. |
| New password | Too short | Use at least 8 characters. |
| Confirm password | Mismatch | Passwords don't match. |
| New password | Same as current | Choose a password you haven't used here. |
| Current password | Wrong (server) | That's not your current password. |
| Username | Empty | Enter a username. |
| Username | Taken (server) | That username is taken. Try another. |
| Email | In use (server) | An account already uses this email. Sign in instead. |
| Pool name | Empty | Give your pool a name. |
| Invite code | Fewer than 6 characters | Invite codes have 6 letters and numbers. |
| Invite code | Not found (server) | That code doesn't match a pool. Check it and try again. |
| Reset code | Wrong length | Enter the 6-digit code from the email. |
| Reset code | Wrong or expired (server) | That code is wrong or has expired. Request a new one. |
| Delete account confirm | Doesn't match | Type your username exactly as shown. |

Sign in failure (wrong credentials) is a form-level message above the Sign in button, not under a field, so it doesn't reveal which one was wrong: "Email or password is wrong."

Password rule: recommend one rule everywhere, "At least 8 characters", which the backend already enforces for reset and change. Drop the client-only upper case / lower case / number checks on Change password and raise signup from 6 to 8. Needs Michael's OK (it changes behaviour); the copy above assumes it.

### 6.2 Server and network errors

`src/api/errors.js` exports `describeError(error)`. It returns `{ kind, message, field? }`. Raw text goes to logs only.

Generic cases:

| Condition | kind | message |
|---|---|---|
| No response (offline, DNS, timeout) | `offline` | Check your connection and try again. |
| 401 on any call except sign in | `session` | Your session has expired. Sign in again. (then go to Sign in) |
| 403 | `forbidden` | You don't have access to that any more. |
| 404 | `notFound` | That's no longer available. |
| 422 (any shape, including array `detail`) | `invalid` | Something in that form isn't right. Check it and try again. |
| 429 | `rateLimited` | Too many tries. Wait a minute and try again. |
| 500 to 599 | `server` | Something went wrong on our side. Try again in a minute. |
| Anything else | `unknown` | Something went wrong. Try again. |

Known server messages (match on the `detail` text, case-insensitive; `{N}` and `{team}` are captured):

| Backend `detail` | Message | Shown as |
|---|---|---|
| Invalid session code | That code doesn't match a pool. Check it and try again. | Field: invite code |
| Invalid credentials (login `message`) | Email or password is wrong. | Form error |
| This account signed up with Google and has no password set | This account uses Google. Choose Continue with Google. | Form error |
| Current password is incorrect | That's not your current password. | Field |
| Email already in use | An account already uses this email. Sign in instead. | Field |
| Username already taken | That username is taken. Try another. | Field |
| Username can't be empty | Enter a username. | Field |
| Invalid or expired code | That code is wrong or has expired. Request a new one. | Field |
| Couldn't send the reset email, please try again | We couldn't send the email. Try again in a minute. | Form error |
| Password reset is temporarily unavailable | Password reset isn't available right now. Try again later. | Form error |
| Google email is not verified / Apple email is not verified | Verify your email with Google (or Apple) first, then try again. | Form error |
| Apple did not provide an email for this sign-in | Apple didn't share an email. Try again, or sign in with email. | Form error |
| Invalid Google token / Invalid Apple token | Sign-in didn't complete. Try again. | Form error |
| Cannot pick a fixture that has already started / Cannot pick for a fixture that has already started / Cannot update pick after the fixture has started | That match has already kicked off. Pick another team. | Toast detail |
| You've already picked this team the maximum of {N} times in this pool. / You've already picked this team {N} times. | You've already picked this team {N} times. Pick another team. | Toast detail |
| You already have a pick for gameweek {N} / You've already made a pick for gameweek {N}. | You already have a pick for Gameweek {N}. | Toast detail |
| Your double week picks must be from different matches. / Gameweek {N}'s two picks must be from different matches | Pick two teams from different matches. | Toast detail |
| A double week needs exactly two picks | Pick two teams for a double week. | Toast detail |
| You have no double weeks left in this pool | You've used all your double weeks. | Toast detail |
| Double week is already on for gameweek {N} | Double week is already on for Gameweek {N}. | Toast detail |
| Both of this week's picks have already kicked off | Both matches have kicked off, so this double week can't be changed. | Toast detail |
| Gameweek {N} has already finished picking | Gameweek {N} has already started. | Toast detail |
| User has no lives left in this pool | You're out of this pool, so you can't pick. | Toast detail |
| You are not a member of this pool / User is not a member of this pool | You're not in this pool any more. | Toast detail |
| Pool not found | This pool no longer exists. | Toast detail, then go back |
| This member has no double weeks left | They've used all their double weeks. | Toast detail (admin) |
| They've already used {N} double weeks - set at least {N} / A member has already used {N} double weeks… | They've already used {N} double weeks. Set {N} or more. | Field (admin stepper) |
| A pool can have at most {N} double weeks / A member can have at most {N} double weeks | The most allowed is {N}. | Field (admin stepper) |

Any other 400 falls back to the screen's own message ("Couldn't save your pick. Try again."), never the raw detail.

Rule for the backend going forward: new `detail` strings are written to this guide (sentence case, full stop, no dash), so the app can pass them through after review. Until then, the app maps.

### 6.3 Load failures

A screen that can't load its data shows the error empty state (section 7), not a toast and not a blank screen (E1, E2).

| Case | Title | Body | Action |
|---|---|---|---|
| Offline | You're offline | Check your connection and try again. | Try again |
| Server error | Couldn't load PL Pool | Something went wrong on our side. Try again in a minute. | Try again |
| Pool gone | This pool no longer exists | The admin may have deleted it. | Back to pools |
| Partial failure (content already on screen) | Toast: "Couldn't refresh" | Check your connection and try again. | - |

## 7. Empty states

Title says what's missing, body says what happens next or what to do, action does it. Sentence case, no exclamation marks.

| Screen | Title | Body | Action |
|---|---|---|---|
| My pools, none | No pools yet | Join a friend's pool with an invite code, or create your own. | Join a pool (primary), Create a pool (text) |
| Archived pools, none | No finished pools | Pools appear here when their season ends. | - |
| Summary, no picks yet this gameweek | Nobody has picked yet | Picks for Gameweek 15 appear here once players make them. | Make your pick (if you haven't) |
| Table, teams view, team never picked | Not picked yet | - | - (inline, in the row) |
| Pick, gameweek not open | Gameweek 16 opens after Gameweek 15 | You can pick from Sat 14 Dec. | - |
| Player picks, none | No picks yet | nosa's picks appear here after each gameweek starts. | - |
| Competition list, failed | Couldn't load competitions | Check your connection and try again. | Try again |
| Search, no results | No competitions match “{query}” | Check the spelling, or clear the search. | Clear search |
| Players or pools search, no results | No players match “{query}” / No pools match “{query}” (Summary picks: No players or teams match “{query}”) | Check the spelling, or clear the search. | Clear search |

The Table has no empty state (Michael, 2026-12-18): before any results the Players and Teams tables list everyone at 0, alphabetically, with "–" in the rank column, and fill in as results come.

## 8. Confirmation sheets

Only before destructive or irreversible actions. Normal actions (picking, a double week) are not confirmed; they are made reversible.

Agreed exceptions, all on the primary (not destructive) sheet: moving a pick from another gameweek, because it leaves that gameweek empty (Michael, 2026-12-29); picking both teams from one match; reporting a picture or photo, because it goes to a person (2027-01-01).

**Structure:**
- Title: the question as a short statement, "Leave PL Pool?"
- Body: one or two sentences on what is lost, plain facts.
- Destructive button: verb + object, "Leave pool".
- Cancel: always "Cancel".

| Action | Title | Body | Confirm | Notes |
|---|---|---|---|---|
| Leave pool | Leave PL Pool? | Your picks and points in this pool will be deleted. You can rejoin with the invite code, but you'll start from zero. | Leave pool | |
| Delete pool (admin) | Delete PL Pool? | This removes the pool for all 8 players, with every pick and result. It can't be undone. | Delete pool | |
| Delete account | Delete your account? | This deletes your account, every pool you're admin of, and all your picks and stats. It can't be undone. | Delete account | Type-to-confirm: label "Type {username} to confirm". One sheet, no second confirmation. |
| Move a pick | Move Liverpool to Gameweek 19? | You’ve picked them for Gameweek 28. Moving them leaves Gameweek 28 without a pick. | Move pick | Primary sheet. Error: "Couldn’t move your pick." |
| Report a pool picture | Report this picture? | We’ll look at it and take it down if it’s offensive. The admin won’t know who reported it. | Report | Primary sheet (nothing of the user's is lost, but it sends a report to a person, so it is confirmed). Error: "Couldn’t send the report." |
| Report a player's photo | Report nosa’s photo? | We’ll look at it and take it down if it’s offensive. They won’t know who reported it. | Report | As above. |
| Admin: replace a double-week pick | Replace both picks for Gameweek 15? | Saving changes nosa's points for the whole season. | Save picks | Only if the admin flow still needs it after the double-week branch merges. |

Error inside a sheet (shown above the buttons): "Couldn't leave the pool. Check your connection and try again."

## 9. Push notifications

**Title:** the pool name as typed ("PL POOL"). **Body:** one or two sentences, full stops, no emoji, no "GW", no W/D/L letters, no middle dots, no exclamation marks. Scores with an en dash. Team names in full.

### 9.1 Results, points pool

| Result | Body |
|---|---|
| Win | Arsenal beat Everton 2–1. +3 points. |
| Draw | Arsenal drew 1–1 with Everton. +1 point. |
| Loss | Arsenal lost 1–2 to Everton. No points this week. |
| Missed pick | You missed Gameweek 15. No points this week. |

Score order is always the picked team first: "lost 1–2 to Everton", not "lost 2–1".

### 9.2 Results, survivor pool

| Result | Body |
|---|---|
| Win | Arsenal beat Everton 2–1. You're safe this week. |
| Draw | Arsenal drew 1–1 with Everton. You're safe this week. |
| Loss, lives left | Arsenal lost 1–2 to Everton. You lose a life, 2 left. |
| Loss, last life | Arsenal lost 1–2 to Everton. That was your last life, so you're out. |
| Missed pick, lives left | You missed Gameweek 15 and lose a life. 2 left. |
| Missed pick, last life | You missed Gameweek 15. That was your last life, so you're out. |
| Pool decided, you won | You're the last player standing. You've won PL POOL. |

### 9.3 Double week (points pools only)

| Case | Body |
|---|---|
| Both results in | Double week: Arsenal beat Everton 2–1, Brighton drew 0–0 with Fulham. +4 points. |
| First of two results | Double week: Arsenal beat Everton 2–1. +3 points so far. Brighton play Sunday. |
| Second result later | Double week: Brighton drew 0–0 with Fulham. +4 points for Gameweek 15. |

### 9.4 Reminders

Title is the pool name. The time is the first kick-off of the gameweek.

| When | Body |
|---|---|
| About 24 hours before | Gameweek 15 starts Saturday at 12:30. You haven't picked yet. |
| About 4 hours before | Gameweek 15 starts at 12:30 today. Make your pick before then. |
| Daily nudge (earlier days) | Gameweek 15 starts Saturday at 12:30. You haven't picked yet. |
| Double week available (optional, later) | You have 2 double weeks left. Gameweek 15 starts Saturday at 12:30. |

All three reminder types use the same title, so they read as one series (C3).

### 9.5 Times in push

The backend doesn't know each user's time zone. Both launch competitions are in the UK and Ireland, which share a clock, so push times are written in Europe/London time with no zone label. If a competition outside that zone is added, either store the device time zone with the push token or drop the clock time ("starts in about 4 hours").

## 10. Password reset email

**From:** Survivor Pool
**Subject:** Your Survivor Pool reset code

Plain text (and the fallback for the HTML version):

```
Hi Michael,

Your code to reset your Survivor Pool password is:

482913

It works for 15 minutes. Enter it in the app on the Reset password screen.

If you didn't ask for this, you can ignore this email. Your password won't change.

Survivor Pool
```

HTML version: the same text; the code on its own line in 32px semibold, tabular figures, letter spacing 2px; the wordmark in brand pitch green `#0B3D27` at the top; no images required. Signed "Survivor Pool" with no dash (C18). The greeting uses the first name if set, else the username.

The expiry stays relative ("works for 15 minutes") because the server doesn't know the reader's time zone.

## 11. Rewrites of the audited copy

Before → after for every copy finding in the audit (C1 to C22) and the Create Pool copy (CP). "Remove" means the string goes with no replacement.

### C1 Result push

| Before | After |
|---|---|
| Title "Pick result" | Title: pool name, e.g. "PL POOL" |
| your pick (Arsenal) won gameweek 12 in PL POOL - +3 points! | Arsenal beat Everton 2–1. +3 points. |
| your pick (Arsenal) drew in gameweek 12 of PL POOL - +1 point. | Arsenal drew 1–1 with Everton. +1 point. |
| your pick (Arsenal) lost in gameweek 12 of PL POOL. | Arsenal lost 1–2 to Everton. No points this week. |
| your pick (Arsenal) lost in gameweek 12 of PL POOL and you lost a life. | Arsenal lost 1–2 to Everton. You lose a life, 2 left. |
| You missed gameweek 12 in PL POOL and scored 0 points. | You missed Gameweek 12. No points this week. |
| You missed gameweek 12 in PL POOL and lost a life. | You missed Gameweek 12 and lose a life. 2 left. |

### C2 Double-week push

| Before | After |
|---|---|
| ⚡ Double week (GW11, PL POOL): Coventry W, Manchester City D · +4 pts | Double week: Coventry beat Watford 3–2, Manchester City drew 1–1 with Arsenal. +4 points. |
| ⚡ Double week pick (GW11, PL POOL): Coventry W · +3 pts | Double week: Coventry beat Watford 3–2. +3 points so far. Manchester City play Sunday. |

### C3 Reminder push

| Before | After |
|---|---|
| Pick reminder / Don't forget to make your gameweek 15 pick in PL POOL - kickoff is in about 24 hours. | PL POOL / Gameweek 15 starts Saturday at 12:30. You haven't picked yet. |
| Last chance to pick / Gameweek 15 kicks off in about 4 hours and you haven't picked yet in PL POOL. | PL POOL / Gameweek 15 starts at 12:30 today. Make your pick before then. |
| Still time to pick / You still haven't made your gameweek 15 pick in PL POOL. | PL POOL / Gameweek 15 starts Saturday at 12:30. You haven't picked yet. |

### C4 Help (replaces the Help & FAQ alert)

A Help screen with expandable questions. Answers depend on the formats the user is in.

| Before | After |
|---|---|
| Help & FAQ | Help |
| Frequently Asked Questions | Remove (the screen title is enough) |
| • How do I make a pick? Go to your pool and tap "Make Pick" to select a team. | **How do I pick?** Open a pool and go to the Pick tab. Choose a team playing that gameweek, then confirm. |
| • What happens if my team loses? You lose one life. When all lives are gone, you're eliminated. | **What happens if my team loses?** In a points pool you score nothing that week. In a survivor pool you lose a life, and when your lives run out you're out. |
| (missing) | **How are points scored?** 3 points for a win, 1 for a draw, none for a loss or a missed pick. |
| (missing) | **What if I forget to pick?** A missed week counts as a loss. |
| (missing) | **Can I pick the same team twice?** Each pool sets how many times you can pick a team. You'll see it on the Info tab. |
| (missing) | **What's a double week?** In points pools, you can pick two teams in one gameweek and score both. Your pool sets how many you get. |
| • Can I change my pick? Yes, until the deadline for that gameweek. | **Can I change my pick?** Yes, until your team's match kicks off. |
| • How do I invite friends? Share your pool's session code with them. | **How do I invite friends?** Open the pool, go to Info and tap Share invite. They enter the invite code under New pool, or scan the QR code (Info, Show QR code). |
| For more help, contact support! | Still stuck? Email us and we'll get back to you. (row: Email support) |

### C5 Terms

| Before | After |
|---|---|
| Terms of Service (alert with bullets) | Row "Terms of use", opens the hosted page |
| Full terms available at survivorpool.app/terms (coming soon) | Remove |

### C6 Raw errors

| Before | After |
|---|---|
| Network Error | Check your connection and try again. |
| Request failed with status code 500 | Something went wrong on our side. Try again in a minute. |
| [object Object] | Something in that form isn't right. Check it and try again. |
| An unexpected error occurred | Something went wrong. Try again. |
| Any FastAPI `detail` | Mapped per section 6.2 |

### C7 Toasts

| Before (file) | After |
|---|---|
| Pick Submitted! / Your pick for Gameweek 15 is locked in (PoolDetail) | Pick saved / Arsenal for Gameweek 15. |
| Second Pick Submitted! / Your double week for Gameweek 15 is set | Double week saved / Arsenal and Brighton for Gameweek 15. |
| Pick Updated! / Your pick for Gameweek 15 has been changed | Pick changed / Chelsea for Gameweek 15. |
| Pick Failed / Failed to submit pick | Couldn't save your pick / (mapped reason) |
| Copied! / Session code copied to clipboard | Code copied |
| Copied! / Code copied to clipboard (JoinCreate) | Code copied |
| Left Pool / You have successfully left the pool | You left PL Pool |
| Pool Deleted / The pool has been permanently deleted | PL Pool deleted |
| Error / Failed to leave pool | Sheet inline error: Couldn't leave the pool. (mapped reason) |
| Error / Failed to delete pool | Sheet inline error: Couldn't delete the pool. (mapped reason) |
| No Team Selected / Please select a team to pick | Remove (the confirm button only appears once a team is chosen) |
| Joined Pool! / Welcome to the pool | You joined PL Pool |
| Failed to Join / Check the code and try again | Field error per section 6.2; otherwise toast "Couldn't join the pool" / (mapped reason) |
| Missing Code / Please enter a session code | Remove (Join button disabled until 6 characters) |
| Missing Name / Please enter a pool name | Field: Give your pool a name. |
| Missing League / Please select a league | Remove (step 1 can't be passed without one) |
| Failed to Create / Please try again | Couldn't create the pool / Check your connection and try again. |
| Failed to update / Please try again (Profile notifications) | Couldn't update notifications / (mapped reason) |
| Failed to delete account / Please try again | Sheet inline error: Couldn't delete your account. (mapped reason) |
| Double Week on / Pick a second team for Gameweek 15 | Remove (the double-week branch saves both picks together; see spec) |
| Double week saved / Both picks for gameweek 15 are in. (double-week branch) | Double week saved / Arsenal and Brighton for Gameweek 15. |
| Double Week Failed / Failed to save your picks (double-week branch) | Couldn't save your double week / (mapped reason) |
| Could not start double week | Remove (flow no longer exists on the branch) |
| Could not turn off double week | Couldn't turn off the double week / (mapped reason) |
| Double weeks updated / 2 per player (custom numbers kept) | Double weeks saved / Each player gets 2. Players with their own number keep it. |
| Double weeks updated / Double weeks switched off (custom numbers kept) | Double weeks off / Players with their own number keep it. |
| Could not update double weeks | Couldn't save double weeks / (mapped reason) |
| Two picks max / Untick one of the picks to swap it (double-week branch) | Two picks max / Tap a chosen team to remove it, then pick another. |
| Failed to load (AdminEditPicks) | Load error state: Couldn't load nosa's picks. |
| Failed to update pick (AdminEditPicks) | Couldn't save the pick / (mapped reason) |

### C8 Developer words

| Before | After |
|---|---|
| All of nosa's stats are fully recomputed after saving | Saving updates nosa's points for the whole season. |
| Pick updated / nosa's stats recomputed - 37 pts | Pick saved for nosa / nosa now has 37 points. |
| Pick updated / nosa's stats recomputed - 37 pts, 2 lives | Pick saved for nosa / nosa now has 37 points and 2 lives. |
| No Fixture / No match found for this team in GW15 | Couldn't save your pick / That team doesn't play in Gameweek 15. |
| Admin override - deadlines... | You can set picks after kick-off. Results update straight away. |
| pool default | Same as the pool |

### C9 One name per thing

| Before | After |
|---|---|
| Session Code, code, 6-character code | Invite code |
| Creator (badge) | Admin |
| Make Pick (tab), Select Your Team, Confirm Second Pick | Pick (tab), Pick a team (heading), Confirm picks (button) |
| Standings, Pool Standings, Team Leaderboard, Rankings | Table (tab and heading). Players / Teams (segments) |

### C10 Capitalisation

| Before | After |
|---|---|
| Select Your Team | Pick a team |
| Picks This Week | Picks this week |
| Pool Rules | Rules |
| Starting Lives: 3 | 3 lives each (survivor pools only, see C15) |
| Max picks per team: 2 | Each team up to 2 times |
| Enter Session Code | Invite code |
| Join or Create Pool | New pool |
| Welcome Back | Sign in |
| Total Points / Lives Remaining / Your Rank / Picks Made | Points / Lives left / Rank / Remove "Picks made" (P4) |
| Pick Deadline / Pick Now / Make Pick | Starts Sat 12:30 / Make your pick / Make your pick |
| Pick History | Your picks |
| Session Code (Info) | Invite code |
| Pool Members | Players |
| Pool Actions | Remove heading; rows "Leave pool" and "Delete pool" |
| Delete Pool / Leave Pool | Delete pool / Leave pool |
| Edit Profile, Change Password, Archived Pools | Edit profile, Change password, Finished pools |
| Push Notifications, Deadline Reminders, Match Results, Dark Mode | Notifications, Deadline reminders, Results, Appearance |
| Contact Support | Email support |
| Log Out / Delete Account | Sign out / Delete account |
| First Name / Last Name / Confirm Password / Current Password / New Password / Confirm New Password | First name / Last name / Confirm password / Current password / New password / Confirm new password |
| Password Requirements | Remove heading; helper under the field: "At least 8 characters." |
| Reset Password | Reset password |
| Create Account | Create account |
| Active Pools / Picks Needed | Active pools / Picks needed (two stat cards on Home) |
| Points / Rank / Deadline (pool card labels) | See C16 |
| Final Rank / Result (archived) | See P10: "Finished 2nd of 8" |

### C11 Dashes and dots

| Before | After |
|---|---|
| Choose wisely - you can only pick each team 2 times | You can pick each team up to 2 times. |
| Admin override - deadlines... | See C8 |
| Give nosa their own number - e.g. ... | Give nosa a different number from the rest of the pool. |
| Create-pool rules preview with " - " | See CP9 |
| 37 pts • 3 lives | 37 pts, 3 lives (or two pills) |
| Subtitles with " · " that hold instructions | See C22. " · " kept only for metadata like "Premier League · Points". |
| "-" and "–" for pending results | Kick-off time ("Sat 15:00") or "Live", and the waiting badge |

### C12 Auth and onboarding

| Before | After |
|---|---|
| Welcome Back / Sign in to continue your journey | Sign in (no subtitle) |
| Pick winners. Survive the season. (login tagline) | Pick a team each week. Outlast your mates. |
| Join Survivor Pool / Create your account and start competing | Create account (no subtitle) |
| Fill in your details below | Remove |
| Placeholder "John" / "Doe" | No placeholder |
| Placeholder "Your display name" | Helper: "Other players see this." |
| Placeholder "email@example.com" | name@example.com |
| Placeholder "Min. 6 characters" | Helper: "At least 8 characters." (see 6.1) |
| Placeholder "Re-enter password" | No placeholder |
| Placeholder "••••••••" | No placeholder |
| Start competing with friends | Remove (see CP12) |
| Choose wisely | Remove |
| Signing in... / Creating account... | Button spinner, no text |
| All fields are required | Field errors per 6.1 |
| An error occurred during signup | Mapped per 6.2 |
| Please enter a valid email address (Forgot password) | Enter a valid email, like name@example.com. |
| Failed to send reset code / Failed to reset password | Mapped per 6.2 |

### C13 The user's name

| Before | After |
|---|---|
| Welcome back, Michael | Remove the greeting; the large title is "Pools" |
| Joku (You) | Joku + "You" pill |
| Avatar "M" on Profile, "J" elsewhere | Avatar initial from the username everywhere |

### C14 Version

| Before | After |
|---|---|
| Survivor Pool v1.0.2 | Version 1.1.0 (6), read from `expo-application` |
| App Version: 1.0.0 (support email) | App version: 1.1.0 (6), filled in automatically |

### C15 Lives in points pools

| Before | After |
|---|---|
| Starting Lives: 3 (shown in points pools) | Not shown in points pools. Rules card leads with the format: "Points pool. 3 for a win, 1 for a draw." |
| Survivor pool rules lead | "Survivor pool. 3 lives each. A loss or a missed week costs a life." |

Format names in labels and metadata (2026-12-18): "Survivor" and "Points" only, e.g. pool card "Survivor · 8 players". Never "Lives pool".

### C16 My Pools card

| Before | After |
|---|---|
| PL POOL survivor pool (subtitle) | Premier League · Points |
| DEADLINE / Games Started (orange) | Starts Sat 12:30 / Live / Next: Gameweek 16, Fri 20:00 |
| POINTS / RANK | 37 pts, 1st of 8 |
| Tap a pool to manage picks | Remove |

### C17 Contact support

| Before | After |
|---|---|
| Contact Support / How can we help you? / Report a Bug / Request a Feature / General Inquiry | One row: "Email support" |
| Subject: Bug Report - Survivor Pool App | Subject: Survivor Pool support |
| Body with `**` markdown and "[Your device model]" | "Tell us what happened or what you'd like to see:\n\n\n\nUsername: nosa\nApp version: 1.1.0 (6)\nDevice: iPhone 15, iOS 18.2" |
| Error / Unable to open email client. Please email us directly at {email} | Toast: Couldn't open your email app / Email us at {email}. (with action "Copy") |
| Error / Unable to open the privacy policy. Please visit {url} | Toast: Couldn't open the page / Check your connection and try again. |

### C18 Password reset email

| Before | After |
|---|---|
| Subject: Your Survivor Pool password reset code | Your Survivor Pool reset code |
| Your password reset code is: 482913 | Your code to reset your Survivor Pool password is: (code on its own line) |
| It expires in 15 minutes. If you didn't ask to reset your password, you can ignore this email - your password won't change. | It works for 15 minutes. Enter it in the app on the Reset password screen. If you didn't ask for this, you can ignore this email. Your password won't change. |
| - Survivor Pool | Survivor Pool |

### C19 Empty states (EmptyState.js presets)

| Before | After |
|---|---|
| No Pools Yet / Join a pool with a session code or create your own to start competing! | No pools yet / Join a friend's pool with an invite code, or create your own. |
| No Rankings Yet / Rankings will appear once players start making picks. | No message: the table lists everyone at 0, alphabetically (see section 7) |
| No Picks Made / Make your first pick to get started in this pool! | No picks yet / Your picks appear here after each gameweek starts. |
| No History / Your pick history will appear here after each gameweek. | No picks yet / Your picks appear here after each gameweek starts. |
| No Results Found / Try adjusting your search or filters. | No matches for “{query}” / Check the spelling, or clear the search. |
| All Caught Up! / You have no new notifications. | Remove preset (no notifications screen) |
| Something Went Wrong / Please try again or contact support if the problem persists. | Couldn't load this / Something went wrong on our side. Try again in a minute. |
| You're Offline / Check your internet connection and try again. | You're offline / Check your connection and try again. |

### C20 Typed ellipses

| Before | After |
|---|---|
| Loading pool..., Loading your pools... | Skeleton, no text |
| Signing in..., Creating account... | Button spinner, no text |
| Select a league... | Remove (competition list replaces the dropdown) |
| Search leagues... | Search competitions |

### C21 Double-week card

| Before | After |
|---|---|
| Pick two teams this gameweek · 0 of 2 left + disabled "None left" button | Double weeks used (2 of 2), no button |
| ⚡ Play a Double Week? (alert) | Remove (no confirmation; see spec) |
| Pick your Double Week / Choose two teams from different matches, then confirm both together · 0/2 chosen (double-week branch) | Double week / Pick two teams from different matches. 0 of 2 chosen. |
| Choose a second team to go with Arsenal, then confirm (branch) | Double week / Pick a second team to go with Arsenal. |
| Confirm double week: Arsenal + Brighton (branch) | Confirm picks: Arsenal and Brighton |
| Pick one more team (branch) | Pick 1 more team (disabled button) |
| ⚡ Confirm Second Pick: Brighton / Confirm second pick: Brighton (branch) | Confirm picks: Arsenal and Brighton |
| Confirm Pick: Arsenal | Confirm pick: Arsenal |
| Confirm Pick Edit: Chelsea | Change pick to Chelsea |
| Turn off Double Week? (alert) | Remove; tap "Turn off" and show the Undo toast |
| ⚡ Double Weeks (admin heading) | Double weeks |
| ⚡ Double week - saving replaces both picks (admin) | Double week. Saving replaces both picks. |

### C22 Table subtitle

| Before | After |
|---|---|
| 8 players · tap a player to see their picks · missed weeks count as L | Subtitle: 8 players. Footnote under the table: "A missed week counts as a loss." |

### Create Pool (CP)

| ID | Before | After |
|---|---|---|
| CP1 | Mode toggle "Survivor / League" | Format cards "Survivor" / "Points" |
| CP1 | Set up your own survivor pool | Remove (step titles carry the flow) |
| CP1 | Default description "{name} survivor pool" | Remove; no generated description |
| CP2, CP4 | STARTING LIVES / MAX PICKS/TEAM / DOUBLE WEEKS | Lives / Times each team can be picked / Double weeks |
| CP4 | Min 2 for this league to last the season | This competition needs at least 2. |
| CP4 | The suggested number lets every team be picked exactly the max times. | Remove |
| CP5 | Missing Name / Please enter a pool name | Field: Give your pool a name. |
| CP5 | Missing League / Please select a league | Remove (step 1 requires a choice) |
| CP6 | Pool Created! | {Pool name} is ready |
| CP6 | Session Code | Invite code |
| CP6 | Copy Code / Go to Pool | Copy code / Go to pool, plus primary "Share invite" |
| CP6 | (none) | Share message: Join my pool “{Pool name}” on Survivor Pool. Invite code: {CODE} |
| CP7 | Join/Create (tab) | New pool |
| CP8 | POOL NAME *, DESCRIPTION, LEAGUE * | Pool name. Description removed. Competition is step 1. |
| CP8 | e.g., Office Champ (placeholder) | Office league |
| CP9 | Pool Rules Preview | Rules |
| CP9 | Win = 3pts, draw = 1pt, loss or missed pick = 0pts | 3 for a win, 1 for a draw |
| CP9 | Lose a life if your team loses | A loss or a missed week costs a life. |
| CP12 | Join or Create Pool / Start competing with friends | New pool (large title, no subtitle) |
| CP13 | Create Another Pool | Remove |

The rest of the Create Pool copy (chooser, Join, steps 1 to 3, success) is as written in the audit's Create Pool section, with "SurvivorPool" in the share message corrected to "Survivor Pool".
