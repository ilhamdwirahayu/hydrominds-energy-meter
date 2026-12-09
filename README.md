# HydroMinds MVP – Node-RED + ESP32-S3

Satu meter HM-001, dashboard responsif dengan login, HTTPS pada Render, data terbaru dan 120 sampel RAM. Editor Node-RED sengaja dinonaktifkan pada deployment publik; dashboard HTML disajikan lewat flow native Node-RED, tanpa plugin tambahan.

## Render
1. Ekstrak ZIP. Buat repository GitHub private. Upload **package.json, settings.js, flows.json, .gitignore** (README opsional). Jangan upload firmware yang sudah berisi kredensial.
2. https://dashboard.render.com → New → Web Service → pilih repository. Runtime Node, Build Command `npm install`, Start Command `npm start`, Free bila tersedia. Health Check Path `/health`.
3. Environment: `DEVICE_KEY` (buat string acak minimal 24 karakter), `DASHBOARD_PASSWORD` (password kuat minimal 12 karakter). Simpan dan deploy. PORT otomatis dari Render.
4. Buka URL yang benar-benar diberikan Render, username `hydrominds` dengan DASHBOARD_PASSWORD. Status awal Menunggu data.
5. Jika akun meminta kartu, jangan lanjut pembayaran. Paket ini bisa diuji lokal tanpa kartu (lihat bawah), tetapi akses dari luar LAN memerlukan host yang terus menyala dan akses jaringan yang aman.

## Uji endpoint tanpa AC (PowerShell)
```
$base = 'https://URL-RENDER-ANDA'
$key = 'DEVICE_KEY_ANDA'
$body = @{device_id='HM-001';voltage=230;current=0.5;power=100;energy=0.123;frequency=50;pf=0.87} | ConvertTo-Json -Compress
Invoke-RestMethod -Uri "$base/meter" -Method Post -Headers @{'X-Device-Key'=$key} -ContentType 'application/json' -Body $body
```
Data tersebut hanya data uji yang akan tampil di dashboard; jangan menganggapnya sebagai pengukuran. Setelah pengujian, restart server untuk menghapus sampel simulasi sebelum pengukuran asli. Respons yang diharapkan `ok: True`.

## Firmware
- Arduino IDE: ESP32-S3 Dev Module, COM6 jika masih sama, library PZEM-004T-v30 (mandulaj), core Arduino-ESP32. Asumsi modul PZEM-004T v3 UART dan kompatibilitas logika UART telah diperiksa; verifikasi model hardware aktual.
- Buka firmware/HydroMinds_Meter/HydroMinds_Meter.ino. Isi password Wi-Fi, URL HTTPS lengkap dengan `/meter`, dan DEVICE_KEY yang sama. Root CA publik ISRG dan GTS telah disertakan; cocokkan rantai TLS dengan host aktual jika gagal.
- Verify/Upload dengan AC dicabut. Setelah upload, lepaskan USB sebelum uji AC; gunakan catu ESP32 yang sesuai, casing tertutup, terminal terlindung, dan instalasi diperiksa teknisi kompeten. Jangan menyentuh terminal hidup atau menghubungkan USB saat AC hidup tanpa verifikasi isolasi dan rancangan keselamatan.
- Serial Monitor 115200 saat pengujian USB tanpa AC. Untuk diagnostik saat AC hidup gunakan metode terisolasi yang aman atau dashboard. Jika gagal HTTP 401: periksa key; HTTP 400: periksa data; negatif: cek jaringan/NTP/TLS. Tidak ada bypass validasi TLS.

## Uji server lokal Windows
Instal Node.js 22 LTS. Buka PowerShell pada folder hasil ekstraksi.
```
$env:DEVICE_KEY='GANTI_DENGAN_KEY_ACAK_MIN_24'
$env:DASHBOARD_PASSWORD='GANTI_PASSWORD_KUAT'
npm.cmd install
npm.cmd start
```
Buka http://localhost:1880 dan login. Untuk uji endpoint gunakan `$base='http://localhost:1880'` pada contoh di atas. Jangan expose port langsung ke internet. Firmware dalam paket ditujukan untuk HTTPS cloud; uji lokal ini menggunakan PowerShell, bukan firmware melalui LAN.

## Batasan
Belum di-deploy ke akun Render dan belum di-compile pada Arduino IDE aktual. Render Free dapat tidur setelah 15 menit tanpa trafik, restart, dan tidak memiliki disk persisten. Data valid tiap ~5 s biasanya membuat layanan aktif selama perangkat online; bukan jaminan 24/7. Riwayat 120 sampel di RAM hilang saat restart. Tidak ada database permanen atau jaminan SLA. Paket tidak memasukkan password asli. Cek kebutuhan verifikasi akun secara langsung.
