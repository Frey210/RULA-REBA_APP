# Client Camera Cable Retest - 8 December 2026

## Change and Scope

The operator reported replacing CAM_03's custom USB-C power cable after the
[earlier undervoltage investigation](client_camera_freeze_2026-12-08.md).
The agent did not physically inspect the cable, source adjustment or enclosure.
No kernel, firmware, pairing reset, application binary, power-limit override or
persistent PCIe policy change was introduced for this retest.

Authorized remote inspection used the existing operator laptop/backend and
real Pi devices. Diagnostic sessions are explicitly labelled in the application.
Only state/counters were retained for support; no actual worker image was
downloaded to the support workspace. Preview HTTP responses were checked in
memory and discarded.

## Operator's Longer CAM_01/02 Session

`SESSION_20261207_007` has persisted start/stop timestamps spanning approximately
32 minutes 40 seconds. Its metadata identifies CAM_01 and CAM_02, both started
successfully and both returned a normal stop result. Final status: review_pending.

Stored detections: CAM_01 3,026; CAM_02 2,960; session ergonomic event count 19.
This verifies data reached storage, rather than merely a preview being visible.
Counts do not establish continuous worker visibility, identity accuracy, fixed
inference FPS or ergonomic accuracy throughout the entire session. The support
agent inspected these records retrospectively, not every second of that run.

## CAM_03 Baseline and Single-Camera Test

At the initial post-replacement inspection CAM_03 was online/idle on a fresh
boot with throttled=0x0. The original powersave PCIe policy was active and
usb_max_current_enable remained 0. The previous Hailo kernel module mitigation
was not reinstalled or changed.

`SESSION_20261207_008` ran CAM_03 alone for a 90-second target, with regular
authenticated operator heartbeats. Startup and stop returned HTTP 200; final
status review_pending. All sampled inference readiness checks stayed healthy,
and all preview requests returned HTTP 200. Exact aggregates and the combined
three-camera outcome are recorded below.

Actual observed duration was 91.8 seconds, with 17 health/preview samples;
inference-frame age was 160-333 ms. No worker detections/events were stored in
this single-camera run; it establishes pipeline/preview stability, not worker
visibility or ergonomic assessment completeness.

## Combined Three-Camera Test

`SESSION_20261207_009`, CAM_01/02/03, five-minute target, completed 302.1 seconds
without an early stop or loss of sampled readiness. All three cameras returned
normal stop results and the session reached review_pending.

There were 53 observation cycles, each checking all three cameras and reading
their preview endpoint: 159 successful HTTP 200 frame responses. These are
discrete support probes, not a measurement of the operator's display FPS or
end-to-end motion latency. Observed inference-frame freshness:

| Camera | Frame age, min-max | Stored worker detections |
| --- | --- | --- |
| CAM_01 | 115-362 ms | 710 |
| CAM_02 | 112-436 ms | 646 |
| CAM_03 | 103-373 ms | 435 |

The session stored 13 ergonomic events. This confirms data from CAM_03 reached
the owning backend, not merely a camera preview. Differences in detection counts
are not, by themselves, evidence of dropped frames: person visibility varies.

## CAM_03 Power and Kernel Observations

A bounded one-second sampler retained 478 samples across 482.2 seconds spanning
baseline, single-camera and combined tests. All samples had throttled=0x0 and
Ethernet carrier=1, and the Pi boot ID remained unchanged. Its input-voltage ADC
readings ranged from 5.10138 to 5.23538 V; temperature ranged from 39.5 to 54.3 C.
No undervoltage, find_vma, panic or lockup message matched the current-boot
kernel-log check. These sampled readings are not a calibrated electrical
certification or a guarantee that no sub-second transient can ever occur.

The policy remained powersave throughout: the unsuccessful earlier performance
experiment was not made persistent. usb_max_current_enable remained 0. No
overcurrent/voltage warning bypass, new driver backport or kernel update was
needed for these successful tests.

## Disposition

The post-replacement result is consistent with the cable/power path improvement
addressing the observed startup failure in these two controlled tests. It does
not independently prove that the cable was the only physical change or certify
every component in that path.

All three cameras were online/idle at the final backend check, all diagnostic
sessions inactive, and the support-only sampler was stopped. The SSH forwarding
tunnel was closed and the temporary local customer database copy removed after
analysis. Existing user recordings and labelled diagnostic records remain on
the operator laptop. No new desktop installer is required for this hardware
change; the application binaries and authentication/pairing remain unchanged.

## Limits

A short post-replacement success does not certify the PSU/USB-C assembly,
electrical safety, multi-hour stability or ergonomic scoring accuracy. A power
rating or connector shape alone does not establish loaded voltage or USB-PD
capability. Do not force higher USB current or adjust an exposed mains PSU to
mask an unstable low-voltage path. Further physical supply/cable inspection
must be done safely by a qualified person when needed.
