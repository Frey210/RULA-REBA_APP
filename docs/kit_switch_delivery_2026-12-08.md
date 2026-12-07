# Kit Switch Delivery - 8 Desember 2026

## Implementasi

- [x] Windows DHCP terpisah dari Electron, adapter fisik khusus dan pemeriksaan konflik.
- [x] Backup/restore adapter, firewall terbatas dan guard task startup SYSTEM.
- [x] Pi Kit DHCP client serta alias recovery; timeout Kit menuju rescue, bukan Direct.
- [x] Wizard staging, verifikasi UUID/credential/callback dan konfirmasi lewat DHCP.
- [x] Inventaris MAC terautentikasi disimpan untuk melanjutkan setup setelah restart aplikasi.
- [x] Upgrade installer mempertahankan layanan Kit; uninstall mengembalikan adapter.
- [x] Bundle Pi offline, license/source distribusi DHCP dan runtime tersedia bersama installer.
- [x] Paket awal 0.2.6 terpasang; uji reboot menemukan ketidaksamaan versi backend.
- [x] Perbaikan 0.2.7: satu konstanta versi backend dan tes kesesuaian API/desktop/metadata.
- [ ] Verifikasi upgrade 0.2.7 dan startup Windows pada adapter Kit yang sekarang terdeteksi.

Panduan: [Kit Switch 0.2.6](kit_switch_0.2.6.md).

## Hasil Perangkat Nyata

Laptop `LAPTOP-TL8QLAQJ`, satu adapter `Ethernet 4`, satu switch unmanaged,
tanpa router LAN dan tanpa ICS. Wi-Fi/Tailscale laptop tidak diubah.

| Kamera | DHCP saat pengujian | Recovery |
| --- | --- | --- |
| CAM_01 | 10.77.77.101 | 169.254.77.11 |
| CAM_02 | 10.77.77.102 | 169.254.77.12 |
| CAM_03 | 10.77.77.100 | 169.254.77.13 |

Laptop: `10.77.77.1/24` dan `169.254.77.1/24`. Ketiga Pi memakai edge commit
`fbcb79a`; konfigurasi pairing, identitas, data dan modul Hailo dipertahankan.

Pengujian aktual:

- CAM_03 staging tanpa konfirmasi: masuk rescue dan dapat diakses lewat recovery.
- Lease DHCP dan alias recovery aktif bersamaan pada NetworkManager 1.52.1.
- Reconnect backend terautentikasi dan konfirmasi socket DHCP: HTTP 200 semua Pi.
- DHCP Windows dihentikan; profil Kit CAM_03 diaktifkan ulang tanpa lease:
  recovery tetap dapat diakses, `dhcp_address=null`. DHCP kembali berjalan:
  lease diperoleh kembali tanpa power-cycle. Tidak menguji expiry lease satu jam.
- Reboot CAM_03: Kit terkonfirmasi bertahan, boot kernel/userspace 9.962 detik,
  aktivasi eth0/DHCP sekitar detik 8.9 sejak kernel boot. Ini bukan pengukuran
  power-on/firmware end-to-end. `throttled=0x0` setelah reboot.
- Sesi `SESSION_20261207_010`: 181.1 detik, 33 siklus, 99 pengambilan JPEG
  HTTP 200, seluruh kamera online/ready. Usia frame yang dilaporkan 95-348 ms;
  bukan pengukuran latensi gerakan-ke-layar. Stop HTTP 200, `review_pending`,
  semua hasil stop kamera sukses. Tanggal ID mengikuti jam laptop user.

## Verifikasi Kode dan Paket

- Backend: 59 tes termasuk pemeriksaan kesesuaian versi; edge: 96 tes lolos.
- Node: 8 tes lolos (input elevasi, validasi pengirim IPC, discovery dan rollback errors).
- PowerShell: parser, CIDR, INI tanpa gateway/DNS, guard pra-mutasi, SID lokal,
  mock restore adapter dan serialisasi array kosong lolos; tes tidak mengubah jaringan.
- Browser Kit: active-session lock, UAC error, UUID salah, urutan reconnect/confirm,
  recovery tidak dikonfirmasi dan Direct recovery eksplisit; viewport 1120/1440.
- Browser Direct/Location lama tetap lolos; build TypeScript/Vite dan lint lolos.
- Backend terbungkus: migrasi, auth, PDF/font/logo, Excel, ZIP dan diagnostik lolos.
- Smoke awal Electron hanya memeriksa health sehingga melewatkan mismatch versi;
  diperketat dengan pemeriksaan versi API dan proses setelah health siap.
  Paket 0.2.7 lolos tes startup yang diperketat dengan profil smoke terpisah.

Installer pengganti: `desktop/installer/release-0.2.7/ERGoSIGHT-Setup-0.2.7.exe`.
Installer belum ditandatangani Authenticode. Windows dapat menampilkan peringatan
publisher; verifikasi hash dari rilis tepercaya sebelum menjalankannya.
Paket awal 0.2.6 tidak untuk distribusi lanjut. Hash salinan installer awal
laptop user dicocokkan sebelum instalasi. Backup
database dan kunci backend tersimpan di `%LOCALAPPDATA%/ERGoSIGHT/backups`.

## Batas Penerimaan

Reboot Windows menemukan adapter terkonfigurasi Ethernet 4 tidak hadir; Windows
hanya mengenali Ethernet 3. Guard menahan DHCP, bukan memilih adapter lain secara
diam-diam. Konfigurasi sebelum penyesuaian disimpan di ProgramData untuk audit.

Belum diterima final: startup Windows pada adapter yang terdeteksi setelah perbaikan;
belum diuji: laptop bersih,
lease expiry panjang, beban satu shift, dan kembali Direct pada perangkat nyata.
Guard startup terdaftar dan start ulang guard/engine telah diuji, bukan pengganti
uji reboot Windows. Resume DHCP dapat mengikuti backoff klien; gunakan recovery
dan Retry Kit DHCP bila diperlukan.

MAC filter bukan autentikasi/packet isolation. Stock engine dapat memberi NAK
terhadap request MAC asing. Hanya untuk switch Kit terisolasi; tidak ada klaim
aman menyalakan DHCP pada LAN kantor. Recovery tetap memerlukan Pi/OS/kabel/daya
yang hidup. Server Kit tidak memberikan akses Internet ke Pi.

Arsip sumber compiler/runtime besar tidak disimpan sebagai blob Git biasa;
SHA256/download pins tersimpan di vendor provenance dan byte sumber sebenarnya
disertakan dalam installer pada `resources/kit-network/upstream`.
