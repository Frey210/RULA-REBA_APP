# ERGoSIGHT - Manual Operator

Versi aplikasi 0.2.5 | Edisi handover 6 Desember 2026

## 01 | Mulai di Sini

Panduan ini untuk operator dan penanggung jawab assessment yang memakai ERGoSIGHT di laptop Windows dengan kamera Raspberry Pi + Hailo. Gunakan label tombol berbahasa Inggris di aplikasi sebagai acuan langkah.

- Alur harian: buka aplikasi > login > cek Devices > siapkan Workers > New session > amati live > Stop session > Session Review > Reports > simpan hasil.
- Saat pertama memakai alat: instal aplikasi dan hubungkan/pairing tiap Pi sebelum membuat sesi.
- Saat pindah lokasi: pilih koneksi yang benar; jangan menganggap alamat IP lama tetap berlaku di Wi-Fi atau LAN lokasi.
- Hasil live adalah provisional. Reviewer memeriksa bukti, identitas, dan parameter manual sebelum memakai hasil akhir.

! Penting: ERGoSIGHT membantu observasi ergonomi, bukan menjamin diagnosis atau menggantikan penilaian reviewer yang kompeten. Jangan meminta pekerja melakukan gerakan berbahaya untuk memperoleh skor.

Screenshot dalam buku ini diambil dari antarmuka aplikasi 0.2.5 menggunakan API demo terisolasi. Nama, alamat contoh, angka, dan ilustrasi pose bukan data pekerja atau bukti uji alat. Tampilan browser hanya dipakai untuk dokumentasi; operator menjalankan shortcut desktop yang terpasang.

## 02 | Perlengkapan dan Pemeriksaan Awal

- Siapkan laptop Windows yang kompatibel dengan installer x64, izin administrator saat instalasi, ruang kosong untuk foto/rekaman dan laporan, serta lokasi penyimpanan hasil yang disetujui organisasi.
- Setiap unit membutuhkan Raspberry Pi yang sudah diprovisikan administrator, Hailo yang sesuai, kamera USB terpasang, pendinginan, adaptor daya sesuai perangkat, dan kabel jaringan yang baik.
- Untuk kabel langsung, sediakan satu port Ethernet per Pi. Untuk banyak kamera, router lokal dengan DHCP dan jumlah port yang cukup lebih praktis.
- Pastikan ID unit berbeda: CAM_01, CAM_02, CAM_03. Nama tampilan boleh diubah; ID teknis tetap untuk membedakan sumber data.
- Periksa kabel kamera/daya/LAN, posisi tripod, ventilasi, dan pencahayaan. Atur jam laptop; jam Pi perlu disinkronkan oleh administrator bila menyimpang.
- Minta izin penggunaan foto dan pencatatan pekerja sesuai kebijakan organisasi. Jangan membagikan akun operator.

! Batas tanggung jawab: installer Windows menyiapkan aplikasi desktop dan backend lokal. Installer tidak mem-flash OS Pi, menyiapkan Pi kosong secara otomatis, atau memasang hotfix kernel tanpa administrator.

Hasil yang diharapkan: semua unit menyala normal, kamera terpasang, laptop siap, dan metode koneksi sudah dipilih sebelum sesi dimulai.

## 03 | Instalasi dan Pembaruan Aplikasi

1. Ambil paket handover resmi dari penanggung jawab proyek. Untuk buku ini, installer yang dirujuk adalah ERGoSIGHT-Setup-0.2.5.exe. Jangan memakai tautan lama tanpa memeriksa versinya.
2. Tutup ERGoSIGHT versi lama, termasuk versi portable atau aplikasi pengembangan. Jangan menjalankan dua backend berbeda pada laptop yang sama.
3. Jalankan setup.exe. Periksa asal file dan konfirmasi UAC hanya untuk installer tepercaya. Build saat ini belum ditandatangani; jangan mengabaikan peringatan untuk file yang asalnya tidak jelas.
4. Ikuti wizard hingga selesai, lalu buka shortcut ERGoSIGHT yang dipasang installer. Operator tidak perlu memasang Node.js, Python, atau Microsoft Excel untuk menjalankan aplikasi dan membuat laporan.
5. Tunggu backend lokal siap. Jika diblokir kebijakan kantor, minta administrator mengizinkan backend pada jaringan lokal; jangan menonaktifkan firewall seluruhnya.
6. Saat upgrade, gunakan installer baru dan pertahankan folder data profil. Jangan menghapus data hanya agar pairing bisa diulang.

! Data lama: akun, pairing, database, dan media berada di profil Windows pengguna. Berpindah akun Windows, memakai portable, atau menjalankan versi development dapat membuka profil berbeda.

Administrator dapat memverifikasi checksum SHA-256 melalui berkas SHA256SUMS.txt pada paket handover dan kanal penyerahan tepercaya. Pengujian instalasi pada laptop pengguna tetap menjadi bagian serah terima, bukan diasumsikan berhasil dari build saja.

## 04 | Login dan Keamanan Akun

![Layar login: Email, Password, ikon mata, Keep me logged in, Login dan Sign Up.](screenshots/01-login.png)

1. Isi Email dan Password akun aplikasi desktop, lalu pilih Login. Ini berbeda dari akun SSH Raspberry Pi.
2. Ikon mata menampilkan atau menyembunyikan password yang sedang diketik. Hindari menampilkannya di tempat umum.
3. Centang Keep me logged in hanya pada laptop pribadi/kerja yang akses Windows-nya terlindungi. Tanpa centang, login perlu diulang setelah aplikasi ditutup.
4. Pilih Logout dari bar atas ketika berganti operator atau memakai laptop bersama.

! Bila lupa password, hubungi administrator. Jangan menghapus database atau folder profil sebagai cara reset; tindakan itu dapat menghilangkan akses ke pairing dan pencatatan lama.

## 05 | Membuat Akun Operator

![Form Sign Up memakai email, username, nama lengkap, password dan konfirmasi.](screenshots/02-signup.png)

1. Di layar login, pilih Sign Up. Isi Email, Username, Full Name, Password, dan Confirm Password.
2. Gunakan email yang benar dan password unik sesuai kebijakan organisasi. Ketik ulang password yang sama pada kolom konfirmasi.
3. Pesan kecocokan password diperbarui saat mengetik. Jika tidak cocok, perbaiki sebelum mengirim form.
4. Kirim pendaftaran melalui tombol utama. Jika email/username ditolak, baca pesan yang muncul; jangan membuat banyak akun untuk mengatasi kesalahan profil.

Akun dibuat pada backend/profil aplikasi yang sedang digunakan. Buku ini tidak menyediakan akun atau password bawaan. Nama operator@example.com di screenshot hanya contoh dan tidak bisa dipakai login ke instalasi Anda.

## 06 | Mengenal Ruang Kerja

![Dashboard dan navigasi utama. Nilai pada screenshot adalah data demo.](screenshots/03-dashboard.png)

- Dashboard: ringkasan kamera, sesi, antrean review dan analitik periode. Gunakan sebagai gambaran, bukan pengganti pemeriksaan satu sesi.
- Live Assessment: preview, pemilihan kamera, start/stop, nilai live dan assign worker.
- Session Review: pilih observasi, periksa foto dan parameter, lalu simpan review RULA/REBA.
- History: melihat sesi terdahulu dan menghapus sesi yang memang boleh dibuang.
- Workers: registrasi, foto referensi, status aktif/nonaktif, dan penghapusan yang diizinkan.
- Reports: Generate Report dan unduh PDF, Excel, ZIP. Devices: discovery, pairing, status dan pengaturan jaringan.

Bar atas menunjukkan halaman dan status backend lokal. Status backend online tidak berarti semua Pi atau kamera USB sudah siap. Periksa status perangkat pada Devices juga.

## 07 | Memilih Mode Koneksi

Pilih satu alur utama untuk tiap Pi. Aplikasi memerlukan komunikasi dua arah antara Pi dan laptop; akses internet saja tidak membuktikan keduanya saling terjangkau.

- Direct Ethernet: satu Pi langsung ke satu port laptop. Cocok untuk setup awal dan penggunaan tanpa router. IP Pi berbeda untuk tiap unit.
- Wi-Fi lokasi: Pi dan laptop memakai LAN yang saling terjangkau. Atur SSID/password sekali melalui Network setup saat Pi masih terhubung.
- Ethernet lokasi: Pi menjadi klien DHCP router. Cocok untuk kit multi-kamera dengan satu router lokal dan switch tambahan bila perlu.

Topologi langsung: CAM_01 -- kabel -- port laptop 1; CAM_02 -- kabel -- port laptop 2. Dua Pi tidak boleh memakai subnet Direct yang sama pada dua adapter berbeda.

Topologi lokasi: CAM_01 / CAM_02 / CAM_03 -- Ethernet atau Wi-Fi -- router DHCP -- laptop. Switch tambahan boleh digunakan di belakang router; switch biasa sendiri tidak menyediakan DHCP.

! Jangan memasang Pi dalam mode Direct ke switch jaringan kantor. Server DHCP Direct milik Pi dapat mengganggu pembagian alamat di jaringan tersebut. Ubah ke Location router / switch (DHCP) terlebih dahulu.

Untuk jaringan tamu, captive portal, 802.1X, VLAN atau client isolation, libatkan administrator. Alur UI saat ini bukan wizard jaringan enterprise.

## 08 | Direct Ethernet: Colok ke Laptop

1. Sambungkan Pi ke daya dan kamera USB. Colok kabel LAN langsung dari Pi ke port Ethernet laptop.
2. Biarkan IPv4 adapter laptop memperoleh alamat otomatis (DHCP). Tidak perlu mengaktifkan Windows Internet Connection Sharing.
3. Tunggu link LAN, lalu buka Devices > Scan LAN. Jika belum muncul, gunakan Probe IP dengan alamat Pi, bukan alamat adapter laptop.
4. Alamat standar: CAM_01 = 10.55.1.1; CAM_02 = 10.55.2.1; CAM_03 = 10.55.3.1. Laptop memperoleh alamat pada subnet yang sesuai, biasanya rentang .100 sampai .200.
5. Untuk dua Pi, gunakan dua port fisik dan subnet berbeda. Contoh: laptop 10.55.1.125 berkomunikasi dengan CAM_01 di 10.55.1.1; laptop 10.55.2.132 dengan CAM_02 di 10.55.2.1.
6. Pair perangkat baru. Untuk perangkat yang sudah dipair pada profil ini, scan seharusnya mencoba reconnect, bukan meminta reset kepemilikan.

! Jika lampu LAN tidak menyala, periksa daya, kabel dan port terlebih dahulu. Ini bukan sekadar kegagalan Scan LAN. Jangan memulai sesi sampai koneksi stabil.

Hasil yang diharapkan: unit yang benar ditemukan, nama/ID cocok dengan label fisik, dan Camera Nodes menampilkan Online serta Camera ready setelah kamera tersedia. Internet boleh tetap melalui Wi-Fi laptop.

## 09 | Discovery dan Pairing Perangkat

![Devices: Scan LAN, Probe IP, daftar Camera Nodes dan Discovered Devices.](screenshots/04-devices.png)

1. Buka Devices > Scan LAN. Cocokkan hostname, CAM ID dan alamat dengan unit yang hendak dipakai. Jika scan tidak menemukan, isi Manual edge IP lalu Probe IP.
2. Untuk unit baru, pilih Create pairing code, lalu Pair pada baris unit yang tepat. Kode berlaku terbatas; buat ulang bila kedaluwarsa.
3. Pairing mengikat perangkat ke backend/profil yang memiliki credential. Kode bukan password Wi-Fi dan bukan ID worker.
4. Pastikan node muncul di Camera Nodes. Online menandakan node terjangkau; Camera ready menandakan jalur kamera tersedia.

! Jangan menyalin 127.0.0.1 sebagai alamat laptop yang harus diakses Pi: alamat itu menunjuk perangkatnya sendiri. Aplikasi memilih callback sesuai rute; bila perlu koreksi, gunakan IP laptop yang dapat dijangkau Pi. Credential rejected harus diperiksa pada profil pemilik, bukan dengan menghapus state Pi.

## 09A | Mengenali Tombol Perangkat

![Daftar hasil scan: identitas unit, alamat, status paired, Network setup dan Pair.](screenshots/17-discovery.png)

- Network setup hanya aktif untuk perangkat yang sudah dipair dan terjangkau. Gunakan tombol pada baris unit yang benar, bukan unit lain dengan lokasi berdekatan.
- Pair dipakai setelah kode pairing dibuat. Kode 123456 pada gambar lain hanya demonstrasi; gunakan kode yang sedang berlaku di aplikasi Anda.
- Rename pada Camera Nodes mengubah nama tampilan lokasi kamera. Nama yang jelas, misalnya Area Perakitan, membantu operator membedakan sudut pandang saat multi-kamera.
- Remove memerlukan konfirmasi dan berbeda dari Delete Session. Jangan menghapus node untuk menangani Wi-Fi sementara tanpa memahami akibatnya terhadap pairing.
- Diagnostics pada kepala halaman Devices menyiapkan informasi dukungan. Periksa isinya dan bagikan melalui kanal internal yang aman; jangan menambahkan password atau token secara manual.

Hasil yang diharapkan: setiap label fisik unit cocok dengan CAM ID dan nama lokasi dalam aplikasi. Catat alamat baru bila pindah jaringan, tetapi gunakan discovery lagi pada pemakaian berikutnya karena DHCP dapat berubah.

## 10 | Wi-Fi Lokasi

![Network setup: status koneksi, daftar Wi-Fi, SSID dan pengisian password.](screenshots/05-network.png)

1. Untuk setup awal, hubungkan Pi lewat Direct Ethernet dan pair pada aplikasi pemilik.
2. Pada Devices, scan lalu buka Network setup unit terkait. Pilih SSID atau isi Network name (SSID); masukkan Wi-Fi password dan pilih Connect.
3. Sambungkan laptop ke LAN yang sama atau jaringan yang diizinkan saling mengakses. Tunggu koneksi Pi berhasil, kemudian lepas kabel Direct bila hendak memakai Wi-Fi saja.
4. Scan LAN kembali. Jika perlu, cari IP Wi-Fi Pi pada daftar klien router lalu Probe IP. Pastikan status kembali Online / Camera ready sebelum sesi.

! Jika tanpa kabel Pi offline, periksa SSID/password, jangkauan, isolasi klien dan firewall. Profil Wi-Fi tersimpan dapat reconnect. Bila perlu, gunakan kembali kabel Direct; hotspot setup yang sudah disediakan administrator dapat menjadi jalur pemulihan. Gunakan SSID/password pada label unit, bukan credential contoh.

## 11 | Router atau Switch Lokasi

![Pilih Location router / switch (DHCP) sebelum memindahkan kabel ke LAN lokasi.](screenshots/06-location.png)

1. Stop sesi yang memakai unit ini. Saat masih terhubung, buka Network setup dan ubah Ethernet mode menjadi Location router / switch (DHCP), lalu Apply mode.
2. Pindah kabel Pi ke router/switch lokasi yang mempunyai layanan DHCP. Laptop harus dapat menjangkau LAN itu melalui Ethernet atau Wi-Fi.
3. Scan LAN, buka Network setup pada alamat Ethernet Pi yang baru, lalu pilih Keep Ethernet mode dalam tiga menit. Konfirmasi lewat alamat Wi-Fi tidak menggantikan konfirmasi Ethernet.
4. Jika tidak terkonfirmasi, mode kembali ke konfigurasi sebelumnya. Sambungkan kembali kabel Direct dan coba secara bertahap. Jangan mulai deteksi saat perubahan mode masih pending.

Untuk kembali ke Direct, lakukan perubahan saat Pi masih terjangkau, pindahkan kabel ke laptop, scan dan konfirmasi. Untuk kit bergerak multi-kamera, router khusus lokal mempermudah; internet tidak wajib, tetapi DHCP dan akses antar-klien wajib tersedia.

## 12 | Menambahkan dan Mengelola Worker

![Workers: form Add Worker dan registry dengan tindakan status serta foto referensi.](screenshots/07-workers.png)

1. Buka Workers. Isi Name; lengkapi Employee number, Department dan Position agar identitas mudah dibedakan. Pilih Add Worker.
2. Periksa worker baru muncul dengan status active. Hanya worker aktif yang dipilih untuk assignment baru.
3. Foto referensi tersedia per tampak Front, Left dan Right melalui Upload pada worker terkait. Gunakan JPEG/PNG full-body, satu orang, terang, tajam dan pakaian kerja yang relevan; perhatikan pesan kualitas dari aplikasi.
4. Deactivate menghentikan pemakaian untuk assignment baru; Activate mengaktifkan kembali. Delete memerlukan konfirmasi dan ditolak bila worker sudah memiliki histori sesi.

! Foto bersifat data pribadi. Ambil dengan izin dan simpan sesuai kebijakan retensi. Foto membantu referensi identitas, tetapi tidak menjamin Re-ID akan selalu mengenali orang yang sama; assignment dan konfirmasi manusia tetap diperlukan.

## 12A | Foto Referensi Full-Body

![Full-body enrollment: tampak depan, kiri, kanan dan tombol Upload.](screenshots/18-enrollment.png)

1. Pada Workers, cari worker yang benar lalu bagian Full-body enrollment. Periksa nama dan nomor pekerja sebelum mengunggah.
2. Pilih Upload pada Front, Left atau Right dan ambil file JPEG/PNG dari laptop. Gunakan foto yang memang sesuai sisi yang dipilih.
3. Pastikan satu orang terlihat dari kepala hingga kaki, tidak kabur atau terlalu gelap, dan pakaian/PPE sesuai kondisi kerja. Hindari foto berisi orang lain atau latar yang membingungkan.
4. Periksa preview dan status kualitas setelah unggah. Replace mengganti foto sisi itu; Remove menghapus foto referensi tersebut. Tanggapi peringatan kualitas, jangan mengabaikannya.

! Foto enrollment adalah referensi identitas, bukan snapshot kejadian assessment. Mengunggah foto worker tidak menciptakan bukti postur untuk Session Review dan tidak menjamin identifikasi lintas kamera tanpa konfirmasi.

## 13 | Menyiapkan Kamera dan Preview

![Preview sebelum deteksi: gunakan Preview camera untuk memilih sumber tanpa memulai sesi.](screenshots/08-preview.png)

1. Buka Live Assessment. Sebelum sesi aktif, pilih Preview camera: kamera tertentu, seluruh kamera terpair, atau kamera sesi sesuai pilihan yang tersedia.
2. Atur posisi kamera agar badan yang perlu dinilai terlihat, tidak terpotong, pencahayaan cukup dan tidak tertutup objek. Hindari pekerja terlalu kecil dalam gambar.
3. Periksa Video dan Overlay. Preview saja bukan bukti sesi deteksi sedang direkam. Deteksi berat baru dijalankan setelah sesi dimulai pada unit yang sudah dipair.
4. Gunakan ikon Focus camera untuk memperbesar satu sumber, lalu Show all cameras untuk kembali. Pita hitam bawaan frame atau beda rasio sumber dapat tetap terlihat agar tubuh tidak dipotong.

Hasil yang diharapkan: operator bisa membedakan setiap lokasi kamera, gambar mengikuti gerakan tanpa tertinggal, dan kamera yang dipilih memang mengarah ke area yang benar.

## 14 | Membuat dan Memulai Sesi

![Dialog New session: pilih kamera yang siap dan tulis konteks pekerjaan.](screenshots/09-new-session.png)

1. Pilih New session. Centang kamera yang akan dipakai dan isi Session notes: lokasi, tugas, jenis aktivitas atau konteks penting.
2. Pastikan worker yang relevan sudah terdaftar dan unit yang dipilih siap. Jangan memasukkan kamera offline hanya agar semua unit tercantum.
3. Pilih Start session pada dialog. Untuk sesi berstatus created yang sudah ada, gunakan Start session di halaman utama. Tunggu proses persiapan selesai; jangan klik berulang.
4. Periksa status running, koneksi backend dan gambar masing-masing kamera. Jika satu kamera gagal siap, baca pesan yang menyebut CAM ID; perbaiki sebelum mengulang.

! Jangan menganggap pesan preview berjalan sama dengan sesi sukses. Jika Start session failed atau Camera did not become ready, periksa pairing, kamera USB, koneksi dan profil backend. Jangan menghapus data pairing sebagai langkah pertama.

## 15 | Memantau Multi-Kamera dan Angka Live

![Tiga kamera satu baris dengan ringkasan nilai live per kamera. Seluruh angka adalah demo.](screenshots/10-live-wall.png)

- Kartu kamera menjaga ukuran video tetap stabil saat orang masuk/keluar. Tiga kamera tampil dalam satu baris; jika jumlah melebihi kapasitas tampilan, gunakan navigasi halaman kamera.
- Ringkasan menampilkan jumlah track terbaru, nilai provisional RULA/REBA tertinggi yang tersedia dan sudut leher/batang tubuh terbesar pada track terkini. Puncak-puncak ini dapat berasal dari orang berbeda.
- Tanda -- berarti nilai belum tersedia atau sudah tidak segar, bukan nol. Occlusion, jarak, sudut pandang dan bagian tubuh yang tidak terlihat dapat membatasi skor.
- Preview: Auto mengatur laju pengambilan preview sesuai kemampuan jalur. FPS preview bukan FPS inferensi dan bukan ukuran akurasi. Gunakan pengaturan manual hanya bila ada kebutuhan operasional.

Video atau Overlay dapat dimatikan untuk kenyamanan/beban tampilan; bukan tombol Stop session. Untuk mengakhiri pencatatan, gunakan Stop session.

## 16 | Assign Worker dan Identitas

![Panel Camera workers dibuka dari ikon orang pada kamera yang relevan.](screenshots/11-assign.png)

1. Klik ikon orang / Assign workers pada kartu kamera. Pilih Camera dan Worker/track di panel jika ada beberapa sumber atau orang.
2. Cocokkan orang di video dengan registry, lalu pilih Assign worker. Pastikan kamera dan track yang dipilih benar sebelum menetapkan nama.
3. ID seperti REID_0001 adalah identitas tracking sementara, bukan nomor pegawai. ID dapat berubah setelah keluar kamera, tertutup lama atau muncul kembali.
4. Jangan menyimpulkan dua track dari dua kamera adalah orang yang sama hanya karena nomornya sama. Konfirmasi identitas pada konteks sumber masing-masing; koreksi lagi saat review bila perlu.

! Nilai pada panel harus dibaca bersama waktu/freshness dan mutu pose. Hilangnya deteksi sesaat tidak selalu berarti pekerja meninggalkan area. Jangan membuat keputusan personal berdasarkan Re-ID tanpa verifikasi.

## 17 | Mengakhiri atau Membuang Sesi

1. Saat pekerjaan yang diamati selesai, pilih Stop session sekali dan tunggu proses berhenti. Pastikan status tidak lagi running/preparing/stopping.
2. Untuk sesi normal, status berpindah ke review_pending. Masuk Session Review untuk memverifikasi rekaman; berhenti tidak otomatis berarti seluruh assessment sudah final.
3. Bila koneksi terputus, pulihkan jaringan lalu periksa status. Sesi yang terinterupsi tidak boleh diasumsikan melanjutkan rekaman secara utuh; buat sesi baru setelah pemulihan bila diperlukan.
4. Jika sesi uji tidak akan disimpan, hentikan dahulu lalu gunakan Delete Session pada Session Review atau Delete pada History, dan baca konfirmasi.
5. Jangan menutup daya Pi atau mencabut kabel ketika data sedang diproses sebagai cara menghentikan sesi. Untuk mematikan Pi, gunakan prosedur shutdown yang disediakan administrator.

! Penghapusan sesi menghilangkan pencatatan dan berkas terkait yang dikelola aplikasi. Ekspor atau backup dahulu bila masih diperlukan. Sesi aktif harus dihentikan; jangan memaksa penghapusan database/media secara manual.

Catat kejadian tidak normal (jam, CAM ID, pesan error, aktivitas saat masalah terjadi). Catatan ini membantu membedakan kegagalan kamera, jaringan dan software.

## 18 | Review Foto dan Observasi

![Session Review: filter timeline, identitas, bukti posture dan pengukuran.](screenshots/12-review.png)

1. Pilih sesi. Pada Event Timeline, gunakan Worker, Event, Severity, Review dan Sort untuk mencari observasi yang relevan.
2. Klik Worker Observed atau kejadian yang tersedia. Fokus review adalah observasi/postur, bukan sekadar urutan worker masuk/keluar. Event lama dapat berbeda dari rekaman versi baru.
3. Periksa identitas melalui Worker Identity > Confirm Identity. Cocokkan dengan bukti yang tampil, bukan hanya ID tracking.
4. Periksa foto dan Pose Measurements; Inspect Snapshot membuka bukti lebih besar. Pastikan tubuh dan konteks sesuai kejadian, tidak buram/terpotong.

! No snapshot atau pose tidak lengkap berarti bukti belum memadai. Jangan mengganti dengan foto live setelah sesi lalu mengklaimnya sebagai bukti historis. Pilih observasi lain atau ambil sesi ulang; sistem membatasi finalisasi ketika bukti terverifikasi/komponen wajib belum tersedia.

## 19 | Parameter Manual REBA

![Bagian REBA: perbandingan provisional/final dan input Load / Force, Coupling, Activity.](screenshots/13-review-parameters.png)

1. Pilih tab REBA. Bandingkan Provisional dan Reviewed Final; tanda kosong bukan skor aman.
2. Isi Load / Force menurut beban/gaya nyata: aplikasi menyediakan kategori kurang dari 5 kg, 5-10 kg, lebih dari 10 kg, serta kategori gaya kejut/perubahan cepat.
3. Isi Coupling sesuai kualitas pegangan: Good, Fair, Poor atau Unacceptable. Nilai ini bukan otomatis diketahui dari skeleton.
4. Isi Activity sesuai kondisi statis, berulang atau perubahan cepat menggunakan pilihan yang tersedia; tulis dasar observasi pada Review Notes.
5. Jika sudut wajib hilang, hanya isi manual (deg) berdasarkan pengukuran yang benar-benar diverifikasi. Jangan mengisi nol sekadar agar tombol aktif.
6. Pilih Save REBA Review. Periksa hasil Reviewed Final dan breakdown setelah tersimpan. Jika tombol nonaktif, periksa kelengkapan sudut dan bukti.

! Buku ini menjelaskan kontrol aplikasi, bukan menggantikan pelatihan metode REBA. Reviewer harus memverifikasi kesesuaian pilihan dengan metode dan prosedur organisasi, terutama kombinasi kondisi aktivitas yang tidak dapat disimpulkan otomatis dari kamera.

## 20 | Parameter Manual RULA dan Finalisasi

![Tab RULA: Force / Load, Wrist Twist dan Muscle Use, disimpan terpisah dari REBA.](screenshots/14-rula-parameters.png)

1. Pilih tab RULA. Isi Force / Load sesuai beban dan frekuensi nyata: aplikasi membedakan beban intermiten, statis/berulang dan gaya kejut.
2. Isi Wrist Twist berdasarkan bukti: Mid-range atau Near end-range. Kamera 2D dan landmark parsial tidak selalu dapat mengukur puntiran tangan dengan andal.
3. Isi Muscle Use dan Review Notes, lalu Save RULA Review. Menyimpan RULA tidak otomatis menyimpan REBA atau semua observasi lain.
4. Ulangi pada observasi yang perlu direview. Pastikan hasil tersimpan, identitas benar dan keterbatasan tercatat, lalu Complete Review pada tingkat sesi.

! Skeleton tubuh dasar dapat berakhir di pergelangan; informasi telapak/jari membutuhkan landmark tambahan yang cukup terlihat. Sudut wrist yang hilang tidak boleh disamakan dengan 0 derajat atau gerakan netral. Jangan menyebut hasil otomatis sebagai final sebelum verifikasi.

Complete Review menandai penyelesaian alur sesi, bukan sertifikasi otomatis keakuratan pengukuran. Reviewer tetap bertanggung jawab atas pemilihan observasi dan kelayakan bukti.

## 21 | Membuat dan Mengunduh Laporan

![Reports: Generate Report serta tiga tombol Download PDF, Download Excel dan Download ZIP.](screenshots/15-reports.png)

1. Buka Reports dan pilih sesi yang benar. Selesaikan review lebih dahulu untuk hasil final; bila mengekspor sebelum itu, pahami bahwa review yang belum dilakukan tidak akan tiba-tiba menjadi final.
2. Pilih Generate Report dan tunggu Report ready / status ready. Jika review berubah setelah laporan dibuat, Generate Report kembali agar hasil ekspor terbaru.
3. Download PDF untuk laporan yang mudah dibaca/cetak. Download Excel untuk tabel detail yang sudah ditata. Download ZIP untuk paket dokumentasi lengkap.
4. Simpan file pada lokasi yang dipilih dialog unduhan atau folder unduhan yang dikonfigurasi di laptop, lalu buka file untuk memastikan berhasil. Jangan hanya memeriksa tombol sudah diklik.

! Tombol ZIP/Excel berada pada halaman Reports, bukan pada gambar snapshot. Bila tombol format nonaktif pada laporan lama, generate ulang laporan. Foto yang tidak tersedia dapat ditandai sebagai unavailable; laporan tidak membuat ulang bukti yang hilang.

## 22 | Memahami Isi Ekspor

- PDF: ringkasan sesi, worker/track, observasi, nilai provisional dan review, rincian parameter serta foto bukti yang tersedia. Periksa sesi, waktu dan identitas sebelum membagikan.
- Excel (.xlsx): data terstruktur dan dokumentasi yang ditata dalam beberapa sheet. Gunakan filter tabel untuk pencarian; foto yang tersedia dimasukkan sebagai dokumentasi. Pembuatan Excel tidak membutuhkan aplikasi Excel terpasang; membuka file membutuhkan pembaca XLSX yang sesuai.
- ZIP: ergonomic_report.pdf, ergonomic_report.xlsx, manifest.json, detections.csv, CSV tabel terkait, serta folder photos/ untuk bukti yang berhasil disertakan.
- Manifest memuat metadata ekspor dan keterlacakan berkas. Snapshot dalam laporan hanya sebaik bukti yang direkam; adanya ZIP tidak menjamin semua kejadian memiliki foto.
- Raw detections dapat besar pada sesi panjang. Simpan ZIP sebagai arsip; gunakan PDF/Excel untuk pembacaan rutin.

1. Buka hasil PDF dan periksa foto/teks terbaca. Buka Excel dan periksa sheet yang dibutuhkan. Ekstrak ZIP dan periksa foto yang dirujuk ada.
2. Cocokkan jumlah event/review/foto dan catatan omission pada aplikasi atau ekspor. Jika bukti kurang, catat keterbatasannya; jangan menyisipkan foto lain tanpa label.
3. Bagikan hanya kepada pihak berwenang. File unduhan berisi data pribadi dan tidak lagi dilindungi kontrol login aplikasi setelah disalin keluar.

## 23 | History, Backup dan Privasi

![History menampilkan sesi yang tersimpan dan tindakan Delete.](screenshots/16-history.png)

1. Gunakan History untuk mengecek sesi dan statusnya. Delete hanya untuk sesi yang memang boleh dibuang; berhentikan sesi aktif dahulu.
2. Untuk operasi harian, simpan PDF/Excel/ZIP sebagai salinan hasil. Ekspor laporan bukan backup lengkap yang dapat memulihkan akun, pairing dan seluruh database.
3. Untuk backup penuh, tutup aplikasi dan pastikan backend berhenti; minta administrator menyalin seluruh folder %APPDATA%/ergosight-desktop secara konsisten, termasuk database, media dan berkas konfigurasi tersembunyi.
4. Simpan backup terenkripsi dengan hak akses terbatas. Folder profil juga memuat rahasia autentikasi/pairing; jangan mengunggahnya ke tempat publik.

! Jangan menghapus folder profil untuk memperbaiki koneksi. Migrasi laptop atau pemulihan backup harus diuji administrator. Logout saat selesai; pada laptop bersama jangan aktifkan Keep me logged in.

## 24 | Pemecahan Masalah Cepat

- Backend offline / Failed to fetch: tutup instance lama/portable, buka shortcut terpasang, tunggu siap. Bila tetap gagal, kirim logs/backend.log kepada administrator secara aman. Jangan menjalankan backend kedua sembarangan.
- Pi tidak ditemukan: periksa daya dan lampu LAN, mode Ethernet, DHCP laptop/router; Scan LAN lalu Probe IP Pi. Jangan memasukkan IP laptop sebagai kamera.
- Online tetapi Camera unavailable: node hidup, namun kamera USB belum siap. Periksa sambungan kamera dan aplikasi lain yang menggunakannya; hentikan sesi sebelum perbaikan.
- Pairing credential rejected: periksa akun Windows dan profil/backend pemilik. Kode pairing baru tidak selalu memindahkan kepemilikan unit yang sudah terikat.
- Camera did not become ready: cek CAM ID pada pesan, pairing, USB dan jaringan; pulihkan dahulu lalu mulai sesi baru. Jangan klik Start berulang.
- Preview tertinggal: gunakan Auto, kurangi jumlah preview yang dibuka atau fokus satu kamera, periksa kualitas LAN/Wi-Fi dan beban perangkat. Catat apakah deteksi dan gambar sama-sama terhenti.
- Skor -- / pose insufficient: pastikan tubuh terlihat dan tidak tertutup. Pilih observasi lengkap; jangan menganggap kosong sebagai skor 0.
- ID berganti setelah keluar frame: lakukan assignment/konfirmasi ulang. Re-ID bukan identifikasi personal yang dijamin tetap.
- No snapshot / Save Review nonaktif: periksa bukti terverifikasi dan komponen sudut. Pilih observasi lain atau ulang sesi; jangan memalsukan bukti historis.
- ZIP/Excel tidak ada: buka Reports, pilih sesi dan Generate Report ulang. Periksa status ready dan ruang disk.

! Pi hang / LAN padam: hentikan sesi jika memungkinkan, catat waktu dan indikator daya/link, hubungi administrator untuk mengambil log sebelum reset. Flash EEPROM, kernel atau modul Hailo bukan langkah operator rutin.

## 25 | Checklist Serah Terima dan Operasi

Checklist pertama kali, dilakukan bersama administrator:

- Installer 0.2.5 dibuka dari sumber tepercaya; shortcut terpasang dan backend siap pada akun Windows operator.
- Akun operator dibuat; login/logout dan pilihan simpan login dipahami. Credential diserahkan terpisah dari manual.
- Setiap Pi memiliki label CAM ID unik, kamera siap dan pairing pada profil pemilik yang benar.
- Direct, Wi-Fi atau LAN lokasi yang dipilih berhasil diuji setelah kabel dilepas/dipindah sesuai skenario nyata.
- Sesi uji start/stop berhasil; semua kamera yang digunakan tampil, worker ditetapkan dan foto bukti bisa diperiksa.
- Review RULA/REBA tersimpan; PDF, Excel dan ZIP berhasil diunduh dan dibuka. Operator memahami data kosong/provisional.
- Backup, lokasi arsip, izin foto dan kontak penanggung jawab dukungan dicatat pada lembar serah terima organisasi.

Sebelum sesi: daya/kabel baik, perangkat siap, identitas dan konteks benar. Sesudah sesi: Stop, verifikasi review, ekspor, simpan aman dan Logout bila perlu.

! Batas penerimaan: screenshot demo dan pengujian software tidak membuktikan akurasi ergonomi, stabilitas multi-kamera jangka panjang, atau reboot semua Pi. Lakukan uji lapangan pada laptop/jaringan/unit yang diserahkan. Catat hasil dan kekurangan yang masih terbuka, jangan menandai lulus tanpa uji.

Saat meminta bantuan, berikan versi aplikasi, CAM ID, mode jaringan, waktu kejadian, langkah pemicu dan pesan error. Jangan mengirim password, token atau database lengkap melalui kanal terbuka.
