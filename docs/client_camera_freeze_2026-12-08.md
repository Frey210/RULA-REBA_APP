# Client Three-Camera Investigation - 8 December 2026

Follow-up: the operator subsequently replaced CAM_03's USB-C power cable.
See [post-replacement retest](client_camera_cable_retest_2026-12-08.md) for the
later successful single-camera and three-camera tests. Findings below describe
the original failing state; do not treat that earlier disposition as the latest
device status.

## Scope and Access

Authorized SSH access to the operator's Windows laptop, with authenticated SSH
forwarding to the three Direct Ethernet networks. No pairing reset, database
rewrite, firmware flash, OS/kernel upgrade or public authentication bypass.
The operator approved diagnostic sessions/service restarts. Pi SSH host keys
were checked against existing pinned fingerprints before supplying credentials.
Customer secrets, images and account details are deliberately omitted here.

## Initial Findings

- Three laptop adapters were Up on distinct 10.55.1/2/3.0/24 networks, not the
  earlier overlapping-subnet configuration. CAM_01 uses a 100 Mbps adapter;
  CAM_02/03 use Realtek USB Gigabit adapters.
- CAM_03 was idle and reachable at inspection, running kernel
  6.18.50+rpt-rpi-2712, Hailo driver 4.23.0 and the existing mmap-lock override:
  `/lib/modules/6.18.50+rpt-rpi-2712/updates/ergosight/hailo_pci.ko`,
  srcversion `30DDE7EC2257F8EDD3C0D78`. Reinstalling that same patch is not a
  demonstrated fix for this recurrence.
- CAM_03 edge commit was 228ef2f; CAM_02 was f655446. These predate later docs
  and the standalone ownership transfer tool, but the installed application
  could authenticate/control the nodes. Version difference alone is not proof
  of this freeze's cause.
- CAM_03 retains an offline system clock around 26 November. Backend-selected
  session codes use UTC and can therefore still show 7 December while the
  operator's local calendar is 8 December. Distinguish clocks in diagnostics.
- CAM_03's stored backend address still pointed to an earlier adapter lease.
  Authenticated `/reconnect` successfully updated it to the current route before
  reproduction. The freeze still occurred; stale callback alone does not explain it.

## Why Other Cameras Stop

The previous three-camera session metadata and backend log show successful
operator heartbeats but repeated CAM_03 lease failures. The final operator
heartbeat was approximately one second before the stop request, while the last
all-camera lease confirmation was approximately 31 seconds earlier.

`backend/app/services/device_monitor.py` deliberately stops the entire selected
session if all camera leases have not been confirmed for 30 seconds. The edge
lease expires after 25 seconds without renewal. Thus the simultaneous shutdown
of otherwise reachable cameras is consistent with a CAM_03 failure triggering
the session-wide safety policy, not evidence that CAM_01/02 also lost power.
The safety policy has not been disabled or extended to hide missing cameras.

## Controlled Tests

Diagnostic records remain labelled in the customer's application; existing
recordings were not deleted. No real-worker image was downloaded for this work.

| Session | Test | Observed outcome |
| --- | --- | --- |
| SESSION_20261207_003 | CAM_01/02 initial harness | Test stopped normally after a support tunnel HTTP keepalive error; not a completed duration test. |
| SESSION_20261207_004 | CAM_01/02, 150 seconds with explicit operator heartbeats | Both remained online, inference ready; observed frame ages roughly 122-518 ms. Stop returned 200, final review_pending. |
| SESSION_20261207_005 | CAM_03 after authenticated callback refresh | Freeze during startup, start returned 503, laptop Ethernet link became Disconnected/0 bps, ping failed. Operator power-cycled CAM_03 to recover diagnostics. |
| SESSION_20261207_006 | CAM_03, temporary PCIe performance policy | Initially ready, then offline around 16 seconds; Ethernet again Disconnected/0 bps. Session entered stopping and stop was requested. This mitigation did not resolve the failure. |

The successful two-camera test is a bounded backend/API control test on real
hardware, not long-duration acceptance or a complete Electron operator workflow.

## CAM_03 Evidence and Limits

Persistent journaling was already enabled (100 MB, seven-day retention,
10-second synchronization). A bounded, one-second power/temperature/carrier
sampler was added for diagnosis, flushing each sample to disk. Last persisted
samples before the first reproduction had carrier=1, throttled=0x0,
temperature about 62 C, and EXT5V around 4.94 V. These do not exclude sub-second
power transients. Previous kernel log did not retain a panic or the old
find_vma warning storm at the new failure; absence of a saved trace is not proof
that the kernel/hardware is healthy.

CAM_03 has an ASM1182e PCIe switch carrying both a Silicon Motion NVMe SSD and
Hailo-8. The current PCIe policy was powersave. A runtime-only switch to
performance disabled ASPM/Clock PM, verified through lspci, but did not prevent
the second freeze. No boot parameter or persistent ASPM unit was installed.
Reboot restores the original policy. Do not describe this attempt as a fix.

Windows still recognized the CAM_03 adapter with ConfigManagerErrorCode 0 after
the failure, but reported disconnected link; USB power saving/selective suspend
were enabled. Adapter/cable faults still require controlled cross-testing rather
than attributing every link loss to the Pi OS.

## Later Evidence: Undervoltage Confirmed

After the second reproduction and the operator's confirmed manual power-cycle,
the retained sampler showed `throttled=0x50000`, changing from 0x0 during that
boot. Kernel journal from the same test boot explicitly recorded
`hwmon hwmon4: Undervoltage detected!`. This is evidence of an actual
power-integrity event, not a conclusion drawn from the nominal PSU label.

The first sample group contained 57 samples over 57.9 seconds, ADC readings
4.94058-5.09736 V and no saved throttle flags. The second contained 19 samples
over 18.6 seconds, ADC readings 4.86688-5.05046 V and historical undervoltage /
throttle flags. A once-per-second ADC reading need not catch the lowest voltage
of a brief transient; the historical flags and kernel message capture additional
evidence. The flags do not identify which component caused the voltage drop.

The operator clarified the CURRENT installation uses one mesh/enclosed switching
PSU rated 5 V 5 A per Pi, with a custom two-conductor power connection terminating
in USB-C. It is NOT one shared 5 A supply for all three Pi devices. Earlier
assumptions about an official Pi supply must not be carried into this incident.

CAM_03 currently reports `usb_max_current_enable=0`; it was not forced to 1.
Two power conductors alone do not prove faulty wiring, but neither the rating nor
the connector shape verifies loaded voltage, connector/termination resistance,
current capability or appropriate USB-C/PD behavior. USB data wires are not
required merely to deliver power. Do not misdiagnose this as missing D+/D-.

Only CAM_03's Windows Ethernet adapter was restarted, using Restart-NetAdapter;
link subsequently returned to Up/1 Gbps and ping responded. The Pi boot ID had
also changed, and the operator confirmed another power-cycle, so this is NOT
proof that resetting the Windows adapter cured the Pi failure. No adapter power
management settings were changed.

## Disposition and Safe Next Step

All diagnostic sessions are inactive (review_pending or failed), all three
cameras were online/idle in the final check, and the bounded sampler service was
inactive. CAM_03 is back on its original powersave policy after power-cycle; no
ASPM boot override was installed. The support SSH forwarding tunnel is closed
after inspection. Existing pairing/data, kernel, EEPROM and application binaries
are unchanged. No power-supply swap, mains work, live voltage adjustment or
physical rewiring was performed by the agent.

Do not repeatedly start CAM_03 under the same unverified supply path or bypass
voltage warnings. A qualified technician should verify the low-voltage path at
the Pi under load, cable/connectors/terminations and source transient behavior,
or conduct an isolated test using a known-good Pi-compatible power source and
its cable. Never connect a second source in parallel with the existing supply.
The operator need not open a live mains PSU; safe access to the low-voltage
connector or a technician may still be required if it is inside the enclosure.

CAM_01/02 can be selected without CAM_03 as a temporary operational workaround,
subject to normal monitoring; the 150-second test is not long-duration product
acceptance. The failing component in CAM_03's power path and successful
three-camera acceptance remain UNRESOLVED pending physical verification.
Kernel/EEPROM changes require separate evidence and a recovery plan, not a
blanket upgrade on handed-over hardware.

## References

These sources informed hypotheses, not a diagnosis by analogy:

- [Raspberry Pi kernel ASPM implementation](https://raw.githubusercontent.com/raspberrypi/linux/rpi-6.18.y/drivers/pci/pcie/aspm.c): performance policy disables ASPM/Clock PM.
- [Raspberry Pi vcgencmd documentation](https://www.raspberrypi.com/documentation/computers/os.html#get_throttled): 0x10000 is historical undervoltage, 0x40000 historical throttling.
- [Pi power and USB current limits](https://www.raspberrypi.com/documentation/computers/raspberry-pi.html#power-supply): source/peripheral power requirements and USB-PD capability.
- [ASM1182e/NVMe kernel report](https://github.com/raspberrypi/linux/issues/7635): a different PCIe link-training failure on similar switch hardware; not proof of the client's cause.
- [Prior local CAM_03 investigation](cam03_kernel_freeze_2026-11-25.md): earlier mmap-lock patch and limited retest, not an assertion that all freeze modes were eliminated.
