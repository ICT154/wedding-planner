<script lang="ts">
  import { formatRupiah, formatDateId } from "@wedding/shared-utils";
  import Clock from "lucide-svelte/icons/clock";
  import Wallet from "lucide-svelte/icons/wallet";
  import TrendingUp from "lucide-svelte/icons/trending-up";
  import Users from "lucide-svelte/icons/users";
  import CalendarCheck from "lucide-svelte/icons/calendar-check";
  import CreditCard from "lucide-svelte/icons/credit-card";
  import AlertTriangle from "lucide-svelte/icons/alert-triangle";
  import CheckCircle2 from "lucide-svelte/icons/check-circle-2";
  import Calendar from "lucide-svelte/icons/calendar";
  import ArrowUpRight from "lucide-svelte/icons/arrow-up-right";
  import ArrowDownRight from "lucide-svelte/icons/arrow-down-right";
  import Gift from "lucide-svelte/icons/gift";
  import Banknote from "lucide-svelte/icons/banknote";
  import BarChart3 from "lucide-svelte/icons/bar-chart-3";
  import PieChart from "lucide-svelte/icons/pie-chart";
  import Settings from "lucide-svelte/icons/settings";
  import LayoutDashboard from "lucide-svelte/icons/layout-dashboard";

  let { data } = $props();
  const kpi = $derived(data.kpi);

  // Derived financial metrics
  const totalIncome = $derived(
    (kpi?.savings?.currentSavings || 0) + (kpi?.financials?.totalGifts || 0),
  );
  const totalExpensePaid = $derived(kpi?.budget?.paid || 0);
  const totalExpenseCommitted = $derived(kpi?.budget?.committed || 0);
  const netCashflow = $derived(totalIncome - totalExpensePaid);
  const netProjected = $derived(totalIncome - totalExpenseCommitted);

  // Max value calculation for monthly cashflow chart scaling
  const maxMonthlyVal = $derived(
    Math.max(
      1,
      ...(kpi?.monthlyCashflow || []).map((m: any) =>
        Math.max(m.savingsIn + m.giftsIn, m.expenseOut),
      ),
    ),
  );

  // Active hover tooltip for monthly chart
  let hoveredMonth = $state<any>(null);
</script>

<svelte:head>
  <title>Dashboard - Personal Wedding Planner</title>
</svelte:head>

<div class="space-y-6">
  {#if !kpi}
    <div class="bg-white rounded-xl p-8 text-center border border-stone-200">
      <p class="text-sm text-stone-500">
        Data dashboard belum tersedia atau tanggal pernikahan belum ditentukan.
      </p>
    </div>
  {:else}
    <!-- Header Countdown Card (Editorial & Clean) -->
    <div
      class="bg-stone-900 rounded-xl p-6 sm:p-8 text-white shadow-xs relative overflow-hidden"
    >
      <div
        class="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
      >
        <div>
          <div class="flex items-center gap-2 mb-2.5 flex-wrap">
            <div
              class="inline-flex items-center gap-1.5 px-2.5 py-1 bg-stone-800 border border-stone-700 rounded-md text-[11px] font-medium text-stone-300"
            >
              <LayoutDashboard class="w-3.5 h-3.5 text-[#c29b38]" />
              <span>Dashboard Pernikahan</span>
            </div>
            {#if data.wedding?.groomName || data.wedding?.brideName}
              <div
                class="inline-flex items-center gap-1.5 px-2.5 py-1 bg-stone-800/80 border border-stone-700/80 rounded-md text-[11px] font-medium text-amber-200/90"
              >
                <span>{data.wedding?.groomName || "Groom"} & {data.wedding?.brideName || "Bride"}</span>
              </div>
            {/if}
            <div
              class="inline-flex items-center gap-1.5 px-2.5 py-1 bg-stone-800 border border-stone-700 rounded-md text-[11px] font-medium text-stone-300"
            >
              <Clock class="w-3.5 h-3.5 text-[#c29b38]" />
              <span>Hitung Mundur Hari H</span>
            </div>
          </div>
          <h1
            class="text-2xl sm:text-3xl font-bold tracking-tight text-stone-50 font-serif"
          >
            Dashboard Pernikahan
          </h1>
          <p class="text-xs text-stone-400 mt-1.5">
            Pelaksanaan: <strong class="text-amber-200 font-semibold">{formatDateId(kpi.weddingDate)}</strong> &bull;
            {#if kpi.daysRemaining > 0}
              Tersisa <strong class="text-stone-200 font-semibold"
                >{kpi.daysRemaining} hari</strong
              > menuju hari pelaksanaan pernikahan.
            {:else if kpi.daysRemaining === 0}
              Hari ini adalah Hari Pelaksanaan Pernikahan.
            {:else}
              Pernikahan telah terlaksana {Math.abs(kpi.daysRemaining)} hari yang
              lalu.
            {/if}
          </p>
        </div>

        <div class="flex items-center gap-3">
          <div
            class="bg-stone-800/80 rounded-xl p-4 text-center border border-stone-700 min-w-[120px]"
          >
            <div
              class="text-3xl font-bold tracking-tight text-white tabular-nums font-mono"
            >
              {Math.max(0, kpi.daysRemaining)}
            </div>
            <div
              class="text-[10px] font-medium tracking-wider uppercase text-stone-400 mt-0.5"
            >
              Hari Tersisa
            </div>
          </div>

          <a
            href="/settings"
            class="inline-flex flex-col items-center justify-center gap-1.5 bg-stone-800/80 hover:bg-stone-700 text-stone-300 hover:text-white rounded-xl p-4 border border-stone-700 transition-colors text-center min-w-[110px]"
            title="Ubah Tanggal Pernikahan & Nama Mempelai di Pengaturan"
          >
            <Settings class="w-5 h-5 text-[#c29b38]" />
            <span class="text-[11px] font-medium">Ubah Profil</span>
          </a>
        </div>
      </div>
    </div>

    <!-- KPI 3-Column Highlights -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
      <!-- 1. Budget Card -->
      <div
        class="bg-white rounded-xl p-5 border border-stone-200 shadow-2xs hover:border-stone-300 transition-colors"
      >
        <div
          class="flex items-center justify-between pb-3 border-b border-stone-100"
        >
          <span
            class="text-xs font-semibold text-stone-500 uppercase tracking-wider"
            >Ringkasan Anggaran</span
          >
          <div
            class="w-7 h-7 rounded-md bg-stone-100 flex items-center justify-center text-stone-700"
          >
            <Wallet class="w-4 h-4 text-stone-600" />
          </div>
        </div>
        <div class="mt-3.5 space-y-2.5">
          <div class="flex justify-between items-baseline">
            <span class="text-xs text-stone-500">Anggaran Rencana:</span>
            <span
              class="text-xs font-medium text-stone-900 tabular-nums font-mono"
              >{formatRupiah(kpi.budget.planned)}</span
            >
          </div>
          <div class="flex justify-between items-baseline">
            <span class="text-xs text-stone-500">Komitmen Deal:</span>
            <span
              class="text-xs font-medium text-stone-900 tabular-nums font-mono"
              >{formatRupiah(kpi.budget.committed)}</span
            >
          </div>
          <div class="flex justify-between items-baseline">
            <span class="text-xs text-stone-500">Telah Terbayar:</span>
            <span
              class="text-xs font-semibold text-emerald-700 tabular-nums font-mono"
              >{formatRupiah(kpi.budget.paid)}</span
            >
          </div>
          <div class="flex justify-between items-baseline">
            <span class="text-xs text-stone-500">Sisa Pembayaran:</span>
            <span
              class="text-xs font-bold text-stone-900 tabular-nums font-mono"
              >{formatRupiah(kpi.budget.remaining)}</span
            >
          </div>

          <div class="pt-2">
            <div class="flex justify-between text-xs mb-1.5">
              <span class="text-stone-500 text-[11px]">Persentase Terpakai</span
              >
              <span
                class="font-semibold text-stone-900 tabular-nums text-[11px]"
                >{kpi.budget.percentageUsed}%</span
              >
            </div>
            <div class="w-full bg-stone-100 rounded-full h-1.5 overflow-hidden">
              <div
                class="h-1.5 rounded-full transition-all {kpi.budget
                  .percentageUsed > 100
                  ? 'bg-rose-600'
                  : 'bg-stone-900'}"
                style="width: {Math.min(100, kpi.budget.percentageUsed)}%"
              ></div>
            </div>
          </div>

          {#if kpi.budget.variance > 0}
            <div
              class="text-[11px] text-rose-800 bg-rose-50 border border-rose-200 p-2 rounded-md font-medium flex items-center gap-1.5"
            >
              <AlertTriangle class="w-3.5 h-3.5 shrink-0 text-rose-600" />
              <span>Over budget: {formatRupiah(kpi.budget.variance)}</span>
            </div>
          {/if}
        </div>
      </div>

      <!-- 2. Tabungan Card -->
      <div
        class="bg-white rounded-xl p-5 border border-stone-200 shadow-2xs hover:border-stone-300 transition-colors"
      >
        <div
          class="flex items-center justify-between pb-3 border-b border-stone-100"
        >
          <span
            class="text-xs font-semibold text-stone-500 uppercase tracking-wider"
            >Tabungan & Target</span
          >
          <div
            class="w-7 h-7 rounded-md bg-stone-100 flex items-center justify-center text-stone-700"
          >
            <TrendingUp class="w-4 h-4 text-stone-600" />
          </div>
        </div>
        <div class="mt-3.5 space-y-2.5">
          <div class="flex justify-between items-baseline">
            <span class="text-xs text-stone-500">Terkumpul:</span>
            <span
              class="text-xs font-semibold text-emerald-700 tabular-nums font-mono"
              >{formatRupiah(kpi.savings.currentSavings)}</span
            >
          </div>
          <div class="flex justify-between items-baseline">
            <span class="text-xs text-stone-500">Target Total:</span>
            <span
              class="text-xs font-medium text-stone-900 tabular-nums font-mono"
              >{formatRupiah(kpi.savings.savingsTarget)}</span
            >
          </div>
          <div class="flex justify-between items-baseline">
            <span class="text-xs text-stone-500">Wajib Bulanan:</span>
            <span
              class="text-xs font-semibold text-stone-900 tabular-nums font-mono"
              >{formatRupiah(kpi.savings.requiredMonthlySaving)}/bln</span
            >
          </div>
          <div class="flex justify-between items-baseline">
            <span class="text-xs text-stone-500">Sisa Waktu:</span>
            <span class="text-xs font-medium text-stone-900 tabular-nums"
              >{kpi.savings.monthsRemaining} bulan</span
            >
          </div>

          <div class="pt-2">
            {#if kpi.savings.projectedShortfall > 0}
              <div
                class="text-[11px] text-rose-800 bg-rose-50 border border-rose-200 p-2 rounded-md font-medium flex items-center gap-1.5"
              >
                <AlertTriangle class="w-3.5 h-3.5 shrink-0 text-rose-600" />
                <span
                  >Proyeksi defisit: {formatRupiah(
                    kpi.savings.projectedShortfall,
                  )}</span
                >
              </div>
            {:else}
              <div
                class="text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 p-2 rounded-md font-medium flex items-center gap-1.5"
              >
                <CheckCircle2 class="w-3.5 h-3.5 shrink-0 text-emerald-600" />
                <span
                  >On-track: Proyeksi surplus {formatRupiah(
                    kpi.savings.projectedSurplus,
                  )}</span
                >
              </div>
            {/if}
          </div>
        </div>
      </div>

      <!-- 3. Tamu & Kehadiran Card -->
      <div
        class="bg-white rounded-xl p-5 border border-stone-200 shadow-2xs hover:border-stone-300 transition-colors"
      >
        <div
          class="flex items-center justify-between pb-3 border-b border-stone-100"
        >
          <span
            class="text-xs font-semibold text-stone-500 uppercase tracking-wider"
            >Tamu & RSVP</span
          >
          <div
            class="w-7 h-7 rounded-md bg-stone-100 flex items-center justify-center text-stone-700"
          >
            <Users class="w-4 h-4 text-stone-600" />
          </div>
        </div>
        <div class="mt-3.5 space-y-2.5">
          <div class="flex justify-between items-baseline">
            <span class="text-xs text-stone-500">Total Diundang:</span>
            <span class="text-xs font-medium text-stone-900 tabular-nums"
              >{kpi.guests.totalInvited} orang</span
            >
          </div>
          <div class="flex justify-between items-baseline">
            <span class="text-xs text-stone-500">Konfirmasi Hadir:</span>
            <span class="text-xs font-semibold text-emerald-700 tabular-nums"
              >{kpi.guests.attending} orang</span
            >
          </div>
          <div class="flex justify-between items-baseline">
            <span class="text-xs text-stone-500">Tidak Hadir:</span>
            <span class="text-xs font-medium text-stone-600 tabular-nums"
              >{kpi.guests.notAttending} orang</span
            >
          </div>
          <div class="flex justify-between items-baseline">
            <span class="text-xs text-stone-500">Belum Respon:</span>
            <span class="text-xs font-medium text-stone-600 tabular-nums"
              >{kpi.guests.pending} orang</span
            >
          </div>

          <div class="pt-2">
            <div class="flex justify-between text-xs mb-1.5">
              <span class="text-stone-500 text-[11px]">Tingkat Respon</span>
              <span
                class="font-semibold text-stone-900 tabular-nums text-[11px]"
                >{kpi.guests.rsvpResponseRate}%</span
              >
            </div>
            <div class="w-full bg-stone-100 rounded-full h-1.5 overflow-hidden">
              <div
                class="bg-emerald-600 h-1.5 rounded-full transition-all"
                style="width: {kpi.guests.rsvpResponseRate}%"
              ></div>
            </div>
          </div>

          <div
            class="text-[11px] text-stone-600 bg-stone-50 border border-stone-200 p-2 rounded-md flex justify-between"
          >
            <span>Checked-in Hari H:</span>
            <strong class="text-stone-900 tabular-nums"
              >{kpi.guests.checkedIn} orang</strong
            >
          </div>
        </div>
      </div>
    </div>

    <!-- ============================================================ -->
    <!-- SECTION BARU: GRAFIK & ANALITIK KEUANGAN KOMPREHENSIF       -->
    <!-- ============================================================ -->

    <!-- Card Neraca & Arus Kas Pernikahan (Pendapatan vs Pengeluaran) -->
    <div
      class="bg-white rounded-xl p-6 border border-stone-200 shadow-2xs space-y-6"
    >
      <div
        class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-stone-100"
      >
        <div>
          <div class="flex items-center gap-2">
            <BarChart3 class="w-4 h-4 text-stone-700" />
            <h2
              class="text-sm font-bold text-stone-900 uppercase tracking-tight"
            >
              Neraca Keuangan & Likuiditas Pernikahan
            </h2>
          </div>
          <p class="text-xs text-stone-500 mt-0.5">
            Komparasi total dana masuk (tabungan + tanda kasih) terhadap total
            pengeluaran vendor.
          </p>
        </div>

        <!-- Net Cashflow Position Badge -->
        <div
          class="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border {netCashflow >=
          0
            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
            : 'bg-rose-50 border-rose-200 text-rose-900'}"
        >
          {#if netCashflow >= 0}
            <ArrowUpRight class="w-4 h-4 text-emerald-600" />
            <span class="text-xs font-semibold">Surplus Likuiditas:</span>
            <span class="text-xs font-bold font-mono tabular-nums"
              >{formatRupiah(netCashflow)}</span
            >
          {:else}
            <ArrowDownRight class="w-4 h-4 text-rose-600" />
            <span class="text-xs font-semibold">Defisit Kas:</span>
            <span class="text-xs font-bold font-mono tabular-nums"
              >{formatRupiah(Math.abs(netCashflow))}</span
            >
          {/if}
        </div>
      </div>

      <!-- 2-Column Ledger: Dana Masuk vs Beban Pengeluaran -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <!-- Kolom Kiri: Sumber Dana / Pendapatan -->
        <div
          class="bg-stone-50/70 p-4 rounded-xl border border-stone-200/70 space-y-3"
        >
          <div class="flex items-center justify-between">
            <span
              class="text-xs font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1.5"
            >
              <Banknote class="w-3.5 h-3.5 text-emerald-700" />
              Total Sumber Dana Masuk
            </span>
            <span
              class="text-sm font-bold text-emerald-900 font-mono tabular-nums"
            >
              {formatRupiah(totalIncome)}
            </span>
          </div>

          <div class="space-y-2 text-xs">
            <div
              class="flex justify-between items-center text-stone-600 bg-white p-2 rounded-lg border border-stone-200/60"
            >
              <span class="flex items-center gap-1.5">
                <TrendingUp class="w-3 h-3 text-stone-400" />
                Tabungan Pengantin Terkumpul
              </span>
              <strong class="text-stone-900 font-mono tabular-nums">
                {formatRupiah(kpi.savings.currentSavings)}
              </strong>
            </div>

            <div
              class="flex justify-between items-center text-stone-600 bg-white p-2 rounded-lg border border-stone-200/60"
            >
              <span class="flex items-center gap-1.5">
                <Gift class="w-3 h-3 text-stone-400" />
                Amplop Tunai Tamu
              </span>
              <strong class="text-stone-900 font-mono tabular-nums">
                {formatRupiah(kpi.financials?.totalCashGifts ?? 0)}
              </strong>
            </div>

            <div
              class="flex justify-between items-center text-stone-600 bg-white p-2 rounded-lg border border-stone-200/60"
            >
              <span class="flex items-center gap-1.5">
                <CreditCard class="w-3 h-3 text-stone-400" />
                Transfer / QRIS Tanda Kasih
              </span>
              <strong class="text-stone-900 font-mono tabular-nums">
                {formatRupiah(kpi.financials?.totalTransferGifts ?? 0)}
              </strong>
            </div>
          </div>
        </div>

        <!-- Kolom Kanan: Pengeluaran / Beban Anggaran -->
        <div
          class="bg-stone-50/70 p-4 rounded-xl border border-stone-200/70 space-y-3"
        >
          <div class="flex items-center justify-between">
            <span
              class="text-xs font-bold text-stone-800 uppercase tracking-wider flex items-center gap-1.5"
            >
              <Wallet class="w-3.5 h-3.5 text-stone-700" />
              Total Beban Anggaran Deal
            </span>
            <span
              class="text-sm font-bold text-stone-900 font-mono tabular-nums"
            >
              {formatRupiah(totalExpenseCommitted)}
            </span>
          </div>

          <div class="space-y-2 text-xs">
            <div
              class="flex justify-between items-center text-stone-600 bg-white p-2 rounded-lg border border-stone-200/60"
            >
              <span class="flex items-center gap-1.5">
                <CheckCircle2 class="w-3 h-3 text-emerald-600" />
                Realisasi Pembayaran (Sudah Dibayar)
              </span>
              <strong class="text-emerald-800 font-mono tabular-nums">
                {formatRupiah(totalExpensePaid)}
              </strong>
            </div>

            <div
              class="flex justify-between items-center text-stone-600 bg-white p-2 rounded-lg border border-stone-200/60"
            >
              <span class="flex items-center gap-1.5">
                <Clock class="w-3 h-3 text-amber-600" />
                Sisa Kewajiban Pelunasan Vendor
              </span>
              <strong class="text-stone-900 font-mono tabular-nums">
                {formatRupiah(kpi.budget.remaining)}
              </strong>
            </div>

            <div
              class="flex justify-between items-center text-stone-600 bg-white p-2 rounded-lg border border-stone-200/60"
            >
              <span class="flex items-center gap-1.5">
                <AlertTriangle class="w-3 h-3 text-stone-400" />
                Dana Cadangan (Contingency Fund)
              </span>
              <strong class="text-stone-600 font-mono tabular-nums">
                {formatRupiah(kpi.budget.contingencyFund)}
              </strong>
            </div>
          </div>
        </div>
      </div>

      <!-- Visual Comparative Ratio Bar -->
      <div class="pt-2 space-y-2">
        <div class="flex justify-between text-xs text-stone-600">
          <span class="font-medium text-[11px]"
            >Rasio Penutupan Dana Masuk terhadap Beban Vendor:</span
          >
          <span class="font-mono font-bold text-stone-900">
            {totalExpenseCommitted > 0
              ? Math.min(
                  100,
                  Math.round((totalIncome / totalExpenseCommitted) * 100),
                )
              : 100}% Tercover
          </span>
        </div>
        <div
          class="w-full bg-stone-100 rounded-full h-2.5 overflow-hidden flex"
        >
          <div
            class="bg-emerald-600 h-2.5 transition-all"
            style="width: {totalExpenseCommitted > 0
              ? Math.min(
                  100,
                  Math.round((totalIncome / totalExpenseCommitted) * 100),
                )
              : 100}%"
          ></div>
        </div>
        <div class="flex justify-between text-[11px] text-stone-400">
          <span>Rp 0</span>
          <span>Target Komitmen: {formatRupiah(totalExpenseCommitted)}</span>
        </div>
      </div>
    </div>

    <!-- 2-Column: Grafik Kategori Budget & Grafik Tren Bulanan -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <!-- Grafik 1: Distribusi Anggaran per Kategori (Horizontal Progress Bars) -->
      <div
        class="bg-white rounded-xl p-5 border border-stone-200 shadow-2xs space-y-4"
      >
        <div
          class="flex items-center justify-between pb-3 border-b border-stone-100"
        >
          <div class="flex items-center space-x-2">
            <PieChart class="w-4 h-4 text-stone-700" />
            <h2
              class="text-xs font-bold text-stone-900 tracking-tight uppercase"
            >
              Alokasi Pengeluaran per Kategori
            </h2>
          </div>
          <span class="text-[11px] text-stone-500 font-medium">
            {(kpi.categoryBreakdown || []).length} Kategori
          </span>
        </div>

        {#if (kpi.categoryBreakdown || []).length === 0}
          <p class="text-xs text-stone-400 py-8 text-center">
            Belum ada item anggaran yang dialokasikan ke dalam kategori.
          </p>
        {:else}
          <div class="space-y-3.5 max-h-[340px] overflow-y-auto pr-1">
            {#each kpi.categoryBreakdown as cat}
              <div class="space-y-1">
                <div class="flex justify-between items-baseline text-xs">
                  <span class="font-medium text-stone-900"
                    >{cat.categoryName}</span
                  >
                  <div class="space-x-2">
                    <span
                      class="text-emerald-700 font-mono text-[11px] font-semibold"
                    >
                      Bayar: {formatRupiah(cat.paid)}
                    </span>
                    <span class="text-stone-400 font-mono text-[11px]">
                      / {formatRupiah(cat.committed)}
                    </span>
                    <span
                      class="px-1.5 py-0.2 rounded bg-stone-100 text-stone-700 text-[10px] font-mono"
                    >
                      {cat.percentage}%
                    </span>
                  </div>
                </div>

                <!-- Two-tone progress bar: Paid vs Remaining Committed -->
                <div
                  class="w-full bg-stone-100 rounded-full h-2 overflow-hidden flex"
                >
                  {#if cat.committed > 0}
                    <!-- Paid portion (emerald) -->
                    <div
                      class="bg-emerald-600 h-2"
                      style="width: {Math.min(
                        100,
                        Math.round((cat.paid / cat.committed) * 100),
                      )}%"
                    ></div>
                    <!-- Unpaid committed portion (amber) -->
                    <div
                      class="bg-amber-400 h-2"
                      style="width: {Math.max(
                        0,
                        100 -
                          Math.min(
                            100,
                            Math.round((cat.paid / cat.committed) * 100),
                          ),
                      )}%"
                    ></div>
                  {/if}
                </div>
              </div>
            {/each}
          </div>

          <div
            class="pt-2 border-t border-stone-100 flex items-center justify-between text-[11px] text-stone-500"
          >
            <div class="flex items-center gap-3">
              <span class="inline-flex items-center gap-1">
                <span class="w-2 h-2 rounded-full bg-emerald-600"></span>
                Sudah Terbayar
              </span>
              <span class="inline-flex items-center gap-1">
                <span class="w-2 h-2 rounded-full bg-amber-400"></span>
                Sisa Komitmen
              </span>
            </div>
            <a
              href="/budget"
              class="text-stone-800 font-semibold hover:underline"
            >
              Kelola di Budget &rarr;
            </a>
          </div>
        {/if}
      </div>

      <!-- Grafik 2: Tren Arus Kas Bulanan (SVG Grouped Bar Chart) -->
      <div
        class="bg-white rounded-xl p-5 border border-stone-200 shadow-2xs space-y-4"
      >
        <div
          class="flex items-center justify-between pb-3 border-b border-stone-100"
        >
          <div class="flex items-center space-x-2">
            <BarChart3 class="w-4 h-4 text-stone-700" />
            <h2
              class="text-xs font-bold text-stone-900 tracking-tight uppercase"
            >
              Tren Arus Kas (6 Bulan Terakhir)
            </h2>
          </div>
          <span class="text-[11px] text-stone-500"
            >Dana Masuk vs Pengeluaran</span
          >
        </div>

        {#if (kpi.monthlyCashflow || []).length === 0}
          <p class="text-xs text-stone-400 py-8 text-center">
            Belum ada riwayat transaksi bulanan.
          </p>
        {:else}
          <!-- Interactive Grouped Bar Chart in Pure SVG -->
          <div class="relative pt-4">
            <div
              class="h-44 flex items-end justify-between gap-3 px-2 border-b border-stone-200"
            >
              {#each kpi.monthlyCashflow as item}
                {@const totalIn = item.savingsIn + item.giftsIn}
                {@const inHeight = Math.round((totalIn / maxMonthlyVal) * 140)}
                {@const outHeight = Math.round(
                  (item.expenseOut / maxMonthlyVal) * 140,
                )}

                <div
                  role="group"
                  aria-label="Arus kas {item.month}"
                  class="flex-1 flex flex-col items-center justify-end h-full group relative cursor-pointer"
                  onmouseenter={() => (hoveredMonth = item)}
                  onmouseleave={() => (hoveredMonth = null)}
                >
                  <!-- Tooltip popup on hover -->
                  {#if hoveredMonth === item}
                    <div
                      class="absolute -top-16 z-30 bg-stone-900 text-white text-[10px] p-2 rounded-lg shadow-lg whitespace-nowrap pointer-events-none"
                    >
                      <div class="font-bold text-amber-400">{item.month}</div>
                      <div>Masuk: {formatRupiah(totalIn)}</div>
                      <div>Keluar: {formatRupiah(item.expenseOut)}</div>
                    </div>
                  {/if}

                  <!-- Pair of Bars -->
                  <div class="w-full flex items-end justify-center gap-1">
                    <!-- Dana Masuk Bar (Emerald) -->
                    <div
                      class="w-3.5 bg-emerald-600 hover:bg-emerald-500 rounded-t transition-all"
                      style="height: {Math.max(4, inHeight)}px"
                      title="Masuk: {formatRupiah(totalIn)}"
                    ></div>
                    <!-- Pengeluaran Bar (Stone 800) -->
                    <div
                      class="w-3.5 bg-stone-800 hover:bg-stone-700 rounded-t transition-all"
                      style="height: {Math.max(4, outHeight)}px"
                      title="Keluar: {formatRupiah(item.expenseOut)}"
                    ></div>
                  </div>

                  <!-- X-Axis Month Label -->
                  <span
                    class="text-[10px] text-stone-500 font-mono mt-2 truncate w-full text-center"
                  >
                    {item.month.split("-")[1]}/{item.month
                      .split("-")[0]
                      .slice(2)}
                  </span>
                </div>
              {/each}
            </div>

            <!-- Legend & Summary -->
            <div
              class="pt-3 flex items-center justify-between text-[11px] text-stone-500"
            >
              <div class="flex items-center gap-3">
                <span class="inline-flex items-center gap-1">
                  <span class="w-2.5 h-2.5 rounded-sm bg-emerald-600"></span>
                  Dana Masuk (Tabungan + Tanda Kasih)
                </span>
                <span class="inline-flex items-center gap-1">
                  <span class="w-2.5 h-2.5 rounded-sm bg-stone-800"></span>
                  Pengeluaran Vendor
                </span>
              </div>
              <span class="text-[10px] text-stone-400 italic"
                >Hover bar untuk detail</span
              >
            </div>
          </div>
        {/if}
      </div>
    </div>

    <!-- 2-Column: Task Timeline & Upcoming Payments -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <!-- Upcoming Deadlines -->
      <div class="bg-white rounded-xl p-5 border border-stone-200 shadow-2xs">
        <div
          class="flex items-center justify-between pb-3 border-b border-stone-100"
        >
          <div class="flex items-center space-x-2">
            <CalendarCheck class="w-4 h-4 text-stone-700" />
            <h2
              class="text-xs font-bold text-stone-900 tracking-tight uppercase"
            >
              Deadline Task Terdekat
            </h2>
          </div>
          <span
            class="text-[11px] bg-stone-100 text-stone-600 font-medium px-2 py-0.5 rounded border border-stone-200"
          >
            {kpi.tasks.total - kpi.tasks.done} Sisa
          </span>
        </div>

        {#if kpi.upcomingDeadlines.length === 0}
          <p class="text-xs text-stone-400 py-6 text-center">
            Tidak ada task yang mendekati batas waktu dalam 30 hari ke depan.
          </p>
        {:else}
          <ul class="divide-y divide-stone-100 mt-2">
            {#each kpi.upcomingDeadlines as task}
              <li class="py-2.5 flex justify-between items-center text-xs">
                <div>
                  <div class="font-medium text-stone-900">{task.title}</div>
                  <div class="text-stone-400 text-[11px]">
                    Due: {task.dueDate}
                  </div>
                </div>
                <span
                  class="font-medium px-2 py-0.5 rounded text-[11px] border {task.daysUntilDue <=
                  3
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : 'bg-stone-50 text-stone-600 border-stone-200'}"
                >
                  {task.daysUntilDue === 0
                    ? "Hari ini"
                    : `${task.daysUntilDue} hari lagi`}
                </span>
              </li>
            {/each}
          </ul>
        {/if}
      </div>

      <!-- Payment Reminders -->
      <div class="bg-white rounded-xl p-5 border border-stone-200 shadow-2xs">
        <div
          class="flex items-center justify-between pb-3 border-b border-stone-100"
        >
          <div class="flex items-center space-x-2">
            <CreditCard class="w-4 h-4 text-stone-700" />
            <h2
              class="text-xs font-bold text-stone-900 tracking-tight uppercase"
            >
              Jatuh Tempo Pembayaran Vendor
            </h2>
          </div>
          <span
            class="text-[11px] bg-stone-100 text-stone-600 font-medium px-2 py-0.5 rounded border border-stone-200"
          >
            {kpi.paymentReminders.length} Tagihan
          </span>
        </div>

        {#if kpi.paymentReminders.length === 0}
          <p class="text-xs text-stone-400 py-6 text-center">
            Tidak ada pembayaran vendor yang jatuh tempo dalam 14 hari ke depan.
          </p>
        {:else}
          <ul class="divide-y divide-stone-100 mt-2">
            {#each kpi.paymentReminders as pay}
              <li class="py-2.5 flex justify-between items-center text-xs">
                <div>
                  <div class="font-medium text-stone-900">
                    {pay.budgetItemName}
                  </div>
                  <div
                    class="text-stone-700 font-semibold tabular-nums font-mono"
                  >
                    {formatRupiah(pay.remainingPayment)}
                  </div>
                </div>
                <div class="text-right">
                  <div class="text-[11px] font-medium text-rose-700">
                    Jatuh tempo: {pay.dueDate}
                  </div>
                  <div class="text-[10px] text-stone-400">
                    {pay.daysUntilDue} hari lagi
                  </div>
                </div>
              </li>
            {/each}
          </ul>
        {/if}
      </div>
    </div>
  {/if}
</div>
