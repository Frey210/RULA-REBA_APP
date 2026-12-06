# Desktop Handover 0.2.5: 2026-12-06

## Delivered Changes

- Three-camera wall now uses three equal columns without an implied fourth slot.
- Stable 16:9 video stages retain the full camera frame and eliminate the wide,
  shallow containers responsible for large side bars. No body-part cropping or
  image stretching. Non-16:9/encoded source letterboxing remains possible.
- Always-visible per-camera recent-track count, available provisional peak
  RULA/REBA, neck and trunk angles. Missing values remain `--`. Tooltips explain
  independent maxima across workers and provisional status. Existing freshness,
  run/session scoping and retention rules are preserved.
- Camera focus, worker assignment inspector, playback toggles and paging remain.
  Larger camera sets scroll inside the wall instead of forcing page scrolling.
- Removed native Electron menu, not native Windows titlebar or window controls.
  Replaced empty blue app bar with section context, local-backend status/logout.
- Backend/desktop/report/diagnostics versions aligned to 0.2.5. No scoring,
  pairing secrets, inference settings or Pi kernel configuration changed here.
- Development watcher ignores installers to prevent packaging DLL locks from
  terminating the Vite server; shipped runtime is unaffected by this setting.

## Verification

- Backend: 55 tests passed; desktop Node: 4 tests passed; lint/build passed.
- Browser matrix: 1/2/3/4/6 cameras, 1120x720 and 1440x900, three-camera same-row
  geometry, valid measurement values, stable dimensions through empty detections,
  frame failure recovery, scoped assignment/error recovery, start/stop, focus,
  paging, paused-video polling and hidden-camera polling all passed.
- Idle-preview selector regression passed for offline/no-session/stopped/running
  flows with no session writes from preview selection.
- Screenshots at both laptop/desktop sizes inspected. Fixtures are synthetic;
  no claim of physical camera/ergonomic accuracy follows from those checks.
- Packaged executable started against an isolated fresh SQLite profile. Schema
  migration, account registration/login and private PDF/Excel/ZIP exports passed.
  Unauthenticated download requests were rejected. Smoke backend was stopped.
- ASAR source modules/frontend assets and packaged backend compared to build
  inputs. Fonts/logo and five offline Pi-update resources verified byte-for-byte.
- Impeccable detector reported no findings on the edited interface.

## Package

Windows x64 installer:
`desktop/installer/release-0.2.5/ERGoSIGHT-Setup-0.2.5.exe`

SHA256: `2497DFBA159A63244774129BAA2B2FD84FBA59DB72EB91521463AFE50E02C18E`.

Electron, backend/runtime dependencies, migrations, reporting assets and offline
Pi bundle are included. See `handover_0.2.5.md` and `network_setup_0.2.4.md`.
Existing user data and ownership are preserved by the installer configuration.
An administrator must approve the install/firewall setup. Binary signing was
not available; verify the checksum in the accompanying delivery directory.

## Acceptance Still Required

The separate operator manual `ERGoSIGHT-Manual-Operator-0.2.5.pdf` is included
in the handover ZIP: 29 pages, 18 isolated demonstration UI screenshots,
clickable contents and bookmarks. It was rendered and visually inspected;
screenshots do not establish physical camera performance or ergonomic accuracy.
Documentation was added without rebuilding or changing the installer binary.

This is the handover installation candidate, not a claim of completed production
certification. No clean second-laptop install/UAC test, real three-camera soak,
fresh Pi provisioning, physical router-mode/reboot acceptance or reference-score
accuracy validation was performed in this UI session. CAM_03's kernel-module
backport remains a separate administrator procedure with its own documented
kernel/runtime constraints. Installer does not silently apply that hotfix.
