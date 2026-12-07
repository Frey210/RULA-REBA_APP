# ERGoSIGHT 0.2.5 Handover

## Install and Start

**Moving a previously paired Pi to a new laptop:** an installer and a new
pairing code do not migrate ownership credentials. Follow the authenticated
administrator procedure in [device_handover_transfer.md](device_handover_transfer.md).
Do not erase state, copy the developer's database, or disable camera authentication.

The complete Indonesian operator manual is
`ERGoSIGHT-Manual-Operator-0.2.5.pdf` in the handover ZIP, also available at
`output/pdf/ERGoSIGHT-Manual-Operator-0.2.5.pdf` in the source repository.
It covers installation, three network modes, pairing, worker photos, sessions,
RULA/REBA review, PDF/Excel/ZIP exports and troubleshooting, with 18 labelled
demonstration screenshots. Demo images and scores are not field-test evidence.

Close older ERGoSIGHT instances. Run `ERGoSIGHT-Setup-0.2.5.exe`, approve UAC,
then open the installed ERGoSIGHT shortcut. Node/Python/Excel are not required
on the operator laptop. Existing account, recordings and pairing remain in
`%APPDATA%/ergosight-desktop`; do not delete that directory when upgrading.

Use Devices > Scan LAN to reconnect paired cameras. For location Ethernet or
Wi-Fi, follow `network_setup_0.2.4.md`; those networking procedures still apply.
The Windows installer includes an offline Pi agent bundle but does not flash
Pi storage or silently replace its kernel modules.

## Operator Workspace

- Three cameras occupy one complete row, rather than a four-slot grid with an
  empty corner. One/two/four cameras and paging above four remain supported.
- Each video stage retains a 16:9 ratio instead of stretching to the remaining
  grid height. The full frame is retained; body parts are not cropped to fill a
  wide tile. Source images of a different ratio may still need letterboxing;
  any black bars already encoded by the source are not removed automatically.
- Use Focus camera for a larger view; Show all cameras returns to the wall.
- A per-camera strip shows recent tracks, highest available provisional RULA
  and REBA, and largest available neck/trunk angles among recent tracks. These
  maxima may belong to different people. Tooltips clarify their scope.
- Missing or expired data is `--`, not a fabricated zero. Preview-only and
  disconnected states do not present old values as live. Track retention follows
  the existing short grace interval to avoid flicker during missed detections.
- Scores remain provisional; final assessment and manual parameters belong in
  Session Review. Scores may be unavailable when pose components are missing.
- Assign workers opens the camera-scoped inspector. Video/overlay toggles,
  preview pacing and session Start/Stop remain available without page navigation.
- The colored blank application bar is now a neutral workspace bar showing the
  current section, backend status and logout. The redundant Electron File/Edit/
  View/Window menu is removed; native Windows titlebar, drag, minimize, maximize,
  close and standard OS window handling remain intact.

## Verification and Limits

Backend regression suite, desktop Node tests, lint/build and browser layout tests
are recorded in `handover_delivery_2026-12-06.md`. Browser camera/frame/score
fixtures are synthetic; they do not establish ergonomic accuracy or physical
multi-camera acceptance. Final review must use actual recorded evidence.

CAM_03 previously needed the Hailo 4.23 PCIe mmap-lock hotfix documented in
`cam03_kernel_freeze_2026-11-25.md`. That administrator procedure is separate from
installing this desktop release. Other Pi devices need individual inspection
before applying a kernel module patch. Kernel upgrades can invalidate overrides.

Unsigned Windows builds can show a publisher warning. Verify the delivery
checksum through a trusted channel before running. A clean-laptop installation,
long-duration physical multi-camera test, and Pi reboot acceptance must still
be completed before declaring full production acceptance.
