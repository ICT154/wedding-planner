<script lang="ts">
  import { formatRupiah, formatDateId } from "@wedding/shared-utils";
  	import Clock from 'lucide-svelte/icons/clock';
	import Wallet from 'lucide-svelte/icons/wallet';
	import TrendingUp from 'lucide-svelte/icons/trending-up';
	import Users from 'lucide-svelte/icons/users';
	import CalendarCheck from 'lucide-svelte/icons/calendar-check';
	import CreditCard from 'lucide-svelte/icons/credit-card';
	import AlertTriangle from 'lucide-svelte/icons/alert-triangle';
	import CheckCircle2 from 'lucide-svelte/icons/check-circle-2';
	import Calendar from 'lucide-svelte/icons/calendar';
	import ArrowUpRight from 'lucide-svelte/icons/arrow-up-right';

  let { data } = $props();
  const kpi = $derived(data.kpi);
</script>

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
          <div
            class="inline-flex items-center gap-1.5 px-2.5 py-1 bg-stone-800 border border-stone-700 rounded-md text-[11px] font-medium text-stone-300 mb-2.5"
          >
            <Clock class="w-3.5 h-3.5 text-[#c29b38]" />
            <span>Hitung Mundur Hari H</span>
          </div>
          <h1
            class="text-2xl sm:text-3xl font-bold tracking-tight text-stone-50"
          >
            {formatDateId(kpi.weddingDate)}
          </h1>
          <p class="text-xs text-stone-400 mt-1.5">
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

        <div
          class="bg-stone-800/80 rounded-xl p-4 text-center border border-stone-700 min-w-[130px]"
        >
          <div
            class="text-3xl font-bold tracking-tight text-white tabular-nums"
          >
            {Math.max(0, kpi.daysRemaining)}
          </div>
          <div
            class="text-[10px] font-medium tracking-wider uppercase text-stone-400 mt-0.5"
          >
            Hari Tersisa
          </div>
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
            <span class="text-xs font-medium text-stone-900 tabular-nums"
              >{formatRupiah(kpi.budget.planned)}</span
            >
          </div>
          <div class="flex justify-between items-baseline">
            <span class="text-xs text-stone-500">Komitmen Deal:</span>
            <span class="text-xs font-medium text-stone-900 tabular-nums"
              >{formatRupiah(kpi.budget.committed)}</span
            >
          </div>
          <div class="flex justify-between items-baseline">
            <span class="text-xs text-stone-500">Telah Terbayar:</span>
            <span class="text-xs font-semibold text-emerald-700 tabular-nums"
              >{formatRupiah(kpi.budget.paid)}</span
            >
          </div>
          <div class="flex justify-between items-baseline">
            <span class="text-xs text-stone-500">Sisa Pembayaran:</span>
            <span class="text-xs font-bold text-stone-900 tabular-nums"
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
            <span class="text-xs font-semibold text-emerald-700 tabular-nums"
              >{formatRupiah(kpi.savings.currentSavings)}</span
            >
          </div>
          <div class="flex justify-between items-baseline">
            <span class="text-xs text-stone-500">Target Total:</span>
            <span class="text-xs font-medium text-stone-900 tabular-nums"
              >{formatRupiah(kpi.savings.savingsTarget)}</span
            >
          </div>
          <div class="flex justify-between items-baseline">
            <span class="text-xs text-stone-500">Wajib Bulanan:</span>
            <span class="text-xs font-semibold text-stone-900 tabular-nums"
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
                  <div class="text-stone-700 font-semibold tabular-nums">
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
