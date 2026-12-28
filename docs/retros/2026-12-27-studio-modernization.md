# Studio modernization retrospective

Two isolated worktrees let the service and playback changes progress independently. Review caught a missing browser pause handler and a lost focus request after a simulated confirmation. Both fixes have regression coverage. No CI ran during this local build.

- Player maintainers: keep the external pause tests alongside stale-event tests when changing the media lifecycle.
- Form maintainers: include the post-confirmation state when checking selection. Use the synthetic test in `tests/services.browser.mjs`.
- Test maintainers: set `server.ws: false` for parallel Vite component fixtures. Disabling HMR alone left two fixtures competing for port 24678.
