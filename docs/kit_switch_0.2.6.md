# Kit Switch tanpa Router - ERGoSIGHT 0.2.7

## Topologi

```text
Laptop Windows -- satu Ethernet -- switch unmanaged
                                  |-- CAM_01
                                  |-- CAM_02
                                  `-- CAM_03
```

Switch memerlukan daya. Jangan sambungkan switch Kit ke router/LAN kantor,
Internet Connection Sharing, atau Pi yang masih menjalankan DHCP Direct.
Wi-Fi laptop boleh tetap dipakai untuk Internet/Tailscale; tidak perlu sharing.

Windows memberikan alamat DHCP hanya untuk MAC kamera yang terdaftar.
Windows tidak menawarkan gateway, DNS, atau NAT ke Pi. Gateway tidak diperlukan
untuk komunikasi lokal kamera-aplikasi. Mode Kit bukan pengganti router Internet.

## Persiapan Pertama

1. Install `ERGoSIGHT-Setup-0.2.7.exe`, izinkan UAC, buka shortcut terpasang.
   Paket awal 0.2.6 sudah digantikan karena pemeriksaan versi backend gagal.
2. Pastikan Pi sudah diperbarui dengan helper Kit, dipairing ke akun/backend ini,
   dan tidak ada sesi assessment aktif. Installer menyertakan bundle pembaruan Pi
   di `resources/edge-update`; pembaruan Pi lama tetap pekerjaan administrator.
3. Buka **Devices**. Bagian **Kit switch** menampilkan adapter fisik dan MAC Pi
   yang sudah dibaca lewat koneksi terautentikasi. MAC kosong berarti Pi perlu
   diperbarui atau dihubungkan kembali, bukan alasan untuk reset pairing.
4. Pilih kamera yang sekarang masih dapat dijangkau. Tekan
   **Stage selected cameras**. Kamera akan mematikan DHCP Direct dan beralih ke
   DHCP client Kit. Offline sementara pada tahap perpindahan ini normal.
5. Pindahkan hanya kamera yang sudah di-stage ke switch. Sambungkan satu adapter
   Ethernet laptop ke switch. Jangan menyambungkan adapter laptop lain ke switch
   yang sama. Dengan satu port laptop, ulangi staging tiap Pi lewat kabel Direct
   terpisah dahulu; inventaris MAC tersimpan pada backend untuk kelanjutan setup.
6. Pilih adapter Kit, centang konfirmasi switch terisolasi, pilih semua kamera
   yang MAC-nya sudah dibaca, lalu **Prepare server**. Setujui UAC.
7. Windows mem-backup konfigurasi adapter, memilih subnet yang tidak bertabrakan,
   menambahkan alamat server/pemulihan dan memulai layanan DHCP terpisah.
   Jika server DHCP lain menjawab, setup ditolak. Pemeriksaan ini bukan jaminan
   bahwa jaringan kantor aman dipakai: kewajiban isolasi tetap berlaku.
8. Tekan **Find CAM_01** dan ulangi untuk tiap kamera. Aplikasi mencocokkan UUID,
   memverifikasi kredensial dan callback backend, kemudian mengonfirmasi alamat
   DHCP. Tidak ada penghapusan identitas atau reset token pairing.
9. Jika hanya alamat recovery yang tersedia, tekan **Retry Kit DHCP**, kemudian
   verifikasi kembali. Jangan mengonfirmasi lewat alamat recovery atau Wi-Fi.
10. Pastikan seluruh kamera **Online / Camera ready**, lalu mulai assessment.

Batas konfirmasi Pi adalah 180 detik. Jika terlewat, Pi masuk **rescue**, bukan
DHCP Direct. Tetap di switch, gunakan **Find** dan **Retry Kit DHCP**. Jangan
mem-flash OS hanya karena DHCP belum mendapatkan alamat.

## Penggunaan Harian

- Pasang satu Ethernet laptop dan semua Pi ke switch Kit, lalu nyalakan perangkat.
- Buka aplikasi. Layanan DHCP dan guard berjalan terpisah dari Electron;
  menutup aplikasi tidak mematikan DHCP. Deteksi tetap mengikuti sesi/pairing.
- Buka Live Assessment, pilih kamera dan jalankan sesi seperti biasa.
- Hentikan sesi sebelum memindahkan jaringan, menutup aplikasi atau shutdown Pi.
- Jika berganti USB adapter atau berganti laptop, konfigurasi Kit perlu disiapkan
  kembali. Laptop baru juga memerlukan transfer kepemilikan yang sah.

## Alamat dan Pemulihan

Alamat server/pool dilihat pada **Kit switch**; jangan menganggap subnet selalu
sama pada semua laptop. Kandidat subnet: `10.77.77.0/24`, `10.78.78.0/24`,
`172.29.241.0/24`, dan `192.168.77.0/24`. Server `.1`, pool `.100` sampai `.199`.
Alamat DHCP tiap kamera dapat berubah. UUID dan kredensial adalah identitasnya.

| Perangkat | Alamat recovery tetap |
| --- | --- |
| Laptop pada adapter Kit | `169.254.77.1/24` |
| CAM_01 | `169.254.77.11/24` |
| CAM_02 | `169.254.77.12/24` |
| CAM_03 | `169.254.77.13/24` |

Recovery hanya bekerja jika koneksi fisik dan OS Pi masih hidup. Ia tidak
memperbaiki PSU, kabel, kegagalan boot, switch tanpa daya, atau USB-LAN rusak.

- DHCP berhenti: gunakan **Refresh kit status**; pastikan adapter yang dipilih
  masih terpasang. **Find** dapat menjangkau recovery walaupun belum ada lease.
- Setup Windows terputus: **Restore adapter** mengembalikan backup sebelum retry.
- Jangan **Stop kit server** selama assessment. Tombol ini mematikan layanan dan
  mengembalikan konfigurasi adapter Windows; kamera di Kit dapat menjadi offline.
- Kembali ke Direct: hanya satu Pi pada kabel langsung yang terpisah dari switch,
  gunakan alur recovery **Return to direct cable**. Ini menghentikan server Kit
  dan mengembalikan adapter; lanjutkan **Scan LAN**. Jangan aktifkan DHCP Direct
  ketika Pi masih ada di switch bersama.
- Location/router tetap DHCP client untuk LAN yang sudah memiliki server DHCP.
  Mode Location lama masih memakai rollback ke profil sebelumnya; jangan gunakan
  mode tersebut sebagai pengganti Kit pada switch tanpa router.

## Administrator

- Runtime: `%ProgramData%\ERGoSIGHT\kit-network\engine`.
- Backup/status: `%ProgramData%\ERGoSIGHT\kit-network\state.json`.
- Service internal: `OpenDHCPServer`, display `ERGoSIGHT Kit DHCP`.
- Task startup: `ERGoSIGHT Kit Network Guard`, dijalankan sebagai SYSTEM.
- Guard memeriksa adapter, IP dan gateway setiap sekitar 5 detik; engine hanya
  dimulai pada konfigurasi yang cocok. Ini bukan pemantauan jaringan real-time
  atau pencegahan mutlak terhadap adapter yang dipindahkan ke LAN lain.
- Firewall DHCP dibatasi program, adapter dan UDP 67. HTTP lease UI dimatikan.
  Backend memakai aturan TCP 8000 lokal dari installer.
- Normal upgrade mempertahankan layanan/config/data. Uninstall mengembalikan
  adapter; adapter yang dipakai perlu tersambung agar backup dapat dipulihkan.
- Filter MAC hanya membatasi alokasi, bukan autentikasi dan bukan jaminan mesin
  DHCP diam terhadap MAC asing. Native DHCP engine hanya untuk segmen terisolasi.
- Lisensi, kode sumber DHCP dan sumber runtime pendamping disertakan pada
  `resources/kit-network`; jangan menghapusnya dari distribusi biner.

Jangan menjalankan `install-networking.sh` untuk update rutin: script provisioning
lama membuat ulang Direct. Gunakan `install-network-modes.sh` yang mempertahankan
profil aktif. Jangan menghapus `.env`, `edge_state.json`, UUID, atau token untuk
mengatasi perpindahan IP.
