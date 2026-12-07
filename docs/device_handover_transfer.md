# Transfer Pi ke Laptop Pemilik Baru

## Penyebab error pada serah terima

Pesan `Camera rejected this backend's credential` pada instalasi 0.2.5 berarti
Pi sudah memiliki device token dari backend/profil sebelumnya. Pada laptop baru,
daftar Camera Nodes dapat kosong tetapi Discovered Devices tetap menunjukkan
`paired`: keduanya membaca penyimpanan yang berbeda. Ini bukan bukti kamera
rusak atau installer gagal. Installer tidak menyalin rahasia laptop pengembang.

Kode pairing baru hanya mengizinkan backend baru menerima pendaftaran. Kode itu
tidak memberi izin mengambil alih kamera yang sudah dimiliki backend lain.
Menggunakan email/password yang sama di backend baru juga tidak menyalin token.

## Pemulihan untuk perangkat yang sudah diserahkan

Administrator pemilik perangkat dapat memindahkannya melalui SSH. Tidak perlu
flash OS, mengganti kernel, menghapus edge_state.json, menyalin database pribadi
pengembang, atau membuka endpoint pairing tanpa autentikasi.

1. Tutup sesi pada semua kamera terkait. Di laptop baru jalankan ERGoSIGHT
   terpasang, login ke akun operator yang akan menjadi pemilik perangkat.
2. Sambungkan satu Pi secara Direct Ethernet agar jelas unit mana yang dipindah.
   Contoh CAM_03: alamat Pi `10.55.3.1`; temukan alamat laptop di adapter yang
   sama menggunakan `ipconfig`, misalnya `10.55.3.125`. Contoh bukan IP tetap.
3. Ambil skrip `systemd/transfer_backend.py` terbaru dari repo edge yang tepercaya
   pada komputer administrator. Kirim file ke Pi menggunakan SCP. Skrip hanya
   membutuhkan Python 3 standar pada Pi dan tidak memerlukan internet Pi.

   ```powershell
   scp .\transfer_backend.py admin@10.55.3.1:~/transfer_backend.py
   ssh admin@10.55.3.1
   ```

   Verifikasi host key lewat catatan administrator bila diminta. Jangan menghapus
   known_hosts secara membabi buta ketika muncul peringatan perubahan identitas.

4. Pada laptop baru klik Devices > Create pairing code. Di terminal SSH jalankan:

   ```bash
   cd /home/admin/RULA-REBA_Detection_HailoAI
   sudo python3 /home/admin/transfer_backend.py \
     --state /home/admin/RULA-REBA_Detection_HailoAI/data/edge_state.json \
     --cam-id CAM_03 \
     --edge http://10.55.3.1:8765 \
     --backend http://10.55.3.125:8000
   ```

   Ganti IP laptop dengan hasil `ipconfig` sebenarnya. Jangan gunakan
   `127.0.0.1` (menunjuk Pi sendiri), IP Pi sebagai backend, atau alamat Wi-Fi
   yang tidak dapat dijangkau Pi. Bila instalasi memakai `EDGE_DATA_DIR` kustom,
   administrator harus menunjuk state yang benar; UUID dan CAM ID diperiksa.

5. Masukkan password sudo ketika diminta, lalu kode pairing enam digit dari
   laptop BARU. Skrip menampilkan hostname/CAM ID/UUID dan backend tujuan.
   Ketik CAM ID yang benar untuk menyetujui transfer. Kode tidak dicetak ke log
   dan tidak disertakan pada argumen proses. Jangan kirim password melalui chat.
6. Skrip menolak sesi aktif, memeriksa akses backend, mencadangkan state secara
   privat, menghentikan service, melakukan pairing langsung ke backend baru,
   memverifikasi credential baru, menulis state atomik, lalu menyalakan service.
   UUID, CAM ID, konfigurasi Wi-Fi/Direct dan file proyek tidak dihapus.
7. Pada laptop baru klik Scan LAN / Refresh. Kamera seharusnya muncul di Camera
   Nodes. Jangan klik Pair berulang setelah transfer sukses. Periksa Online /
   Camera ready, lalu lakukan sesi uji singkat dan review snapshot.

## Bila gagal

- HTTP 404: kode salah/kedaluwarsa; buat kode baru dan ulangi.
- HTTP 409: cek apakah CAM ID dipakai unit lain atau akun lain pada backend
  tujuan; jangan menimpa identitas atau menghapus history.
- Backend tidak terjangkau: cek IP laptop, aplikasi terpasang, dan aturan
  firewall TCP 8000 untuk backend. Jangan menonaktifkan seluruh firewall.
- Kamera sedang deteksi: stop sesi melalui backend pemilik dahulu. Skrip tidak
  memaksa mengambil alih sesi yang aktif.
- Jika respons pairing terputus, backend tujuan mungkin sudah membuat node
  tetapi Pi masih memakai token lama. Ulangi dengan kode baru pada akun tujuan
  yang sama; jangan membuka pairing publik atau mengosongkan token.
- Folder pemulihan tercetak di `/var/backups/ergosight-transfer-*` dan berisi
  credential sensitif. Hanya administrator boleh mengaksesnya. Jika state baru
  sudah tersimpan tetapi service gagal start, perbaiki service; jangan otomatis
  mengembalikan state lama yang mengarah ke pemilik sebelumnya.

Transfer memberi laptop baru kontrol perangkat, bukan histori assessment lama.
Riwayat di laptop sebelumnya tetap di sana. Setelah transfer jangan operasikan
Pi dari laptop lama. Jika laptop lama memiliki akses SSH/admin Pi, cabut akses
tersebut sesuai proses serah terima organisasi. Gunakan jaringan LAN tepercaya;
protokol lokal aplikasi saat ini memakai HTTP, bukan transport terenkripsi.

## Status verifikasi

Ditambahkan 7 Desember 2026. Pengujian otomatis memeriksa penjagaan URL/identitas,
sesi aktif, pembatalan, backup, rotasi token, dan jalur kegagalan tanpa unpair.
Transfer aktual pada laptop user belum dilakukan oleh agent; unit sudah berada
di lokasi user dan IP/akses administrator perlu dikonfirmasi. Installer 0.2.5
yang telah diserahkan tidak diubah oleh penambahan alat administrator ini.
