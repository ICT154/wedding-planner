<script lang="ts">
  import { slide } from "svelte/transition";
  import { formatRupiah, formatDateId } from "@wedding/shared-utils";
  import { easeEmilOut, prefersReducedMotion } from "$lib/utils/motion";
  import PageHeader from "$lib/components/ui/PageHeader.svelte";
  import StateView from "$lib/components/ui/StateView.svelte";
  import HelpHint from "$lib/components/ui/HelpHint.svelte";
  import Clock from "lucide-svelte/icons/clock";
  import Wallet from "lucide-svelte/icons/wallet";
  import TrendingUp from "lucide-svelte/icons/trending-up";
  import Users from "lucide-svelte/icons/users";
  import CalendarCheck from "lucide-svelte/icons/calendar-check";
  import CreditCard from "lucide-svelte/icons/credit-card";
  import AlertTriangle from "lucide-svelte/icons/alert-triangle";
  import CheckCircle2 from "lucide-svelte/icons/check-circle-2";
  import ArrowUpRight from "lucide-svelte/icons/arrow-up-right";
  import ArrowDownRight from "lucide-svelte/icons/arrow-down-right";
  import Gift from "lucide-svelte/icons/gift";
  import Banknote from "lucide-svelte/icons/banknote";
  import BarChart3 from "lucide-svelte/icons/bar-chart-3";
  import PieChart from "lucide-svelte/icons/pie-chart";
  import Settings from "lucide-svelte/icons/settings";
  import ChevronDown from "lucide-svelte/icons/chevron-down";
  import Circle from "lucide-svelte/icons/circle";

  let { data } = $props();
  const kpi = $derived(data.kpi);

  const totalIncome = $derived(
    (kpi?.savings?.currentSavings || 0) + (kpi?.financials?.totalGifts || 0),
  );
  const totalExpensePaid = $derived(kpi?.budget?.paid || 0);
  const totalExpenseCommitted = $derived(kpi?.budget?.committed || 0);
  const netCashflow = $derived(totalIncome - totalExpensePaid);

  const maxMonthlyVal = $derived(
    Math.max(
      1,
      ...(kpi?.monthlyCashflow || []).map((m: any) =>
        Math.max(m.savingsIn + m.giftsIn, m.expenseOut),
      ),
    ),
  );

  let showFinancialDetails = $state(false);
  let selectedMonth = $state<any>(null);

  const guideSteps = $derived.by(() => {
    if (!kpi) return [];
    return [
      {
        label: "Lengkapi nama pasangan & tanggal Hari H",
        done: Boolean(data.wedding?.groomName && data.wedding?.brideName && kpi.weddingDate),
        href: "/settings",
        action: "Atur Profil",
      },
      {
        label: "Susun pos rencana anggaran biaya",
        done: (kpi.budget?.planned || 0) > 0,
        href: "/budget",
        action: "Isi Biaya",
      },
      {
        label: "Tentukan target & catat tabungan persiapan",
        done: (kpi.savings?.savingsTarget || 0) > 0,
        href: "/savings",
        action: "Atur Tabungan",
      },
      {
        label: "Masukkan daftar tamu undangan",
        done: (kpi.guests?.totalInvited || 0) > 0,
        href: "/guests",
        action: "Tambah Tamu",
      },
      {
        label: "Tambahkan jadwal atau daftar tugas persiapan",
        done: (kpi.tasks?.total || 0) > 0,
        href: "/timeline",
        action: "Atur Jadwal",
      },
    ];
  });

  const completedGuideCount = $derived(guideSteps.filter((s) => s.done).length);
</script>

<svelte:head>
  <title>Beranda - Perencana Pernikahan</title>
</svelte:head>

<div class="space-y-6">
  {#if data.error}
    <StateView
      variant="error"
      title="Data beranda belum dapat dimuat"
      description={data.error}
      actionLabel="Muat Ulang Halaman"
      onaction={() => window.location.reload()}
    />
  {:else if !kpi}
    <StateView
      variant="empty"
      title="Data pernikahan belum lengkap"
      description="Atur nama pasangan dan tanggal rencana pernikahan terlebih dahulu agar ringkasan dan hitung mundur dapat tampil."
      actionLabel="Atur Profil Pernikahan"
      actionHref="/settings"
    />
  {:else}
    <!-- 1. Focal Point: Hitung Mundur Hari H -->
    <section
      aria-label="Ringkasan Hari H"
      class="bg-stone-900 rounded-2xl p-5 sm:p-8 text-white shadow-sm"
    >
      <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-5">
        <div class="space-y-2">
          {#if data.wedding?.groomName || data.wedding?.brideName}
            <p class="text-sm font-medium text-amber-200">
              {data.wedding?.groomName || "Mempelai Pria"} & {data.wedding?.brideName || "Mempelai Wanita"}
            </p>
          {/if}
          <h1 class="text-2xl sm:text-3xl font-bold tracking-tight text-stone-50 font-serif">
            {#if kpi.daysRemaining > 0}
              Menuju Hari Bahagia
            {:else if kpi.daysRemaining === 0}
              Hari Ini adalah Hari H
            {:else}
              Acara Pernikahan Telah Terlaksana
            {/if}
          </h1>
          <p class="text-sm text-stone-300 leading-relaxed">
            Tanggal pelaksanaan: <strong class="text-white font-semibold">{formatDateId(kpi.weddingDate)}</strong>.
            {#if kpi.daysRemaining > 0}
              Tersisa {kpi.daysRemaining} hari lagi untuk menyelesaikan seluruh persiapan.
            {:else if kpi.daysRemaining < 0}
              Terlaksana {Math.abs(kpi.daysRemaining)} hari yang lalu.
            {/if}
          </p>
        </div>

        <div class="flex items-stretch gap-3 w-full md:w-auto">
          <div class="flex-1 md:flex-initial bg-stone-800 rounded-xl px-5 py-3.5 text-center border border-stone-700 min-w-[128px]">
            <div class="text-3xl font-bold tracking-tight text-white tabular-nums">
              {Math.max(0, kpi.daysRemaining)}
            </div>
            <div class="text-xs font-medium text-stone-300 mt-0.5">
              Hari Tersisa
            </div>
          </div>

          <a
            href="/settings"
            class="wp-tactile min-h-[44px] inline-flex flex-col items-center justify-center gap-1 bg-stone-800 hover:bg-stone-700 text-stone-100 rounded-xl px-4 py-3 border border-stone-700 transition-colors text-center"
          >
            <Settings class="w-5 h-5 text-[#bca061]" aria-hidden="true" />
            <span class="text-xs font-semibold">Ubah Tanggal</span>
          </a>
        </div>
      </div>
    </section>

    <!-- 2. Panduan Langkah Awal untuk Pengguna Baru / Belum Lengkap -->
    {#if completedGuideCount < guideSteps.length}
      <section class="bg-[#fefefe] rounded-2xl p-5 border border-stone-200 space-y-3">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 class="text-base font-bold text-stone-900">
              Panduan Mulai Persiapan ({completedGuideCount} dari {guideSteps.length} selesai)
            </h2>
            <p class="text-sm text-stone-600">
              Ikuti urutan sederhana ini agar data biaya, tabungan, dan tamu langsung terhubung.
            </p>
          </div>
        </div>

        <ul class="divide-y divide-stone-100">
          {#each guideSteps as step}
            <li class="py-2.5 flex items-center justify-between gap-3">
              <div class="flex items-center gap-2.5 min-w-0">
                {#if step.done}
                  <CheckCircle2 class="w-5 h-5 text-emerald-700 shrink-0" aria-hidden="true" />
                  <span class="text-sm text-stone-600 line-through">{step.label}</span>
                {:else}
                  <Circle class="w-5 h-5 text-stone-400 shrink-0" aria-hidden="true" />
                  <span class="text-sm font-medium text-stone-900">{step.label}</span>
                {/if}
              </div>
              {#if !step.done}
                <a
                  href={step.href}
                  class="wp-tactile min-h-[38px] px-3.5 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold inline-flex items-center shrink-0 transition-colors"
                >
                  {step.action}
                </a>
              {/if}
            </li>
          {/each}
        </ul>
      </section>
    {/if}

    <!-- 3. Tiga Ringkasan Inti (Bahasa Awam) -->
    <section aria-label="Ringkasan Utama" class="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
      <!-- Anggaran Biaya -->
      <div class="bg-[#fefefe] rounded-2xl p-5 border border-stone-200 flex flex-col justify-between gap-4">
        <div class="space-y-3.5">
          <div class="flex items-center justify-between pb-3 border-b border-stone-100">
            <h2 class="text-base font-bold text-stone-900">Anggaran Biaya</h2>
            <div class="w-9 h-9 rounded-xl bg-stone-100 flex items-center justify-center text-stone-700">
              <Wallet class="w-5 h-5" aria-hidden="true" />
            </div>
          </div>

          <div class="space-y-2 text-sm">
            <div class="flex justify-between items-baseline gap-2">
              <span class="text-stone-600">Rencana Biaya</span>
              <span class="font-semibold text-stone-900 tabular-nums">{formatRupiah(kpi.budget.planned)}</span>
            </div>
            <div class="flex justify-between items-baseline gap-2">
              <span class="text-stone-600">Harga Deal Vendor</span>
              <span class="font-semibold text-stone-900 tabular-nums">{formatRupiah(kpi.budget.committed)}</span>
            </div>
            <div class="flex justify-between items-baseline gap-2">
              <span class="text-stone-600">Sudah Dibayar</span>
              <span class="font-bold text-emerald-800 tabular-nums">{formatRupiah(kpi.budget.paid)}</span>
            </div>
            <div class="flex justify-between items-baseline gap-2 pt-1 border-t border-stone-100">
              <span class="font-medium text-stone-800">Sisa Tagihan</span>
              <span class="font-bold text-stone-900 tabular-nums">{formatRupiah(kpi.budget.remaining)}</span>
            </div>
          </div>

          <div>
            <div class="flex justify-between text-xs text-stone-600 mb-1.5">
              <span>Terpakai dari rencana</span>
              <span class="font-semibold text-stone-900 tabular-nums">{kpi.budget.percentageUsed}%</span>
            </div>
            <div class="w-full bg-stone-100 rounded-full h-2 overflow-hidden">
              <div
                class="h-2 rounded-full transition-[width] duration-300 ease-out {kpi.budget.percentageUsed > 100 ? 'bg-rose-700' : 'bg-stone-900'}"
                style="width: {Math.min(100, kpi.budget.percentageUsed)}%"
              ></div>
            </div>
          </div>

          {#if kpi.budget.variance > 0}
            <div class="text-xs text-rose-900 bg-rose-50 border border-rose-200 p-2.5 rounded-xl font-medium flex items-center gap-2">
              <AlertTriangle class="w-4 h-4 shrink-0 text-rose-700" aria-hidden="true" />
              <span>Melebihi rencana sebesar {formatRupiah(kpi.budget.variance)}</span>
            </div>
          {/if}
        </div>

        <a
          href="/budget"
          class="wp-tactile min-h-[44px] w-full rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-sm font-semibold text-stone-900 inline-flex items-center justify-center transition-colors"
        >
          Kelola Anggaran Biaya
        </a>
      </div>

      <!-- Tabungan Persiapan -->
      <div class="bg-[#fefefe] rounded-2xl p-5 border border-stone-200 flex flex-col justify-between gap-4">
        <div class="space-y-3.5">
          <div class="flex items-center justify-between pb-3 border-b border-stone-100">
            <h2 class="text-base font-bold text-stone-900">Tabungan Persiapan</h2>
            <div class="w-9 h-9 rounded-xl bg-stone-100 flex items-center justify-center text-stone-700">
              <TrendingUp class="w-5 h-5" aria-hidden="true" />
            </div>
          </div>

          <div class="space-y-2 text-sm">
            <div class="flex justify-between items-baseline gap-2">
              <span class="text-stone-600">Sudah Terkumpul</span>
              <span class="font-bold text-emerald-800 tabular-nums">{formatRupiah(kpi.savings.currentSavings)}</span>
            </div>
            <div class="flex justify-between items-baseline gap-2">
              <span class="text-stone-600">Target Tabungan</span>
              <span class="font-semibold text-stone-900 tabular-nums">{formatRupiah(kpi.savings.savingsTarget)}</span>
            </div>
            <div class="flex justify-between items-baseline gap-2">
              <span class="text-stone-600">Perlu Ditabung / Bulan</span>
              <span class="font-semibold text-stone-900 tabular-nums">{formatRupiah(kpi.savings.requiredMonthlySaving)}</span>
            </div>
            <div class="flex justify-between items-baseline gap-2 pt-1 border-t border-stone-100">
              <span class="font-medium text-stone-800">Sisa Waktu Nabung</span>
              <span class="font-bold text-stone-900 tabular-nums">{kpi.savings.monthsRemaining} bulan</span>
            </div>
          </div>

          <div>
            {#if kpi.savings.projectedShortfall > 0}
              <div class="text-xs text-rose-900 bg-rose-50 border border-rose-200 p-2.5 rounded-xl font-medium flex items-center gap-2">
                <AlertTriangle class="w-4 h-4 shrink-0 text-rose-700" aria-hidden="true" />
                <span>Diperkirakan masih kurang {formatRupiah(kpi.savings.projectedShortfall)}</span>
              </div>
            {:else}
              <div class="text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 p-2.5 rounded-xl font-medium flex items-center gap-2">
                <CheckCircle2 class="w-4 h-4 shrink-0 text-emerald-700" aria-hidden="true" />
                <span>Sesuai jalur, perkiraan lebih {formatRupiah(kpi.savings.projectedSurplus)}</span>
              </div>
            {/if}
          </div>
        </div>

        <a
          href="/savings"
          class="min-h-[44px] w-full rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-sm font-semibold text-stone-900 inline-flex items-center justify-center transition-colors"
        >
          Catat & Cek Tabungan
        </a>
      </div>

      <!-- Tamu & Undangan -->
      <div class="bg-[#fefefe] rounded-2xl p-5 border border-stone-200 flex flex-col justify-between gap-4">
        <div class="space-y-3.5">
          <div class="flex items-center justify-between pb-3 border-b border-stone-100">
            <h2 class="text-base font-bold text-stone-900">Tamu & Undangan</h2>
            <div class="w-9 h-9 rounded-xl bg-stone-100 flex items-center justify-center text-stone-700">
              <Users class="w-5 h-5" aria-hidden="true" />
            </div>
          </div>

          <div class="space-y-2 text-sm">
            <div class="flex justify-between items-baseline gap-2">
              <span class="text-stone-600">Total Diundang</span>
              <span class="font-semibold text-stone-900 tabular-nums">{kpi.guests.totalInvited} orang</span>
            </div>
            <div class="flex justify-between items-baseline gap-2">
              <span class="text-stone-600">Konfirmasi Hadir</span>
              <span class="font-bold text-emerald-800 tabular-nums">{kpi.guests.attending} orang</span>
            </div>
            <div class="flex justify-between items-baseline gap-2">
              <span class="text-stone-600">Tidak Bisa Hadir</span>
              <span class="font-medium text-stone-700 tabular-nums">{kpi.guests.notAttending} orang</span>
            </div>
            <div class="flex justify-between items-baseline gap-2">
              <span class="text-stone-600">Belum Membalas</span>
              <span class="font-medium text-stone-700 tabular-nums">{kpi.guests.pending} orang</span>
            </div>
          </div>

          <div>
            <div class="flex justify-between text-xs text-stone-600 mb-1.5">
              <span>Tamu yang sudah merespons</span>
              <span class="font-semibold text-stone-900 tabular-nums">{kpi.guests.rsvpResponseRate}%</span>
            </div>
            <div class="w-full bg-stone-100 rounded-full h-2 overflow-hidden">
              <div
                class="bg-emerald-700 h-2 rounded-full transition-[width] duration-300 ease-out"
                style="width: {kpi.guests.rsvpResponseRate}%"
              ></div>
            </div>
          </div>

          <div class="text-xs text-stone-700 bg-stone-50 border border-stone-200 p-2.5 rounded-xl flex justify-between">
            <span>Sudah hadir di lokasi (Hari H)</span>
            <strong class="text-stone-900 tabular-nums">{kpi.guests.checkedIn} orang</strong>
          </div>
        </div>

        <a
          href="/guests"
          class="wp-tactile min-h-[44px] w-full rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-sm font-semibold text-stone-900 inline-flex items-center justify-center transition-colors"
        >
          Kelola Tamu & Undangan
        </a>
      </div>
    </section>

    <!-- 4. Jadwal & Pembayaran Terdekat -->
    <section class="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <div class="bg-[#fefefe] rounded-2xl p-5 border border-stone-200 space-y-3">
        <div class="flex items-center justify-between pb-3 border-b border-stone-100">
          <div class="flex items-center gap-2">
            <CalendarCheck class="w-5 h-5 text-[#735d33]" aria-hidden="true" />
            <h2 class="text-base font-bold text-stone-900">Jadwal Persiapan Terdekat</h2>
          </div>
          <span class="text-xs bg-stone-100 text-stone-700 font-semibold px-2.5 py-1 rounded-lg border border-stone-200">
            {kpi.tasks.total - kpi.tasks.done} Belum Selesai
          </span>
        </div>

        {#if kpi.upcomingDeadlines.length === 0}
          <p class="text-sm text-stone-600 py-6 text-center">
            Tidak ada agenda mendesak dalam 30 hari ke depan.
          </p>
        {:else}
          <ul class="divide-y divide-stone-100">
            {#each kpi.upcomingDeadlines as task}
              <li class="py-3 flex justify-between items-center gap-3 text-sm">
                <div class="min-w-0">
                  <div class="font-semibold text-stone-900 truncate">{task.title}</div>
                  <div class="text-xs text-stone-600">Batas waktu: {task.dueDate}</div>
                </div>
                <span
                  class="font-semibold px-2.5 py-1 rounded-lg text-xs border shrink-0 {task.daysUntilDue <= 3
                    ? 'bg-rose-50 text-rose-900 border-rose-200'
                    : 'bg-stone-50 text-stone-700 border-stone-200'}"
                >
                  {task.daysUntilDue === 0 ? "Hari ini" : `${task.daysUntilDue} hari lagi`}
                </span>
              </li>
            {/each}
          </ul>
        {/if}

        <div class="pt-1">
          <a href="/timeline" class="text-sm font-semibold text-[#735d33] hover:text-stone-900 underline underline-offset-4">
            Buka semua jadwal & kalender
          </a>
        </div>
      </div>

      <div class="bg-[#fefefe] rounded-2xl p-5 border border-stone-200 space-y-3">
        <div class="flex items-center justify-between pb-3 border-b border-stone-100">
          <div class="flex items-center gap-2">
            <CreditCard class="w-5 h-5 text-[#735d33]" aria-hidden="true" />
            <h2 class="text-base font-bold text-stone-900">Tagihan Vendor Mendekati Jatuh Tempo</h2>
          </div>
          <span class="text-xs bg-stone-100 text-stone-700 font-semibold px-2.5 py-1 rounded-lg border border-stone-200">
            {kpi.paymentReminders.length} Tagihan
          </span>
        </div>

        {#if kpi.paymentReminders.length === 0}
          <p class="text-sm text-stone-600 py-6 text-center">
            Tidak ada pembayaran vendor yang jatuh tempo dalam 14 hari ke depan.
          </p>
        {:else}
          <ul class="divide-y divide-stone-100">
            {#each kpi.paymentReminders as pay}
              <li class="py-3 flex justify-between items-center gap-3 text-sm">
                <div class="min-w-0">
                  <div class="font-semibold text-stone-900 truncate">{pay.budgetItemName}</div>
                  <div class="text-stone-800 font-bold tabular-nums">{formatRupiah(pay.remainingPayment)}</div>
                </div>
                <div class="text-right shrink-0">
                  <div class="text-xs font-semibold text-rose-800">Jatuh tempo: {pay.dueDate}</div>
                  <div class="text-xs text-stone-600">{pay.daysUntilDue} hari lagi</div>
                </div>
              </li>
            {/each}
          </ul>
        {/if}

        <div class="pt-1">
          <a href="/budget" class="text-sm font-semibold text-[#735d33] hover:text-stone-900 underline underline-offset-4">
            Lihat seluruh daftar tagihan
          </a>
        </div>
      </div>
    </section>

    <!-- 5. Rincian Dana & Grafik (Progressive Disclosure) -->
    <section class="bg-[#fefefe] rounded-2xl border border-stone-200 overflow-hidden">
      <button
        type="button"
        aria-expanded={showFinancialDetails}
        onclick={() => (showFinancialDetails = !showFinancialDetails)}
        class="w-full min-h-[56px] px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-stone-50 transition-colors"
      >
        <div>
          <h2 class="text-base font-bold text-stone-900">
            Rincian Uang Masuk, Pengeluaran & Grafik Bulanan
          </h2>
          <p class="text-sm text-stone-600">
            Bandingkan total tabungan + amplop tamu terhadap pengeluaran vendor Anda.
          </p>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <span
            class="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold {netCashflow >= 0
              ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
              : 'bg-rose-50 border-rose-200 text-rose-950'}"
          >
            {#if netCashflow >= 0}
              <ArrowUpRight class="w-4 h-4 text-emerald-700" aria-hidden="true" />
              Sisa Dana: {formatRupiah(netCashflow)}
            {:else}
              <ArrowDownRight class="w-4 h-4 text-rose-700" aria-hidden="true" />
              Kurang Dana: {formatRupiah(Math.abs(netCashflow))}
            {/if}
          </span>
          <ChevronDown
            class="w-5 h-5 text-stone-700 transition-transform {showFinancialDetails ? 'rotate-180' : ''}"
            aria-hidden="true"
          />
        </div>
      </button>

      {#if showFinancialDetails}
        <div
          transition:slide={{ duration: prefersReducedMotion() ? 0 : 220, easing: easeEmilOut }}
          class="p-5 border-t border-stone-200 space-y-6"
        >
          <div class="flex flex-wrap items-center justify-between gap-3">
            <HelpHint
              label="Bagaimana cara membaca rincian dana ini?"
              text="Uang Masuk menjumlahkan seluruh tabungan yang sudah terkumpul ditambah tanda kasih/amplop tamu. Bandingkan dengan Harga Deal Vendor untuk melihat apakah dana saat ini sudah cukup menutup semua biaya."
            />
            <div
              class="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-sm font-semibold {netCashflow >= 0
                ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                : 'bg-rose-50 border-rose-200 text-rose-950'}"
            >
              {#if netCashflow >= 0}
                <ArrowUpRight class="w-4 h-4 text-emerald-700" aria-hidden="true" />
                <span>Sisa Dana Saat Ini: {formatRupiah(netCashflow)}</span>
              {:else}
                <ArrowDownRight class="w-4 h-4 text-rose-700" aria-hidden="true" />
                <span>Kekurangan Dana: {formatRupiah(Math.abs(netCashflow))}</span>
              {/if}
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
            <!-- Dana Masuk -->
            <div class="bg-stone-50 p-4 rounded-xl border border-stone-200 space-y-3">
              <div class="flex items-center justify-between">
                <span class="text-sm font-bold text-emerald-900 flex items-center gap-2">
                  <Banknote class="w-4 h-4 text-emerald-700" aria-hidden="true" />
                  Total Uang Masuk
                </span>
                <span class="text-base font-bold text-emerald-900 tabular-nums">
                  {formatRupiah(totalIncome)}
                </span>
              </div>

              <div class="space-y-2 text-sm">
                <div class="flex justify-between items-center bg-white p-2.5 rounded-lg border border-stone-200">
                  <span class="text-stone-700 flex items-center gap-2">
                    <TrendingUp class="w-4 h-4 text-stone-500" aria-hidden="true" />
                    Tabungan Terkumpul
                  </span>
                  <strong class="text-stone-900 tabular-nums">{formatRupiah(kpi.savings.currentSavings)}</strong>
                </div>
                <div class="flex justify-between items-center bg-white p-2.5 rounded-lg border border-stone-200">
                  <span class="text-stone-700 flex items-center gap-2">
                    <Gift class="w-4 h-4 text-stone-500" aria-hidden="true" />
                    Amplop Tunai Tamu
                  </span>
                  <strong class="text-stone-900 tabular-nums">{formatRupiah(kpi.financials?.totalCashGifts ?? 0)}</strong>
                </div>
                <div class="flex justify-between items-center bg-white p-2.5 rounded-lg border border-stone-200">
                  <span class="text-stone-700 flex items-center gap-2">
                    <CreditCard class="w-4 h-4 text-stone-500" aria-hidden="true" />
                    Transfer / QRIS Tamu
                  </span>
                  <strong class="text-stone-900 tabular-nums">{formatRupiah(kpi.financials?.totalTransferGifts ?? 0)}</strong>
                </div>
              </div>
            </div>

            <!-- Pengeluaran -->
            <div class="bg-stone-50 p-4 rounded-xl border border-stone-200 space-y-3">
              <div class="flex items-center justify-between">
                <span class="text-sm font-bold text-stone-900 flex items-center gap-2">
                  <Wallet class="w-4 h-4 text-stone-700" aria-hidden="true" />
                  Total Biaya Deal Vendor
                </span>
                <span class="text-base font-bold text-stone-900 tabular-nums">
                  {formatRupiah(totalExpenseCommitted)}
                </span>
              </div>

              <div class="space-y-2 text-sm">
                <div class="flex justify-between items-center bg-white p-2.5 rounded-lg border border-stone-200">
                  <span class="text-stone-700 flex items-center gap-2">
                    <CheckCircle2 class="w-4 h-4 text-emerald-700" aria-hidden="true" />
                    Sudah Dibayar ke Vendor
                  </span>
                  <strong class="text-emerald-800 tabular-nums">{formatRupiah(totalExpensePaid)}</strong>
                </div>
                <div class="flex justify-between items-center bg-white p-2.5 rounded-lg border border-stone-200">
                  <span class="text-stone-700 flex items-center gap-2">
                    <Clock class="w-4 h-4 text-[#735d33]" aria-hidden="true" />
                    Sisa Pelunasan Vendor
                  </span>
                  <strong class="text-stone-900 tabular-nums">{formatRupiah(kpi.budget.remaining)}</strong>
                </div>
                <div class="flex justify-between items-center bg-white p-2.5 rounded-lg border border-stone-200">
                  <span class="text-stone-700 flex items-center gap-2">
                    <AlertTriangle class="w-4 h-4 text-stone-500" aria-hidden="true" />
                    Dana Cadangan Darurat
                  </span>
                  <strong class="text-stone-700 tabular-nums">{formatRupiah(kpi.budget.contingencyFund)}</strong>
                </div>
              </div>
            </div>
          </div>

          <!-- Breakdown Kategori & Grafik Bulanan -->
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div class="bg-white rounded-xl p-4 border border-stone-200 space-y-3">
              <div class="flex items-center justify-between pb-2 border-b border-stone-100">
                <h3 class="text-sm font-bold text-stone-900 flex items-center gap-2">
                  <PieChart class="w-4 h-4 text-stone-700" aria-hidden="true" />
                  Pembayaran per Kategori
                </h3>
                <span class="text-xs text-stone-600">{(kpi.categoryBreakdown || []).length} Kategori</span>
              </div>

              {#if (kpi.categoryBreakdown || []).length === 0}
                <p class="text-sm text-stone-600 py-6 text-center">
                  Belum ada item anggaran per kategori.
                </p>
              {:else}
                <div class="space-y-3 max-h-[320px] overflow-y-auto pr-1">
                  {#each kpi.categoryBreakdown as cat}
                    <div class="space-y-1">
                      <div class="flex flex-wrap justify-between items-baseline gap-1 text-xs">
                        <span class="font-semibold text-stone-900">{cat.categoryName}</span>
                        <span class="text-stone-600 tabular-nums">
                          <strong class="text-emerald-800">{formatRupiah(cat.paid)}</strong> / {formatRupiah(cat.committed)} ({cat.percentage}%)
                        </span>
                      </div>
                      <div class="w-full bg-stone-100 rounded-full h-2 overflow-hidden flex">
                        {#if cat.committed > 0}
                          <div
                            class="bg-emerald-700 h-2"
                            style="width: {Math.min(100, Math.round((cat.paid / cat.committed) * 100))}%"
                          ></div>
                          <div
                            class="bg-amber-400 h-2"
                            style="width: {Math.max(0, 100 - Math.min(100, Math.round((cat.paid / cat.committed) * 100)))}%"
                          ></div>
                        {/if}
                      </div>
                    </div>
                  {/each}
                </div>
              {/if}
            </div>

            <div class="bg-white rounded-xl p-4 border border-stone-200 space-y-3">
              <div class="flex items-center justify-between pb-2 border-b border-stone-100">
                <h3 class="text-sm font-bold text-stone-900 flex items-center gap-2">
                  <BarChart3 class="w-4 h-4 text-stone-700" aria-hidden="true" />
                  Perbandingan Masuk vs Keluar (6 Bulan)
                </h3>
              </div>

              {#if (kpi.monthlyCashflow || []).length === 0}
                <p class="text-sm text-stone-600 py-6 text-center">
                  Belum ada transaksi bulanan yang tercatat.
                </p>
              {:else}
                <div class="space-y-3">
                  <div class="h-44 flex items-end justify-between gap-2 px-1 border-b border-stone-200">
                    {#each kpi.monthlyCashflow as item}
                      {@const totalIn = item.savingsIn + item.giftsIn}
                      {@const inHeight = Math.round((totalIn / maxMonthlyVal) * 135)}
                      {@const outHeight = Math.round((item.expenseOut / maxMonthlyVal) * 135)}
                      <button
                        type="button"
                        onclick={() => (selectedMonth = selectedMonth?.month === item.month ? null : item)}
                        aria-label="Lihat rincian bulan {item.month}"
                        class="flex-1 flex flex-col items-center justify-end h-full rounded-t-lg hover:bg-stone-50 px-1 transition-colors"
                      >
                        <div class="w-full flex items-end justify-center gap-1">
                          <div
                            class="w-3 sm:w-4 bg-emerald-700 rounded-t"
                            style="height: {Math.max(4, inHeight)}px"
                          ></div>
                          <div
                            class="w-3 sm:w-4 bg-stone-800 rounded-t"
                            style="height: {Math.max(4, outHeight)}px"
                          ></div>
                        </div>
                        <span class="text-xs text-stone-600 mt-1.5 tabular-nums">
                          {item.month.split("-")[1]}/{item.month.split("-")[0].slice(2)}
                        </span>
                      </button>
                    {/each}
                  </div>

                  {#if selectedMonth}
                    <div class="p-3 rounded-xl bg-stone-50 border border-stone-200 text-xs flex flex-wrap justify-between gap-2">
                      <span class="font-bold text-stone-900">Bulan {selectedMonth.month}</span>
                      <span class="text-emerald-800 font-semibold">
                        Masuk: {formatRupiah(selectedMonth.savingsIn + selectedMonth.giftsIn)}
                      </span>
                      <span class="text-stone-800 font-semibold">
                        Keluar: {formatRupiah(selectedMonth.expenseOut)}
                      </span>
                    </div>
                  {:else}
                    <p class="text-xs text-stone-600">
                      Ketuk salah satu batang bulan untuk melihat rincian nominalnya.
                    </p>
                  {/if}

                  <div class="flex flex-wrap items-center gap-4 text-xs text-stone-700">
                    <span class="inline-flex items-center gap-1.5">
                      <span class="w-3 h-3 rounded-sm bg-emerald-700"></span>
                      Uang Masuk
                    </span>
                    <span class="inline-flex items-center gap-1.5">
                      <span class="w-3 h-3 rounded-sm bg-stone-800"></span>
                      Pengeluaran Vendor
                    </span>
                  </div>
                </div>
              {/if}
            </div>
          </div>
        </div>
      {/if}
    </section>
  {/if}
</div>
