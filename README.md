# RemiBot Next v4.5

**RemiBot Next** adalah WhatsApp Bot modern berbasis Node.js yang dirancang dengan arsitektur modular, keamanan otorisasi terpusat (*Central Permission System*), antarmuka interaktif (*Interactive Buttons & Lists*), sistem antrean broadcast *persistent* (Broadcast V2), serta modul manajemen sekolah otomatis.

Bot ini menggunakan **`@itsukichan/baileys`** sebagai mesin utama dan telah diuji secara penuh pada Node.js v26.

---

## 🌟 Fitur Utama

- 🎨 **Modern Interactive UI**: Dukungan tombol interaktif (`nativeFlowMessage`), menu pilihan interaktif (`single_select`), dan kartu pesan berformat menarik.
- ⚡ **Leak-Free Connection Manager**: Pengelolaan siklus hidup koneksi Baileys yang bersih tanpa resiko memory leak atau duplikasi event listener saat reconnect.
- 🛡️ **Central Permission System**: Otorisasi berlapis (`USER`, `ADMIN`, `OWNER`) untuk mengamankan perintah sensitif (`.bc`, `.restart`, `.cleardb`, `.updateroster`).
- 📢 **Broadcast System V2 Queue**: Sistem broadcast antrean dengan persistensi ke disk (crash recovery), serta kontrol penuh (`.bcpause`, `.bcresume`, `.bcstop`, `.bcexport`).
- 📚 **School Management & Auto Reminder**: Pengelolaan tugas sekolah, jadwal pelajaran (roster), pencarian mapel, dan pengingat deadline otomatis (H-1 & H-2 pada pukul 16:00).
- 🧠 **AI Copilot & Creative Tools**: Integrasi AI Copilot, Image to Anime converter, dan Fake iPhone Chat maker dengan mekanisme API fallback yang andal.
- 💾 **Atomic JSON Database**: Abstraksi database dengan metode penulisan aman (*atomic write* `.tmp` -> `rename`) yang mencegah korupsi file JSON saat bot mati mendadak.

---

## 🚀 Persyaratan Sistem

- **Node.js**: v18.0.0 atau lebih baru (Disarankan v20+ / v26)
- **npm**: v9.0.0 atau lebih baru
- **PM2**: (Opsional) Untuk pengelolaan proses di server produksi

---

## 📦 Instalasi

1. Clone atau buka direktori proyek:
   ```bash
   cd /home/vallencia/Documents/remibot
   ```

2. Install seluruh dependency:
   ```bash
   npm install
   ```

3. Jalankan pengujian otomatis:
   ```bash
   npm test
   ```

---

## ⚙️ Konfigurasi Environment & Owner

Pengaturan bot berada di `config/config.js` atau dapat dikonfigurasi melalui Environment Variables (`.env`):

```bash
# Nomor Owner Bot (tanpa tanda +, pisahkan dengan koma untuk multiple owner)
OWNER_NUMBERS=628123456789

# Nomor Admin Bot
ADMIN_NUMBERS=628987654321

# Mode Test Scheduler Reminder (set 'true' untuk testing, 'false' untuk produksi jam 16:00)
REMINDER_TEST_MODE=false
```

---

## 🏃 Menjalankan Bot

### Mode Development (Langsung)
```bash
npm run dev
```

### Mode Produksi (Menggunakan PM2)
```bash
# Menjalankan bot dengan PM2
npm start

# Melihat log bot
npm run logs

# Cek status bot
npm run status

# Memberhentikan bot
npm run stop
```

---

## 📋 Daftar Perintah (Commands)

### 🤖 System & Help
- `.menu` / `.help` / `.start` : Menampilkan menu utama interaktif.
- `.status` : Tampilan observability performa sistem (Memory, CPU, Uptime).
- `.ping` : Menguji kecepatan respon bot.
- `.restart` : Restart bot melalui PM2 (*Admin/Owner*).

### 📚 School Management
- `.schoolmenu` : Menu interaktif manajemen sekolah.
- `.upload [deskripsi] deadline [tgl]` : Upload tugas sekolah baru (dukungan gambar/file).
- `.listtugas [filter]` : Menampilkan daftar tugas (filter: `deadline`, mapel).
- `.tugas [ID]` : Detail tugas lengkap dan pengiriman ulang media lampiran.
- `.deletetugas [ID]` : Menghapus tugas (*Pembuat/Admin*).
- `.roster [hari]` / `.jadwal` : Menampilkan jadwal pelajaran mingguan/harian.
- `.carijadwal [kata]` : Mencari jadwal berdasarkan mapel, guru, atau ruangan.
- `.daftar` : Mendaftarkan nomor WhatsApp untuk reminder tugas otomatis.
- `.siswa` : Menampilkan daftar siswa terdaftar.
- `.stats` : Statistik database sekolah.
- `.cleardb confirm` : Reset seluruh database sekolah (*Admin/Owner*).

### 🧠 AI & Tools
- `.copilot [pertanyaan]` / `.ai` : Bertanya kepada AI Copilot.
- `.toanime` : Mengubah gambar menjadi gaya anime (reply/upload gambar).
- `.iqc [teks]` : Membuat tangkapan layar fake iPhone chat.

### 📢 Broadcast System V2
- `.bc|GROUP_ID|PESAN|DELAY` : Mengirim broadcast antrean (*Admin/Owner*).
- `.bclist` : Menampilkan riwayat broadcast.
- `.listgrub` / `.groups` : Menampilkan daftar grup & ID tempat bot bergabung.
- `.bcpause [session]` : Menghentikan sementara antrean broadcast (*Admin/Owner*).
- `.bcresume [session]` : Melanjutkan antrean broadcast (*Admin/Owner*).
- `.bcstop [session]` : Menghentikan permanen antrean broadcast (*Admin/Owner*).
- `.bcexport [session]` : Export kontak responder ke file VCF Contacts (*Admin/Owner*).
- `.saveall` : Export seluruh kontak responder & reset DB respon (*Admin/Owner*).
- `.resetfilter` : Reset daftar nomor penerima broadcast (*Admin/Owner*).

---

## 🧪 Testing

Jalankan test suite bawaan Node.js untuk memverifikasi komponen utama:

```bash
npm test
```

---

## 📄 Lisensi

Proyek ini dirilis di bawah lisensi [MIT](LICENSE).
