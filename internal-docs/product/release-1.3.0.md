# Release 1.3.0: what's in it and what to test

The next store build after 1.2.0 (iOS build 13, 2026-12-21). Kept up to
date as work lands (Michael, 2027-01-01: "it's important to remember what
will need to be tested"). Tick items off on the phone build before
submitting; anything that fails goes back to its branch.

Server changes go live when they merge to `main` and work for every app
version. App changes below reach players only through this build (or an
EAS Update once people are on 1.3.0).

## Where each piece is

| Feature | App branch | Server |
|---|---|---|
| Move a pick from another gameweek | `main` | live |
| Remove pick (with Undo) | `main` | live |
| Saved-gameweek labels ("1 left · GW31") | `main` | - |
| EAS Update + "Update available" prompt | `feat/ota-updates-and-update-prompt` | `GET /app-version` on the same branch |
| Rating prompt after a win | `feat/rating-prompt` (on top of the OTA branch) | - |
| Slower live-chip pulse, Reduce Motion fade | `feat/rating-prompt` | - |
| Pool pictures | `feat/pool-picture` | same branch |
| Pin pools to Home | `feat/pin-pools` (on top of pool pictures) | same branch |
| Report a picture or photo | `feat/report-pictures` (on top of pinning) | same branch |

New native modules (so this needs a build, not an update): `expo-updates`,
`expo-store-review`. `expo-image-picker` was already in 1.2.0.

Merge order: OTA -> rating -> pool pictures -> pinning -> reporting. The
rating branch and the pool-picture branch both change `MyPoolsScreen.js`
and `utils/poolPreview.js`, so expect a small conflict there.

## Test on the phone build

Use int (`APP_ENV=int`) with test accounts for anything that writes; on prod
only look.

### Picks
- [ ] Team with no picks left but a pick saved in a later gameweek: the cell
      shows the saved gameweek(s); tapping asks "Move X to Gameweek N?";
      confirming moves it and the toast names the gameweek left empty.
- [ ] Team with picks left and a later saved pick shows "1 left · GW31".
- [ ] Remove pick under the gameweek stepper clears the pick; Undo brings it
      back. With a double week, removing both turns the double week off and
      Undo turns it back on.
- [ ] A pick that has kicked off can't be moved or removed.

### Updates and ratings
- [ ] Set `APP_IOS_LATEST` above the installed version on int: the "Update
      available" sheet shows once, not again after dismissing.
- [ ] Set `APP_IOS_MINIMUM` above the installed version on int: the
      full-screen "Update required" shows. Put both back afterwards.
- [ ] An EAS Update published to the build's channel arrives on the next
      launch after the one that downloads it.
- [ ] Rating prompt: only after a new winning pick on Home, only once the
      app has been installed a week (hard to hit on a fresh install; check
      the rules in `utils/reviewPrompt.js` instead if needed).

### Live matchday
- [ ] Live chip pulses slowly (2.4s); with Reduce Motion on it fades
      gently instead of sitting still.

### Pool pictures
- [ ] As a pool's admin, Info tab, Pool picture: Add picture, Take photo
      (back camera) and Choose photo both work and crop square; a spinner
      shows while saving; "Pool picture updated" toast.
- [ ] The picture replaces the heart / table icon on Home, All pools,
      Finished pools and the invite Join screen (open an invite link).
- [ ] Remove picture brings the icon back.
- [ ] As a member (not the admin) there's no Change row.
- [ ] Profile photo (Edit profile) uses the same floating menu: Take photo,
      Choose photo and Remove photo all work. The camera can only be
      checked on a phone; the menu must be gone before it opens (opening it
      too early left the app on a dead screen, fixed 2027-01-01).
- [ ] Light mode: a white logo-style picture keeps a visible edge.

### Pinning
- [ ] With more than three pools, pin one from All pools (pin button): the
      row stays where it is, and the pool shows first on Home with a small
      pin by its name.
- [ ] Pin four: all four show on Home.
- [ ] Hold a Home card: the card lifts, the rest dims, and a floating menu
      under it offers Pin to Home (or Unpin from Home); choosing it pins /
      unpins, with a toast. Tapping outside closes it and does nothing.
      Check light mode too.
- [ ] Pins survive signing out and in (they're stored on the server).
- [ ] VoiceOver: the All pools row and the Home card offer Pin / Unpin.

### Reporting
- [ ] As a member of a pool with a picture, Info tab: Report pool picture
      (above Leave pool), then Report in the sheet: "Report sent" toast.
- [ ] Hold another player's photo in the Info tab's player list: Report
      photo, then Report.
- [ ] No Report option on your own photo.
- [ ] The report shows in `GET /admin/reports` (see operations.md,
      "Reviewing reported pictures"), and remove takes the picture down.

## Before submitting
- [ ] Full backend suite and app tests pass on `main` after the merges.
- [ ] Set `REPORTS_NOTIFY_USER_ID` on prod (Michael's user id) so reports
      reach his phone.
- [ ] App Review notes: "Members can report content: Info tab > Report pool
      picture; Info tab > hold a player's photo > Report photo. Reports are
      reviewed within a day." (guideline 1.2)
- [ ] After approval: set `APP_IOS_LATEST=1.3.0` on prod.
