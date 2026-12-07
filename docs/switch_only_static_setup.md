# Panduan SSH: Tiga Kamera dan Laptop Melalui Switch Tanpa Router

Panduan administrator untuk instalasi ERGoSIGHT yang memakai NetworkManager,
interface `eth0`, profil `ERGoSIGHT Direct LAN`, dan service
`ergoquipt-edge-agent`. Ini konfigurasi manual khusus; aplikasi 0.2.5 belum
menyediakan mode Static Switch. Jangan memakai tombol Apply Ethernet mode di
aplikasi setelah konfigurasi ini, karena helper saat ini hanya mengenal Direct
dan Location DHCP. Instal ulang helper networking juga dapat menimpa pengaturan.

**Kerjakan satu Pi dahulu. Jangan menyatukan tiga Pi yang masih menjalankan
DHCP Direct pada switch. Jangan jalankan perintah Linux di PowerShell Windows.**
Jangan lakukan saat ada sesi assessment aktif. Perubahan jaringan tidak
memindahkan kepemilikan pairing; transfer dilakukan terpisah pada tahap akhir.

## 1. Rencana Alamat

| Unit | IP lama Direct untuk masuk SSH | IP baru Static Switch |
| --- | --- | --- |
| CAM_01 | 10.55.1.1 | 192.168.50.11/24 |
| CAM_02 | 10.55.2.1 | 192.168.50.12/24 |
| CAM_03 | 10.55.3.1 | 192.168.50.13/24 |
| Laptop Ethernet | DHCP awal | 192.168.50.10/24 |

Subnet mask seluruhnya `255.255.255.0`; gateway/DNS Ethernet dikosongkan.
Internet laptop tetap dapat melalui Wi-Fi. Pastikan subnet 192.168.50.0/24
tidak digunakan oleh Wi-Fi, VPN, adapter virtual atau jaringan lain di laptop.
Jika sudah digunakan, tentukan subnet privat lain dan ganti SEMUA alamat dalam
panduan secara konsisten sebelum mulai.

## 2. Persiapan Laptop dan CAM_03

Mulai CAM_03 karena alamat sebelumnya pada laptop user adalah 10.55.3.115.
Lepaskan CAM_01 dan CAM_02 dari switch. Hubungkan hanya CAM_03 dan laptop ke
switch, atau sambungkan CAM_03 langsung ke laptop. Biarkan Ethernet Windows
memperoleh IPv4 otomatis (DHCP) untuk masuk pertama kali.

Di terminal Windows:

```powershell
ipconfig
ssh admin@10.55.3.1
```

Masukkan password SSH Pi, bukan password akun ERGoSIGHT. Jika host key berubah,
verifikasi identitasnya dengan administrator, jangan langsung menghapus
known_hosts. Setelah berhasil masuk, prompt adalah `admin@...`, bukan `C:\...>`.

## 3. Verifikasi Unit Sebelum Mengubah

Jalankan pada SSH Pi:

```bash
hostname
ip -4 address show dev eth0
nmcli -g GENERAL.CONNECTION device show eth0
nmcli -f NAME,TYPE,AUTOCONNECT connection show
curl -fsS http://127.0.0.1:8765/pairing/info
```

Pastikan CAM ID pada JSON sesuai unit fisik; `status` harus `idle`, bukan
`running`. Nama koneksi aktif harus `ERGoSIGHT Direct LAN`, dan IP sesuai tabel.
Jika berbeda, berhenti dan kirim hasil ini kepada administrator; jangan meneruskan
perintah yang mengasumsikan profil lain. Bila sesi aktif, Stop dari aplikasi
pemilik terlebih dahulu, kemudian ulangi pemeriksaan.

Jika helper berikut tersedia, periksa tidak ada transisi jaringan pending:

```bash
if test -x /usr/local/sbin/ergosight-network-mode; then
  sudo /usr/local/sbin/ergosight-network-mode status
fi
```

`pending` harus `false`. Jika `true`, tunggu rollback selesai, sambungkan kembali
ke alamat Direct, lalu ulangi pemeriksaan. Jangan mematikan timer transisi proyek
atau mengubah state helper agar seolah-olah sudah dikonfirmasi.

## 4. Tentukan Alamat untuk Pi yang Sedang Dikerjakan

Untuk CAM_03, jalankan:

```bash
CAM_ID=CAM_03
STATIC_IP=192.168.50.13
```

Saat mengerjakan CAM_02, gunakan `CAM_ID=CAM_02` dan
`STATIC_IP=192.168.50.12`. Untuk CAM_01 gunakan `CAM_ID=CAM_01` dan
`STATIC_IP=192.168.50.11`. Jangan gunakan IP yang sama pada dua Pi.

Variabel hanya berlaku pada terminal SSH saat itu. Jika terminal terputus
sebelum tahap aktivasi, tetapkan ulang variabel sebelum melanjutkan.

## 5. Backup dan Buat Profil Baru, Belum Diaktifkan

Pada Pi yang sudah dipastikan idle:

```bash
BACKUP="/var/backups/ergosight-static-$(date +%Y%m%d-%H%M%S)"
sudo install -d -m 0700 "$BACKUP"
sudo cp -a /etc/NetworkManager/system-connections "$BACKUP/"
sudo cp -a /etc/dnsmasq.d "$BACKUP/"
printf 'Backup privat: %s\n' "$BACKUP"
sudo systemctl stop ergoquipt-edge-agent
sudo nmcli connection add type ethernet ifname eth0 \
  con-name "ERGoSIGHT Static Switch" \
  ipv4.method manual ipv4.addresses "$STATIC_IP/24" \
  ipv4.never-default yes ipv4.ignore-auto-dns yes \
  ipv6.method disabled connection.autoconnect no \
  connection.autoconnect-priority 999
sudo nmcli -f connection.id,connection.interface-name,ipv4.method,ipv4.addresses,ipv4.gateway,ipv4.dns \
  connection show "ERGoSIGHT Static Switch"
```

Gateway/DNS profil baru harus kosong. Profil baru harus hanya satu; jangan
mengulangi `connection add` setelah berhasil. Jika perintah gagal, jangan lanjut
aktivasi. Jalankan `sudo systemctl start ergoquipt-edge-agent` jika membatalkan.
Backup mengandung konfigurasi jaringan sensitif; jangan dibagikan ke publik.

## 6. Pasang Pemulihan Otomatis Sebelum Memutus Koneksi

Timer berikut akan mengembalikan profil Direct dan server DHCP lama setelah
10 menit jika belum dibatalkan. Pemulihan ini hanya cocok bila profil awal
benar-benar `ERGoSIGHT Direct LAN`, seperti pemeriksaan tahap 3.

```bash
sudo systemd-run --unit=ergosight-static-rollback --on-active=10m \
  /bin/bash -c '
    nmcli connection modify "ERGoSIGHT Static Switch" connection.autoconnect no
    nmcli connection modify "ERGoSIGHT Direct LAN" connection.autoconnect yes
    systemctl enable --now dnsmasq
    nmcli connection up "ERGoSIGHT Direct LAN"
    systemctl start ergoquipt-edge-agent
  '
sudo systemctl is-active ergosight-static-rollback.timer
```

Hasil harus `active`. Jika timer gagal atau unit sudah ada dari percobaan lama,
berhenti dan periksa sebelum mengubah jaringan. Jangan menonaktifkan mekanisme
pemulihan sebelum alamat baru terbukti bisa dijangkau.

## 7. Matikan DHCP Direct dan Aktifkan Profil Statis

Jalankan satu per satu; hentikan jika ada error:

```bash
sudo nmcli connection modify "ERGoSIGHT Direct LAN" connection.autoconnect no
if nmcli connection show "ERGoSIGHT Site LAN" >/dev/null 2>&1; then
  sudo nmcli connection modify "ERGoSIGHT Site LAN" connection.autoconnect no
fi
sudo nmcli connection modify "ERGoSIGHT Static Switch" connection.autoconnect yes
sudo systemctl disable --now dnsmasq
sudo systemd-run --unit=ergosight-static-activate --on-active=5s \
  /usr/bin/nmcli connection up "ERGoSIGHT Static Switch"
```

Koneksi SSH akan putus sekitar lima detik kemudian. Ini normal: Pi berpindah
dari 10.55.3.1 ke 192.168.50.13 untuk contoh CAM_03. Tidak perlu reboot. Service
dnsmasq dimatikan agar Pi tidak membagikan lease ke perangkat lain pada switch.
Panduan ini mengasumsikan dnsmasq dipakai untuk Direct LAN instalasi standar;
jika administrator menambahkan layanan lain pada dnsmasq, audit dahulu.

## 8. Ubah IPv4 Ethernet Laptop Windows

Kerjakan segera, sebelum timer pemulihan 10 menit berakhir:

1. Tekan Win+R, masukkan `ncpa.cpl`, lalu Enter.
2. Klik kanan adapter Ethernet yang terhubung ke switch, lalu Properties.
   Pada laptop user sebelumnya nama adapter adalah `Ethernet 2`; verifikasi
   kembali melalui `ipconfig`, jangan memilih adapter Wi-Fi atau VPN.
3. Pilih Internet Protocol Version 4 (TCP/IPv4), lalu Properties.
4. Pilih Use the following IP address:
   IP `192.168.50.10`, subnet `255.255.255.0`, Default gateway kosong.
5. Kosongkan DNS Ethernet, simpan dengan OK. Jangan mengubah pengaturan Wi-Fi.

Di terminal Windows:

```powershell
ipconfig
ping 192.168.50.13
ssh admin@192.168.50.13
```

Ping dapat dipengaruhi kebijakan keamanan; koneksi SSH dan HTTP lebih menentukan.
Verifikasi host key untuk alamat baru sesuai catatan fingerprint unit yang sama.

**Jika tidak bisa masuk:** jangan tunggu tanpa batas atau reboot saat timer
berjalan. Tunggu timer 10 menit mengembalikan Direct, ubah Ethernet Windows
kembali ke Obtain an IP address automatically, lalu SSH ke `10.55.3.1`.
Kamera lain tetap terlepas saat pemulihan. State pairing tidak dihapus oleh timer.

## 9. Verifikasi dan Konfirmasi Konfigurasi CAM_03

Pada SSH yang BARU, melalui `192.168.50.13`:

```bash
hostname
ip -4 address show dev eth0
nmcli -g GENERAL.CONNECTION device show eth0
systemctl is-active dnsmasq
```

Pastikan IP adalah `192.168.50.13/24`, profil `ERGoSIGHT Static Switch`,
dnsmasq `inactive`. Perintah `is-active` mengembalikan exit code nonzero untuk
inactive; di sini hasil itu memang diharapkan. Baru kemudian batalkan rollback:

```bash
sudo systemctl stop ergosight-static-rollback.timer
sudo systemctl stop ergosight-static-rollback.service
sudo systemctl start ergoquipt-edge-agent
systemctl is-active ergoquipt-edge-agent
curl -fsS http://127.0.0.1:8765/pairing/info
```

Service rollback yang belum pernah berjalan mungkin melaporkan tidak dimuat;
yang wajib adalah timernya sudah tidak aktif. Pastikan edge-agent `active` dan
JSON pairing menyebut CAM ID yang benar. Jangan mulai sesi dahulu.

Periksa timer sudah mati dengan:

```bash
systemctl is-active ergosight-static-rollback.timer
```

Hasil harus `inactive` atau unit tidak ditemukan, bukan `active`. Tidak perlu
menghapus profil Direct: disimpan dalam keadaan autoconnect no untuk pemulihan.

## 10. Ulangi untuk CAM_02 dan CAM_01

1. Lepaskan kabel CAM_03 yang sudah selesai dari switch sementara.
2. Ubah IPv4 Ethernet laptop kembali ke otomatis/DHCP.
3. Pasang hanya CAM_02 dan laptop. SSH `admin@10.55.2.1`.
4. Ulangi tahap 3-9 dengan CAM_ID CAM_02 dan STATIC_IP 192.168.50.12.
   Saat masuk kembali setelah aktivasi gunakan `ssh admin@192.168.50.12`.
5. Lepaskan CAM_02, kembalikan Ethernet laptop ke DHCP, pasang hanya CAM_01.
6. SSH `admin@10.55.1.1`, ulangi dengan CAM_ID CAM_01 dan IP 192.168.50.11.
7. Setelah semuanya selesai, biarkan IP Ethernet laptop 192.168.50.10/24 dan
   pasang ketiga Pi serta laptop bersamaan pada switch.

Di Windows, periksa masing-masing:

```powershell
ping 192.168.50.11
ping 192.168.50.12
ping 192.168.50.13
```

Tidak ada gateway Ethernet adalah normal. Jika internet Wi-Fi hilang, periksa
Ethernet tidak sengaja diberi gateway/DNS atau ada subnet yang bertabrakan.

## 11. Transfer Kepemilikan ke Laptop User

Langkah ini tetap diperlukan jika kamera masih paired ke laptop pengembang.
Jika kamera sudah berhasil dipindah ke backend/profil laptop user yang sama,
cukup Scan LAN untuk reconnect ke alamat baru, jangan transfer ulang tanpa alasan.

Ambil `transfer_backend.py` dari paket dukungan
`output/support/ERGoSIGHT-Transfer-Ownership.zip`, ekstrak di laptop dan buka
terminal pada folder hasil ekstrak. Kirim skrip ke setiap Pi:

```powershell
scp .\transfer_backend.py admin@192.168.50.11:~/transfer_backend.py
scp .\transfer_backend.py admin@192.168.50.12:~/transfer_backend.py
scp .\transfer_backend.py admin@192.168.50.13:~/transfer_backend.py
```

Biarkan ERGoSIGHT terpasang terbuka dan login pada akun pemilik yang benar.
Untuk CAM_03, buat kode baru dari Devices > Create pairing code, lalu masuk SSH:

```powershell
ssh admin@192.168.50.13
```

Pada Pi:

```bash
sudo python3 /home/admin/transfer_backend.py \
  --state /home/admin/RULA-REBA_Detection_HailoAI/data/edge_state.json \
  --cam-id CAM_03 \
  --edge http://192.168.50.13:8765 \
  --backend http://192.168.50.10:8000
```

Masukkan kode baru saat diminta, periksa unit/UUID dan ketik CAM_03 untuk
menyetujui. Ulangi pada CAM_02 dan CAM_01 dengan CAM ID/alamat yang sesuai.
Backend tetap `http://192.168.50.10:8000`. **Buat kode pairing baru per kamera**;
kode yang sudah terpakai tidak digunakan ulang. Skrip tidak menghapus UUID,
konfigurasi jaringan, atau histori laptop lama. Jangan membagikan password SSH.

Jika backend tidak terjangkau, periksa Windows Firewall mengizinkan backend
ERGoSIGHT pada TCP 8000 dari LAN ini; koneksi tanpa router sering berprofil Public.
Gunakan aturan installer/administrator, bukan mematikan seluruh firewall.

## 12. Pemeriksaan Akhir Aplikasi dan Reboot

1. Devices > Scan LAN. Jika belum muncul, Probe IP masing-masing alamat
   192.168.50.11, .12, .13. Scan hanya menemukan/reconnect; tidak memindahkan
   ownership secara otomatis.
2. Pastikan ketiganya Online dan Camera ready. Pilih preview tiap kamera.
3. Buat sesi pendek dengan ketiga kamera. Periksa start, data/foto per kamera,
   stop, kemudian Session Review. Jangan menyimpulkan ping saja cukup.
4. Saat semua sesi berhenti, reboot SATU Pi dengan `sudo reboot`, tunggu lalu
   SSH/scan pada IP statis yang sama. Periksa dnsmasq masih inactive dan profil
   tetap Static Switch. Ulangi satu per satu; jangan reboot saat merekam.
5. Restart laptop, pastikan IP Ethernet statis bertahan, buka shortcut ERGoSIGHT
   yang sama, scan dan lakukan uji singkat kembali.

Koneksi Ethernet dan pairing adalah dua hal berbeda. Jangan menghapus database,
edge_state.json atau UUID untuk menyelesaikan masalah IP. Selama memakai profil
backend pemilik yang sama, perubahan IP cukup ditangani reconnect terautentikasi.

## Pemulihan Manual ke Mode Direct

Jika masih bisa SSH melalui IP statis dan ingin membatalkan konfigurasi,
lepaskan Pi lain dari switch dahulu. Pada Pi target, jalankan:

```bash
sudo systemctl stop ergoquipt-edge-agent
sudo nmcli connection modify "ERGoSIGHT Static Switch" connection.autoconnect no
sudo nmcli connection modify "ERGoSIGHT Direct LAN" connection.autoconnect yes
sudo systemctl enable --now dnsmasq
sudo systemd-run --unit=ergosight-return-direct --on-active=5s \
  /usr/bin/nmcli connection up "ERGoSIGHT Direct LAN"
```

Ubah Ethernet Windows kembali ke DHCP lalu SSH melalui IP Direct lama unit.
Setelah terhubung, jalankan `sudo systemctl start ergoquipt-edge-agent`.
Jangan menyambungkan unit Direct itu ke switch bersama unit lainnya.

## Dasar dan Batas Panduan

Konfigurasi disusun berdasarkan `systemd/install-networking.sh`,
`systemd/network-mode.py` dan service proyek. Sintaks profil mengacu pada
[NetworkManager](https://www.networkmanager.dev/docs/api/latest/nm-settings-nmcli.html)
dan timer pada
[systemd-run](https://freedesktop.org/software/systemd/man/latest/systemd-run.html).
Panduan belum dieksekusi pada perangkat user. Bila hasil pemeriksaan awal
berbeda, berhenti dan minta penyesuaian; jangan meneruskan secara membabi buta.
