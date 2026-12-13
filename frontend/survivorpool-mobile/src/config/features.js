// App feature flags - flip to bring a feature back without a code change
// elsewhere. Shipped with the app build, so a change needs a new build.
export const FEATURES = {
  // The old History tab. Its "by week" view now lives in Summary's picks
  // card (with gameweek arrows) and "by player" in Standings (tap a row).
  historyTab: false,
  // Profile > Terms of use. Opens the hosted terms page, which doesn't exist
  // yet (voice.md C5). The old in-app Terms alert is gone; turn this on once
  // the page is live at TERMS_URL in ProfileScreen.
  termsOfUse: false,
  // Dev-only: opens the shared-component gallery on launch (it has a Close
  // button that continues to the normal first screen). For checking the
  // redesign components on a phone. Keep false in any build for users.
  componentGallery: false,
};
