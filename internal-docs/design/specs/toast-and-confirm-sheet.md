# Spec: Toast, ConfirmSheet and the end of system alerts

Quick-win phase of the redesign. It clears audit section 3 (A1 to A8), P11 and most of C6/C7 without waiting for full screen redesigns.

- **Depends on:** `design-system.md` sections 1 (tokens), 2 (type), 7.1 (Icon), 7.2 (Button), 7.4 (TextField), 7.9 and 7.10; `voice.md` sections 5, 6 and 8.
- **Line numbers:** from `main` at `123c644`. The unmerged branch `fix/double-week-admin-and-confirm` changes the double-week flow in `PoolDetailScreen.js`; section 5.6 covers both states.

## 1. Build order

1. **Theme tokens** (`src/theme/tokens.js`, `typography.js`, shim `colors.js`). Only the tokens these two components use are needed up front: the `toast*` set, `surfaceRaised`, `overlay`, `textPrimary`, `textSecondary`, `danger`, `dangerText`, `brandSubtle`, `brandText`, `disabledFill`, `textDisabled`, `pressed`, the type styles and `space`/`radius`/`elevation`.
2. **`Icon`.** If `phosphor-react-native` and `react-native-svg` aren't in the build yet, `Icon` maps `success`, `error`, `info` and `warning` to Ionicons `checkmark-circle`, `alert-circle`, `information-circle` and `warning` for now. Call sites don't change later.
3. **`src/api/errors.js`** with `describeError` (voice.md 6.2).
4. **`Button` and `TextField`** (both sheets and inline errors need them).
5. **Toast** (section 2), then **ConfirmSheet** (section 3).
6. **Replace every call** in section 5, screen by screen.
7. **Add `scripts/check-design.sh`** (design-system.md section 5) so `Alert.alert` and `alert(` can't come back.

App files have no test runner. Check each changed file with the Babel syntax check, then on device (light, dark, iPhone SE simulator, largest text size, VoiceOver).

## 2. Toast

### 2.1 Library setup

Keep `react-native-toast-message` 2.3.3. Replace the bare `<Toast />` at `App.js:188` with a configured one.

- Wrap the app root in `SafeAreaProvider` (from `react-native-safe-area-context`, already installed). The toast sits outside `NavigationContainer`, so it doesn't get the navigator's provider.
- Add `src/components/feedback/AppToast.js`:

```js
export function AppToast() {
  const insets = useSafeAreaInsets();
  return <Toast config={toastConfig} position="top" topOffset={insets.top + 8} />;
}
```

- `App.js`: `<SafeAreaProvider><ThemeProvider><AppProvider> ... <AppToast /></AppProvider></ThemeProvider></SafeAreaProvider>`.
- `toastConfig` lives in `src/components/feedback/toastConfig.js`. Keys `success`, `error` and `info` render one `ToastView` with a `variant`. The library passes `{ text1, text2, props, hide }`; `props` carries `actionLabel` and `onAction`.

### 2.2 ToastView

**Anatomy:** `[icon]  title / detail  [action]`

| Part | Spec |
|---|---|
| Container | Width: screen width − 32, max 480, centred. Min height 52. Padding `space.md` vertical, `space.lg` left, `space.md` right when there's an action, else `space.lg`. Background `toastBg`. Dark mode adds a 1pt `toastBorder`. `radius.lg`. `elevation.raised`. |
| Icon | `Icon` `sm` (20), weight `fill`, top-aligned with the title's first line (`marginTop: 0`). Gap `space.md` to the text. success: `success` / `toastSuccess`. error: `error` / `toastError`. info: `info` / `toastInfo`. |
| Title | `subhead` semibold, `toastText`, max 2 lines. |
| Detail | `footnote`, `toastTextSecondary`, `space.xxs` above, max 3 lines. Omitted when empty. |
| Action | `Button` `text` variant restyled for the chip: label `subhead` semibold `toastAction`. Min 44 x 44 hit area, `space.sm` horizontal padding, vertically centred. Pressed: `rgba(255,255,255,0.08)` overlay, `radius.md`. |

**Behaviour:**
- Shown from the top, below the status bar (or Dynamic Island). Above the keyboard, sticky bottom bars and tab bars.
- One toast at a time: a new `show` replaces the current one (library default).
- Durations: success and info 3000 ms, error 5000 ms, a toast with an action 5000 ms.
- Swipe up dismisses (`swipeable: true`, the default). Tapping the body dismisses. Tapping the action runs `onAction`, then hides.
- No toast for things the user can already see changing in place (e.g. a switch that moved), except on failure.
- **Over a Modal:** iOS renders `Modal` content above everything, including this toast. So nothing calls a toast while a ConfirmSheet is open: sheet errors are inline (section 3), and success toasts fire after the sheet has closed.

**Light / dark:** the chip is dark in both themes, so it reads as a temporary layer over any content. In dark mode it is a step lighter than the page (`#342C3B` on `#110C15`) plus a border.

**Small / large screens:** on SE (375pt) the chip is 343pt wide, enough for a 2-line title and a 5-character action. On wider screens it caps at 480 and centres.

**Accessibility:**
- On show, call `AccessibilityInfo.announceForAccessibility(detail ? `${title}. ${detail}` : title)`.
- Container `accessibilityRole="alert"`, `accessibilityLiveRegion="polite"` (Android).
- The action is its own element with `accessibilityRole="button"` and its label. With an action, VoiceOver users get 5 seconds plus the announcement. Undo also stays possible from the screen itself (e.g. the double-week control), so nothing depends on catching the toast.
- `maxFontSizeMultiplier` 1.6. At the largest sizes the chip grows taller; it never truncates the title below 2 lines.

### 2.3 Helper API

`src/components/feedback/toast.js`. Screens use this, never `Toast.show` directly.

```js
import Toast from 'react-native-toast-message';
import { describeError } from '../../api/errors';

const show = (type, title, { detail, actionLabel, onAction, duration } = {}) =>
  Toast.show({
    type,
    text1: title,
    text2: detail,
    visibilityTime: duration ?? (type === 'error' || onAction ? 5000 : 3000),
    props: { actionLabel, onAction },
  });

export const toast = {
  success: (title, opts) => show('success', title, opts),
  info: (title, opts) => show('info', title, opts),
  // error: pass the caught error; detail comes from describeError unless given
  error: (title, { error, detail, ...opts } = {}) =>
    show('error', title, { detail: detail ?? (error ? describeError(error).message : undefined), ...opts }),
  // undo: a success toast with an Undo action
  undo: (title, onUndo, opts) => show('success', title, { actionLabel: 'Undo', onAction: onUndo, ...opts }),
};
```

`describeError` (`src/api/errors.js`):
- Returns `{ kind, message, field }` per voice.md 6.2.
- Works on axios errors and on the `Error` objects `apiService` throws today.
- Reads `error.response.status` and `error.response.data.detail`. It handles `detail` as a string or as the 422 array (never stringifies it).
- Logs the raw error with `console.warn` in development only.
- `field` is set for the messages marked "Field" in 6.2 (`'email'`, `'username'`, `'currentPassword'`, `'code'`, `'inviteCode'`), so forms can put the message under the right input.
- **Check first:** `apiService.getErrorMessage` (`apiService.js:29-37`) turns errors into plain strings before screens see them. For `describeError` to read the status code, `apiService` must re-throw the original axios error, or attach `status` and `detail` to the error it throws. Keep the existing `message` too, so nothing else breaks.

### 2.4 States summary

| State | Look |
|---|---|
| Success | Green-tint tick icon, title, optional detail |
| Error | Red-tint warning icon, title "Couldn't …", mapped detail |
| Info | Neutral info icon |
| With action | Action label on the right in `toastAction` |
| Pressed (action) | Light overlay behind the label |
| Disabled / loading | n/a: toasts don't load. An Undo that is running shows nothing extra; the result is a new toast |

## 3. ConfirmSheet

### 3.1 API

One instance, mounted once at the app root, opened through a hook.

```js
// App.js: <ConfirmSheetProvider> wraps <AppNavigator />, inside ThemeProvider and SafeAreaProvider.
const confirm = useConfirmSheet();

confirm({
  title: `Leave ${pool.name}?`,
  body: "Your picks and points in this pool will be deleted. You can rejoin with the invite code, but you'll start from zero.",
  confirmLabel: 'Leave pool',
  tone: 'destructive',               // only value for now
  requireText: undefined,            // e.g. user.userName for delete account
  requireTextLabel: undefined,       // e.g. `Type ${user.userName} to confirm`
  errorTitle: "Couldn't leave the pool.",
  onConfirm: async () => { await apiService.leavePool(poolId, userId); }, // throw to show the inline error
  onDone: () => { navigation.goBack(); toast.success(`You left ${pool.name}`); }, // runs after the sheet has closed
});
```

`confirm` returns nothing. Cancel, a scrim tap or Android back close the sheet without calling anything.

### 3.2 Anatomy and tokens

From top to bottom:

| Part | Spec |
|---|---|
| Scrim | Full screen, `overlay`. Tap = Cancel (ignored while loading). |
| Sheet | Anchored to the bottom. `surfaceRaised`, top corners `radius.lg`, `elevation.raised`. Max width 560, centred on wide screens. Padding: `space.xxl` top, `space.xl` sides, bottom `max(insets.bottom, space.lg) + space.lg`. |
| Title | `title3`, `textPrimary`, `accessibilityRole="header"`. Max 2 lines. |
| Body | `body`, `textSecondary`, `space.sm` below the title. |
| Type-to-confirm (optional) | `TextField`, `space.lg` above. Label `requireTextLabel`, `autoCapitalize="none"`, `autoCorrect={false}`, no placeholder. Matches case-sensitively after trimming. |
| Inline error (optional) | `space.lg` above the buttons. Row: `Icon error` `xs` fill `dangerText` + text `footnote` `dangerText`: `errorTitle` + " " + `describeError(e).message`, e.g. "Couldn't leave the pool. Check your connection and try again." |
| Buttons | `space.xxl` below the content. Stacked, full width, gap `space.sm`: `Button` large `destructive` with `confirmLabel`, then `Button` large `secondary` "Cancel". |

No grab handle (the sheet isn't draggable) and no close X (Cancel is always visible).

### 3.3 States

| State | Behaviour |
|---|---|
| Default | Destructive button enabled (unless type-to-confirm is used). |
| Disabled | With `requireText`, the destructive button is disabled (`disabledFill` / `textDisabled`) until the typed text matches. No error is shown for a mismatch while typing; it shows only if the user submits from the keyboard ("Type your username exactly as shown."). |
| Pressed | Destructive: `danger` with a `rgba(0,0,0,0.12)` overlay. Cancel: `pressed` overlay on `brandSubtle`. |
| Loading | After tapping confirm: the destructive button shows a white spinner at the same width, `accessibilityState.busy`. Cancel disabled. Scrim and Android back ignored. Text field not editable. |
| Error | `onConfirm` threw: spinner stops, the inline error appears, both buttons are enabled again, and the sheet stays open so the user can retry or cancel. VoiceOver announces the error. |
| Success | `onConfirm` resolved: the sheet animates out, then `onDone` runs (navigate, then toast). |

### 3.4 Motion

- In: the scrim fades 0 → 1 over 250 ms while the sheet translates from its height to 0, `Easing.out(Easing.cubic)`.
- Out: 200 ms, `Easing.in(Easing.cubic)`.
- Reduce motion: fade only, no translate.
- Build it with React Native `Modal` (`transparent`, `animationType="none"`, `statusBarTranslucent`, `onRequestClose` = cancel) and `Animated`. Use `KeyboardAvoidingView` (`behavior="padding"` on iOS) so the type-to-confirm field and buttons stay above the keyboard. No new native dependencies.

### 3.5 Small and large screens, light and dark

- **iPhone SE, keyboard open, delete account** (the tallest case: title, 2-line body, field, 2 buttons): about 370pt of sheet above a 216pt keyboard. It fits in 667pt. If the body wraps to more than 3 lines at large text sizes, the sheet content scrolls (`ScrollView` with `keyboardShouldPersistTaps="handled"`) while the buttons stay pinned at the bottom of the sheet.
- **Large phones:** same layout. On anything wider than 600pt the sheet is 560 wide and centred, with all corners `radius.lg` and a `space.xxl` bottom margin.
- **Light:** white sheet on a purple-black scrim. **Dark:** `#241D2A` sheet with a 1pt `border` top edge, on a darker scrim.

### 3.6 Accessibility

- The sheet has `accessibilityViewIsModal`. On open, move focus to the title (`AccessibilityInfo.setAccessibilityFocus` on the title's node).
- Button labels are the visible labels. The destructive button carries the hint "Can't be undone" when the action is permanent.
- Android back = Cancel (except while loading).
- Contrast: white on `danger` 5.6:1; `brandText` on `brandSubtle` 13.3:1 (light) and 8.4:1 (dark).

## 4. Inline form errors (used by the replacements)

Several alerts become inline errors. The pattern, using `TextField` (design-system 7.4):

- **Field errors** sit under the field. They show on blur or submit and clear on change.
- **Form errors** (sign in, sign-in providers, password reset sending) sit in a row above the primary button: `Icon error` `xs` fill `dangerText` + `footnote` `dangerText`. Announce them on appear.
- The primary button stays disabled until the required fields are non-empty and pass local checks. Server-side field errors come back through `describeError(e).field`.

## 5. Replacement for every `Alert.alert` and `alert()` call

31 calls: `Alert.alert` 24, `alert()` 7. After this phase, none remain, and the `Alert` import is removed from every screen.

Copy is exact. `{pool}` is `pool.name`, `{username}` is the user's username, `{gw}` the gameweek number, `{team}` the full team name.

### 5.1 LoginScreen.js

All become a form error above the Sign in button. Clear it when either field changes or another sign-in method starts. Remove the `console.log("Response:", response)` at :37 and `console.error` at :45 (they print tokens and trigger the dev LogBox).

| Line | Today | Becomes | Copy |
|---|---|---|---|
| :28 | `alert('Please enter both email and password')` | **Removed.** Sign in is disabled until both fields have text. | - |
| :42 | `alert(response.message \|\| "Invalid credentials")` | Form error | "Email or password is wrong." Mapped via `describeError` for other messages, e.g. the Google-account case: "This account uses Google. Choose Continue with Google." |
| :46 | `alert("Login failed. Please try again.")` | Form error | `describeError(e).message`, e.g. "Check your connection and try again." |
| :67 | `alert(result.message \|\| 'Google sign-in failed')` | Form error | Mapped (voice.md 6.2), fallback "Google sign-in didn't complete. Try again." |
| :72 | `alert('Google sign-in failed. Please try again.')` | Form error | "Google sign-in didn't complete. Try again." (offline: "Check your connection and try again.") |
| :98 | `alert(result.message \|\| 'Apple sign-in failed')` | Form error | Mapped, fallback "Apple sign-in didn't complete. Try again." |
| :103 | `alert('Apple sign-in failed. Please try again.')` | Form error | "Apple sign-in didn't complete. Try again." |

User cancellation of Google or Apple sign-in shows nothing (as today).

### 5.2 ChangePasswordScreen.js

The submit button already uses `canSubmit` (:74). Make it the only gate and move every message under its field.

| Line | Today | Becomes | Copy |
|---|---|---|---|
| :38 | Error / Please enter your current password | Field error, Current password (on submit or blur when empty) | "Enter your current password." |
| :42 | Error / Please enter a new password | Field error, New password | "Enter a new password." |
| :46 | Error / New password does not meet requirements | Field error, New password (on blur) | "Use at least 8 characters." (if Michael keeps the upper/lower/number rule: "Use at least 8 characters, with upper and lower case letters and a number.") |
| :50 | Error / New passwords do not match | Field error, Confirm new password (on blur). Replaces the existing "Passwords do not match" text at :249 and removes "Passwords match!" at :252 | "Passwords don't match." |
| :54 | Error / New password must be different from current password | Field error, New password | "Choose a password you haven't used here." |
| :62 | Success / Your password has been changed successfully! | `navigation.goBack()`, then success toast | "Password changed" |
| :68 | Error / error.message \|\| 'Failed to change password…' | If `describeError(e).field === 'currentPassword'`: field error under Current password. Otherwise error toast; stay on screen | Field: "That's not your current password." Toast: "Couldn't change your password" / mapped detail |

### 5.3 EditProfileScreen.js

| Line | Today | Becomes | Copy |
|---|---|---|---|
| :37 | Error / Failed to load profile data | Error empty state in place of the form (design-system 7.16, `error` or `offline`) with Try again | Title "Couldn't load your profile". Body: mapped message. Action "Try again" |
| :46 | Error / Username is required | Field error, Username; Save disabled while empty | "Enter a username." |
| :50 | Error / Email is required | Field error, Email; Save disabled while empty | "Enter your email." |
| :54 | Error / Please enter a valid email address | Field error, Email (on blur) | "Enter a valid email, like name@example.com." |
| :68 | Success / Your profile has been updated! | `navigation.goBack()`, then success toast | "Profile saved" |
| :74 | Error / error.message \|\| 'Failed to update profile' | `field` `'username'` or `'email'`: field error. Otherwise error toast; stay on screen | Field: "That username is taken. Try another." / "An account already uses this email. Sign in instead." Toast: "Couldn't save your profile" / mapped detail |

Also remove the asterisks from the "Username *" and "Email *" labels (:149, :162). Required fields are implied, and optional ones get "(optional)" after the label: "First name (optional)".

### 5.4 ProfileScreen.js

| Line | Today | Becomes | Copy |
|---|---|---|---|
| :109 | Alert "Delete Account" (first of two) | **ConfirmSheet** with type-to-confirm | Title "Delete your account?" Body "This deletes your account, every pool you're admin of, and all your picks and stats. It can't be undone." Field label "Type {username} to confirm". Confirm "Delete account". errorTitle "Couldn't delete your account." `onDone`: reset to Login, then info toast "Your account has been deleted". |
| :121 | Alert "Are you absolutely sure?" (second) | **Removed.** Type-to-confirm replaces it | - |
| :134 (toast inside :121) | Failed to delete account / Please try again | Inline sheet error (via `onConfirm` throwing) | "Couldn't delete your account." + mapped message |
| :151 | Alert "Contact Support" with 3 options | **Removed.** The row (renamed "Email support", subtitle removed) opens the mail composer directly with the single template in voice.md C17 | - |
| :240 | Error / Unable to open email client. Please email us directly at {email} | Error toast with a Copy action that copies the address, then shows "Email address copied" | Title "Couldn't open your email app". Detail "Email us at {SUPPORT_EMAIL}." Action "Copy" |
| :318 | Alert "Help & FAQ" | **Removed.** The row "Help" navigates to a new `Help` screen (grouped expandable questions, content in voice.md C4). Until that screen ships, open the hosted help page if one exists; don't keep the alert | - |
| :332 | Alert "Terms of Service" | **Removed.** The row "Terms of use" opens the hosted terms URL, as Privacy does. **Blocker:** needs the hosted terms page (C5) | - |
| :347 | Error / Unable to open the privacy policy. Please visit {url} | Error toast | Title "Couldn't open the page". Detail "Check your connection and try again." |

`:88` (toast, not an alert): notification preference failed. Becomes `toast.error("Couldn't update notifications", { error })`. Keep the revert of the switch.

### 5.5 PoolDetailScreen.js: leave and delete

| Line | Today | Becomes | Copy |
|---|---|---|---|
| :89 | Alert "Leave Pool / Are you sure…?" | **ConfirmSheet** | Title "Leave {pool}?" Body "Your picks and points in this pool will be deleted. You can rejoin with the invite code, but you'll start from zero." Confirm "Leave pool". errorTitle "Couldn't leave the pool." `onDone`: `goBack()`, success toast "You left {pool}". |
| :100, :107 (toasts inside) | Left Pool / Error | Success toast after close; failure becomes the inline sheet error | as above |
| :120 | Alert "Delete Pool / Are you sure…?" | **ConfirmSheet** | Title "Delete {pool}?" Body "This removes the pool for all {n} players, with every pick and result. It can't be undone." (`n` = member count; with 1 player: "This removes the pool, with every pick and result. It can't be undone.") Confirm "Delete pool". errorTitle "Couldn't delete the pool." `onDone`: `goBack()`, success toast "{pool} deleted". |
| :131, :138 (toasts inside) | Pool Deleted / Error | as above | as above |

### 5.6 PoolDetailScreen.js: double week

A double week is a normal, reversible action. No confirmation. Undo instead (A6).

**On `main` today:**

| Line | Today | Becomes | Copy |
|---|---|---|---|
| :253 | Alert "⚡ Play a Double Week?" + Cancel / Play Double Week | **Removed.** Tapping the double-week control turns it on straight away (the activate call from :262). The card shows the on state inline. | Undo toast: title "Double week on", detail "Pick a second team for Gameweek {gw}.", action "Undo" → `deactivateDoubleWeek`. Failure: `toast.error("Couldn't turn on the double week", { error })`. |
| :265 | Double Week on / Pick a second team… | Replaced by the undo toast above | - |
| :267 | Could not start double week | `toast.error("Couldn't turn on the double week", { error })` | - |
| :277 | Alert "Turn off Double Week?" + Cancel / Turn Off | **Removed.** "Turn off" acts immediately | If a second pick was removed: undo toast, title "Double week off", detail "Your second pick for Gameweek {gw} is removed.", action "Undo". Undo re-activates and re-creates the removed pick (team and fixture kept in memory), offered only while that match hasn't kicked off. With no second pick: success toast "Double week off". |
| :294 | Could not turn off double week | `toast.error("Couldn't turn off the double week", { error })` | - |

**Once `fix/double-week-admin-and-confirm` merges** (expected first):
- The activate alert is already gone. The new pending flow (choose both teams, then one confirm button) is right: it needs no confirmation, because nothing is saved until "Confirm picks".
- The deactivate alert (`handleDeactivateDoubleWeek`, still an `Alert.alert` on the branch) gets the treatment in the :277 row. Undo calls `apiService.playDoubleWeek(poolId, gw, [{ team_id, fixture_id }])` with the removed pick, so the double week and the pick come back together.
- The branch's toasts change to: "Double week saved" / "{team1} and {team2} for Gameweek {gw}." and `toast.error("Couldn't save your double week", { error })`. Its info toast "Two picks max" gets the detail "Tap a chosen team to remove it, then pick another."
- The pending card copy and button labels are in voice.md C21. Its " · 0/2 chosen" suffix becomes a separate sentence: "0 of 2 chosen."

### 5.7 Other toasts in the same files (not alerts, same phase)

Switch these to the helper and the new copy at the same time, so no screen mixes old and new styles.

| File:line | New call |
|---|---|
| PoolDetailScreen.js:152 | Remove. The confirm button only renders once a team is selected |
| PoolDetailScreen.js:168 | `toast.error("Couldn't save your pick", { detail: "That team doesn't play in Gameweek {gw}." })` |
| PoolDetailScreen.js:187 | `toast.success('Pick changed', { detail: '{team} for Gameweek {gw}.' })` |
| PoolDetailScreen.js:201 | First pick: `toast.success('Pick saved', { detail: '{team} for Gameweek {gw}.' })`. Second pick (main only): `toast.success('Double week saved', { detail: '{team1} and {team2} for Gameweek {gw}.' })` |
| PoolDetailScreen.js:213 | `toast.error("Couldn't save your pick", { error })` |
| PoolDetailScreen.js:332 | Allowance > 0: `toast.success('Double weeks saved', { detail: 'Each player gets {n}. Players with their own number keep it.' })`. 0: `toast.success('Double weeks off', { detail: 'Players with their own number keep it.' })` |
| PoolDetailScreen.js:339 | `toast.error("Couldn't save double weeks", { error })` |
| PoolDetailScreen.js:1268 | `toast.success('Code copied')` |
| JoinCreatePoolScreen.js:115 | Remove. Join disabled until 6 characters |
| JoinCreatePoolScreen.js:129 | `toast.success('You joined {pool}')` (use the pool name from the join response) |
| JoinCreatePoolScreen.js:142 | If `field === 'inviteCode'`: field error "That code doesn't match a pool. Check it and try again." Otherwise `toast.error("Couldn't join the pool", { error })` |
| JoinCreatePoolScreen.js:154 | Field error under Pool name: "Give your pool a name." Create disabled while empty |
| JoinCreatePoolScreen.js:162 | Remove. Create disabled until a competition is chosen |
| JoinCreatePoolScreen.js:199 | `toast.error("Couldn't create the pool", { error })` |
| JoinCreatePoolScreen.js:645 | `toast.success('Code copied')` |
| AdminEditPicksScreen.js:57 | Error empty state: "Couldn't load {username}'s picks" + Try again |
| AdminEditPicksScreen.js:80 | `toast.error("Couldn't save double weeks", { error })` |
| AdminEditPicksScreen.js:97 | `toast.success('Pick saved for {username}', { detail: '{username} now has {points} points.' })`. Survivor pools: '{username} now has {points} points and {lives} lives.' (with "1 life" singular) |
| AdminEditPicksScreen.js:105 | `toast.error("Couldn't save the pick", { error })` |

## 6. Acceptance checklist

- [ ] `grep -rn "Alert.alert\|[^a-zA-Z.]alert(" src App.js` returns nothing.
- [ ] `grep -rn "Toast.show" src` returns only `src/components/feedback/toast.js`.
- [ ] No toast or sheet shows "Error", "!", "successfully", "Please", a status code or "[object Object]". Check with the network off and with a forced 500 and 422.
- [ ] Toasts sit below the Dynamic Island and above the keyboard on iPhone SE and iPhone 17 Pro, in light and dark.
- [ ] Each ConfirmSheet: Cancel, scrim tap and Android back close it; loading blocks closing; an offline failure shows the inline error and allows a retry; success closes, navigates, then toasts.
- [ ] Delete account: the button stays disabled until the username matches; only one sheet appears.
- [ ] Double week: no confirmation on turning on or off; Undo restores the second pick before kick-off.
- [ ] VoiceOver: toasts are announced, sheet focus lands on the title, every button has a label.
- [ ] Largest accessibility text size: toast and sheet text wrap without clipping; sheet buttons stay reachable.
