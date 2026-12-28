# 01: Define the shared playback contract

Status: ready
Branch:
Spec: [Studio modernization](../../specs/studio-modernization.md#data-model)
Covers: AC-11
Builds: PlayerProvider state and usePlayer contract, INV-1, INV-2
Blocked by: none
Size: medium
Check:

## Goal
Define and test the state transitions behind the player. Ticket 02 connects them to media and verifies AC-4 in the browser.

## Done when
- [ ] AC-11: Given a cancelled or superseded play attempt, resolving or rejecting that attempt leaves the current state unchanged. Given an active failure, retry creates a fresh attempt and only its confirmed playback returns the state to playing.
- [ ] Contract tests show the error and retry state, including successful retry on an unchanged URL, obsolete failure, late success after cancel, buffering and final replay from zero. Verify the announcement contract at the state boundary here and the rendered announcement in 02.
- [ ] Test finite volume bounds, invalid selections, motion preference and separate play intent. Include automated checks in `npm run verify` and prove they fail on a broken transition.

## Limits
- Don't touch: CMS, server, form, UI styling, CI, unrelated strictness or dependencies without vetting.
- How: Test first with local data. Keep one playback element, no live requests, paid calls or persisted settings.
- Must match: `components/player/PlayerProvider.tsx`, `types.ts` and spec Interfaces. Preserve existing consumers and builds.

## Notes
Only the contract and tests belong here. Use the existing provider as the single source of context types. Keep tests independent of browser timing.
