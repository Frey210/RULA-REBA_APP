# ERGoSIGHT 0.2.8 - Preview Recovery dan Login Renewal

## Preview

- Frame terakhir tetap terlihat ketika request gambar gagal atau terlambat.
- Setelah sekitar 1.2 detik tanpa respons frame yang berhasil, indikator memuat
  dan label Reconnecting ditampilkan, bukan langsung mengosongkan kartu kamera.
- Setelah 15 detik tanpa frame, status berubah menjadi Camera connection lost.
  Frame lama tetap diberi umur dan label **not live**; tidak dipresentasikan
  sebagai gambar langsung. Koneksi dicoba kembali otomatis.
- Jeda retry maksimal 4 detik, di luar waktu request. Tidak ada antrean request
  frame dalam satu kamera. Kamera lain tetap berjalan secara independen.
- Gambar berikutnya didekode sebelum mengganti gambar yang terlihat untuk
  mengurangi kedipan saat pergantian object URL.
- Perubahan status device dari polling tidak lagi langsung membongkar preview.
  Status heartbeat/perangkat dan ketersediaan frame tetap informasi berbeda.
- Indikator mendukung prefers-reduced-motion. Penghitung umur frame tidak
  diumumkan berulang setiap detik oleh screen reader.

Perubahan ini memperjelas gangguan sementara, bukan menghilangkan penyebab
network drop, USB camera stall atau beban inference. Snapshot/penilaian tidak
dianggap baru hanya karena frame lama masih terlihat.

## Autentikasi

- Sebelumnya refresh hanya dilakukan saat aplikasi dibuka. Saat JWT akses habis
  di tengah penggunaan, request API/gambar terus memakai token lama.
- Refresh sekarang terpusat, dipakai request JSON dan gambar serta token
  koneksi ulang WebSocket. Timer 30 detik dan event focus/visibility memeriksa
  kebutuhan pembaruan sebelum kedaluwarsa; HTTP 401 memiliki satu retry.
- Refresh serentak menggunakan satu permintaan bersama agar rotasi refresh
  token tidak saling membatalkan. Timeout satu frame tidak membatalkan refresh
  yang dipakai request lainnya.
- Keep me logged in mempertahankan pasangan token baru pada localStorage.
  Tanpa centang, penyimpanan tetap sessionStorage.
- Gangguan backend/network sementara tidak otomatis menghapus login tersimpan.
  Refresh token yang ditolak/kedaluwarsa tetap meminta sign-in kembali.
- Masa berlaku server tidak diubah: default access token 60 menit dan refresh
  token 30 hari. Keep me logged in bukan izin melewati pencabutan akses.
- Logout/pergantian akun membatalkan penerapan hasil refresh maupun data respons
  akun sebelumnya, termasuk respons yang body-nya masih sedang diterima.
- Refresh tidak lagi mereset pilihan kamera, panel worker atau insight sesi.

## Verifikasi

- 26 tes Node mencakup autentikasi, race logout, body streaming, pembatalan frame,
  timing preview, insight, discovery dan profile backend.
- 59 tes backend; versi API/backend/desktop cocok pada 0.2.8.
- Browser mock: tiga preview, gangguan singkat/panjang, frame tetap ada, label
  not live, pemulihan otomatis, satu refresh untuk request serentak, WebSocket
  memakai token baru dan Keep me logged in tetap tersimpan.
- Browser regression: layout 1/2/3/4/6 kamera, pagination, focus, assignment dan
  start/stop; idle preview diperiksa terpisah.
- Backend executable asli dengan database smoke terpisah: HTTP 401 sungguhan,
  refresh sekali, rotasi token, penolakan refresh token lama serta persistence.
- Smoke backend juga memeriksa PDF, Excel, ZIP dan diagnostik.

Uji waktu idle satu jam penuh serta gangguan fisik jaringan panjang belum
diwakili hanya oleh simulasi expiry/HTTP failure ini. Tidak ada perubahan pada
inference Pi, pairing, UUID atau konfigurasi jaringan Kit.

## Distribusi

Installer: `desktop/installer/release-0.2.8/ERGoSIGHT-Setup-0.2.8.exe`.
Installer masih unsigned; gunakan hash rilis yang tepercaya. Tutup assessment
sebelum upgrade. Data dan kunci profil backend harus tetap dipertahankan.

SHA256: `16B7917BF7287589EC1331BF3D8FD7E866C845380A2AEAFE6CCD1F4F13945F3E`.

## Pemasangan 8 Desember 2026

- Installer dipasang di laptop user melalui koneksi support Tailscale;
  executable desktop 0.2.8.0 dan API 0.2.8 telah diverifikasi.
- Database dan kunci profil dicadangkan sebelum pemasangan; pairing tidak direset.
- Aplikasi dibuka kembali pada desktop user. Layanan DHCP Kit tetap Running.
- CAM_01 (10.77.77.101), CAM_02 (10.77.77.102), CAM_03 (10.77.77.100)
  online, mode Kit terkonfirmasi, dan endpoint gambar masing-masing mengirim JPEG.
- Tidak ada assessment aktif yang ditinggalkan. Uji idle panjang dan putus-sambung
  kabel secara fisik tetap perlu dilakukan operator; hasil mock tidak menggantikannya.
- Smoke executable Electron terkemas serta regresi idle preview lulus.
