# Product Requirements Document (PRD)

# Personal Wedding Planner App

**Versi:** 1.0.0  
**Tanggal:** 1 Oktober 2026  
**Status:** Draft — Engineering Review  
**Author:** Product & Architecture Team  
**Audience:** Engineering, QA, Design, Stakeholders

---

> [!IMPORTANT]
> Dokumen ini adalah sumber kebenaran tunggal (single source of truth) untuk seluruh development lifecycle aplikasi Wedding Planner. Setiap perubahan harus di-review dan di-version dengan benar.

---

## Daftar Isi

1. [Product Scope & Assumptions](#1-product-scope--assumptions)
2. [Product Overview & Problem Statement](#2-product-overview--problem-statement)
3. [Target Audience & User Roles](#3-target-audience--user-roles)
4. [Objectives & Success Metrics](#4-objectives--success-metrics)
5. [User Stories](#5-user-stories)
6. [User Flows](#6-user-flows)
7. [Functional Requirements](#7-functional-requirements)
8. [Business Rules](#8-business-rules)
9. [Data Model & Core Entities](#9-data-model--core-entities)
10. [API Requirements](#10-api-requirements)
11. [Non-Functional Requirements](#11-non-functional-requirements)
12. [Security & Privacy](#12-security--privacy)
13. [Technical Architecture](#13-technical-architecture)
14. [External Integrations](#14-external-integrations)
15. [Edge Cases & Failure Scenarios](#15-edge-cases--failure-scenarios)
16. [Acceptance Criteria](#16-acceptance-criteria)
17. [Phased Release Plan](#17-phased-release-plan)
18. [Out of Scope / Future Scope](#18-out-of-scope--future-scope)

---

## 1. Product Scope & Assumptions

### 1.1 Apa yang Termasuk Scope MVP (Phase 1 & 2)

| Modul                       | Deskripsi                                          |
| --------------------------- | -------------------------------------------------- |
| Wedding Setup & Dashboard   | Profil pernikahan, countdown, KPI ringkas          |
| Budget Management           | Kategori, item, perencanaan, pembayaran, tracking  |
| Savings Goal Tracker        | Target, deviasi, proyeksi tabungan                 |
| Vendor Database             | CRUD vendor manual, evaluasi                       |
| Vendor Matching Engine      | Scoring berbasis kriteria + bobot                  |
| WO vs DIY Comparator        | Perbandingan multi-dimensi (biaya, effort, risiko) |
| Wedding Timeline & Kanban   | Task management dengan dependency dan milestone    |
| Guest Management            | Data tamu, kelompok, undangan, RSVP                |
| WhatsApp Bot (Microservice) | Pengiriman & penerimaan RSVP via WhatsApp          |
| QR Code Check-in            | Pemindaian QR hari H, offline degradation          |
| Notification System         | In-app, WhatsApp; pengingat otomatis               |
| Authentication & RBAC       | Login, role, permission                            |
| Audit Logging               | Perubahan data penting                             |

### 1.2 Apa yang TIDAK Termasuk Scope MVP

- Seating plan / denah kursi
- Digital gift / angpao tracking
- Vendor contract & document management
- Receipt upload / expense attachment
- Calendar integration (Google/Outlook)
- Vendor marketplace atau vendor API eksternal
- Multi-wedding / multi-user SaaS
- Subscription billing / payment gateway
- Mobile native app (iOS/Android native)
- Offline-first PWA (hanya graceful degradation untuk check-in)
- Reporting & analytics lanjutan
- Email notification (dipertimbangkan di Phase 3)
- Social media integration

### 1.3 Asumsi Produk

1. **Satu Wedding per Instance MVP:** Satu deployment digunakan untuk satu pasangan. Namun data model dirancang untuk multi-wedding.
2. **Vendor Diinput Manual:** Tidak ada koneksi ke marketplace eksternal. Admin/user menginput vendor secara manual.
3. **WhatsApp via Provider Resmi:** Menggunakan WhatsApp Business API (via provider resmi seperti Twilio, Wati, atau Fonnte). Bukan WhatsApp unofficial/scraping.
4. **Bahasa Indonesia sebagai Primary Language:** UI dan template pesan dalam Bahasa Indonesia.
5. **Timezone:** Default WIB (UTC+7). Dapat dikonfigurasi per wedding.
6. **Single Developer / Tim Kecil:** Arsitektur diprioritaskan untuk maintainability dan simplicity.
7. **Internet Required untuk Core Features:** Kecuali QR check-in yang memiliki offline degradation.
8. **Database di VPS yang Sama:** Tidak menggunakan managed database cloud terpisah di MVP.
9. **File Storage Lokal:** File/foto disimpan di filesystem VPS. Tidak menggunakan S3/cloud storage di MVP.
10. **Tidak Ada Real-time WebSocket:** Notifikasi in-app menggunakan polling atau server-sent events sederhana.

### 1.4 Batasan Sistem

| Batasan                               | Nilai                         | Catatan                             |
| ------------------------------------- | ----------------------------- | ----------------------------------- |
| Jumlah wedding per deployment         | 1 (MVP), N (future)           | Data model sudah multi-tenant       |
| Jumlah tamu per wedding               | Hingga 2.000                  | Lebih dari itu perlu optimasi query |
| Jumlah task per wedding               | Hingga 500                    |                                     |
| Ukuran file upload (portfolio vendor) | Maks 5 MB per file            |                                     |
| WhatsApp message rate                 | Sesuai tier WhatsApp provider | Lihat §14                           |
| QR check-in concurrent scanners       | Hingga 5 perangkat simultan   | Perlu optimistic locking            |

### 1.5 Dependency Eksternal

| Dependency                     | Tipe                  | Risiko                       | Fallback                        |
| ------------------------------ | --------------------- | ---------------------------- | ------------------------------- |
| WhatsApp Business API Provider | **Critical External** | Provider down, akun dibanned | Manual WhatsApp, log antrian    |
| VPS / aaPanel                  | Infrastructure        | Server down                  | Backup + restore                |
| Bun Runtime                    | Runtime               | Bug pada versi tertentu      | Pin versi, test sebelum upgrade |
| Drizzle ORM                    | Library               | Breaking change              | Pin versi, test coverage        |
| SvelteKit                      | Framework             | Breaking change              | Pin versi                       |

### 1.6 Risiko Terbesar

| Risiko                        | Dampak                         | Mitigasi                                       |
| ----------------------------- | ------------------------------ | ---------------------------------------------- |
| WhatsApp provider banned/down | High — RSVP & notifikasi gagal | Multi-provider fallback; manual RSVP form      |
| Scope creep dari user         | High — delay delivery          | PRD ini sebagai kontrak; change request formal |
| QR check-in gagal saat hari H | High — chaos di venue          | Offline mode + manual search                   |
| Data loss / database failure  | Critical                       | Automated daily backup, restore SOP            |
| Keamanan data tamu (PII)      | High — reputasi                | Enkripsi, audit log, role-based access         |

---

## 2. Product Overview & Problem Statement

### 2.1 Problem Statement

Merencanakan pernikahan adalah salah satu proses paling kompleks yang dihadapi seseorang dalam hidupnya. Pasangan calon pengantin menghadapi tantangan berikut secara bersamaan:

- **Fragmentasi informasi:** Budget di spreadsheet, daftar vendor di notes HP, task di kalender, daftar tamu di dokumen Word — tidak terintegrasi.
- **Kontrol budget yang lemah:** Tidak ada visibilitas real-time antara budget yang direncanakan vs yang sudah dikeluarkan.
- **Tabungan tanpa tracking:** Target tabungan bulanan tidak terpantau; deviasinya tidak diketahui sampai sudah terlambat.
- **Koordinasi vendor yang melelahkan:** Vendor dipilih berdasarkan feeling, bukan data terstruktur. Perbandingan WO vs DIY tidak objektif.
- **Manajemen tamu yang kacau:** Daftar tamu berubah-ubah, RSVP via pesan manual yang tidak terstruktur.
- **Hari H yang berantakan:** Tidak ada sistem check-in yang cepat dan akurat; data kehadiran tidak real-time.

### 2.2 Solusi

**Personal Wedding Planner App** adalah aplikasi web yang mengintegrasikan seluruh aspek perencanaan pernikahan dalam satu platform terstruktur — dari anggaran hingga hari-H — dengan dukungan otomasi WhatsApp untuk RSVP dan QR Code untuk check-in.

### 2.3 Value Proposition

> "Dari tabungan pertama hingga tamu terakhir check-in — semua terkontrol dalam satu aplikasi."

- **Kontrol penuh atas budget** dengan visibilitas Planned → Committed → Paid.
- **Tracking tabungan otomatis** dengan proyeksi dan alert deviasi.
- **Keputusan vendor berbasis data,** bukan feeling.
- **RSVP otomatis via WhatsApp** — tamu cukup balas pesan.
- **Check-in hari-H yang cepat** via QR Code dengan fallback offline.

---

## 3. Target Audience & User Roles

### 3.1 Deskripsi Role

| Role                            | Deskripsi                                                                                                                                        |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Bride**                       | Calon pengantin wanita. Memiliki akses penuh ke seluruh fitur perencanaan.                                                                       |
| **Groom**                       | Calon pengantin pria. Akses penuh setara Bride.                                                                                                  |
| **Wedding Coordinator / Admin** | Koordinator pernikahan atau anggota keluarga yang diberi kepercayaan. Akses manajemen operasional tanpa bisa mengubah konfigurasi utama wedding. |
| **Guest**                       | Tamu undangan. Hanya dapat mengakses halaman RSVP dan status undangan mereka sendiri via link/QR unik. Tidak memiliki akun aplikasi.             |

### 3.2 Matrix Permission

| Fitur / Aksi                 | Bride | Groom | Admin/Coordinator | Guest              |
| ---------------------------- | ----- | ----- | ----------------- | ------------------ |
| **Wedding**                  |       |       |                   |                    |
| Membuat/edit wedding profile | ✅    | ✅    | ❌                | ❌                 |
| Mengundang member (Admin)    | ✅    | ✅    | ❌                | ❌                 |
| Mengubah wedding date        | ✅    | ✅    | ❌                | ❌                 |
| Melihat dashboard            | ✅    | ✅    | ✅                | ❌                 |
| **Budget**                   |       |       |                   |                    |
| Membuat/edit budget category | ✅    | ✅    | ❌                | ❌                 |
| Menambah/edit budget item    | ✅    | ✅    | ✅                | ❌                 |
| Mencatat pembayaran          | ✅    | ✅    | ✅                | ❌                 |
| Melihat budget report        | ✅    | ✅    | ✅                | ❌                 |
| **Savings**                  |       |       |                   |                    |
| Membuat/edit savings goal    | ✅    | ✅    | ❌                | ❌                 |
| Mencatat savings transaction | ✅    | ✅    | ✅                | ❌                 |
| Melihat savings report       | ✅    | ✅    | ✅                | ❌                 |
| **Vendor**                   |       |       |                   |                    |
| Menambah/edit vendor         | ✅    | ✅    | ✅                | ❌                 |
| Menghapus vendor             | ✅    | ✅    | ❌                | ❌                 |
| Melihat vendor list          | ✅    | ✅    | ✅                | ❌                 |
| Menjalankan vendor matching  | ✅    | ✅    | ✅                | ❌                 |
| **Task**                     |       |       |                   |                    |
| Membuat/edit task            | ✅    | ✅    | ✅                | ❌                 |
| Menghapus task               | ✅    | ✅    | ❌                | ❌                 |
| Update status task           | ✅    | ✅    | ✅                | ❌                 |
| Assign task ke member        | ✅    | ✅    | ✅                | ❌                 |
| **Guest Management**         |       |       |                   |                    |
| Menambah/edit tamu           | ✅    | ✅    | ✅                | ❌                 |
| Menghapus tamu               | ✅    | ✅    | ❌                | ❌                 |
| Mengirim undangan WhatsApp   | ✅    | ✅    | ✅                | ❌                 |
| **RSVP**                     |       |       |                   |                    |
| Mengisi RSVP (via link unik) | ❌    | ❌    | ❌                | ✅                 |
| Melihat RSVP data            | ✅    | ✅    | ✅                | ❌                 |
| Override RSVP manual         | ✅    | ✅    | ✅                | ❌                 |
| **Check-in**                 |       |       |                   |                    |
| Scan QR check-in             | ✅    | ✅    | ✅                | ❌                 |
| Override check-in            | ✅    | ✅    | ✅                | ❌                 |
| **Notification**             |       |       |                   |                    |
| Mengatur notifikasi          | ✅    | ✅    | ❌                | ❌                 |
| Menerima notifikasi          | ✅    | ✅    | ✅                | ✅ (WhatsApp only) |
| **Audit Log**                |       |       |                   |                    |
| Melihat audit log            | ✅    | ✅    | ❌                | ❌                 |

### 3.3 Authentication Model

- Bride dan Groom mendaftar saat onboarding, membuat wedding instance.
- Admin/Coordinator diundang via email atau link invite dengan token.
- Guest **tidak memiliki akun** — akses RSVP via link unik bertanda tangan (signed URL) atau token di WhatsApp.

---

## 4. Objectives & Success Metrics

### 4.1 Objectives (OKR)

| Objective                        | Key Results                                                                                                   |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| **O1: Kontrol Budget Penuh**     | KR1: 100% item budget tercatat sebelum H-3 bulan. KR2: Budget variance < 10%.                                 |
| **O2: Tabungan On-Track**        | KR1: Deviasi tabungan bulanan ≤ 15%. KR2: Projected shortfall terdeteksi ≥ H-3 bulan.                         |
| **O3: Vendor Terselesaikan**     | KR1: 100% kategori vendor kritis terisi sebelum H-6 bulan. KR2: Vendor matching digunakan untuk ≥ 5 kategori. |
| **O4: Task Selesai Tepat Waktu** | KR1: Task completion rate ≥ 90% pada hari H. KR2: Overdue task = 0 pada H-1 minggu.                           |
| **O5: RSVP Akurat**              | KR1: RSVP response rate ≥ 80%. KR2: Confirmed guest count akurat ±5% dari actual attendance.                  |
| **O6: Check-in Lancar**          | KR1: Check-in success rate ≥ 95%. KR2: Waktu rata-rata check-in per tamu ≤ 10 detik.                          |

### 4.2 Success Metrics — Cara Menghitung

| Metric                             | Formula                                                           | Target            |
| ---------------------------------- | ----------------------------------------------------------------- | ----------------- |
| **Budget Tracked (%)**             | `(Σ budget_item.paid / total_planned_budget) × 100`               | 100%              |
| **Budget Variance**                | `(actual_total_spent - planned_budget) / planned_budget × 100`    | < 10%             |
| **Savings Target Adherence (%)**   | `(actual_monthly_saving / target_monthly_saving) × 100` per bulan | ≥ 85%             |
| **Task Completion Rate (%)**       | `(Σ tasks[status=Done] / Σ total_tasks) × 100`                    | ≥ 90%             |
| **Overdue Tasks**                  | `COUNT(tasks WHERE due_date < NOW() AND status != 'done')`        | 0 pada H-1 minggu |
| **RSVP Response Rate (%)**         | `(Σ rsvp[status != 'pending'] / Σ total_invitations) × 100`       | ≥ 80%             |
| **RSVP Accuracy (%)**              | `(confirmed_count / actual_attended) × 100`                       | ≥ 95%             |
| **Check-in Success Rate (%)**      | `(Σ successful_checkins / Σ total_arrived) × 100`                 | ≥ 95%             |
| **Notification Delivery Rate (%)** | `(Σ delivered_notifications / Σ sent_notifications) × 100`        | ≥ 98%             |
| **Overdue Payments**               | `COUNT(payments WHERE due_date < NOW() AND status != 'paid')`     | 0                 |

---

## 5. User Stories

### 5.1 Modul A: Wedding Dashboard

| ID     | User Story                                                                                                                                            | Prioritas       |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| US-D01 | As a Bride/Groom, I want to see a dashboard with wedding date countdown, so that I always know how much time is left.                                 | **Must Have**   |
| US-D02 | As a Bride/Groom, I want to see budget summary (planned, committed, paid, remaining) on the dashboard, so that I can quickly assess financial health. | **Must Have**   |
| US-D03 | As a Bride/Groom, I want to see savings progress vs target on the dashboard, so that I know if I'm on track.                                          | **Must Have**   |
| US-D04 | As a Bride/Groom, I want to see task completion percentage on the dashboard, so that I can gauge overall planning progress.                           | **Must Have**   |
| US-D05 | As a Bride/Groom, I want to see upcoming deadlines (tasks & payments) on the dashboard, so that I don't miss critical dates.                          | **Must Have**   |
| US-D06 | As a Bride/Groom, I want to see guest invitation, RSVP, and confirmed count on the dashboard, so that I know attendance status at a glance.           | **Must Have**   |
| US-D07 | As a Bride/Groom, I want to see vendor reminder alerts on the dashboard, so that I don't forget pending payments or confirmations.                    | **Should Have** |

### 5.2 Modul B: Budget Management

| ID     | User Story                                                                                                                                      | Prioritas       |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| US-B01 | As a Bride/Groom, I want to create budget categories, so that I can organize expenses logically.                                                | **Must Have**   |
| US-B02 | As a Bride/Groom, I want to add budget items with planned cost, so that I can set financial targets per item.                                   | **Must Have**   |
| US-B03 | As a Bride/Groom, I want to link a vendor to a budget item, so that I can track who is responsible for each cost.                               | **Must Have**   |
| US-B04 | As a Bride/Groom, I want to record negotiated cost and deposit, so that I can track what's committed vs what's planned.                         | **Must Have**   |
| US-B05 | As a Bride/Groom, I want to record payments against a budget item, so that I can track what's actually been paid.                               | **Must Have**   |
| US-B06 | As a Bride/Groom, I want the system to calculate remaining payment and budget variance automatically, so that I don't need to compute manually. | **Must Have**   |
| US-B07 | As a Bride/Groom, I want to be alerted when a budget item exceeds its planned cost, so that I can take corrective action.                       | **Must Have**   |
| US-B08 | As a Bride/Groom, I want to see a budget summary report with category breakdown, so that I can identify where money is going.                   | **Should Have** |
| US-B09 | As a Bride/Groom, I want to set a contingency fund, so that I have a buffer for unexpected costs.                                               | **Should Have** |
| US-B10 | As an Admin, I want to record a payment for a budget item, so that I can assist in financial tracking.                                          | **Should Have** |

### 5.3 Modul C: Savings Goal & Tracker

| ID     | User Story                                                                                                                     | Prioritas       |
| ------ | ------------------------------------------------------------------------------------------------------------------------------ | --------------- |
| US-S01 | As a Bride/Groom, I want to set a total savings target linked to total budget, so that I know how much I need to save.         | **Must Have**   |
| US-S02 | As a Bride/Groom, I want the system to calculate required monthly savings automatically, so that I know my monthly target.     | **Must Have**   |
| US-S03 | As a Bride/Groom, I want to record actual monthly savings, so that the system can compare against target.                      | **Must Have**   |
| US-S04 | As a Bride/Groom, I want to see projected final savings and projected shortfall/surplus, so that I can plan adjustments early. | **Must Have**   |
| US-S05 | As a Bride/Groom, I want to be notified when my savings are below target for the month, so that I can top up.                  | **Should Have** |
| US-S06 | As a Bride/Groom, I want to see a monthly savings history chart, so that I can visualize my saving trend.                      | **Could Have**  |

### 5.4 Modul D: Vendor Database

| ID     | User Story                                                                                                                                        | Prioritas       |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| US-V01 | As a Bride/Groom, I want to add vendors manually with full details, so that I can build my vendor shortlist.                                      | **Must Have**   |
| US-V02 | As a Bride/Groom, I want to categorize vendors (venue, catering, etc.), so that I can browse by category.                                         | **Must Have**   |
| US-V03 | As a Bride/Groom, I want to mark a vendor's status (Prospect, Contacted, Negotiating, Booked, Rejected), so that I know where each vendor stands. | **Must Have**   |
| US-V04 | As a Bride/Groom, I want to add vendor packages with pricing, so that I can compare options within one vendor.                                    | **Must Have**   |
| US-V05 | As a Bride/Groom, I want to add my own evaluation/notes per vendor, so that I can remember why I liked or didn't like them.                       | **Should Have** |
| US-V06 | As a Bride/Groom, I want to filter and search vendors by category, status, price range, so that I can quickly find what I need.                   | **Should Have** |
| US-V07 | As a Bride/Groom, I want to link a booked vendor to a budget item, so that financial tracking is connected.                                       | **Must Have**   |

### 5.5 Modul E: Vendor Matching Engine

| ID      | User Story                                                                                                                                   | Prioritas       |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| US-VM01 | As a Bride/Groom, I want to input my matching criteria (budget, guest count, location, style), so that the system can find suitable vendors. | **Must Have**   |
| US-VM02 | As a Bride/Groom, I want to see a ranked list of vendors based on matching score, so that I can make an informed decision.                   | **Must Have**   |
| US-VM03 | As a Bride/Groom, I want to understand why a vendor scored high or low, so that I can evaluate the recommendation.                           | **Should Have** |
| US-VM04 | As a Bride/Groom, I want vendors that fail mandatory criteria to be automatically excluded, so that irrelevant results don't appear.         | **Must Have**   |

### 5.6 Modul F: WO vs DIY Comparator

| ID      | User Story                                                                                                                              | Prioritas       |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| US-WD01 | As a Bride/Groom, I want to input WO package details, so that I can compare against going DIY.                                          | **Must Have**   |
| US-WD02 | As a Bride/Groom, I want the system to calculate DIY total cost from existing budget items, so that comparison is data-driven.          | **Must Have**   |
| US-WD03 | As a Bride/Groom, I want to see comparison of cost, effort, vendor count, and risk side by side, so that my decision is holistic.       | **Must Have**   |
| US-WD04 | As a Bride/Groom, I want to see which services are included vs excluded in a WO package, so that I know what I'd still need to arrange. | **Should Have** |

### 5.7 Modul G: Wedding Timeline & Kanban

| ID     | User Story                                                                                                                                | Prioritas       |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| US-T01 | As a Bride/Groom, I want to create tasks with due date and priority, so that I can manage my to-do list.                                  | **Must Have**   |
| US-T02 | As a Bride/Groom, I want tasks to be shown relative to wedding date (H-12, H-6, etc.), so that I see how critical each task is.           | **Must Have**   |
| US-T03 | As a Bride/Groom, I want to set task dependencies, so that I know which tasks are blocked by others.                                      | **Must Have**   |
| US-T04 | As a Bride/Groom, I want to assign tasks to myself, my partner, or an admin, so that responsibilities are clear.                          | **Must Have**   |
| US-T05 | As a Bride/Groom, I want to move tasks across Kanban statuses (To Do, In Progress, Blocked, Done), so that I can track progress visually. | **Must Have**   |
| US-T06 | As a Bride/Groom, I want overdue tasks to be automatically flagged, so that I know what needs immediate attention.                        | **Must Have**   |
| US-T07 | As a Bride/Groom, I want to filter tasks by milestone/phase (H-12, H-6, etc.), so that I can focus on what's relevant now.                | **Should Have** |
| US-T08 | As a Bride/Groom, I want a pre-populated task template when setting up a wedding, so that I don't start from scratch.                     | **Could Have**  |

### 5.8 Modul H: Guest Management

| ID     | User Story                                                                                                                     | Prioritas       |
| ------ | ------------------------------------------------------------------------------------------------------------------------------ | --------------- |
| US-G01 | As a Bride/Groom, I want to add guests individually or in groups/households, so that I can manage family invitations together. | **Must Have**   |
| US-G02 | As a Bride/Groom, I want to assign a relationship category to each guest, so that I can filter by family/friend/colleague.     | **Must Have**   |
| US-G03 | As a Bride/Groom, I want to generate a unique invitation code/QR per household, so that check-in is possible.                  | **Must Have**   |
| US-G04 | As a Bride/Groom, I want to see RSVP status for each guest, so that I can track attendance confirmations.                      | **Must Have**   |
| US-G05 | As a Bride/Groom, I want to allow guests to bring a plus-one, so that I can accurately estimate total attendance.              | **Should Have** |
| US-G06 | As a Bride/Groom, I want to filter guests by RSVP status, so that I can follow up with those who haven't responded.            | **Should Have** |
| US-G07 | As a Bride/Groom, I want to manually override a guest's RSVP status, so that I can handle phone/in-person confirmations.       | **Must Have**   |
| US-G08 | As a Bride/Groom, I want to export guest list to CSV, so that I can share with venue/caterer.                                  | **Could Have**  |

### 5.9 Modul I: WhatsApp Bot

| ID      | User Story                                                                                                                          | Prioritas       |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| US-WA01 | As a Bride/Groom, I want to send wedding invitations via WhatsApp to each guest, so that I don't need to do it manually one by one. | **Must Have**   |
| US-WA02 | As a Guest, I want to receive a WhatsApp invitation with a clear RSVP option, so that I can confirm attendance easily.              | **Must Have**   |
| US-WA03 | As a Guest, I want to reply to the WhatsApp invitation to RSVP, so that I don't need to open a website.                             | **Must Have**   |
| US-WA04 | As a Bride/Groom, I want RSVP replies to be automatically captured in the system, so that I don't need to update manually.          | **Must Have**   |
| US-WA05 | As a Bride/Groom, I want to send RSVP reminders to guests who haven't responded, so that I improve response rate.                   | **Must Have**   |
| US-WA06 | As a Bride/Groom, I want to send payment reminders to myself via WhatsApp, so that I don't miss vendor payments.                    | **Should Have** |
| US-WA07 | As a Bride/Groom, I want to see the delivery status of each WhatsApp message, so that I know if the invitation was received.        | **Should Have** |
| US-WA08 | As a Bride/Groom, I want the system to respect WhatsApp messaging opt-out, so that I comply with regulations.                       | **Must Have**   |

### 5.10 Modul J: QR Code Check-in

| ID      | User Story                                                                                                                            | Prioritas       |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| US-QR01 | As an Admin, I want to scan a guest's QR code to check them in, so that the process is fast.                                          | **Must Have**   |
| US-QR02 | As an Admin, I want the system to confirm check-in within 3 seconds, so that the line moves quickly.                                  | **Must Have**   |
| US-QR03 | As an Admin, I want to see guest details immediately after scan, so that I can greet them by name.                                    | **Should Have** |
| US-QR04 | As an Admin, I want the system to warn me of duplicate scans, so that I can prevent unauthorized re-entry.                            | **Must Have**   |
| US-QR05 | As an Admin, I want to search for a guest manually by name when QR is unavailable, so that guests without QR can still be checked in. | **Must Have**   |
| US-QR06 | As an Admin, I want check-in to work even with intermittent internet, so that the wedding day isn't disrupted by connectivity issues. | **Must Have**   |
| US-QR07 | As a Bride/Groom, I want to see real-time attendance count on the dashboard, so that I know how many guests have arrived.             | **Should Have** |

### 5.11 Modul K: Notification System

| ID     | User Story                                                                                                              | Prioritas       |
| ------ | ----------------------------------------------------------------------------------------------------------------------- | --------------- |
| US-N01 | As a Bride/Groom, I want to receive in-app notifications for upcoming task deadlines, so that I'm reminded in time.     | **Must Have**   |
| US-N02 | As a Bride/Groom, I want to receive WhatsApp notifications for overdue payments, so that I don't miss vendor payments.  | **Must Have**   |
| US-N03 | As a Bride/Groom, I want to receive notifications when savings fall below monthly target, so that I can adjust.         | **Should Have** |
| US-N04 | As a Bride/Groom, I want to receive RSVP deadline reminders, so that I can follow up before the cutoff.                 | **Should Have** |
| US-N05 | As a Bride/Groom, I want to configure which notifications I receive and via which channel, so that I'm not overwhelmed. | **Could Have**  |

---

## 6. User Flows

### 6.1 Flow: Onboarding Wedding

```
[User] → Buka aplikasi → Halaman Landing
         ↓
[User] → Klik "Mulai Rencanakan" → Halaman Register
         ↓
[User] → Isi: nama, email, password, role (Bride/Groom)
         ↓
[System] → Buat User record → Buat Wedding record (draft)
         ↓
[User] → Isi Wedding Profile Wizard:
         Step 1: Nama pasangan, tanggal pernikahan, kota
         Step 2: Estimasi jumlah tamu
         Step 3: Total budget yang direncanakan
         Step 4: Tanggal mulai menabung, tabungan saat ini
         ↓
[System] → Simpan Wedding, buat SavingsGoal awal, generate dashboard
         ↓
[User] → Diarahkan ke Dashboard → Muncul onboarding checklist
```

### 6.2 Flow: Setting Wedding Date

```
[User (Bride/Groom)] → Buka Settings → Wedding Details
         ↓
[User] → Ubah tanggal pernikahan
         ↓
[System] → Validasi: tanggal minimal H+30 dari hari ini
         ↓
[System] → Recalculate semua milestone task (H-12, H-6, dst.)
         ↓
[System] → Recalculate SavingsGoal (months_remaining, required_monthly_saving)
         ↓
[System] → Recalculate countdown di dashboard
         ↓
[System] → Buat notifikasi in-app: "Wedding date diperbarui, jadwal task disesuaikan"
         ↓
[User] → Melihat konfirmasi perubahan
```

### 6.3 Flow: Setting Initial Budget

```
[User] → Buka Budget → Klik "Set Total Budget"
         ↓
[User] → Isi total_planned_budget, contingency_percentage
         ↓
[System] → Simpan, hitung contingency_fund = total_planned_budget × (contingency_percentage / 100)
         ↓
[User] → Klik "+ Tambah Kategori"
         ↓
[User] → Isi nama kategori, planned_amount
         ↓
[System] → Validasi: Σ category planned_amount ≤ total_planned_budget (warning jika melebihi)
         ↓
[User] → Klik "+ Tambah Item" di dalam kategori
         ↓
[User] → Isi: nama item, planned_cost, catatan
         ↓
[System] → Simpan item, update category total, update dashboard
```

### 6.4 Flow: Creating Savings Goal

```
[User] → Buka Savings → Edit/Create Goal
         ↓
[User] → Isi: savings_target (default = total_planned_budget), current_savings, start_date
         ↓
[System] → Hitung: months_remaining = (wedding_date - today) / 30
         [System] → Hitung: remaining_target = savings_target - current_savings
         [System] → Hitung: required_monthly_saving = remaining_target / months_remaining
         ↓
[User] → Review hasil kalkulasi
         ↓
[User] → Konfirmasi → Simpan SavingsGoal
         ↓
[System] → Generate jadwal check-in tabungan bulanan (in-app reminder)
```

### 6.5 Flow: Adding Vendors

```
[User] → Buka Vendors → Klik "+ Tambah Vendor"
         ↓
[User] → Pilih kategori vendor (Venue, Catering, dll.)
         ↓
[User] → Isi form: nama, lokasi, kontak, harga, paket, catatan
         ↓
[User] → Set status: Prospect
         ↓
[System] → Simpan, tampilkan di daftar vendor per kategori
         ↓
[User] → Tambah VendorPackage (opsional): nama paket, harga, kapasitas, inclusions
         ↓
[User] → Lakukan evaluasi/rating (opsional)
         ↓
[User] → Update status → Negotiating → Booked
         ↓
[System] (jika Booked) → Prompt: "Tautkan ke budget item?" → Redirect ke budget
```

### 6.6 Flow: Comparing WO vs DIY

```
[User] → Buka WO vs DIY Comparator
         ↓
[User] → Isi WO Package:
         - Nama WO, harga paket
         - Centang layanan yang termasuk
         - Centang layanan yang TIDAK termasuk
         - Estimasi effort koordinasi (jam/minggu)
         ↓
[System] → Hitung DIY dari data budget yang ada:
         - Σ individual vendor costs
         - Σ estimated coordination hours (inputan user)
         - Risk score berdasarkan jumlah vendor
         ↓
[System] → Tampilkan side-by-side:
         | Dimensi            | WO        | DIY       |
         | Total biaya        | Rp X      | Rp Y      |
         | Vendor dikelola    | 1 (WO)    | N vendors |
         | Task dikelola      | Lebih sedikit | Lebih banyak |
         | Estimasi effort    | X jam     | Y jam     |
         | Layanan included   | List A    | All       |
         | Risk level         | Low       | Medium    |
         | Selisih biaya      | Rp Z      | -         |
         ↓
[User] → Membuat keputusan
```

### 6.7 Flow: Creating Tasks

```
[User] → Buka Timeline → Klik "+ Tambah Task"
         ↓
[User] → Isi: judul, deskripsi, kategori, due_date, priority, assignee
         ↓
[System] → Hitung relative_deadline: berapa hari/bulan sebelum wedding_date
         ↓
[User] → (Opsional) Set dependency: "Task ini menunggu Task X selesai"
         ↓
[System] → Validasi: jika dependency belum done, status = Blocked
         ↓
[User] → Simpan → Task muncul di Kanban board dan timeline view
         ↓
[System] → Jika due_date < today → Langsung tandai Overdue
```

### 6.8 Flow: Sending Invitation via WhatsApp

```
[User] → Buka Guest List → Pilih tamu / pilih semua
         ↓
[User] → Klik "Kirim Undangan WhatsApp"
         ↓
[System] → Validasi: tamu memiliki nomor HP valid?
         ↓
[System] → Generate QR token unik per invitation (jika belum ada)
         ↓
[System] → Compose pesan menggunakan approved template:
         "Kepada Bpk/Ibu [NAMA], Kami mengundang Anda ke pernikahan [BRIDE] & [GROOM]...
          Konfirmasi kehadiran: [RSVP_LINK] atau balas 1 untuk Hadir, 2 untuk Tidak Hadir."
         ↓
[System] → Masukkan ke antrian pengiriman WhatsApp Microservice
         ↓
[WhatsApp Microservice] → Kirim via WhatsApp Business API
         ↓
[WhatsApp Provider] → Deliver ke nomor tamu
         ↓
[WhatsApp Provider] → Webhook callback: status (sent/delivered/read/failed)
         ↓
[System] → Update MessageLog, update invitation.delivery_status
```

### 6.9 Flow: Guest RSVP via WhatsApp

```
[Guest] → Terima pesan WhatsApp undangan
         ↓
[Guest] → Balas: "1" (Hadir) atau "2" (Tidak Hadir)
         ↓
[WhatsApp Provider] → Forward inbound message ke Webhook URL
         ↓
[WhatsApp Microservice] → Terima webhook payload
         ↓
[Microservice] → Identifikasi pengirim berdasarkan nomor HP (cocokkan ke Guest)
         ↓
[Microservice] → Parse intent RSVP dari pesan
         ↓
[Microservice] → Kirim event ke Main App API: PATCH /api/rsvp/{guest_id}
         ↓
[Main App] → Update RSVP status + timestamp
         ↓
[Microservice] → Kirim balasan konfirmasi ke guest:
         "Terima kasih [NAMA]! Kehadiran Anda telah kami catat. Sampai jumpa di hari bahagia kami! 🎊"
         ↓
[Main App] → Buat notifikasi in-app untuk Bride/Groom: "[NAMA] telah RSVP: Hadir"
```

### 6.10 Flow: QR Check-in Hari H

```
[Admin] → Buka aplikasi di perangkat Android → Halaman Check-in
         ↓
[Admin] → Klik "Mulai Scan"
         ↓
[Admin] → Arahkan kamera ke QR code tamu
         ↓
[System] → Decode QR → Ekstrak opaque_token
         ↓
[System] → POST /api/check-in {token: "..."}
         ↓
[Server] → Cari QRToken → Validasi:
           ✓ Token valid? (ada di DB)
           ✓ Token belum expired?
           ✓ Sudah check-in sebelumnya?
           ✓ Guest RSVP "Hadir"?
         ↓
Jika valid → Buat CheckIn record → Return guest info + status 200
         ↓
[App] → Tampilkan: Nama tamu, jumlah hadir, animasi hijau ✅
         ↓
[App] → Siap scan berikutnya (auto-reset dalam 2 detik)
```

### 6.11 Flow: Handling Duplicate / Invalid QR

```
Skenario A — Already Checked In:
[Server] → Deteksi duplicate → Return 409 Conflict
[App] → Tampilkan peringatan merah: "Tamu ini sudah check-in pukul 09:32"
[Admin] → Bisa klik "Override Check-in" jika ada alasan valid
[System] → Catat override di AuditLog (who, when, reason)

Skenario B — QR Tidak Valid:
[Server] → Token tidak ditemukan → Return 404
[App] → Tampilkan: "QR tidak valid. Cari tamu manual?"
[Admin] → Klik "Cari Manual" → Ketik nama tamu → Pilih dari hasil
[Admin] → Konfirmasi check-in manual → System catat is_manual_checkin = true

Skenario C — Internet Down (Offline Mode):
[App] → Gagal koneksi ke server
[App] → Switch ke Offline Mode (indikator visual)
[App] → Scan QR → Decode token → Cek local cache (tamu yang belum check-in)
[App] → Tandai check-in di local storage
[App] → Sync ke server ketika koneksi kembali
[App] → Tangani konflik: jika sudah check-in di server, tampilkan warning
```

### 6.12 Flow: Closing Wedding / Archiving Data

```
[User] → Buka Settings → Wedding → "Tutup / Arsipkan Wedding"
         ↓
[System] → Tampilkan ringkasan final:
         - Budget final (planned vs actual)
         - Savings final
         - Total tamu hadir
         - Task completion rate
         ↓
[User] → Konfirmasi "Arsipkan"
         ↓
[System] → Set wedding.status = 'archived', wedding.closed_at = NOW()
         ↓
[System] → Nonaktifkan semua QR token
         ↓
[System] → Stop semua scheduled notifications untuk wedding ini
         ↓
[System] → Buat AuditLog: "Wedding ditutup oleh [USER]"
         ↓
[System] → Redirect ke halaman archival summary read-only
```

---

## 7. Functional Requirements

### 7.1 Format Requirement

Setiap requirement memiliki struktur:

- **ID:** FR-XXX
- **Deskripsi:** Pernyataan requirement
- **Prioritas:** Must / Should / Could
- **Business Rule terkait:** BR-XXX
- **Acceptance Criteria:** Given / When / Then

---

### 7.2 Autentikasi & Otorisasi

**FR-001: User Registration**

- **Deskripsi:** Sistem harus memungkinkan user mendaftar dengan email dan password.
- **Prioritas:** Must Have
- **Business Rule:** BR-001
- **Acceptance Criteria:**
  - _Given_ user belum terdaftar, _When_ user mengisi email valid, password ≥ 8 karakter, _Then_ akun dibuat dan user diarahkan ke onboarding wizard.
  - _Given_ email sudah terdaftar, _When_ user mendaftar dengan email yang sama, _Then_ sistem menampilkan error "Email sudah terdaftar."

**FR-002: User Login**

- **Deskripsi:** Sistem harus memungkinkan user login dengan email dan password.
- **Prioritas:** Must Have
- **Business Rule:** BR-001
- **Acceptance Criteria:**
  - _Given_ kredensial valid, _When_ user submit login, _Then_ session dibuat dan user diarahkan ke dashboard.
  - _Given_ password salah, _When_ user submit login, _Then_ sistem menampilkan error tanpa mengungkap apakah email ada atau tidak.
  - _Given_ 5 kali gagal login berturut-turut, _When_ user mencoba login ke-6, _Then_ akun dikunci sementara 15 menit.

**FR-003: Role-Based Access Control**

- **Deskripsi:** Sistem harus membatasi akses fitur berdasarkan role user (Bride, Groom, Admin, Guest).
- **Prioritas:** Must Have
- **Business Rule:** BR-002
- **Acceptance Criteria:**
  - _Given_ user role Admin, _When_ mengakses halaman "Wedding Settings", _Then_ sistem menolak dengan HTTP 403.
  - _Given_ user role Guest, _When_ mengakses URL apapun selain RSVP link miliknya, _Then_ sistem menampilkan halaman 403.

**FR-004: Admin Invitation**

- **Deskripsi:** Bride/Groom dapat mengundang Admin via link invite dengan token yang expire dalam 48 jam.
- **Prioritas:** Must Have
- **Business Rule:** BR-003
- **Acceptance Criteria:**
  - _Given_ Bride membuat invite link, _When_ Admin membuka link dalam 48 jam dan mendaftar, _Then_ akun Admin terhubung ke wedding tersebut.
  - _Given_ link invite expired, _When_ dibuka, _Then_ sistem menampilkan error "Link sudah kedaluwarsa."

---

### 7.3 Wedding Setup

**FR-010: Create Wedding Profile**

- **Deskripsi:** Sistem harus memungkinkan user membuat profil pernikahan melalui wizard onboarding.
- **Prioritas:** Must Have
- **Business Rule:** BR-004
- **Acceptance Criteria:**
  - _Given_ user baru terdaftar, _When_ menyelesaikan wizard (nama pasangan, wedding date, kota), _Then_ wedding record dibuat dan dashboard muncul.
  - _Given_ wedding_date diisi, _When_ nilainya < 30 hari dari hari ini, _Then_ sistem menampilkan warning "Waktu persiapan sangat singkat."

**FR-011: Update Wedding Date**

- **Deskripsi:** Sistem harus memungkinkan Bride/Groom mengubah wedding date dan semua kalkulasi harus di-recalculate.
- **Prioritas:** Must Have
- **Business Rule:** BR-005
- **Acceptance Criteria:**
  - _Given_ wedding date diubah, _When_ disimpan, _Then_ countdown, milestone task, dan savings calculation otomatis diperbarui.

---

### 7.4 Budget Management

**FR-020: Create Budget Category**

- **Deskripsi:** Sistem harus memungkinkan user membuat kategori budget dengan nama dan planned amount.
- **Prioritas:** Must Have
- **Business Rule:** BR-006
- **Acceptance Criteria:**
  - _Given_ user membuat kategori "Venue" dengan planned amount Rp 20.000.000, _When_ disimpan, _Then_ kategori muncul di budget view dengan allocated amount = Rp 20.000.000.

**FR-021: Create Budget Item**

- **Deskripsi:** Sistem harus memungkinkan user menambah budget item dalam kategori, dengan kolom: nama, planned_cost, vendor_id (opsional), catatan.
- **Prioritas:** Must Have
- **Business Rule:** BR-006, BR-007
- **Acceptance Criteria:**
  - _Given_ user menambah item "Gedung Sewa" planned_cost Rp 15.000.000, _When_ disimpan, _Then_ item muncul di kategori, dan category_total diperbarui.

**FR-022: Record Negotiated Cost**

- **Deskripsi:** Sistem harus memungkinkan user mencatat negotiated_cost (biaya setelah negosiasi) yang merupakan "committed" budget.
- **Prioritas:** Must Have
- **Business Rule:** BR-008
- **Acceptance Criteria:**
  - _Given_ negotiated_cost > planned_cost, _When_ disimpan, _Then_ sistem menampilkan badge/warning "Over Budget" pada item tersebut.
  - _Given_ negotiated_cost diisi, _Then_ status budget item berubah menjadi "Committed."

**FR-023: Record Payment**

- **Deskripsi:** Sistem harus memungkinkan user mencatat pembayaran (deposit/pelunasan) untuk setiap budget item.
- **Prioritas:** Must Have
- **Business Rule:** BR-009, BR-010
- **Acceptance Criteria:**
  - _Given_ user mencatat pembayaran DP Rp 5.000.000 untuk item Venue, _When_ disimpan, _Then_ paid_amount = 5.000.000, remaining_payment = negotiated_cost - paid_amount.
  - _Given_ paid_amount + new_payment > negotiated_cost, _When_ user mencoba menyimpan, _Then_ sistem menampilkan konfirmasi "Pembayaran melebihi harga deal. Lanjutkan?"

**FR-024: Auto Calculate Budget Summary**

- **Deskripsi:** Sistem harus secara otomatis menghitung planned, committed, paid, remaining budget, dan variance.
- **Prioritas:** Must Have
- **Business Rule:** BR-006 — BR-011
- **Acceptance Criteria:**
  - _Given_ ada perubahan pada budget item, _When_ data disimpan, _Then_ dashboard menampilkan nilai yang diperbarui dalam ≤ 1 detik (setelah reload/refresh).

---

### 7.5 Savings Goal

**FR-030: Create Savings Goal**

- **Deskripsi:** Sistem harus memungkinkan user membuat savings goal dengan target, start date, dan current savings.
- **Prioritas:** Must Have
- **Business Rule:** BR-012
- **Acceptance Criteria:**
  - _Given_ savings_target = Rp 100.000.000, current_savings = Rp 10.000.000, months_remaining = 10, _When_ disimpan, _Then_ required_monthly_saving = Rp 9.000.000.

**FR-031: Record Monthly Savings**

- **Deskripsi:** Sistem harus memungkinkan user mencatat tabungan aktual setiap bulan.
- **Prioritas:** Must Have
- **Business Rule:** BR-012, BR-013
- **Acceptance Criteria:**
  - _Given_ user mencatat tabungan bulan ini Rp 7.000.000 (target Rp 9.000.000), _When_ disimpan, _Then_ sistem menghitung deviation = -Rp 2.000.000, dan memperbarui projected_final_savings.

**FR-032: Projected Savings Calculation**

- **Deskripsi:** Sistem harus menghitung proyeksi tabungan final berdasarkan rata-rata tabungan historis.
- **Prioritas:** Must Have
- **Business Rule:** BR-013
- **Acceptance Criteria:**
  - _Given_ rata-rata savings aktual < required_monthly_saving, _When_ sistem menghitung proyeksi, _Then_ projected_shortfall > 0 dan ditampilkan dengan warna merah.
  - _Given_ rata-rata savings aktual ≥ required_monthly_saving, _Then_ projected_surplus ≥ 0 ditampilkan dengan warna hijau.

---

### 7.6 Vendor Management

**FR-040: Add Vendor**

- **Deskripsi:** Sistem harus memungkinkan user menambahkan vendor secara manual dengan semua field yang diperlukan.
- **Prioritas:** Must Have
- **Business Rule:** BR-014
- **Acceptance Criteria:**
  - _Given_ user mengisi minimal: nama, kategori, kontak, _When_ disimpan, _Then_ vendor muncul di daftar kategori yang sesuai dengan status "Prospect."

**FR-041: Vendor Status Management**

- **Deskripsi:** Status vendor dapat diubah mengikuti flow: Prospect → Contacted → Negotiating → Booked | Rejected.
- **Prioritas:** Must Have
- **Business Rule:** BR-015
- **Acceptance Criteria:**
  - _Given_ vendor di-set "Booked", _When_ sudah ada vendor lain "Booked" di kategori yang sama, _Then_ sistem menampilkan warning konfirmasi.

**FR-042: Vendor Package**

- **Deskripsi:** Setiap vendor dapat memiliki satu atau lebih paket dengan harga dan detail layanan.
- **Prioritas:** Must Have
- **Business Rule:** BR-014
- **Acceptance Criteria:**
  - _Given_ vendor memiliki 3 paket, _When_ user membuka detail vendor, _Then_ semua paket ditampilkan dengan harga dan kapasitas.

**FR-043: Vendor Evaluation**

- **Deskripsi:** User dapat memberikan rating (1-5) dan catatan evaluasi untuk setiap vendor.
- **Prioritas:** Should Have
- **Business Rule:** –
- **Acceptance Criteria:**
  - _Given_ user memberikan rating 4/5 dengan catatan, _When_ disimpan, _Then_ evaluasi muncul di halaman detail vendor.

---

### 7.7 Vendor Matching Engine

**FR-050: Input Matching Criteria**

- **Deskripsi:** User dapat menginput kriteria matching: budget_max, guest_count, location, event_type, style, preferred_services.
- **Prioritas:** Must Have
- **Acceptance Criteria:**
  - _Given_ kriteria diisi, _When_ "Cari Vendor" diklik, _Then_ sistem menjalankan scoring dan menampilkan hasil ranked.

**FR-051: Execute Scoring**

- **Deskripsi:** Sistem menghitung skor setiap vendor berdasarkan formula yang terdefinisi. Vendor yang gagal mandatory criteria dieksklusi.
- **Prioritas:** Must Have
- **Business Rule:** BR-016
- **Acceptance Criteria:**
  - _Given_ vendor price > budget_max (mandatory), _When_ scoring dijalankan, _Then_ vendor tidak muncul di hasil.
  - _Given_ vendor memiliki skor ≥ minimum_acceptable_score, _Then_ muncul di hasil dengan skor dan breakdown.

**FR-052: Scoring Explanation**

- **Deskripsi:** Sistem menampilkan breakdown skor per kriteria untuk setiap vendor dalam hasil matching.
- **Prioritas:** Should Have
- **Acceptance Criteria:**
  - _Given_ user mengklik satu hasil vendor, _When_ detail terbuka, _Then_ breakdown skor per kriteria ditampilkan.

---

### 7.8 WO vs DIY Comparator

**FR-060: Input WO Package**

- **Deskripsi:** User dapat menginput detail paket WO: harga, layanan included, layanan excluded, estimasi effort.
- **Prioritas:** Must Have
- **Acceptance Criteria:**
  - _Given_ user mengisi WO package, _When_ disimpan, _Then_ data muncul di sisi WO pada halaman comparator.

**FR-061: Generate DIY Data**

- **Deskripsi:** Sistem otomatis mengagregasi data DIY dari budget items dan vendor database.
- **Prioritas:** Must Have
- **Acceptance Criteria:**
  - _Given_ ada data budget items, _When_ comparator dibuka, _Then_ DIY total cost = Σ committed_cost dari semua vendor booked.

**FR-062: Side-by-Side Comparison**

- **Deskripsi:** Sistem menampilkan perbandingan WO vs DIY berdasarkan dimensi: biaya, jumlah vendor, effort, risk, layanan included/excluded.
- **Prioritas:** Must Have
- **Acceptance Criteria:**
  - _Given_ data WO dan DIY tersedia, _When_ comparator dibuka, _Then_ tabel side-by-side ditampilkan dengan selisih biaya yang jelas.

---

### 7.9 Timeline & Task

**FR-070: Create Task**

- **Deskripsi:** User dapat membuat task dengan: judul, deskripsi, kategori, due_date, priority (High/Medium/Low), assignee, dependency.
- **Prioritas:** Must Have
- **Business Rule:** BR-017
- **Acceptance Criteria:**
  - _Given_ task dibuat dengan due_date, _When_ disimpan, _Then_ relative_deadline (misal "H-180") dihitung otomatis terhadap wedding_date.

**FR-071: Task Dependency**

- **Deskripsi:** Task dapat ditetapkan memiliki dependency terhadap task lain. Jika dependency belum selesai, status otomatis "Blocked."
- **Prioritas:** Must Have
- **Business Rule:** BR-018
- **Acceptance Criteria:**
  - _Given_ Task B depends on Task A, _When_ Task A status != Done, _Then_ Task B status = Blocked dan tidak bisa di-set In Progress.
  - _Given_ Task A di-set Done, _Then_ Task B otomatis di-unlock (status kembali To Do).

**FR-072: Task Auto-Overdue**

- **Deskripsi:** Task yang due_date-nya sudah lewat dan status bukan Done harus otomatis ditandai sebagai Overdue.
- **Prioritas:** Must Have
- **Business Rule:** BR-019
- **Acceptance Criteria:**
  - _Given_ task dengan due_date kemarin dan status In Progress, _When_ sistem menjalankan daily job, _Then_ task mendapat flag is_overdue = true.

**FR-073: Task Kanban View**

- **Deskripsi:** User dapat melihat task dalam tampilan Kanban dengan kolom: To Do, In Progress, Blocked, Done, Overdue.
- **Prioritas:** Must Have
- **Acceptance Criteria:**
  - _Given_ user membuka halaman Timeline, _When_ memilih view "Kanban", _Then_ task tersusun dalam kolom berdasarkan status.

**FR-074: Milestone Filter**

- **Deskripsi:** User dapat memfilter task berdasarkan milestone relatif terhadap wedding date.
- **Prioritas:** Should Have
- **Acceptance Criteria:**
  - _Given_ user memilih filter "H-6 Months", _Then_ hanya task dengan due_date dalam rentang H-6 hingga H-3 yang ditampilkan.

---

### 7.10 Guest Management

**FR-080: Add Guest / Guest Group**

- **Deskripsi:** User dapat menambahkan tamu secara individual atau dalam kelompok/household.
- **Prioritas:** Must Have
- **Business Rule:** BR-020
- **Acceptance Criteria:**
  - _Given_ user menambah household "Keluarga Bapak Hadi" dengan 4 anggota, _When_ disimpan, _Then_ satu invitation dibuat untuk household tersebut.

**FR-081: Generate Invitation & QR Token**

- **Deskripsi:** Setiap invitation mendapatkan token unik yang di-encode menjadi QR code. Token bersifat opaque (tidak mengekspos data tamu).
- **Prioritas:** Must Have
- **Business Rule:** BR-021
- **Acceptance Criteria:**
  - _Given_ invitation dibuat, _When_ user mengklik "Lihat QR", _Then_ QR code ditampilkan yang dapat di-scan untuk check-in.
  - _Given_ QR di-decode, _Then_ hanya berisi token string, bukan nama/nomor telepon tamu.

**FR-082: RSVP Status Tracking**

- **Deskripsi:** Sistem melacak RSVP status setiap tamu (Pending, Attending, Not Attending, Maybe, Checked In).
- **Prioritas:** Must Have
- **Business Rule:** BR-022
- **Acceptance Criteria:**
  - _Given_ tamu mengonfirmasi hadir via WhatsApp, _When_ webhook diterima, _Then_ RSVP status berubah ke "Attending" dan timestamp dicatat.

**FR-083: Manual RSVP Override**

- **Deskripsi:** Admin/Bride/Groom dapat mengubah RSVP status secara manual.
- **Prioritas:** Must Have
- **Business Rule:** BR-022
- **Acceptance Criteria:**
  - _Given_ Admin mengubah RSVP tamu dari Pending ke Attending, _When_ disimpan, _Then_ perubahan tercatat di AuditLog dengan info "diubah oleh [USER]."

**FR-084: Guest Filter & Search**

- **Deskripsi:** User dapat mencari tamu berdasarkan nama dan memfilter berdasarkan RSVP status, kategori relasi.
- **Prioritas:** Should Have
- **Acceptance Criteria:**
  - _Given_ user mengetik "Budi" di search box, _Then_ semua tamu dengan nama mengandung "Budi" ditampilkan dalam ≤ 500ms.

---

### 7.11 WhatsApp Bot

**FR-090: Send WhatsApp Invitation**

- **Deskripsi:** Sistem mengirim pesan undangan WhatsApp menggunakan approved message template ke nomor tamu.
- **Prioritas:** Must Have
- **Business Rule:** BR-023, BR-024
- **Acceptance Criteria:**
  - _Given_ user memilih 50 tamu dan klik "Kirim Undangan", _When_ dikonfirmasi, _Then_ 50 pesan dimasukkan ke antrian dan dikirim secara batch (rate-limited).
  - _Given_ nomor tamu tidak valid, _When_ pengiriman gagal, _Then_ MessageLog mencatat status "Failed" dan tamu ditandai "Delivery Failed."

**FR-091: Receive Inbound RSVP**

- **Deskripsi:** Bot menerima pesan balasan tamu dan menginterpretasikan sebagai RSVP.
- **Prioritas:** Must Have
- **Business Rule:** BR-025
- **Acceptance Criteria:**
  - _Given_ tamu membalas "1", _Then_ sistem menginterpretasikan sebagai "Attending" dan memperbarui RSVP.
  - _Given_ tamu membalas "2", _Then_ sistem menginterpretasikan sebagai "Not Attending."
  - _Given_ tamu membalas pesan tidak dikenal, _Then_ bot membalas dengan instruksi ulang: "Balas 1 untuk Hadir atau 2 untuk Tidak Hadir."

**FR-092: WhatsApp Webhook Deduplication**

- **Deskripsi:** Sistem harus mendeteksi dan mengabaikan webhook yang duplikat (berdasarkan message_id dari provider).
- **Prioritas:** Must Have
- **Business Rule:** BR-026
- **Acceptance Criteria:**
  - _Given_ webhook yang sama dikirim dua kali oleh provider, _When_ kedua-duanya diterima, _Then_ hanya yang pertama diproses, yang kedua di-log sebagai duplikat.

**FR-093: Send RSVP Reminder**

- **Deskripsi:** Sistem dapat mengirim pesan pengingat RSVP ke tamu dengan status Pending.
- **Prioritas:** Must Have
- **Business Rule:** BR-027
- **Acceptance Criteria:**
  - _Given_ user klik "Kirim Reminder RSVP" untuk semua Pending, _When_ dikonfirmasi, _Then_ reminder dikirim ke semua tamu RSVP = Pending.

**FR-094: Message Delivery Status Tracking**

- **Deskripsi:** Sistem melacak delivery status setiap pesan WhatsApp (Queued, Sent, Delivered, Read, Failed).
- **Prioritas:** Should Have
- **Acceptance Criteria:**
  - _Given_ pesan berhasil dikirim dan dibaca tamu, _When_ webhook status "read" diterima, _Then_ MessageLog status = "Read."

---

### 7.12 QR Check-in

**FR-100: QR Code Scan & Check-in**

- **Deskripsi:** Admin dapat men-scan QR code tamu untuk melakukan check-in. Sistem memvalidasi token dan mencatat kehadiran.
- **Prioritas:** Must Have
- **Business Rule:** BR-028 — BR-031
- **Acceptance Criteria:**
  - _Given_ QR valid dan belum check-in, _When_ di-scan, _Then_ check-in berhasil, CheckIn record dibuat, nama tamu tampil dalam ≤ 3 detik.
  - _Given_ QR valid tapi sudah check-in, _When_ di-scan lagi, _Then_ sistem menampilkan peringatan "Sudah check-in pukul [TIME]" dan menawarkan override.

**FR-101: Manual Check-in Search**

- **Deskripsi:** Admin dapat mencari tamu secara manual berdasarkan nama dan melakukan check-in tanpa QR.
- **Prioritas:** Must Have
- **Business Rule:** BR-032
- **Acceptance Criteria:**
  - _Given_ admin mengetik nama tamu di search, _When_ tamu ditemukan dan dipilih, _Then_ check-in manual dapat dilakukan dengan konfirmasi.

**FR-102: Offline Graceful Degradation**

- **Deskripsi:** Aplikasi check-in harus dapat beroperasi dalam mode offline terbatas, menyimpan check-in secara lokal dan sync ketika koneksi kembali.
- **Prioritas:** Must Have
- **Business Rule:** BR-033
- **Acceptance Criteria:**
  - _Given_ koneksi internet terputus, _When_ admin men-scan QR, _Then_ check-in disimpan di local storage dan status "Offline Queue" ditampilkan.
  - _Given_ koneksi kembali, _Then_ antrian offline otomatis di-sync ke server dalam ≤ 30 detik.

---

### 7.13 Notification

**FR-110: In-App Notification**

- **Deskripsi:** Sistem menghasilkan notifikasi in-app untuk event: task overdue, payment upcoming, savings below target.
- **Prioritas:** Must Have
- **Business Rule:** BR-034
- **Acceptance Criteria:**
  - _Given_ task overdue, _When_ user membuka aplikasi, _Then_ notification badge muncul dan notifikasi tersedia di notification center.

**FR-111: WhatsApp Notification for Payments**

- **Deskripsi:** Sistem mengirim notifikasi WhatsApp ke Bride/Groom untuk pembayaran yang jatuh tempo dalam X hari.
- **Prioritas:** Must Have
- **Business Rule:** BR-034, BR-035
- **Acceptance Criteria:**
  - _Given_ ada payment due dalam 3 hari, _When_ daily notification job berjalan, _Then_ pesan WhatsApp dikirim ke nomor Bride/Groom.

---

## 8. Business Rules

### 8.1 Authentication & Access

| ID         | Business Rule                                                                                          |
| ---------- | ------------------------------------------------------------------------------------------------------ |
| **BR-001** | Password minimal 8 karakter, mengandung huruf dan angka.                                               |
| **BR-002** | Setiap request ke endpoint protected harus menyertakan valid JWT session token.                        |
| **BR-003** | Invite link Admin expire dalam 48 jam setelah dibuat. Satu invite link hanya bisa digunakan satu kali. |

### 8.2 Wedding

| ID         | Business Rule                                                                                                                                                 |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **BR-004** | Setiap wedding harus memiliki minimal: bride_name atau groom_name, dan wedding_date.                                                                          |
| **BR-005** | Saat wedding_date berubah, sistem harus meng-queue recalculation untuk: milestone tasks, savings goal, countdown. Recalculation boleh async (background job). |

### 8.3 Budget

| ID         | Business Rule                                                                                                                                                         |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **BR-006** | Total planned amount dari semua budget items tidak boleh melebihi total_planned_budget tanpa konfirmasi eksplisit dari Bride/Groom. Jika melebihi, tampilkan warning. |
| **BR-007** | Budget amount tidak boleh negatif.                                                                                                                                    |
| **BR-008** | Jika negotiated_cost > planned_cost, item mendapat status "Over Budget" secara otomatis.                                                                              |
| **BR-009** | paid_amount tidak boleh melebihi negotiated_cost tanpa konfirmasi eksplisit. Jika dikonfirmasi, sistem mencatat alasan override di AuditLog.                          |
| **BR-010** | Setiap pembayaran harus mencatat: jumlah, tanggal, payer (siapa yang membayar), metode pembayaran (opsional).                                                         |
| **BR-011** | Remaining_payment = negotiated_cost - paid_amount. Budget_variance = actual_total - planned_budget. Nilai ini dihitung secara dinamis, bukan disimpan sebagai field.  |

### 8.4 Savings

| ID         | Business Rule                                                                                                                                                                                     |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **BR-012** | required_monthly_saving = (savings_target - current_savings) / months_remaining. Jika months_remaining = 0, tampilkan error.                                                                      |
| **BR-013** | projected_final_savings = current_savings + (average_monthly_saving × months_remaining). projected_shortfall = savings_target - projected_final_savings. Jika negatif, tampilkan sebagai surplus. |

### 8.5 Vendor

| ID         | Business Rule                                                                                                                                                             |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **BR-014** | Vendor minimal memiliki: nama, kategori. Semua field lain opsional.                                                                                                       |
| **BR-015** | Hanya satu vendor per kategori yang boleh berstatus "Booked." Jika ada yang sudah Booked, sistem meminta konfirmasi sebelum men-Booked vendor lain di kategori yang sama. |

### 8.6 Vendor Matching

| ID         | Business Rule                                                                                                                                                                                                                                                                                                                                                              |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **BR-016** | **Mandatory Criteria (jika gagal → eksklusi total):** (1) price_range_max ≤ budget_max. (2) capacity ≥ guest_count (untuk Venue & Catering). **Weighted Criteria (berkontribusi ke skor):** Location match, Event type match, Style match, Evaluation rating. **Minimum acceptable score:** 50/100. **Tie-breaking:** Vendor dengan evaluation rating lebih tinggi menang. |

### 8.7 Task

| ID         | Business Rule                                                                                                                                                              |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **BR-017** | Relative deadline dihitung sebagai: `days_before_wedding = (wedding_date - task.due_date).days`. Task ditampilkan dalam label milestone terdekat.                          |
| **BR-018** | Task dengan dependency ke task lain yang belum Done: status otomatis "Blocked." Blocked task tidak dapat di-set "In Progress" atau "Done" sampai semua dependency selesai. |
| **BR-019** | Background job harian (midnight WIB) menjalankan: UPDATE tasks SET is_overdue = true WHERE due_date < CURDATE() AND status NOT IN ('done').                                |

### 8.8 Guest & RSVP

| ID         | Business Rule                                                                                                                                               |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **BR-020** | RSVP count = Σ (attendees_count per guest yang status = Attending). Jika attendees_count berubah, total RSVP count harus di-recalculate.                    |
| **BR-021** | QR token bersifat opaque: menggunakan UUID v4 atau ULID, tidak mengandung PII. Token di-sign dengan HMAC untuk mencegah pemalsuan (validasi di server).     |
| **BR-022** | Guest dapat mengubah RSVP sebelum rsvp_deadline. Setelah rsvp_deadline, perubahan RSVP hanya bisa dilakukan oleh Admin/Bride/Groom melalui manual override. |

### 8.9 WhatsApp

| ID         | Business Rule                                                                                                                                                             |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **BR-023** | Pesan undangan hanya dikirim ke tamu yang memiliki nomor HP valid dan belum opt-out.                                                                                      |
| **BR-024** | Semua pesan outbound WhatsApp harus menggunakan template yang sudah disetujui oleh WhatsApp (approved template). Template perubahan harus direview sebelum digunakan.     |
| **BR-025** | Inbound RSVP parsing: "1", "ya", "hadir", "iya" → Attending. "2", "tidak", "tidak hadir", "ga bisa" → Not Attending. Pesan lain → prompt ulang. Parsing case-insensitive. |
| **BR-026** | Setiap pesan WhatsApp inbound memiliki message_id unik dari provider. Sistem menyimpan message_id dan mengabaikan duplikat dalam window 24 jam.                           |
| **BR-027** | Reminder RSVP hanya dikirim ke tamu dengan status Pending. Reminder maksimum dikirim 2 kali per tamu (untuk mencegah spam).                                               |

### 8.10 Check-in

| ID         | Business Rule                                                                                                                                                                                                    |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **BR-028** | Setiap QR token memiliki valid_from = wedding_date - 1 day, valid_until = wedding_date + 1 day (konfigurasikan per wedding).                                                                                     |
| **BR-029** | Satu QR token hanya boleh menghasilkan satu CheckIn record. Scan kedua menghasilkan response 409 dengan data check-in pertama.                                                                                   |
| **BR-030** | Override check-in duplicate memerlukan konfirmasi eksplisit dan alasan. Override dicatat di AuditLog.                                                                                                            |
| **BR-031** | Guest tanpa RSVP = Attending dapat tetap di-check-in dengan konfirmasi Admin (walk-in guest).                                                                                                                    |
| **BR-032** | Check-in manual (tanpa QR) harus mencatat is_manual_checkin = true dan nama Admin yang melakukan.                                                                                                                |
| **BR-033** | Offline check-in di-sync dalam 30 detik setelah koneksi kembali. Jika konflik (sudah di-check-in di server), local offline entry ditandai sebagai "Conflict — Already Checked In" dan tidak menimpa data server. |

### 8.11 Notification

| ID         | Business Rule                                                                                                                    |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------- |
| **BR-034** | Notifikasi in-app tidak dihapus otomatis. User harus secara eksplisit menandai "Read" atau "Dismiss."                            |
| **BR-035** | Payment reminder dikirim pada: H-7, H-3, dan H-1 sebelum due_date. Jika pembayaran sudah lunas, reminder dibatalkan.             |
| **BR-036** | Savings below target alert dikirim pada akhir setiap bulan jika actual_saving bulan tersebut < 80% dari required_monthly_saving. |

---

## 9. Data Model & Core Entities

### 9.1 Diagram Relasi (ER Summary)

```
User ──< WeddingMember >── Wedding
Wedding ──< BudgetCategory ──< BudgetItem ──< Payment
Wedding ──< SavingsGoal ──< SavingsTransaction
Wedding ──< Vendor ──< VendorPackage
Vendor ──< VendorEvaluation
Wedding ──< Task ──< TaskDependency
Wedding ──< GuestGroup ──< Guest ──< Invitation ──< RSVP
Invitation ──< QRToken ──< CheckIn
Wedding ──< Notification
User/Invitation ──< MessageLog
Wedding ──< AuditLog
```

---

### 9.2 Entity Detail

#### `users`

| Field              | Tipe         | Constraint       | Deskripsi   |
| ------------------ | ------------ | ---------------- | ----------- |
| id                 | ULID         | PK               |             |
| email              | VARCHAR(255) | UNIQUE, NOT NULL |             |
| password_hash      | VARCHAR(255) | NOT NULL         | bcrypt hash |
| name               | VARCHAR(100) | NOT NULL         |             |
| phone              | VARCHAR(20)  | NULLABLE         |             |
| is_verified        | BOOLEAN      | DEFAULT false    |             |
| failed_login_count | TINYINT      | DEFAULT 0        |             |
| locked_until       | TIMESTAMP    | NULLABLE         |             |
| created_at         | TIMESTAMP    | NOT NULL         |             |
| updated_at         | TIMESTAMP    | NOT NULL         |             |

**Index:** email (UNIQUE)  
**Constraints:** email format validation di aplikasi layer.

---

#### `weddings`

| Field                  | Tipe         | Constraint             | Deskripsi           |
| ---------------------- | ------------ | ---------------------- | ------------------- |
| id                     | ULID         | PK                     |                     |
| bride_name             | VARCHAR(100) | NULLABLE               |                     |
| groom_name             | VARCHAR(100) | NULLABLE               |                     |
| wedding_date           | DATE         | NOT NULL               |                     |
| venue_city             | VARCHAR(100) | NULLABLE               |                     |
| timezone               | VARCHAR(50)  | DEFAULT 'Asia/Jakarta' |                     |
| total_planned_budget   | BIGINT       | NOT NULL, ≥ 0          | Dalam satuan rupiah |
| contingency_percentage | TINYINT      | DEFAULT 5, 0-50        |                     |
| rsvp_deadline          | DATE         | NULLABLE               |                     |
| status                 | ENUM         | DEFAULT 'active'       | active, archived    |
| closed_at              | TIMESTAMP    | NULLABLE               |                     |
| created_at             | TIMESTAMP    | NOT NULL               |                     |
| updated_at             | TIMESTAMP    | NOT NULL               |                     |

**Relasi:** Has many WeddingMembers, BudgetCategories, Vendors, Tasks, GuestGroups, Notifications.

---

#### `wedding_members`

| Field      | Tipe      | Constraint           | Deskripsi           |
| ---------- | --------- | -------------------- | ------------------- |
| id         | ULID      | PK                   |                     |
| wedding_id | ULID      | FK → weddings        |                     |
| user_id    | ULID      | FK → users           |                     |
| role       | ENUM      | NOT NULL             | bride, groom, admin |
| invited_by | ULID      | FK → users, NULLABLE |                     |
| joined_at  | TIMESTAMP | NOT NULL             |                     |

**Index:** (wedding_id, user_id) UNIQUE  
**Constraints:** Satu user hanya bisa memiliki satu role per wedding.

---

#### `budget_categories`

| Field          | Tipe         | Constraint    | Deskripsi |
| -------------- | ------------ | ------------- | --------- |
| id             | ULID         | PK            |           |
| wedding_id     | ULID         | FK → weddings |           |
| name           | VARCHAR(100) | NOT NULL      |           |
| planned_amount | BIGINT       | NOT NULL, ≥ 0 |           |
| sort_order     | SMALLINT     | DEFAULT 0     |           |
| created_at     | TIMESTAMP    | NOT NULL      |           |
| updated_at     | TIMESTAMP    | NOT NULL      |           |

**Index:** wedding_id

---

#### `budget_items`

| Field            | Tipe         | Constraint             | Deskripsi                      |
| ---------------- | ------------ | ---------------------- | ------------------------------ |
| id               | ULID         | PK                     |                                |
| category_id      | ULID         | FK → budget_categories |                                |
| wedding_id       | ULID         | FK → weddings          | Denormalized untuk query       |
| name             | VARCHAR(200) | NOT NULL               |                                |
| planned_cost     | BIGINT       | NOT NULL, ≥ 0          |                                |
| negotiated_cost  | BIGINT       | NULLABLE, ≥ 0          | Committed amount               |
| paid_amount      | BIGINT       | DEFAULT 0, ≥ 0         | Σ from Payments                |
| payment_due_date | DATE         | NULLABLE               |                                |
| payment_status   | ENUM         | DEFAULT 'unpaid'       | unpaid, partial, paid, overdue |
| vendor_id        | ULID         | FK → vendors, NULLABLE |                                |
| payer            | VARCHAR(100) | NULLABLE               |                                |
| notes            | TEXT         | NULLABLE               |                                |
| is_over_budget   | BOOLEAN      | DEFAULT false          | Auto-calculated                |
| created_at       | TIMESTAMP    | NOT NULL               |                                |
| updated_at       | TIMESTAMP    | NOT NULL               |                                |

**Index:** category_id, wedding_id, vendor_id

---

#### `payments`

| Field          | Tipe         | Constraint        | Deskripsi                  |
| -------------- | ------------ | ----------------- | -------------------------- |
| id             | ULID         | PK                |                            |
| budget_item_id | ULID         | FK → budget_items |                            |
| wedding_id     | ULID         | FK → weddings     | Denormalized               |
| amount         | BIGINT       | NOT NULL, > 0     |                            |
| payment_type   | ENUM         | NOT NULL          | deposit, installment, full |
| payment_date   | DATE         | NOT NULL          |                            |
| payer          | VARCHAR(100) | NULLABLE          |                            |
| payment_method | VARCHAR(50)  | NULLABLE          | transfer, cash, dll        |
| notes          | TEXT         | NULLABLE          |                            |
| recorded_by    | ULID         | FK → users        |                            |
| created_at     | TIMESTAMP    | NOT NULL          |                            |

**Index:** budget_item_id, wedding_id

---

#### `savings_goals`

| Field           | Tipe      | Constraint            | Deskripsi                           |
| --------------- | --------- | --------------------- | ----------------------------------- |
| id              | ULID      | PK                    |                                     |
| wedding_id      | ULID      | FK → weddings, UNIQUE | Satu wedding, satu goal             |
| savings_target  | BIGINT    | NOT NULL, > 0         |                                     |
| current_savings | BIGINT    | DEFAULT 0, ≥ 0        | Running total                       |
| start_date      | DATE      | NOT NULL              |                                     |
| monthly_target  | BIGINT    | NOT NULL              | Calculated: required_monthly_saving |
| created_at      | TIMESTAMP | NOT NULL              |                                     |
| updated_at      | TIMESTAMP | NOT NULL              |                                     |

---

#### `savings_transactions`

| Field             | Tipe      | Constraint         | Deskripsi                  |
| ----------------- | --------- | ------------------ | -------------------------- |
| id                | ULID      | PK                 |                            |
| savings_goal_id   | ULID      | FK → savings_goals |                            |
| wedding_id        | ULID      | FK → weddings      |                            |
| transaction_month | DATE      | NOT NULL           | Stored as YYYY-MM-01       |
| target_amount     | BIGINT    | NOT NULL           | Target bulan tersebut      |
| actual_amount     | BIGINT    | NOT NULL, ≥ 0      | Aktual bulan tersebut      |
| deviation         | BIGINT    | GENERATED          | actual - target (computed) |
| notes             | TEXT      | NULLABLE           |                            |
| recorded_by       | ULID      | FK → users         |                            |
| created_at        | TIMESTAMP | NOT NULL           |                            |

**Index:** (savings_goal_id, transaction_month) UNIQUE

---

#### `vendors`

| Field             | Tipe         | Constraint         | Deskripsi                                                                                                                              |
| ----------------- | ------------ | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| id                | ULID         | PK                 |                                                                                                                                        |
| wedding_id        | ULID         | FK → weddings      |                                                                                                                                        |
| name              | VARCHAR(200) | NOT NULL           |                                                                                                                                        |
| category          | ENUM         | NOT NULL           | venue, catering, decoration, wo, photography, videography, mua, attire, invitation, entertainment, mc, souvenir, transportation, other |
| location          | VARCHAR(200) | NULLABLE           |                                                                                                                                        |
| service_area      | VARCHAR(200) | NULLABLE           |                                                                                                                                        |
| price_min         | BIGINT       | NULLABLE           |                                                                                                                                        |
| price_max         | BIGINT       | NULLABLE           |                                                                                                                                        |
| capacity_min      | INT          | NULLABLE           |                                                                                                                                        |
| capacity_max      | INT          | NULLABLE           |                                                                                                                                        |
| service_type      | VARCHAR(100) | NULLABLE           | indoor, outdoor, both                                                                                                                  |
| event_style       | VARCHAR(100) | NULLABLE           | modern, tradisional, garden, dll                                                                                                       |
| contact_name      | VARCHAR(100) | NULLABLE           |                                                                                                                                        |
| contact_phone     | VARCHAR(20)  | NULLABLE           |                                                                                                                                        |
| contact_ig        | VARCHAR(100) | NULLABLE           |                                                                                                                                        |
| portfolio_url     | VARCHAR(500) | NULLABLE           |                                                                                                                                        |
| status            | ENUM         | DEFAULT 'prospect' | prospect, contacted, negotiating, booked, rejected                                                                                     |
| availability_note | TEXT         | NULLABLE           |                                                                                                                                        |
| notes             | TEXT         | NULLABLE           |                                                                                                                                        |
| created_at        | TIMESTAMP    | NOT NULL           |                                                                                                                                        |
| updated_at        | TIMESTAMP    | NOT NULL           |                                                                                                                                        |

**Index:** wedding_id, category, status

---

#### `vendor_packages`

| Field       | Tipe         | Constraint    | Deskripsi                  |
| ----------- | ------------ | ------------- | -------------------------- |
| id          | ULID         | PK            |                            |
| vendor_id   | ULID         | FK → vendors  |                            |
| name        | VARCHAR(200) | NOT NULL      |                            |
| price       | BIGINT       | NULLABLE      |                            |
| capacity    | INT          | NULLABLE      |                            |
| inclusions  | TEXT         | NULLABLE      | JSON array atau plain text |
| exclusions  | TEXT         | NULLABLE      |                            |
| is_selected | BOOLEAN      | DEFAULT false | Paket yang dipilih         |
| created_at  | TIMESTAMP    | NOT NULL      |                            |

---

#### `vendor_evaluations`

| Field        | Tipe      | Constraint    | Deskripsi |
| ------------ | --------- | ------------- | --------- |
| id           | ULID      | PK            |           |
| vendor_id    | ULID      | FK → vendors  |           |
| evaluated_by | ULID      | FK → users    |           |
| rating       | TINYINT   | NOT NULL, 1-5 |           |
| pros         | TEXT      | NULLABLE      |           |
| cons         | TEXT      | NULLABLE      |           |
| notes        | TEXT      | NULLABLE      |           |
| created_at   | TIMESTAMP | NOT NULL      |           |

**Constraint:** (vendor_id, evaluated_by) UNIQUE — satu user satu evaluasi per vendor.

---

#### `wo_comparisons`

| Field                          | Tipe         | Constraint             | Deskripsi              |
| ------------------------------ | ------------ | ---------------------- | ---------------------- |
| id                             | ULID         | PK                     |                        |
| wedding_id                     | ULID         | FK → weddings          |                        |
| wo_vendor_id                   | ULID         | FK → vendors, NULLABLE |                        |
| package_price                  | BIGINT       | NOT NULL               |                        |
| included_services              | JSON         | NOT NULL               | Array of service names |
| excluded_services              | JSON         | NULLABLE               |                        |
| estimated_coord_hours_per_week | DECIMAL(5,2) | NULLABLE               |                        |
| user_effort_description        | TEXT         | NULLABLE               |                        |
| created_at                     | TIMESTAMP    | NOT NULL               |                        |
| updated_at                     | TIMESTAMP    | NOT NULL               |                        |

---

#### `tasks`

| Field                  | Tipe         | Constraint             | Deskripsi                        |
| ---------------------- | ------------ | ---------------------- | -------------------------------- |
| id                     | ULID         | PK                     |                                  |
| wedding_id             | ULID         | FK → weddings          |                                  |
| title                  | VARCHAR(200) | NOT NULL               |                                  |
| description            | TEXT         | NULLABLE               |                                  |
| category               | VARCHAR(100) | NULLABLE               |                                  |
| due_date               | DATE         | NULLABLE               |                                  |
| relative_deadline_days | INT          | NULLABLE               | Wedding_date - due_date in days  |
| milestone_label        | VARCHAR(50)  | NULLABLE               | H-12, H-9, H-6, dst.             |
| priority               | ENUM         | DEFAULT 'medium'       | high, medium, low                |
| status                 | ENUM         | DEFAULT 'todo'         | todo, in_progress, blocked, done |
| is_overdue             | BOOLEAN      | DEFAULT false          | Set by background job            |
| assignee_id            | ULID         | FK → users, NULLABLE   |                                  |
| vendor_id              | ULID         | FK → vendors, NULLABLE |                                  |
| notes                  | TEXT         | NULLABLE               |                                  |
| completed_at           | TIMESTAMP    | NULLABLE               |                                  |
| created_by             | ULID         | FK → users             |                                  |
| created_at             | TIMESTAMP    | NOT NULL               |                                  |
| updated_at             | TIMESTAMP    | NOT NULL               |                                  |

**Index:** wedding_id, status, due_date, is_overdue

---

#### `task_dependencies`

| Field              | Tipe | Constraint | Deskripsi                      |
| ------------------ | ---- | ---------- | ------------------------------ |
| id                 | ULID | PK         |                                |
| task_id            | ULID | FK → tasks | Task yang dependen             |
| depends_on_task_id | ULID | FK → tasks | Task yang harus selesai duluan |

**Constraint:** (task_id, depends_on_task_id) UNIQUE. Tidak boleh circular dependency.

---

#### `guest_groups`

| Field                 | Tipe         | Constraint    | Deskripsi                                                                |
| --------------------- | ------------ | ------------- | ------------------------------------------------------------------------ |
| id                    | ULID         | PK            |                                                                          |
| wedding_id            | ULID         | FK → weddings |                                                                          |
| group_name            | VARCHAR(200) | NOT NULL      | Misal: "Keluarga Bapak Hadi"                                             |
| contact_phone         | VARCHAR(20)  | NULLABLE      | Nomor kontak utama grup                                                  |
| relationship_category | ENUM         | NOT NULL      | family_bride, family_groom, friend_bride, friend_groom, colleague, other |
| notes                 | TEXT         | NULLABLE      |                                                                          |
| created_at            | TIMESTAMP    | NOT NULL      |                                                                          |

**Index:** wedding_id

---

#### `guests`

| Field              | Tipe         | Constraint                  | Deskripsi               |
| ------------------ | ------------ | --------------------------- | ----------------------- |
| id                 | ULID         | PK                          |                         |
| group_id           | ULID         | FK → guest_groups, NULLABLE |                         |
| wedding_id         | ULID         | FK → weddings               |                         |
| name               | VARCHAR(200) | NOT NULL                    |                         |
| phone              | VARCHAR(20)  | NULLABLE                    |                         |
| is_primary_contact | BOOLEAN      | DEFAULT false               | Kontak utama dalam grup |
| allows_plus_one    | BOOLEAN      | DEFAULT false               |                         |
| plus_one_name      | VARCHAR(200) | NULLABLE                    |                         |
| notes              | TEXT         | NULLABLE                    |                         |
| created_at         | TIMESTAMP    | NOT NULL                    |                         |
| updated_at         | TIMESTAMP    | NOT NULL                    |                         |

**Index:** wedding_id, group_id, phone

---

#### `invitations`

| Field            | Tipe        | Constraint         | Deskripsi                                      |
| ---------------- | ----------- | ------------------ | ---------------------------------------------- |
| id               | ULID        | PK                 |                                                |
| wedding_id       | ULID        | FK → weddings      |                                                |
| guest_group_id   | ULID        | FK → guest_groups  |                                                |
| invitation_code  | VARCHAR(20) | UNIQUE             | Human-readable code                            |
| delivery_channel | ENUM        | DEFAULT 'whatsapp' | whatsapp, manual                               |
| delivery_status  | ENUM        | DEFAULT 'pending'  | pending, queued, sent, delivered, read, failed |
| sent_at          | TIMESTAMP   | NULLABLE           |                                                |
| delivered_at     | TIMESTAMP   | NULLABLE           |                                                |
| created_at       | TIMESTAMP   | NOT NULL           |                                                |
| updated_at       | TIMESTAMP   | NOT NULL           |                                                |

**Index:** wedding_id, guest_group_id, invitation_code (UNIQUE)

---

#### `rsvps`

| Field                  | Tipe      | Constraint               | Deskripsi                                            |
| ---------------------- | --------- | ------------------------ | ---------------------------------------------------- |
| id                     | ULID      | PK                       |                                                      |
| invitation_id          | ULID      | FK → invitations, UNIQUE | Satu invitation satu RSVP record                     |
| wedding_id             | ULID      | FK → weddings            |                                                      |
| guest_group_id         | ULID      | FK → guest_groups        |                                                      |
| status                 | ENUM      | DEFAULT 'pending'        | pending, attending, not_attending, maybe, checked_in |
| attendees_count        | TINYINT   | DEFAULT 1, ≥ 0           |                                                      |
| responded_at           | TIMESTAMP | NULLABLE                 |                                                      |
| response_channel       | ENUM      | NULLABLE                 | whatsapp, manual, web                                |
| is_manually_overridden | BOOLEAN   | DEFAULT false            |                                                      |
| overridden_by          | ULID      | FK → users, NULLABLE     |                                                      |
| override_reason        | TEXT      | NULLABLE                 |                                                      |
| updated_at             | TIMESTAMP | NOT NULL                 |                                                      |

**Index:** wedding_id, status

---

#### `qr_tokens`

| Field         | Tipe         | Constraint               | Deskripsi           |
| ------------- | ------------ | ------------------------ | ------------------- |
| id            | ULID         | PK                       |                     |
| invitation_id | ULID         | FK → invitations, UNIQUE |                     |
| token         | VARCHAR(100) | UNIQUE, NOT NULL         | Opaque signed token |
| valid_from    | DATE         | NOT NULL                 |                     |
| valid_until   | DATE         | NOT NULL                 |                     |
| is_active     | BOOLEAN      | DEFAULT true             |                     |
| created_at    | TIMESTAMP    | NOT NULL                 |                     |

**Index:** token (UNIQUE)

---

#### `check_ins`

| Field                | Tipe         | Constraint               | Deskripsi        |
| -------------------- | ------------ | ------------------------ | ---------------- |
| id                   | ULID         | PK                       |                  |
| qr_token_id          | ULID         | FK → qr_tokens, NULLABLE | Null jika manual |
| invitation_id        | ULID         | FK → invitations         |                  |
| wedding_id           | ULID         | FK → weddings            |                  |
| checked_in_at        | TIMESTAMP    | NOT NULL                 |                  |
| checked_in_by        | ULID         | FK → users               |                  |
| attendees_checked_in | TINYINT      | DEFAULT 1                |                  |
| is_manual_checkin    | BOOLEAN      | DEFAULT false            |                  |
| is_override          | BOOLEAN      | DEFAULT false            |                  |
| override_reason      | TEXT         | NULLABLE                 |                  |
| device_info          | VARCHAR(200) | NULLABLE                 |                  |
| is_offline_synced    | BOOLEAN      | DEFAULT false            |                  |
| created_at           | TIMESTAMP    | NOT NULL                 |                  |

**Index:** invitation_id, wedding_id, checked_in_at  
**Constraint:** (invitation_id) UNIQUE kecuali is_override = true → izinkan multiple (tapi hanya satu non-override yang valid).

---

#### `notifications`

| Field               | Tipe         | Constraint           | Deskripsi                                                  |
| ------------------- | ------------ | -------------------- | ---------------------------------------------------------- |
| id                  | ULID         | PK                   |                                                            |
| wedding_id          | ULID         | FK → weddings        |                                                            |
| user_id             | ULID         | FK → users, NULLABLE | Null = semua member                                        |
| type                | VARCHAR(100) | NOT NULL             | task_overdue, payment_due, savings_low, rsvp_deadline, dll |
| title               | VARCHAR(200) | NOT NULL             |                                                            |
| body                | TEXT         | NOT NULL             |                                                            |
| channel             | ENUM         | NOT NULL             | in_app, whatsapp                                           |
| is_read             | BOOLEAN      | DEFAULT false        |                                                            |
| read_at             | TIMESTAMP    | NULLABLE             |                                                            |
| related_entity_type | VARCHAR(50)  | NULLABLE             | task, payment, guest, dll                                  |
| related_entity_id   | ULID         | NULLABLE             |                                                            |
| created_at          | TIMESTAMP    | NOT NULL             |                                                            |

**Index:** (wedding_id, user_id, is_read), created_at

---

#### `message_logs`

| Field               | Tipe         | Constraint                 | Deskripsi                                                                               |
| ------------------- | ------------ | -------------------------- | --------------------------------------------------------------------------------------- |
| id                  | ULID         | PK                         |                                                                                         |
| wedding_id          | ULID         | FK → weddings              |                                                                                         |
| invitation_id       | ULID         | FK → invitations, NULLABLE |                                                                                         |
| recipient_phone     | VARCHAR(20)  | NOT NULL                   |                                                                                         |
| direction           | ENUM         | NOT NULL                   | outbound, inbound                                                                       |
| message_type        | ENUM         | NOT NULL                   | invitation, rsvp_reminder, payment_reminder, rsvp_response, task_reminder, confirmation |
| provider_message_id | VARCHAR(200) | UNIQUE, NULLABLE           | ID dari WhatsApp provider                                                               |
| status              | ENUM         | DEFAULT 'queued'           | queued, sent, delivered, read, failed                                                   |
| status_updated_at   | TIMESTAMP    | NULLABLE                   |                                                                                         |
| raw_payload         | JSON         | NULLABLE                   | Webhook payload mentah                                                                  |
| error_message       | TEXT         | NULLABLE                   |                                                                                         |
| retry_count         | TINYINT      | DEFAULT 0                  |                                                                                         |
| created_at          | TIMESTAMP    | NOT NULL                   |                                                                                         |

**Index:** (wedding_id, invitation_id), provider_message_id (UNIQUE), recipient_phone

---

#### `audit_logs`

| Field       | Tipe         | Constraint              | Deskripsi                                   |
| ----------- | ------------ | ----------------------- | ------------------------------------------- |
| id          | ULID         | PK                      |                                             |
| wedding_id  | ULID         | FK → weddings, NULLABLE |                                             |
| user_id     | ULID         | FK → users, NULLABLE    |                                             |
| action      | VARCHAR(100) | NOT NULL                | misal: budget_item.update, checkin.override |
| entity_type | VARCHAR(50)  | NOT NULL                |                                             |
| entity_id   | ULID         | NOT NULL                |                                             |
| old_values  | JSON         | NULLABLE                | Snapshot sebelum perubahan                  |
| new_values  | JSON         | NULLABLE                | Snapshot sesudah perubahan                  |
| ip_address  | VARCHAR(45)  | NULLABLE                |                                             |
| user_agent  | VARCHAR(500) | NULLABLE                |                                             |
| created_at  | TIMESTAMP    | NOT NULL                |                                             |

**Index:** (wedding_id, entity_type, entity_id), user_id, created_at

---

### 9.3 Formula Savings Calculation

```
months_remaining = CEIL((wedding_date - today) / 30)

required_monthly_saving = (savings_target - current_savings) / months_remaining

average_monthly_saving = Σ(actual_amount) / COUNT(savings_transactions)
  [gunakan semua bulan yang sudah dicatat]

projected_final_savings = current_savings + (average_monthly_saving × months_remaining)

projected_shortfall = savings_target - projected_final_savings
  [jika negatif → tampilkan sebagai projected_surplus = |shortfall|]

savings_deviation_this_month = actual_amount_this_month - target_amount_this_month
  [negatif = di bawah target, positif = di atas target]
```

### 9.4 Formula Vendor Matching Score

```
Mandatory Checks (jika gagal → exclude):
  1. vendor.price_min ≤ criteria.budget_max  (OR price_min IS NULL)
  2. vendor.capacity_max ≥ criteria.guest_count  (untuk Venue/Catering)

Score = Σ (criterion_score × weight)  / Σ weights  × 100

Kriteria & Bobot:
  | Kriteria         | Bobot | Cara Scoring                                      |
  |------------------|-------|---------------------------------------------------|
  | Location Match   | 25    | Exact match = 25, Same province = 15, Other = 0  |
  | Price Fit        | 20    | price_min ≤ 80% budget = 20, ≤ 100% = 10, else 0 |
  | Event Type Match | 20    | Exact match = 20, Partial = 10, None = 0          |
  | Style Match      | 15    | Exact match = 15, None = 0                        |
  | User Rating      | 15    | (rating / 5) × 15                                |
  | Status Boost     | 5     | Booked=0, Negotiating=5, Contacted=3, Prospect=1  |

Minimum Score = 50 / 100

Tie-breaking: rating tertinggi → jika masih sama → nama alfabetis
```

---

## 10. API Requirements

### 10.1 Daftar Endpoint

#### Authentication

```
POST   /api/auth/register
POST   /api/auth/login
POST   /api/auth/logout
POST   /api/auth/refresh
GET    /api/auth/me
POST   /api/auth/invite          → Generate admin invite link
POST   /api/auth/accept-invite   → Terima invite
```

#### Wedding

```
POST   /api/weddings
GET    /api/weddings/:id
PATCH  /api/weddings/:id
GET    /api/weddings/:id/dashboard
GET    /api/weddings/:id/members
DELETE /api/weddings/:id/members/:userId
POST   /api/weddings/:id/archive
```

#### Budget

```
GET    /api/weddings/:id/budget/summary
GET    /api/weddings/:id/budget/categories
POST   /api/weddings/:id/budget/categories
PATCH  /api/weddings/:id/budget/categories/:catId
DELETE /api/weddings/:id/budget/categories/:catId
GET    /api/weddings/:id/budget/items
POST   /api/weddings/:id/budget/items
PATCH  /api/weddings/:id/budget/items/:itemId
DELETE /api/weddings/:id/budget/items/:itemId
GET    /api/weddings/:id/budget/items/:itemId/payments
POST   /api/weddings/:id/budget/items/:itemId/payments
DELETE /api/weddings/:id/budget/items/:itemId/payments/:payId
```

#### Savings

```
GET    /api/weddings/:id/savings
POST   /api/weddings/:id/savings
PATCH  /api/weddings/:id/savings
GET    /api/weddings/:id/savings/transactions
POST   /api/weddings/:id/savings/transactions
PATCH  /api/weddings/:id/savings/transactions/:txId
DELETE /api/weddings/:id/savings/transactions/:txId
```

#### Vendors

```
GET    /api/weddings/:id/vendors
POST   /api/weddings/:id/vendors
GET    /api/weddings/:id/vendors/:vendorId
PATCH  /api/weddings/:id/vendors/:vendorId
DELETE /api/weddings/:id/vendors/:vendorId
POST   /api/weddings/:id/vendors/:vendorId/packages
PATCH  /api/weddings/:id/vendors/:vendorId/packages/:pkgId
DELETE /api/weddings/:id/vendors/:vendorId/packages/:pkgId
POST   /api/weddings/:id/vendors/:vendorId/evaluations
PATCH  /api/weddings/:id/vendors/:vendorId/evaluations/:evalId
GET    /api/weddings/:id/vendors/match
```

#### WO vs DIY

```
GET    /api/weddings/:id/wo-comparison
POST   /api/weddings/:id/wo-comparison
PATCH  /api/weddings/:id/wo-comparison/:compId
```

#### Tasks

```
GET    /api/weddings/:id/tasks
POST   /api/weddings/:id/tasks
GET    /api/weddings/:id/tasks/:taskId
PATCH  /api/weddings/:id/tasks/:taskId
DELETE /api/weddings/:id/tasks/:taskId
PATCH  /api/weddings/:id/tasks/:taskId/status
POST   /api/weddings/:id/tasks/:taskId/dependencies
DELETE /api/weddings/:id/tasks/:taskId/dependencies/:depId
```

#### Guests

```
GET    /api/weddings/:id/guests
GET    /api/weddings/:id/guests/summary
POST   /api/weddings/:id/guest-groups
GET    /api/weddings/:id/guest-groups/:groupId
PATCH  /api/weddings/:id/guest-groups/:groupId
DELETE /api/weddings/:id/guest-groups/:groupId
POST   /api/weddings/:id/guest-groups/:groupId/guests
PATCH  /api/weddings/:id/guests/:guestId
DELETE /api/weddings/:id/guests/:guestId
```

#### Invitations & RSVP

```
GET    /api/weddings/:id/invitations
POST   /api/weddings/:id/invitations/generate       → Generate QR + code
POST   /api/weddings/:id/invitations/send           → Queue WA send (bulk)
POST   /api/weddings/:id/invitations/send-reminder  → Queue reminder WA
GET    /api/invitations/:code                        → Public: RSVP landing page (no auth)
PATCH  /api/weddings/:id/rsvp/:invitationId         → Manual RSVP override
```

#### Check-in

```
POST   /api/check-in                    → QR scan check-in (by token)
POST   /api/check-in/manual             → Manual search + check-in
POST   /api/check-in/override           → Override duplicate
POST   /api/check-in/sync-offline       → Batch sync dari offline queue
GET    /api/weddings/:id/check-in/stats → Real-time attendance count
```

#### Notifications

```
GET    /api/weddings/:id/notifications
PATCH  /api/notifications/:notifId/read
DELETE /api/notifications/:notifId
```

#### Audit Log

```
GET    /api/weddings/:id/audit-logs
```

#### WhatsApp Webhook (WhatsApp Microservice — Internal)

```
POST   /webhook/whatsapp        → Inbound dari provider
GET    /webhook/whatsapp/health → Health check
```

---

### 10.2 Endpoint Detail — Contoh Penting

#### `POST /api/auth/login`

- **Method:** POST
- **URL:** `/api/auth/login`
- **Purpose:** Autentikasi user dan mengembalikan session token.
- **Request Body:**
  ```json
  {
    "email": "bride@example.com",
    "password": "Secret123"
  }
  ```
- **Response 200:**
  ```json
  {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "user": {
      "id": "01J...",
      "name": "Rina Kusuma",
      "email": "bride@example.com"
    },
    "wedding_id": "01J..."
  }
  ```
- **Validation:** Email format valid; password tidak boleh kosong.
- **Authorization:** Public endpoint.
- **Error Responses:**
  - `401` — Invalid credentials
  - `429` — Too many attempts (rate limited)
  - `423` — Account locked

---

#### `POST /api/weddings/:id/budget/items/:itemId/payments`

- **Method:** POST
- **URL:** `/api/weddings/:id/budget/items/:itemId/payments`
- **Purpose:** Mencatat pembayaran untuk budget item.
- **Request Body:**
  ```json
  {
    "amount": 5000000,
    "payment_type": "deposit",
    "payment_date": "2026-10-01",
    "payer": "Rina",
    "payment_method": "transfer",
    "notes": "DP 50% via BCA"
  }
  ```
- **Response 201:**
  ```json
  {
    "id": "01J...",
    "budget_item_id": "01J...",
    "amount": 5000000,
    "payment_type": "deposit",
    "payment_date": "2026-10-01",
    "budget_item": {
      "paid_amount": 5000000,
      "remaining_payment": 10000000,
      "payment_status": "partial"
    }
  }
  ```
- **Validation:** amount > 0; payment_date valid; payment_type salah satu dari enum.
- **Authorization:** Bride, Groom, Admin.
- **Business Rule:** BR-009 — jika paid_amount + amount > negotiated_cost, return `409` dengan body:
  ```json
  {
    "code": "PAYMENT_EXCEEDS_NEGOTIATED",
    "message": "Pembayaran melebihi harga deal. Gunakan ?override=true untuk konfirmasi.",
    "negotiated_cost": 15000000,
    "current_paid": 10000000,
    "attempted_payment": 5000000
  }
  ```
- **Error Responses:**
  - `400` — Validation error
  - `403` — Unauthorized
  - `404` — Budget item tidak ditemukan
  - `409` — Exceeds negotiated cost (without override)

---

#### `POST /api/check-in`

- **Method:** POST
- **URL:** `/api/check-in`
- **Purpose:** Melakukan check-in berdasarkan QR token.
- **Request Body:**
  ```json
  {
    "token": "a1b2c3d4e5f6...",
    "wedding_id": "01J...",
    "device_info": "Android - Scanner App v1.2"
  }
  ```
- **Response 200:**
  ```json
  {
    "status": "checked_in",
    "guest_group": {
      "name": "Keluarga Bapak Hadi",
      "attendees_count": 3
    },
    "checked_in_at": "2026-10-15T09:32:00+07:00",
    "message": "Check-in berhasil! Selamat datang, Keluarga Bapak Hadi 🎉"
  }
  ```
- **Error Responses:**
  - `404` — Token tidak ditemukan
  - `409` — Sudah check-in (dengan data check-in pertama di body)
  - `410` — Token expired
  - `403` — Token tidak aktif / wedding archived

---

#### `POST /webhook/whatsapp`

- **Method:** POST
- **URL:** `/webhook/whatsapp`
- **Purpose:** Menerima inbound message dan status update dari WhatsApp provider.
- **Headers:** `X-Hub-Signature-256` atau provider-specific HMAC signature.
- **Request Body:** Sesuai format provider (contoh format Wati/Twilio — diverifikasi saat integrasi).
- **Response 200:** `{ "status": "received" }` — Selalu return 200 cepat untuk acknowledge.
- **Processing:** Async melalui queue — jangan block webhook response.
- **Authorization:** Verifikasi HMAC signature dari provider. Tolak jika signature tidak valid (401).
- **Deduplication:** Cek `provider_message_id` di `message_logs` sebelum memproses.

---

### 10.3 Standar Response

```json
// Success
{
  "data": { ... },
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 150
  }
}

// Error
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Pesan error yang jelas",
    "details": [
      { "field": "amount", "message": "Amount harus lebih dari 0" }
    ]
  }
}
```

---

## 11. Non-Functional Requirements

### 11.1 Performance

| Metric                        | Target               | Keterangan                |
| ----------------------------- | -------------------- | ------------------------- |
| API Response Time (p95)       | ≤ 500ms              | Untuk endpoint read biasa |
| API Response Time (p99)       | ≤ 1000ms             | Termasuk query kompleks   |
| Dashboard Load Time           | ≤ 2 detik            | First meaningful paint    |
| QR Check-in Response          | ≤ 3 detik            | Dari scan ke konfirmasi   |
| Guest Search                  | ≤ 500ms              | Dengan LIKE query + index |
| Bulk WhatsApp Send (100 tamu) | Proses di background | UI tidak blocking         |
| Vendor Matching Scoring       | ≤ 2 detik            | Untuk ≤ 200 vendor        |

### 11.2 Reliability

| Item                         | Target                                          |
| ---------------------------- | ----------------------------------------------- |
| System Uptime                | ≥ 99% (excl. planned maintenance)               |
| Database Recovery Time       | ≤ 4 jam dari backup terbaru                     |
| Webhook Processing Retry     | 3 kali dengan exponential backoff (1m, 5m, 30m) |
| Background Job Failure Alert | Alert jika job gagal 3 kali berturut-turut      |
| Offline Check-in Sync        | ≤ 30 detik setelah koneksi kembali              |

### 11.3 Scalability

Meskipun MVP single-wedding, desain mempertimbangkan:

- Semua tabel menggunakan `wedding_id` sebagai tenant key.
- Query selalu di-filter dengan `wedding_id` untuk memudahkan future horizontal sharding.
- Tidak menggunakan global state yang menghalangi multi-instance deployment.
- Background jobs harus idempotent (bisa dijalankan ulang tanpa efek ganda).

### 11.4 Maintainability

- Code coverage unit test ≥ 70% untuk business logic utama.
- Semua environment variable terdokumentasi dalam `.env.example`.
- Setiap endpoint memiliki input validation yang eksplisit.
- Gunakan database migration (Drizzle) — tidak ada perubahan schema manual.
- Structured logging dengan level: DEBUG, INFO, WARN, ERROR.

---

## 12. Security & Privacy

### 12.1 Authentication

| Kontrol          | Implementasi                                                     |
| ---------------- | ---------------------------------------------------------------- |
| Password hashing | bcrypt dengan cost factor ≥ 12                                   |
| Session token    | JWT HS256, expire 24 jam, refresh token 30 hari                  |
| Account lockout  | Lock 15 menit setelah 5 gagal login                              |
| HTTPS            | Wajib di production — Nginx SSL/TLS via Let's Encrypt            |
| CSRF             | SvelteKit built-in CSRF protection atau custom header validation |

### 12.2 Authorization

- Setiap request ke wedding resource divalidasi: `user.wedding_id === requested.wedding_id`.
- Role checked per endpoint sesuai permission matrix di §3.2.
- Guest hanya bisa akses endpoint public `/api/invitations/:code` dan webhook RSVP.

### 12.3 Data Protection

| Data            | Perlindungan                                                       |
| --------------- | ------------------------------------------------------------------ |
| Password        | Tidak pernah disimpan plaintext, tidak pernah di-log               |
| Nomor HP tamu   | Disimpan terenkripsi di DB (AES-256-GCM) atau minimal tidak di-log |
| QR Token        | Signed HMAC — tidak bisa dipalsukan                                |
| Webhook payload | Diverifikasi HMAC signature sebelum diproses                       |
| PII dalam log   | Nomor HP, nama tamu tidak boleh muncul di log level DEBUG/INFO     |
| Audit Log       | Disimpan minimal 1 tahun, tidak bisa dihapus oleh Admin            |

### 12.4 Rate Limiting

| Endpoint                     | Limit                            |
| ---------------------------- | -------------------------------- |
| `POST /api/auth/login`       | 10 req/menit per IP              |
| `POST /api/invitations/send` | 5 req/jam per wedding            |
| `POST /api/check-in`         | 60 req/menit per wedding         |
| Semua API lain               | 120 req/menit per user           |
| `POST /webhook/whatsapp`     | 1000 req/menit (provider-driven) |

### 12.5 Secret Management

- Semua secret (DB password, JWT secret, WhatsApp API key) disimpan di environment variables.
- Tidak ada hardcoded secret dalam kode.
- `.env` tidak di-commit ke VCS (`.gitignore`).
- Gunakan `.env.example` dengan placeholder untuk dokumentasi.

### 12.6 Audit Logging

Event yang wajib di-audit:

- Login berhasil / gagal
- Perubahan wedding settings
- Pembayaran dicatat / dihapus
- RSVP manual override
- Check-in override
- User diinvite / dihapus dari wedding
- Wedding diarsipkan

### 12.7 WhatsApp Opt-out / Consent

- Sistem harus mencatat apakah tamu sudah menerima undangan WhatsApp sebelumnya.
- Jika tamu membalas "STOP", sistem harus menandai `opt_out = true` dan tidak mengirim pesan selanjutnya.
- Opt-out dicatat dalam `message_logs` dan `guests` table.

---

## 13. Technical Architecture

### 13.1 System Architecture Overview

```
┌─────────────────────────────────────────────┐
│                   VPS (aaPanel)              │
│                                             │
│  ┌──────────────────────────────────────┐   │
│  │        Nginx Reverse Proxy           │   │
│  │   SSL Termination + Rate Limiting    │   │
│  └────────────┬─────────────┬───────────┘   │
│               │             │               │
│  ┌────────────▼──┐  ┌───────▼────────────┐  │
│  │  SvelteKit    │  │  WhatsApp          │  │
│  │  (Main App)   │  │  Microservice      │  │
│  │  SSR + API    │  │  (Elysia.js / Bun) │  │
│  │  Port: 3000   │  │  Port: 3001        │  │
│  └──────┬────────┘  └───────┬────────────┘  │
│         │                   │               │
│  ┌──────▼───────────────────▼────────────┐  │
│  │         MySQL / MariaDB               │  │
│  │         (Primary Database)            │  │
│  └───────────────────────────────────────┘  │
│                                             │
│  ┌───────────────────────────────────────┐  │
│  │         PM2 Process Manager           │  │
│  │   - Main App  - WA Microservice       │  │
│  │   - BG Jobs   - Log rotation          │  │
│  └───────────────────────────────────────┘  │
│                                             │
│  ┌───────────────────────────────────────┐  │
│  │    File Storage (Local FS)            │  │
│  │    /var/www/wedding-app/uploads/      │  │
│  └───────────────────────────────────────┘  │
└─────────────────────────────────────────────┘
```

### 13.2 Monorepo Structure

```
wedding-planner/
├── apps/
│   ├── web/                    # SvelteKit (Frontend + API)
│   │   ├── src/
│   │   │   ├── routes/         # Pages + API endpoints
│   │   │   ├── lib/            # Components, utilities
│   │   │   └── hooks.server.ts # Middleware
│   │   ├── drizzle/            # DB migrations
│   │   └── package.json
│   │
│   └── wa-bot/                 # WhatsApp Microservice (Elysia.js)
│       ├── src/
│       │   ├── routes/
│       │   ├── services/
│       │   └── queue/
│       └── package.json
│
├── packages/
│   ├── shared-types/           # Shared TypeScript types
│   │   ├── src/
│   │   │   ├── entities.ts     # Drizzle schema types
│   │   │   ├── api.ts          # Request/response types
│   │   │   └── enums.ts        # Shared enums
│   │   └── package.json
│   │
│   └── shared-utils/           # Shared utilities
│       ├── src/
│       │   ├── scoring.ts      # Vendor matching engine
│       │   ├── savings.ts      # Savings calculations
│       │   └── validators.ts   # Shared validators (Zod)
│       └── package.json
│
├── scripts/
│   ├── backup.sh               # Database backup script
│   └── restore.sh              # Restore script
│
├── docs/                       # PRD, architecture docs
├── .env.example
├── bun.lockb
└── package.json                # Workspace root
```

### 13.3 Service Boundaries

| Service                   | Responsibility                                   | Port | Komunikasi                                            |
| ------------------------- | ------------------------------------------------ | ---- | ----------------------------------------------------- |
| **SvelteKit Web App**     | UI rendering, semua API bisnis kecuali WA        | 3000 | HTTP dari browser, DB direct                          |
| **WhatsApp Microservice** | Kirim pesan WA, terima webhook, queue management | 3001 | Internal HTTP dari Main App, Webhook dari WA provider |
| **MySQL**                 | Penyimpanan data utama                           | 3306 | Internal VPS only                                     |
| **PM2**                   | Process management, background jobs              | —    | Internal                                              |

### 13.4 Authentication Architecture

```
Browser → POST /api/auth/login → SvelteKit API
                                     ↓
                               Verify credentials
                                     ↓
                               Generate JWT (access: 24h)
                               + Refresh Token (30d, stored in DB)
                                     ↓
                               Set HttpOnly cookie (JWT)
                                     ↓
Browser → GET /api/... → SvelteKit → Extract JWT from cookie
                                         ↓
                                   Verify JWT signature
                                         ↓
                                   Check role permission
                                         ↓
                                   Execute business logic
```

- JWT disimpan sebagai **HttpOnly, Secure, SameSite=Strict cookie** — tidak di `localStorage`.
- Refresh token disimpan di tabel `refresh_tokens` dengan hash.
- Pada setiap request, middleware SvelteKit memvalidasi JWT dan attach `user` dan `weddingId` ke context.

### 13.5 WhatsApp Webhook Architecture

```
WhatsApp Provider
      ↓
POST /webhook/whatsapp (WA Microservice: 3001)
      ↓
1. Verify HMAC signature (reject if invalid)
2. Acknowledge dengan 200 OK segera (< 5 detik — requirement provider)
3. Push payload ke in-memory queue (Bull/BullMQ dengan Redis
   ATAU implementasi sederhana dengan SQLite/DB queue)
      ↓
Queue Worker (async):
4. Parse payload → identifikasi type (inbound message vs status update)
5. Jika status update → POST /internal/webhook/status ke Main App
6. Jika inbound message →
   a. Deduplication check (provider_message_id)
   b. Identify guest by phone number
   c. Parse RSVP intent
   d. POST /internal/webhook/rsvp ke Main App
   e. Kirim balasan konfirmasi ke guest
```

> [!IMPORTANT]
> **External Dependency:** Implementasi queue untuk WA Microservice memerlukan keputusan: gunakan Redis (lebih robust) atau database-backed queue (lebih sederhana untuk single-developer). Rekomendasi MVP: database-backed queue menggunakan tabel `job_queue` di MySQL untuk menghindari dependency tambahan.

### 13.6 Background Jobs (PM2 Cron / Scheduled)

| Job                       | Jadwal                 | Fungsi                                          |
| ------------------------- | ---------------------- | ----------------------------------------------- |
| `task-overdue-checker`    | Daily, 00:05 WIB       | Set is_overdue = true untuk task overdue        |
| `payment-reminder`        | Daily, 08:00 WIB       | Kirim notif untuk payment due H-7, H-3, H-1     |
| `savings-alert`           | Akhir bulan, 20:00 WIB | Kirim alert jika savings bulan ini < 80% target |
| `notification-dispatcher` | Setiap 5 menit         | Dispatch pending in-app notifications           |
| `db-backup`               | Daily, 03:00 WIB       | mysqldump + compress + simpan ke folder backup  |
| `offline-sync-cleanup`    | Daily, 04:00 WIB       | Bersihkan stale offline queue entries           |

### 13.7 Notification Architecture

```
Event terjadi (misal: task overdue terdeteksi)
      ↓
Business Logic → Create Notification record (in-app, channel=in_app)
                               + (jika WhatsApp) → Queue pesan ke WA Microservice
      ↓
Frontend polling setiap 30 detik: GET /api/weddings/:id/notifications?unread=true
      ↓
Tampilkan badge + notification center
```

Untuk MVP, tidak menggunakan WebSocket. Server-Sent Events (SSE) bisa dipertimbangkan di Phase 2.

### 13.8 File & Storage Strategy

- Upload file (portfolio vendor, foto) disimpan di `/var/www/wedding-app/uploads/{wedding_id}/{entity}/{filename}`.
- Nama file di-hash (UUID) untuk mencegah path traversal.
- Ukuran maksimum: 5 MB per file, 50 MB total per wedding (MVP).
- Tidak ada CDN di MVP. File diakses via Nginx static serving.
- File dihapus secara soft (soft-delete path) dan cleanup oleh scheduled job.

### 13.9 Environment Configuration

```bash
# .env.example

# App
NODE_ENV=production
APP_URL=https://wedding.example.com
SECRET_KEY=<random 64 char hex>
JWT_EXPIRY=86400

# Database
DATABASE_URL=mysql://user:pass@localhost:3306/wedding_planner
DATABASE_POOL_MIN=2
DATABASE_POOL_MAX=10

# WhatsApp Microservice
WA_SERVICE_URL=http://localhost:3001
WA_SERVICE_SECRET=<internal secret>
WA_PROVIDER=wati  # wati | twilio | fonnte
WA_API_KEY=<provider API key>
WA_API_URL=<provider base URL>
WA_WEBHOOK_SECRET=<HMAC secret dari provider>
WA_PHONE_NUMBER=<nomor WhatsApp bisnis>

# Notifications
NOTIFICATION_POLL_INTERVAL_SEC=30
PAYMENT_REMINDER_DAYS_BEFORE=7,3,1

# Storage
UPLOAD_DIR=/var/www/wedding-app/uploads
MAX_FILE_SIZE_MB=5

# Backup
BACKUP_DIR=/var/backups/wedding-planner
BACKUP_RETENTION_DAYS=30
```

### 13.10 Logging Strategy

- **Format:** JSON structured logging (semua service).
- **Level:** ERROR (always), WARN, INFO (production), DEBUG (development only).
- **Fields wajib:** `timestamp`, `level`, `service`, `requestId`, `userId` (jika ada), `message`.
- **Log rotation:** PM2 logrotate plugin, rotasi harian, retensi 30 hari.
- **Error monitoring:** Sentry (direkomendasikan) atau custom error handler ke log file + alert.
- **PII Masking:** Phone number dan email di-mask di log: `+62812****5678`.

### 13.11 Backup Strategy

| Item              | Detail                                                                |
| ----------------- | --------------------------------------------------------------------- |
| **Tool**          | `mysqldump` + gzip compression                                        |
| **Frekuensi**     | Daily pada 03:00 WIB                                                  |
| **Retensi**       | 30 hari di VPS; 90 hari di external storage (opsional: Backblaze B2)  |
| **Format**        | `wedding_planner_YYYYMMDD_HHMMSS.sql.gz`                              |
| **Recovery Test** | Wajib dilakukan manual minimal sebulan sekali (restore ke DB staging) |
| **Alert**         | PM2 mencatat jika backup script gagal → log error                     |

---

## 14. External Integrations

### 14.1 WhatsApp Business API

> [!WARNING]
> **External Dependency — Critical Risk**
> Seluruh fitur notifikasi dan RSVP otomatis bergantung pada provider ini.

| Item                    | Detail                                                                                                                   |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| **Provider Options**    | Wati.io, Twilio (WhatsApp), Fonnte (Indonesia), Zenziva                                                                  |
| **Requirement**         | Akun WhatsApp Business API resmi; nomor terverifikasi oleh Meta                                                          |
| **Template Approval**   | Semua pesan outbound WAJIB menggunakan template yang sudah disetujui Meta. Proses approval bisa memakan waktu 24-72 jam. |
| **Cost**                | Per conversation / per message sesuai pricing provider                                                                   |
| **Rate Limit**          | Tergantung tier akun — biasanya 1000 konversasi/hari untuk tier awal                                                     |
| **Webhook Reliability** | Provider WAJIB mendukung webhook dengan signature verification                                                           |

**Risiko & Fallback:**

- Jika provider down → antrian pesan disimpan di DB → retry otomatis saat provider kembali.
- Jika akun dibanned → semua RSVP otomatis gagal → fallback ke manual RSVP form (web form via link unik invitation).
- Template rejected → proses bisnis terganggu → siapkan template backup dan proses approval cadangan.

**Verifikasi sebelum implementasi:**

- [ ] Pilih provider dan buat akun bisnis
- [ ] Dapatkan nomor terverifikasi
- [ ] Submit dan dapatkan approval untuk template: Invitation, RSVP Reminder, Payment Reminder, Confirmation
- [ ] Test webhook di staging environment
- [ ] Dokumentasikan format payload provider yang dipilih

---

### 14.2 QR Code Generation (Library — Internal)

| Item                | Detail                                                            |
| ------------------- | ----------------------------------------------------------------- |
| **Library**         | `qrcode` (npm package) atau equivalent Bun-compatible library     |
| **Dependency Risk** | Low — library mature, offline capable                             |
| **QR Content**      | Hanya opaque token string (bukan URL) — URL dibangun di app layer |
| **Format**          | PNG, ukuran 300×300px minimum untuk keterbacaan                   |

---

## 15. Edge Cases & Failure Scenarios

### 15.1 Budget

| Skenario                              | Handling                                                                                             |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Harga vendor melebihi budget item     | Warning ditampilkan, user bisa konfirmasi override. Item ditandai `is_over_budget = true`.           |
| Total kategori melebihi total budget  | Warning pada UI, tidak di-block secara hard (user bisa melebihi dengan konfirmasi).                  |
| Payment dicatat tanpa negotiated_cost | Sistem menggunakan planned_cost sebagai reference; warning ditampilkan.                              |
| Dua user mencatat payment bersamaan   | Last-write-wins pada level DB. AuditLog menyimpan keduanya. Tidak ada optimistic lock khusus di MVP. |

### 15.2 Savings

| Skenario                         | Handling                                                                                      |
| -------------------------------- | --------------------------------------------------------------------------------------------- |
| Months remaining = 0             | Tampilkan error "Waktu sudah habis. Tidak dapat menghitung target bulanan."                   |
| Wedding date mundur (diubah)     | required_monthly_saving dihitung ulang otomatis. Notifikasi: "Kalkulasi tabungan diperbarui." |
| Current savings > savings target | Tampilkan: "Target tabungan sudah tercapai! 🎉 Surplus: Rp X."                                |

### 15.3 Guest & RSVP

| Skenario                                        | Handling                                                                                  |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Guest mengubah RSVP setelah deadline            | Tolak perubahan via bot; arahkan ke Admin. Admin bisa override manual.                    |
| Guest RSVP beberapa kali (multiple WA replies)  | Update RSVP yang sudah ada (upsert); tidak buat record baru. Log semua response.          |
| Nomor HP guest tidak valid (format salah)       | Validasi saat input. Tandai invalid. Kirim undangan gagal dengan status "Invalid Number." |
| Guest group diubah attendees_count setelah RSVP | RSVP summary dihitung ulang otomatis. Notifikasi in-app untuk Bride/Groom.                |

### 15.4 WhatsApp

| Skenario                                 | Handling                                                                                            |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Pesan gagal dikirim (provider error)     | Status = "Failed", retry 3 kali dengan backoff. Setelah 3 kali gagal, user dinotifikasi di in-app.  |
| Webhook dikirim dua kali oleh provider   | Deduplication berdasarkan `provider_message_id`. Yang kedua di-log sebagai duplicate dan diabaikan. |
| Inbound message dari nomor tidak dikenal | Log pesan. Bot tidak merespons (atau balas: "Maaf, nomor Anda tidak terdaftar sebagai tamu.").      |
| Rate limit dari provider tercapai        | Queue menahan pengiriman dan retry setelah cooldown. Estimasi waktu selesai ditampilkan ke user.    |
| Template WA tidak disetujui              | Seluruh pengiriman gagal; sistem notifikasi in-app ke Bride/Groom.                                  |

### 15.5 QR Check-in

| Skenario                                        | Handling                                                                                          |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| QR valid, sudah check-in                        | Return 409 dengan data check-in pertama. Tawarkan override dengan konfirmasi + alasan.            |
| QR tidak valid (token tidak ada)                | Return 404: "QR tidak dikenal." Tawarkan manual search.                                           |
| QR expired (di luar valid_from - valid_until)   | Return 410: "QR sudah tidak berlaku." Tawarkan manual search.                                     |
| Guest tanpa RSVP attending mencoba masuk        | Check-in tetap bisa dilakukan dengan konfirmasi Admin (walk-in). Dicatat sebagai walk-in.         |
| Dua scanner scan QR yang sama hampir bersamaan  | DB unique constraint pada `check_ins` mencegah duplicate. Yang kedua mendapat 409.                |
| Internet mati saat hari H                       | Offline mode aktif. Scan token di-cache lokal. Sync saat internet kembali.                        |
| Sync offline konflik (sudah check-in di server) | Local entry TIDAK menimpa server. Ditandai "Conflict" di log. Admin dinotifikasi.                 |
| Multiple Admin scanner di perangkat berbeda     | Semua request ke server yang sama. Concurrency ditangani oleh DB transaction + unique constraint. |

### 15.6 System

| Skenario                             | Handling                                                                                                                                                                                   |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Database failure                     | Aplikasi return 503. PM2 mencoba restart. Alert via log.                                                                                                                                   |
| Server restart saat webhook diproses | Jika webhook sudah di-acknowledge (200 OK dikirim), pemrosesan async akan hilang. Solusi MVP: simpan raw payload ke DB sebelum process queue. Provider akan retry jika tidak mendapat 200. |
| Background job gagal                 | PM2 mencatat. Job ditandai failed di log. Retry pada jadwal berikutnya. Alert manual via log monitoring.                                                                                   |
| Disk penuh (uploads)                 | Nginx return error. App mencatat upload error. Alert via monitoring.                                                                                                                       |

---

## 16. Acceptance Criteria

Acceptance criteria per modul telah didefinisikan di §7 (Functional Requirements) menggunakan format **Given / When / Then**. Di bawah ini adalah ringkasan kriteria penerimaan untuk milestone delivery setiap phase.

### 16.1 Phase 1 Acceptance (MVP Planning Features)

| Kriteria                                                    | Test                   |
| ----------------------------------------------------------- | ---------------------- |
| User dapat mendaftar, login, dan membuat wedding            | FR-001, FR-002, FR-010 |
| Dashboard menampilkan countdown dan semua KPI               | US-D01 — US-D06        |
| Budget dapat diinput, pembayaran dicatat, variance terlihat | FR-020 — FR-024        |
| Savings goal terkonfigurasi dengan proyeksi yang akurat     | FR-030 — FR-032        |
| Vendor dapat ditambah, diberi paket, dan dievaluasi         | FR-040 — FR-043        |
| Vendor matching menghasilkan ranked list yang masuk akal    | FR-050 — FR-052        |
| WO vs DIY comparison menampilkan 5 dimensi perbandingan     | FR-060 — FR-062        |
| Task dengan dependency berfungsi (blocked state)            | FR-070 — FR-074        |
| Guest dan household dapat diinput dan RSVP manual tersedia  | FR-080 — FR-084        |
| Semua business rules budget dan savings terpenuhi           | BR-006 — BR-013        |

### 16.2 Phase 2 Acceptance (Execution Features)

| Kriteria                                                      | Test   |
| ------------------------------------------------------------- | ------ |
| Undangan WhatsApp terkirim ke 50 tamu dalam < 5 menit (async) | FR-090 |
| RSVP via WhatsApp reply terupdate di sistem dalam < 30 detik  | FR-091 |
| Webhook duplikat tidak menyebabkan RSVP dobel                 | FR-092 |
| QR check-in valid selesai dalam ≤ 3 detik                     | FR-100 |
| Duplicate scan menampilkan peringatan, bukan check-in ganda   | BR-029 |
| Manual check-in berfungsi saat QR tidak tersedia              | FR-101 |
| Offline check-in tersimpan lokal dan sync saat online kembali | FR-102 |
| Notifikasi payment overdue terkirim via WhatsApp              | FR-111 |

---

## 17. Phased Release Plan

### Phase 1 — MVP Planning (Target: 8-12 Minggu)

**Fokus:** Semua fitur perencanaan. Tidak ada WhatsApp, tidak ada QR.

| Sprint              | Fitur                                                           |
| ------------------- | --------------------------------------------------------------- |
| Sprint 1 (2 minggu) | Auth, Wedding Setup, Dashboard skeleton                         |
| Sprint 2 (2 minggu) | Budget Management (Category, Item, Payment)                     |
| Sprint 3 (2 minggu) | Savings Goal & Tracker; Vendor Database                         |
| Sprint 4 (2 minggu) | Vendor Matching; WO vs DIY Comparator                           |
| Sprint 5 (2 minggu) | Timeline & Kanban Task Management                               |
| Sprint 6 (2 minggu) | Guest Management (manual RSVP); Notifikasi in-app; QA & Bug fix |

**Deliverable Phase 1:** Aplikasi web fungsional untuk planning pernikahan tanpa otomasi WhatsApp.

---

### Phase 2 — Execution & Wedding Day (Target: 4-6 Minggu setelah Phase 1)

**Fokus:** Otomasi, QR, hari H.

| Sprint              | Fitur                                                                                |
| ------------------- | ------------------------------------------------------------------------------------ |
| Sprint 7 (2 minggu) | WhatsApp Microservice setup; Outbound invitation & reminder                          |
| Sprint 8 (2 minggu) | Inbound RSVP webhook; QR generation; Check-in mobile web                             |
| Sprint 9 (2 minggu) | Offline check-in mode; Real-time attendance dashboard; H-day view; QA & load testing |

**Deliverable Phase 2:** Sistem end-to-end dari undangan WhatsApp hingga check-in hari H.

---

### Phase 3 — Future Enhancements (Backlog — Prioritas tergantung feedback)

| Fitur                                      | Kompleksitas  | Nilai         |
| ------------------------------------------ | ------------- | ------------- |
| Seating plan / denah kursi                 | Tinggi        | Tinggi        |
| Digital gift / angpao tracking             | Rendah        | Medium        |
| Vendor contract & document management      | Medium        | Tinggi        |
| Expense receipt upload & OCR               | Tinggi        | Medium        |
| Google/Apple Calendar integration          | Medium        | Medium        |
| Analytics dashboard lanjutan               | Medium        | Medium        |
| Email notification                         | Rendah        | Medium        |
| Server-Sent Events untuk real-time         | Medium        | Medium        |
| Multi-wedding support (SaaS)               | Sangat Tinggi | Tinggi        |
| Subscription billing & payment gateway     | Sangat Tinggi | Tinggi        |
| Mobile native app (React Native / Flutter) | Sangat Tinggi | Tinggi        |
| Vendor marketplace (open to public)        | Sangat Tinggi | Sangat Tinggi |

---

## 18. Out of Scope / Future Scope

### 18.1 Eksplisit Tidak Dikerjakan di MVP

Berikut fitur yang secara eksplisit **di luar scope** MVP dan Phase 2. Jika ada permintaan untuk memasukkan fitur ini selama development, harus melalui formal change request:

| Fitur                                       | Alasan Out of Scope                                     |
| ------------------------------------------- | ------------------------------------------------------- |
| **Seating plan**                            | Kompleksitas UI/UX tinggi; tidak kritikal untuk MVP     |
| **Angpao / gift tracking**                  | Post-wedding feature; belum ada permintaan              |
| **Vendor contract management**              | Upload + document management menambah kompleksitas      |
| **Receipt upload**                          | Storage + OCR kompleks; spreadsheet sudah cukup di awal |
| **Calendar integration**                    | Dependency eksternal; API OAuth complexity              |
| **Vendor marketplace**                      | Butuh marketplace moderation, review system, dll        |
| **Multi-wedding SaaS**                      | Membutuhkan billing, tenant isolation yang lebih ketat  |
| **Email notification**                      | WhatsApp sudah cover; email menambah SMTP complexity    |
| **Mobile native app**                       | Web sudah cukup untuk MVP; native di Phase 3+           |
| **Real-time WebSocket**                     | SSE atau polling cukup untuk MVP scale                  |
| **Analytics & reporting**                   | Basic metrics di dashboard sudah cukup                  |
| **Benar-benar offline (offline-first PWA)** | Hanya graceful degradation untuk check-in               |
| **Social media integration**                | Not relevant for core value                             |
| **Multi-language**                          | Bahasa Indonesia sudah cukup untuk target market        |

---

## Appendix A: Glossary

| Term                   | Definisi                                                               |
| ---------------------- | ---------------------------------------------------------------------- |
| **Planned Budget**     | Total anggaran yang direncanakan sebelum negosiasi                     |
| **Committed Budget**   | Total biaya setelah negosiasi deal (negotiated_cost)                   |
| **Paid Budget**        | Total yang sudah benar-benar dibayarkan                                |
| **Budget Variance**    | Selisih antara committed/actual vs planned                             |
| **RSVP**               | Répondez s'il vous plaît — konfirmasi kehadiran tamu                   |
| **QR Token**           | Identifier unik opaque yang di-encode dalam QR code                    |
| **Opaque Token**       | Token yang tidak mengandung informasi yang bisa dibaca secara langsung |
| **WO**                 | Wedding Organizer                                                      |
| **DIY**                | Do It Yourself — pengurusan vendor sendiri tanpa WO                    |
| **Mandatory Criteria** | Kriteria yang WAJIB terpenuhi; jika tidak, vendor dieksklusi           |
| **Weighted Criteria**  | Kriteria yang berkontribusi ke skor; tidak mandatory                   |
| **Walk-in Guest**      | Tamu yang datang tanpa RSVP sebelumnya                                 |
| **Household**          | Satu unit undangan yang mewakili satu keluarga/kelompok                |

---

## Appendix B: Open Questions & Decisions

| #   | Pertanyaan                                                      | Status   | Decision                                                                         |
| --- | --------------------------------------------------------------- | -------- | -------------------------------------------------------------------------------- |
| 1   | WhatsApp provider mana yang dipilih? (Wati, Fonnte, Twilio)     | **Open** | Harus diputuskan sebelum Sprint 7                                                |
| 2   | Queue untuk WA Microservice: Redis atau DB-backed?              | **Open** | Rekomendasi: DB-backed untuk MVP                                                 |
| 3   | Apakah perlu SSE untuk real-time check-in counter?              | **Open** | Default: polling 10 detik di Phase 2                                             |
| 4   | Offline check-in: PWA service worker atau local storage manual? | **Open** | Rekomendasi: localStorage + sync API                                             |
| 5   | Apakah nomor HP tamu perlu enkripsi di DB?                      | **Open** | Rekomendasi: Ya, enkripsi AES-256                                                |
| 6   | Apakah perlu IP whitelist untuk webhook endpoint?               | **Open** | Tergantung provider — verifikasi HMAC sudah cukup jika whitelist tidak available |
| 7   | Retention period audit log?                                     | **Open** | Default proposal: 12 bulan                                                       |

---

_Dokumen ini adalah living document. Setiap perubahan material harus di-version (v1.1, v1.2, dst.) dan dikomunikasikan kepada seluruh tim._

**Last Updated:** 1 Oktober 2026 | **Version:** 1.0.0
