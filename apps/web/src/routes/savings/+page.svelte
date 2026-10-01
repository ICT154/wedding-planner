<script lang="ts">
  import {
    formatRupiah,
    calculateMonthlyDeviation,
  } from "@wedding/shared-utils";
  import { invalidateAll } from "$app/navigation";
  	import Target from 'lucide-svelte/icons/target';
	import TrendingUp from 'lucide-svelte/icons/trending-up';
	import Plus from 'lucide-svelte/icons/plus';
	import Settings from 'lucide-svelte/icons/settings';
	import AlertCircle from 'lucide-svelte/icons/alert-circle';
	import CheckCircle2 from 'lucide-svelte/icons/check-circle-2';

  let { data } = $props();
  const goalData = $derived(data.goalData);

  let showGoalModal = $state(false);
  let showTxModal = $state(false);

  // Goal Form
  let targetInput = $state(100000000);
  let currentInput = $state(10000000);
  let startDateInput = $state(new Date().toISOString().split("T")[0]);
  let goalErrorMsg = $state("");

  // Transaction Form
  let txMonth = $state(new Date().toISOString().slice(0, 7) + "-01");
  let txTarget = $state(0);
  let txActual = $state(0);
  let txNotes = $state("");
  let txErrorMsg = $state("");

  let isSubmitting = $state(false);

  async function handleSaveGoal(e: SubmitEvent) {
    e.preventDefault();
    isSubmitting = true;
    goalErrorMsg = "";
    try {
      const res = await fetch(`/api/weddings/${data.weddingId}/savings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          savingsTarget: Number(targetInput),
          currentSavings: Number(currentInput),
          startDate: startDateInput,
        }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && !json?.error) {
        showGoalModal = false;
        await invalidateAll();
      } else {
        goalErrorMsg =
          json?.error?.message ||
          (json?.error?.details && json?.error?.details[0]?.message) ||
          "Gagal menyimpan target tabungan";
      }
    } catch (err: any) {
      goalErrorMsg = err?.message || "Terjadi kesalahan saat menyimpan target";
    } finally {
      isSubmitting = false;
    }
  }

  async function handleSaveTx(e: SubmitEvent) {
    e.preventDefault();
    isSubmitting = true;
    txErrorMsg = "";
    try {
      const res = await fetch(
        `/api/weddings/${data.weddingId}/savings/transactions`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            transactionMonth: txMonth,
            targetAmount: Number(txTarget),
            actualAmount: Number(txActual),
            notes: txNotes || undefined,
          }),
        },
      );
      const json = await res.json().catch(() => null);
      if (res.ok && !json?.error) {
        showTxModal = false;
        txNotes = "";
        await invalidateAll();
      } else {
        txErrorMsg =
          json?.error?.message ||
          (json?.error?.details && json?.error?.details[0]?.message) ||
          "Gagal mencatat transaksi tabungan";
      }
    } catch (err: any) {
      txErrorMsg = err?.message || "Terjadi kesalahan saat mencatat transaksi";
    } finally {
      isSubmitting = false;
    }
  }
</script>

<div class="space-y-6">
  <!-- Header -->
  <div
    class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
  >
    <div>
      <h1 class="text-2xl font-bold tracking-tight text-stone-900">
        Perencanaan Tabungan & Target Bulanan
      </h1>
      <p class="text-xs text-stone-500 mt-1">
        Simulasi proyeksi dan pelacak deviasi tabungan menuju hari pernikahan
      </p>
    </div>

    <div class="flex space-x-2">
      <button
        onclick={() => {
          if (goalData?.goal) {
            targetInput = goalData.goal.savingsTarget;
            currentInput = goalData.goal.currentSavings;
            if (goalData.goal.startDate) {
              startDateInput = typeof goalData.goal.startDate === "string"
                ? goalData.goal.startDate.split("T")[0]
                : new Date(goalData.goal.startDate).toISOString().split("T")[0];
            }
          }
          goalErrorMsg = "";
          showGoalModal = true;
        }}
        class="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-stone-200 text-xs font-semibold text-stone-700 rounded-lg shadow-2xs hover:bg-stone-50 transition-colors cursor-pointer"
      >
        <Settings class="w-3.5 h-3.5 text-stone-500" />
        <span>{goalData?.goal ? "Ubah Target" : "Atur Target"}</span>
      </button>
      {#if goalData?.goal}
        <button
          onclick={() => {
            txTarget = goalData.calculation?.requiredMonthlySaving || 5000000;
            txActual = txTarget;
            showTxModal = true;
          }}
          class="inline-flex items-center gap-1.5 px-4 py-2 bg-stone-900 hover:bg-stone-800 text-xs font-semibold text-white rounded-lg shadow-2xs transition-colors cursor-pointer"
        >
          <Plus class="w-3.5 h-3.5" />
          <span>Catat Tabungan Bulan Ini</span>
        </button>
      {/if}
    </div>
  </div>

  {#if !goalData?.goal}
    <div
      class="bg-white rounded-xl p-10 text-center border border-stone-200 max-w-lg mx-auto shadow-2xs"
    >
      <div
        class="w-12 h-12 rounded-xl bg-stone-100 flex items-center justify-center text-stone-600 mx-auto mb-3"
      >
        <Target class="w-6 h-6" />
      </div>
      <h2 class="text-base font-bold text-stone-900">
        Target Tabungan Belum Ditentukan
      </h2>
      <p class="text-xs text-stone-500 mt-1.5 mb-6">
        Tentukan target total dana yang ingin dikumpulkan dan sistem akan
        memproyeksikan target bulanan secara otomatis.
      </p>
      <button
        onclick={() => { goalErrorMsg = ""; showGoalModal = true; }}
        class="px-5 py-2.5 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-lg shadow-xs cursor-pointer inline-flex items-center gap-1.5"
      >
        <Plus class="w-4 h-4" />
        <span>Tentukan Target Tabungan</span>
      </button>
    </div>
  {:else}
    {@const calc = goalData.calculation}

    <!-- Metric Grid -->
    <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
      <div class="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
        <div class="text-[11px] text-stone-500">Target Total</div>
        <div class="text-base font-bold text-stone-900 mt-1 tabular-nums">
          {formatRupiah(calc.savingsTarget)}
        </div>
        <div class="text-[10px] text-stone-400 mt-0.5">
          Sisa target: {formatRupiah(calc.remainingTarget)}
        </div>
      </div>

      <div class="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
        <div class="text-[11px] text-emerald-700 font-medium">
          Terkumpul Saat Ini
        </div>
        <div class="text-base font-bold text-emerald-700 mt-1 tabular-nums">
          {formatRupiah(calc.currentSavings)}
        </div>
        <div class="text-[10px] text-stone-400 mt-0.5">
          {calc.savingsTarget > 0
            ? Math.round((calc.currentSavings / calc.savingsTarget) * 100)
            : 0}% dari target
        </div>
      </div>

      <div class="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
        <div class="text-[11px] text-stone-500">Kebutuhan / Bulan</div>
        <div class="text-base font-bold text-stone-900 mt-1 tabular-nums">
          {formatRupiah(calc.requiredMonthlySaving)}
        </div>
        <div class="text-[10px] text-stone-400 mt-0.5">
          Sisa waktu: {calc.monthsRemaining} bulan
        </div>
      </div>

      <div class="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
        <div
          class="text-[11px] {calc.projectedShortfall > 0
            ? 'text-rose-700 font-medium'
            : 'text-stone-500'}"
        >
          Proyeksi Akhir
        </div>
        <div
          class="text-base font-bold {calc.projectedShortfall > 0
            ? 'text-rose-700'
            : 'text-stone-900'} mt-1 tabular-nums"
        >
          {formatRupiah(calc.projectedFinalSavings)}
        </div>
        <div
          class="text-[10px] font-medium mt-0.5 {calc.projectedShortfall > 0
            ? 'text-rose-600'
            : 'text-emerald-700'}"
        >
          {calc.projectedShortfall > 0
            ? `Defisit ${formatRupiah(calc.projectedShortfall)}`
            : `Surplus ${formatRupiah(calc.projectedSurplus)}`}
        </div>
      </div>
    </div>

    <!-- Monthly Transactions Table -->
    <div
      class="bg-white rounded-xl border border-stone-200 shadow-2xs overflow-hidden"
    >
      <div
        class="bg-stone-50 px-5 py-3 border-b border-stone-200 flex justify-between items-center"
      >
        <h2 class="font-semibold text-xs tracking-tight text-stone-900">
          Riwayat Setoran & Deviasi Bulanan
        </h2>
        <span class="text-xs text-stone-500">
          Rata-rata menabung: <strong class="text-stone-800 tabular-nums"
            >{formatRupiah(calc.averageMonthlySaving)}/bln</strong
          >
        </span>
      </div>

      {#if goalData.transactions.length === 0}
        <div class="p-8 text-center text-xs text-stone-400">
          Belum ada riwayat setoran bulanan. Klik "Catat Tabungan Bulan Ini"
          untuk memulai.
        </div>
      {:else}
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead
              class="bg-stone-50/50 text-stone-500 border-b border-stone-100 uppercase text-[10px]"
            >
              <tr>
                <th class="px-5 py-2.5 font-medium">Bulan</th>
                <th class="px-4 py-2.5 font-medium">Target</th>
                <th class="px-4 py-2.5 font-medium">Aktual</th>
                <th class="px-4 py-2.5 font-medium">Deviasi</th>
                <th class="px-4 py-2.5 font-medium">Keterangan</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-stone-100">
              {#each goalData.transactions as tx}
                {@const dev = calculateMonthlyDeviation(
                  tx.actualAmount,
                  tx.targetAmount,
                )}
                <tr class="hover:bg-stone-50/70 transition-colors">
                  <td class="px-5 py-3 font-medium text-stone-900">
                    {new Date(tx.transactionMonth).toLocaleDateString("id-ID", {
                      month: "long",
                      year: "numeric",
                    })}
                  </td>
                  <td class="px-4 py-3 text-stone-500 tabular-nums"
                    >{formatRupiah(tx.targetAmount)}</td
                  >
                  <td
                    class="px-4 py-3 font-semibold text-stone-900 tabular-nums"
                    >{formatRupiah(tx.actualAmount)}</td
                  >
                  <td
                    class="px-4 py-3 font-semibold tabular-nums {dev >= 0
                      ? 'text-emerald-700'
                      : 'text-rose-700'}"
                  >
                    {dev >= 0 ? `+${formatRupiah(dev)}` : formatRupiah(dev)}
                    {#if dev < 0}
                      <span
                        class="text-[9px] ml-1 px-1.5 py-0.5 bg-rose-50 text-rose-700 border border-rose-200 rounded font-medium"
                        >Di bawah target</span
                      >
                    {/if}
                  </td>
                  <td class="px-4 py-3 text-stone-500">{tx.notes || "-"}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {/if}
    </div>
  {/if}
</div>

<!-- Modal Target Tabungan -->
{#if showGoalModal}
  <div
    class="fixed inset-0 bg-stone-900/40 flex items-center justify-center p-4 z-50"
  >
    <div
      class="bg-white rounded-xl max-w-sm w-full p-6 space-y-4 shadow-xl border border-stone-200"
    >
      <h3 class="font-bold text-sm text-stone-900">
        Konfigurasi Target Tabungan
      </h3>
      {#if goalErrorMsg}
        <div class="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2">
          <AlertCircle class="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
          <span>{goalErrorMsg}</span>
        </div>
      {/if}
      <form onsubmit={handleSaveGoal} class="space-y-3">
        <div>
          <label
            for="gTarget"
            class="block text-xs font-medium text-stone-700 mb-1"
            >Target Total Tabungan (Rp)</label
          >
          <input
            id="gTarget"
            type="number"
            bind:value={targetInput}
            min="1"
            required
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          />
        </div>
        <div>
          <label
            for="gCurrent"
            class="block text-xs font-medium text-stone-700 mb-1"
            >Saldo Terkumpul Saat Ini (Rp)</label
          >
          <input
            id="gCurrent"
            type="number"
            bind:value={currentInput}
            min="0"
            required
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          />
        </div>
        <div>
          <label
            for="gStart"
            class="block text-xs font-medium text-stone-700 mb-1"
            >Tanggal Mulai Menabung</label
          >
          <input
            id="gStart"
            type="date"
            bind:value={startDateInput}
            required
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          />
        </div>
        <div class="flex justify-end space-x-2 pt-2">
          <button
            type="button"
            onclick={() => (showGoalModal = false)}
            class="px-3 py-1.5 text-xs text-stone-600 rounded-lg border border-stone-200"
            >Batal</button
          >
          <button
            type="submit"
            disabled={isSubmitting}
            class="px-4 py-1.5 text-xs font-semibold text-white bg-stone-900 hover:bg-stone-800 rounded-lg"
            >Simpan Target</button
          >
        </div>
      </form>
    </div>
  </div>
{/if}

<!-- Modal Catat Tabungan Bulanan -->
{#if showTxModal}
  <div
    class="fixed inset-0 bg-stone-900/40 flex items-center justify-center p-4 z-50"
  >
    <div
      class="bg-white rounded-xl max-w-sm w-full p-6 space-y-4 shadow-xl border border-stone-200"
    >
      <h3 class="font-bold text-sm text-stone-900">Catat Tabungan Bulanan</h3>
      {#if txErrorMsg}
        <div class="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2">
          <AlertCircle class="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
          <span>{txErrorMsg}</span>
        </div>
      {/if}
      <form onsubmit={handleSaveTx} class="space-y-3">
        <div>
          <label for="txM" class="block text-xs font-medium text-stone-700 mb-1"
            >Bulan Transaksi</label
          >
          <input
            id="txM"
            type="date"
            bind:value={txMonth}
            required
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          />
        </div>
        <div>
          <label for="txT" class="block text-xs font-medium text-stone-700 mb-1"
            >Target Bulan Ini (Rp)</label
          >
          <input
            id="txT"
            type="number"
            bind:value={txTarget}
            min="0"
            required
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          />
        </div>
        <div>
          <label for="txA" class="block text-xs font-medium text-stone-700 mb-1"
            >Jumlah Aktual Ditabung (Rp)</label
          >
          <input
            id="txA"
            type="number"
            bind:value={txActual}
            min="0"
            required
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          />
        </div>
        <div>
          <label for="txN" class="block text-xs font-medium text-stone-700 mb-1"
            >Catatan</label
          >
          <input
            id="txN"
            type="text"
            bind:value={txNotes}
            placeholder="cth. Bonus kantor / THR"
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          />
        </div>
        <div class="flex justify-end space-x-2 pt-2">
          <button
            type="button"
            onclick={() => (showTxModal = false)}
            class="px-3 py-1.5 text-xs text-stone-600 rounded-lg border border-stone-200"
            >Batal</button
          >
          <button
            type="submit"
            disabled={isSubmitting}
            class="px-4 py-1.5 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-700 rounded-lg"
            >Simpan</button
          >
        </div>
      </form>
    </div>
  </div>
{/if}
