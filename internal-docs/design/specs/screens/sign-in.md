# Screen spec: Sign in

Prototype 4 of 5. Written 2026-12-13 for Michael's prototype review; nothing is built until he signs off.

- **Sources:** `design-system.md` (tokens, 3.4 small screens, 7.2 Button, 7.3 IconButton, 7.4 TextField), the login-mark section 4.6 as updated on `feat/app-icon-ball-in-pool` (commit `9943ac1`, not yet on `main`), `voice.md` (6.1, 6.2, C12), `product/decisions.md` W8, W9 (new icon, icon artwork as the login mark), W7 (8-character password rule).
- **Fixes:** S5 (clip-art logo), A1/A3 (alerts), C12 (template copy), T8/L3 (letter-spaced placeholder, content under the status bar), P8 (dark mode toggle on auth, mismatched social buttons), K6, X4.
- **Today:** `LoginScreen.js` (on this branch it already uses `describeError` and an `InlineError`); screenshots `01-login.png`, `02-login-after-logout.png`, `04-login-bottom.png`.
- **Scope:** the Sign in screen only. Create account and Forgot password follow the same layout rules and are specified later.

## 1. Prototype frames

375 x 667 (SE) light and dark; 393 x 852 light and dark. iOS frames show Apple and Google; draw one Android frame (Google only).

## 2. Layout, top to bottom (375 x 667)

No header bar, no back button (it is the root of the signed-out stack). Background `bg`. Status bar: `statusBar` token for the theme (dark text on the light `bg`, light text in dark). Content is inside a `ScrollView` with `KeyboardAvoidingView`, so it fits at rest and scrolls when the keyboard or an error needs room. Content padding: safe-area top + `space.lg`, gutter 16 each side (form width 343), safe-area bottom + `space.lg`.

| # | Element | Spec | Height (SE) |
|---|---|---|---|
| | Safe area | | 20 |
| | Top padding | `space.lg` | 16 |
| 1 | **Login mark** | The app icon artwork (ball in a pool of crimson, floodlit pitch), 88 x 88, centred. `borderRadius` 20, `overflow: 'hidden'`. Asset: 264 x 264 copy of `assets/icon.png`. Nothing around it: no tile, shadow, glow or ring. Dark mode only: a 1pt `border` (`#2E2735`) hairline drawn on top of the image at the same radius, because the navy top edge disappears into `bg`. Decorative (`accessible={false}`) | 88 |
| | Gap | `space.md` | 12 |
| 2 | **Wordmark** | "Survivor Pool", `title1` size (28/34) at semibold, `brandText` (`#3D0A49` light, `#D3B3E2` dark), centred. `accessibilityRole="header"` | 34 |
| | Gap | `space.xs` | 4 |
| 3 | **Tagline** | "Pick a team each week. Outlast your mates." `subhead` `textSecondary`, centred, 1 line at 375 | 20 |
| | Gap | `space.xxxl` (`space.huge` 48 on screens taller than 700pt) | 32 |
| 4 | **Email field** | `TextField`. Label "Email". Placeholder "name@example.com" in `textTertiary`. `keyboardType="email-address"`, `autoCapitalize="none"`, `textContentType="emailAddress"`, `autoComplete="email"`, `returnKeyType="next"` | 18 + 4 + 48 = 70 |
| | Gap | `space.md` | 12 |
| 5 | **Password field** | `TextField`. Label row: "Password" at the left; at the right of the same row, `Button` `text` small "Forgot password?" (`footnote` semibold `brandText`, hit slop to 44). Field: no placeholder, `secureTextEntry`, `textContentType="password"`, `autoComplete="current-password"`, `returnKeyType="go"` (submits). Trailing `IconButton` `EyeIcon` / `EyeSlashIcon` regular 20 `textSecondary`, label "Show password" / "Hide password" | 70 |
| | Gap | `space.xxl` | 24 |
| 6 | **Form error** (only when present) | Row: `WarningCircleIcon` fill 16 `dangerText` + message `footnote` `dangerText`, up to 3 lines, `space.sm` below it. Above the Sign in button | 0 at rest |
| 7 | **Sign in button** | `Button` `primary` `large`, full width, "Sign in" | 52 |
| | Gap | `space.lg` | 16 |
| 8 | **Divider** | Hairline `border` lines left and right of "or" (`footnote` `textSecondary`), `space.md` either side of the word | 18 |
| | Gap | `space.lg` | 16 |
| 9 | **Continue with Apple** (iOS only) | Native `AppleAuthenticationButton`, type `CONTINUE` (today `SIGN_IN`; changed so both buttons read "Continue with…"), style `BLACK` in light and `WHITE` in dark, height 48, `cornerRadius` 10 (`radius.md`), full width | 48 |
| | Gap | `space.sm` | 8 |
| 10 | **Continue with Google** | `Button`-shaped custom: height 48, `radius.md`, fill `surface`, 1pt `borderStrong` border, official Google "G" asset 20 + "Continue with Google" in `subhead` semibold `textPrimary` (system font, matching the Apple button's weight), gap `space.sm`, centred. Pressed: `pressed` overlay | 48 |
| | Gap | `space.lg` | 16 |
| 11 | **Footer** | Centred row: "New to Survivor Pool?" `subhead` `textSecondary`, then `Button` `text` "Create account" (`subhead` semibold `brandText`). Opens Create account | 20 (hit area 44) |
| | Bottom padding | `space.lg` | 16 |

Total at rest on SE: about 660pt, inside 667, so the screen doesn't scroll at default text size. When the form error shows, or the keyboard is up, it scrolls.

Order of social buttons: Apple first on iOS (platform convention, and it matches App Store guidance that it is shown at least as prominently). Android shows Google only, with the gap below the divider unchanged.

Removed: the green-ringed football in a mauve circle, "Welcome Back", "Sign in to continue your journey", upper-case spaced labels, the white card around the form, the green glow on the button, the Dark Mode toggle (appearance now follows the system and lives in Profile), "OR" in capitals, "Sign up". There is no separate "Sign in" heading: the wordmark is the screen's header and the primary button says what the screen does, which saves the 34pt the SE needs.

## 3. States

| State | What shows |
|---|---|
| **Default (empty)** | Both fields empty. "Sign in" button disabled (`disabledFill`, `textDisabled`), because email and password are both required. |
| **Typing** | Focused field: 2pt `brandText` border. No validation while typing a first attempt. |
| **Ready** | Email looks valid and password is not empty: "Sign in" enabled. |
| **Email invalid (on blur)** | Email field error: "Enter a valid email, like name@example.com." Clears as soon as the value changes. |
| **Submitting** | "Sign in" shows a spinner in `onAccent`, same width. Fields not editable, social buttons and links disabled. |
| **Wrong email or password** | Form error above the button: "Email or password is wrong." Password field keeps its value (so the user can reveal and check it). Focus stays where it was. |
| **Account uses Google** | Form error: "This account uses Google. Choose Continue with Google." |
| **Offline** | Form error: "Check your connection and try again." |
| **Server error** | Form error: "Something went wrong on our side. Try again in a minute." |
| **Too many tries (429)** | Form error: "Too many tries. Wait a minute and try again." |
| **Apple / Google in progress** | That button shows a spinner (Google: `ActivityIndicator` in `textPrimary` inside the same button; Apple: a same-size placeholder with the spinner, as today). Everything else disabled. |
| **Apple / Google cancelled by user** | Nothing (no error). |
| **Apple / Google failed** | Form error: "Sign-in didn't complete. Try again." Specific cases per `voice.md` 6.2 ("Apple didn't share an email. Try again, or sign in with email.", "Verify your email with Google first, then try again."). |
| **Signed out after session expiry** | Toast info on arrival: "You've been signed out" / "Your session has expired. Sign in again." Email field prefilled if known. |
| **Success** | Goes straight to My pools. No toast. |

No `alert()` or `Alert.alert` anywhere. Errors are never toasts on this screen (they belong to the form). Loading states never show "Signing in..." text.

## 4. Copy (exact)

| Where | Text |
|---|---|
| Wordmark | Survivor Pool |
| Tagline | Pick a team each week. Outlast your mates. |
| Email label | Email |
| Email placeholder | name@example.com |
| Password label | Password |
| Forgot link | Forgot password? |
| Show / hide (accessibility) | Show password / Hide password |
| Primary button | Sign in |
| Divider | or |
| Apple button | Continue with Apple (native, set by the system) |
| Google button | Continue with Google |
| Footer | New to Survivor Pool? / Create account |
| Field error | Enter your email. / Enter a valid email, like name@example.com. / Enter your password. |
| Form errors | as in section 3 |
| Session toast | You've been signed out / Your session has expired. Sign in again. |

Password rule copy (8 characters, W7) appears only on Create account, Reset password and Change password, not on Sign in: existing accounts with shorter passwords still sign in.

## 5. Icons and imagery

| Where | Asset | Spec |
|---|---|---|
| Login mark | App icon artwork, `assets/icon.png` derivative at 264 x 264 | 88pt, radius 20, hairline in dark only |
| Show / hide password | `EyeIcon` / `EyeSlashIcon` | regular 20 `textSecondary` |
| Form and field errors | `WarningCircleIcon` | fill 16 `dangerText` |
| Apple | Native button glyph | system |
| Google | Official multicolour "G" asset | 20, not an icon font |

No other icons. No Ionicons football.

## 6. Behaviour

- **Keyboard:** "next" on Email moves to Password; "go" on Password submits when the button is enabled. When the keyboard opens on SE, the scroll view moves the focused field and the Sign in button above the keyboard; the mark scrolls off the top. The mark never shrinks.
- **Autofill:** iOS password autofill and Android autofill work through `textContentType` / `autoComplete`. Placeholders use `letterSpacing: 0` (fixes T8).
- **Large text:** at accessibility sizes the screen scrolls; labels, buttons and the footer wrap to 2 lines at most; the tagline may wrap. Mark stays 88.
- **Large screens:** the block is vertically centred in the available height when the content is shorter than the screen (e.g. 852pt), with the top padding at least `space.xxxl`. Width stays 343 + gutters up to `layout.maxContentWidth`.
- **Dark mode:** `bg` `#110C15`, fields `surfaceSunken` `#0B080E`, wordmark `#D3B3E2`, Apple button white, Google button `surface` `#1B1520` with `borderStrong` `#423A4B`, mark with its hairline.
- **Accessibility:** reading order: wordmark, tagline, Email, Password, Forgot password, form error (announced when it appears), Sign in, Continue with Apple, Continue with Google, Create account.

## 7. Sample data for the prototype

- Default frame: empty fields, button disabled.
- Filled frame: email `michael@example.com` (do not use a real address in the prototype), password 10 dots, button enabled.
- Error frame: same values, form error "Email or password is wrong."
- Field error frame: email `michael@example`, error "Enter a valid email, like name@example.com."
- Submitting frame: spinner in the button.
- Dark frame: default and error.
- Android frame: Google only.

## 8. Prototype interactions

- Type in the fields (or tap a prototype "fill" control) to enable Sign in.
- Sign in with the sample values: spinner 0.8 s, then the error frame on the first tap, the My pools placeholder on the second.
- Tap the eye: toggle the password between dots and "survivor27".
- "Forgot password?" and "Create account": static placeholder screens.
