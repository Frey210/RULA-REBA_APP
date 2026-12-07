# Priority Roadmap

Dokumen ini menjadi urutan kerja utama setelah fondasi backend, Electron, dan edge device sudah berjalan. Roadmap ini sengaja memprioritaskan single-camera workflow yang stabil sebelum memperluas sistem ke cloud, multi-camera, atau enterprise features.

Gate aktif per 24 Oktober 2026: [audit deteksi dan pencatatan](audit_detection_recording_2026-10-24.md).
Temuan audit harus ditutup sebelum fitur berikutnya: validasi akses/perangkat dan
lifecycle sesi, capture berlatensi terbatas, bukti/skor/durasi yang konsisten,
stabilitas Re-ID, kemudian pengujian multi-kamera. Status fitur "implemented" di
bawah menunjukkan fondasi tersedia, bukan bahwa gate ketahanan tersebut sudah lulus.

Pembaruan 0.2.1: [delivery lanjutan](stabilization_followup_2026-10-24.md).
Workspace multi-kamera, laporan PDF/ZIP lengkap, diagnostik privat, pemisahan profil
backend, dan clock sesi LAN tanpa internet sudah diimplementasikan. Validasi dua
Pi fisik, 60 menit dengan beberapa worker, dan akurasi ergonomi referensi belum
lulus. CAM_03 kini terhubung dan agent sudah diupgrade, tetapi masih perlu
pairing/uji sesi; lihat [deployment CAM_03](cam03_upgrade_2026-10-24.md).
Retensi destruktif otomatis sengaja nonaktif.

CAM_01 juga telah diupgrade ke agent fbd2b4e. Pairing legacy belum memiliki
kredensial kontrol baru; perlu Pair ulang melalui akun pemilik tanpa menghapus
record kamera. Lihat [deployment CAM_01](cam01_upgrade_2026-10-24.md).

## Priority 0 - Stabilization Baseline

Goal: memastikan fitur yang sudah ada tidak mudah rusak saat fitur baru ditambahkan.

Work items:

- Keep backend tests, desktop lint/build, and Alembic migration checks passing.
- Keep Electron startup behavior clear when backend or Vite port is already occupied.
- Keep Raspberry Pi edge service boot-safe after shutdown/reboot.
- Maintain clear API contracts between edge, backend, and desktop.

Exit criteria:

- Developer can run backend and Electron reliably.
- Raspberry Pi can reboot without losing Hailo/boot configuration.
- Existing live session flow remains usable.

## Priority 1 - Live Assessment Productization

Status 0.2.3: selector Preview camera tersedia sebelum sesi dan setelah Stop,
terpisah dari kamera sesi. Pilihan kamera tertentu/semua paired/kamera sesi tidak
mengubah pencatatan atau menyalakan deteksi. Lihat
[delivery preview](preview_camera_2026-10-24.md).

Goal: membuat layar live assessment terasa seperti produk, bukan debug console.

Work items:

- Improve multi-worker live layout.
- Ensure overlay aligns with camera stream.
- Keep live stream stable over long sessions.
- Preserve worker identity cards through short detection gaps.
- Add clear session state: idle, preparing, running, stopping, review pending.
- Add operator actions: start session, stop session, assign worker, open review.

Exit criteria:

- One session can be run end-to-end from Electron.
- UI remains readable with 2-3 workers.
- Operator does not need to inspect raw payloads.

## Priority 2 - Worker Identity and Enrollment

Goal: mengurangi kebingungan identitas worker saat live assessment.

Work items:

- Use worker registry as the authoritative identity list.
- Keep manual worker assignment persistent per session.
- Store front/left/right full-body enrollment photos.
- Add enrollment quality feedback for resolution, blur, and body framing.
- Prepare enrollment photos for future body appearance matching.

Exit criteria:

- Operator can assign Re-ID track to a registered worker.
- Assignment remains stable in session history.
- Enrollment photos are available during review and identity confirmation.

## Priority 3 - RULA/REBA Scoring Workflow

Goal: menghasilkan skor ergonomi yang bisa diaudit, bukan hanya angka sementara.

Work items:

- Normalize pose angles used by RULA/REBA.
- Calculate provisional RULA and REBA from observable posture.
- Mark missing manual inputs explicitly.
- Add manual review fields for load, coupling, activity, wrist twist, and other non-observable scoring inputs.
- Store provisional and final assessment separately.

Exit criteria:

- Live screen can show provisional risk.
- Review screen can produce final score.
- Stored score has component breakdown and source evidence.

## Priority 4 - Event Engine

Goal: mengubah stream frame menjadi kejadian ergonomi yang berguna.

Work items:

- Define event table/model and schemas.
- Detect risk transitions such as high-risk started/ended.
- Track event duration per worker and session.
- Attach representative detection and snapshot references.
- Create event summaries for session review.

Exit criteria:

- Analytics no longer depend on reading every raw detection frame.
- Session review can show timeline of important events.
- High-risk duration can be calculated reliably.

## Priority 5 - Session Review and Worker Timeline

Goal: membuat pengguna dapat memahami sesi setelah monitoring selesai.

Work items:

- Build review page based on event timeline.
- Filter timeline by worker, risk level, and event type.
- Show snapshots or representative frames for important events.
- Allow review completion and final assessment confirmation.

Exit criteria:

- A stopped session can be reviewed and completed.
- User can identify worst postures and confirm scoring inputs.

## Priority 6 - Exposure Analytics

Status: baseline implemented with period overview, worker/session ranking, daily trends, worst events, and average/peak RULA-REBA.

Goal: menghasilkan insight yang bernilai untuk HSE dan supervisor.

Work items:

- High-risk duration per worker.
- Average and peak RULA/REBA.
- Worst posture/event list.
- Top risky workers and sessions.
- Daily/weekly trend summaries.

Exit criteria:

- Dashboard answers where risk is concentrated.
- Analytics use persisted sessions, events, and assessments.

## Priority 7 - Reports

Status: implemented in 0.2.2 with structured PDF sections, formatted Excel with
embedded photos, explicit PDF/Excel/ZIP download controls, original photos and
sample CSVs/checksum manifest in ZIP. Report versions remain immutable and owner-only.
See [report export delivery](report_exports_2026-10-24.md).

Goal: membuat output yang bisa dibagikan untuk audit internal.

Work items:

- Session report PDF.
- Worker exposure summary.
- Event timeline summary.
- Snapshot evidence.
- Review notes and final score breakdown.

Exit criteria:

- Completed session can produce a PDF report.
- Report can be used without opening the application.

## Priority 8 - Deployment Hardening

Status: installer 0.2.7 installed on the operator laptop with preserved data/pairing.
Isolated Kit switch, three-camera 181-second session, recovery without DHCP and
Windows restart verified. See [delivery evidence](kit_switch_delivery_2026-12-08.md).
Clean-laptop installation, long-shift operation and wider adapter/driver acceptance
remain open.

Goal: membuat aplikasi mudah dipakai tanpa terminal.

Work items:

- Package backend as a local service.
- Keep Electron as UI client.
- Add local storage/log folder conventions.
- Add automatic migration at service startup.
- Prepare installer strategy.

Exit criteria:

- User does not need to run `npm`, `python`, or `uvicorn` manually for normal use.
- Application can start after Windows reboot.
