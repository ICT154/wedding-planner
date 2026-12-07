<script lang="ts">
  import { formatRupiah, formatDateId } from "@wedding/shared-utils";
  import StateView from "$lib/components/ui/StateView.svelte";
  import Pencil from "lucide-svelte/icons/pencil";
  import Trash2 from "lucide-svelte/icons/trash-2";
  import History from "lucide-svelte/icons/history";
  import RotateCcw from "lucide-svelte/icons/rotate-ccw";

  interface Props {
    transactions: any[];
    saverOptions: readonly string[];
    instrumentLabels: Record<string, string>;
    depositTypeBadges: Record<string, { label: string; class: string }>;
    tableFilterType: string;
    tableFilterInstrument: string;
    tableFilterSaver: string;
    onEditTx: (tx: any) => void;
    onDeleteTx: (tx: any) => void;
    onOpenHistory: (tx: any) => void;
    onOpenDeleted: () => void;
    onAddTx: () => void;
  }

  let {
    transactions,
    saverOptions,
    instrumentLabels,
    depositTypeBadges,
    tableFilterType = $bindable(),
    tableFilterInstrument = $bindable(),
    tableFilterSaver = $bindable(),
    onEditTx,
    onDeleteTx,
    onOpenHistory,
    onOpenDeleted,
    onAddTx,
  }: Props = $props();
</script>

<div class="space-y-4">
  <!-- Filter Bar -->
  <div class="bg-[#fefefe] rounded-2xl border border-stone-200 p-4 space-y-3">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
      <h3 class="text-base font-bold text-stone-900">
        Riwayat Setoran ({transactions.length})
      </h3>
      <button
        type="button"
        onclick={onOpenDeleted}
        class="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-xs font-semibold text-stone-800"
      >
        <RotateCcw class="w-4 h-4 text-stone-600" aria-hidden="true" />
        <span>Data Dihapus / Pulihkan</span>
      </button>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
      <div>
        <label for="filterTxType" class="block text-xs font-semibold text-stone-700 mb-1">
          Jenis Catatan
        </label>
        <select
          id="filterTxType"
          bind:value={tableFilterType}
          class="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        >
          <option value="all">Semua Jenis</option>
          <option value="mandatory">Tabungan Rutin</option>
          <option value="extra">Tambahan / Bonus</option>
          <option value="investment_gain">Kenaikan Nilai</option>
          <option value="investment_loss">Penurunan Nilai</option>
        </select>
      </div>

      <div>
        <label for="filterTxInst" class="block text-xs font-semibold text-stone-700 mb-1">
          Wadah Simpan
        </label>
        <select
          id="filterTxInst"
          bind:value={tableFilterInstrument}
          class="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        >
          <option value="all">Semua Wadah</option>
          {#each Object.entries(instrumentLabels) as [key, label]}
            <option value={key}>{label}</option>
          {/each}
        </select>
      </div>

      <div>
        <label for="filterTxSaver" class="block text-xs font-semibold text-stone-700 mb-1">
          Penabung
        </label>
        <select
          id="filterTxSaver"
          bind:value={tableFilterSaver}
          class="w-full min-h-[44px] px-3 py-2 text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        >
          <option value="all">Semua Penabung</option>
          {#each saverOptions as opt}
            <option value={opt}>{opt}</option>
          {/each}
        </select>
      </div>
    </div>
  </div>

  {#if transactions.length === 0}
    <StateView
      variant="empty"
      title="Belum ada catatan tabungan yang cocok"
      description="Ubah filter pencarian di atas atau catat setoran tabungan baru sekarang."
      actionLabel="Catat Tabungan Baru"
      onaction={onAddTx}
    />
  {:else}
    <!-- Mobile Card View (< md) -->
    <div class="md:hidden space-y-3">
      {#each transactions as tx}
        {@const badge = depositTypeBadges[tx.depositType] || depositTypeBadges.mandatory}
        {@const isLoss = tx.depositType === "investment_loss"}
        <article class="bg-[#fefefe] rounded-2xl border border-stone-200 p-4 space-y-3">
          <div class="flex items-start justify-between gap-2">
            <div class="space-y-1">
              <div class="text-lg font-bold tabular-nums {isLoss ? 'text-rose-800' : 'text-emerald-800'}">
                {isLoss ? "-" : "+"}{formatRupiah(tx.actualAmount)}
              </div>
              <div class="text-xs text-stone-600">
                {formatDateId(tx.transactionMonth)} • {instrumentLabels[tx.instrument] || tx.instrument}
              </div>
            </div>
            <span class="px-2.5 py-1 rounded-lg text-xs font-semibold border {badge.class}">
              {badge.label}
            </span>
          </div>

          <div class="text-xs text-stone-700 space-y-1">
            <div>Penabung: <strong class="text-stone-900">{tx.saver || "Mempelai Bersama (CPP & CPW)"}</strong></div>
            {#if tx.notes}
              <div class="bg-stone-50 px-3 py-2 rounded-lg border border-stone-200 text-stone-700">
                {tx.notes}
              </div>
            {/if}
          </div>

          <div class="flex items-center gap-2 pt-1">
            <button
              type="button"
              onclick={() => onOpenHistory(tx)}
              class="min-h-[44px] flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-stone-300 bg-white text-xs font-semibold text-stone-800"
            >
              <History class="w-4 h-4" aria-hidden="true" />
              <span>Riwayat Edit</span>
            </button>
            <button
              type="button"
              onclick={() => onEditTx(tx)}
              aria-label="Ubah setoran"
              class="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-stone-300 bg-white text-stone-800"
            >
              <Pencil class="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onclick={() => onDeleteTx(tx)}
              aria-label="Hapus setoran"
              class="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-stone-300 bg-white text-rose-700"
            >
              <Trash2 class="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </article>
      {/each}
    </div>

    <!-- Desktop Table View (md+) -->
    <div class="hidden md:block bg-[#fefefe] rounded-2xl border border-stone-200 overflow-x-auto">
      <table class="w-full text-left text-sm border-collapse">
        <thead class="bg-stone-100 text-stone-700 border-b border-stone-200 text-xs font-semibold">
          <tr>
            <th class="px-4 py-3">Tanggal</th>
            <th class="px-4 py-3">Penabung</th>
            <th class="px-4 py-3">Wadah</th>
            <th class="px-4 py-3">Jenis</th>
            <th class="px-4 py-3">Nominal</th>
            <th class="px-4 py-3">Catatan</th>
            <th class="px-4 py-3 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-stone-100">
          {#each transactions as tx}
            {@const badge = depositTypeBadges[tx.depositType] || depositTypeBadges.mandatory}
            {@const isLoss = tx.depositType === "investment_loss"}
            <tr class="hover:bg-stone-50">
              <td class="px-4 py-3 whitespace-nowrap font-medium text-stone-900">
                {formatDateId(tx.transactionMonth)}
              </td>
              <td class="px-4 py-3 text-stone-700">
                {tx.saver || "Mempelai Bersama (CPP & CPW)"}
              </td>
              <td class="px-4 py-3 whitespace-nowrap text-stone-700">
                {instrumentLabels[tx.instrument] || tx.instrument}
              </td>
              <td class="px-4 py-3 whitespace-nowrap">
                <span class="px-2.5 py-1 rounded-lg text-xs font-semibold border {badge.class}">
                  {badge.label}
                </span>
              </td>
              <td class="px-4 py-3 whitespace-nowrap font-bold tabular-nums {isLoss ? 'text-rose-800' : 'text-emerald-800'}">
                {isLoss ? "-" : "+"}{formatRupiah(tx.actualAmount)}
              </td>
              <td class="px-4 py-3 text-stone-600 max-w-[240px] truncate">
                {tx.notes || "-"}
              </td>
              <td class="px-4 py-3 text-right whitespace-nowrap">
                <div class="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onclick={() => onOpenHistory(tx)}
                    aria-label="Lihat riwayat perubahan"
                    class="min-h-[38px] min-w-[38px] inline-flex items-center justify-center text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-lg"
                  >
                    <History class="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onclick={() => onEditTx(tx)}
                    aria-label="Ubah catatan"
                    class="min-h-[38px] min-w-[38px] inline-flex items-center justify-center text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-lg"
                  >
                    <Pencil class="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onclick={() => onDeleteTx(tx)}
                    aria-label="Hapus catatan"
                    class="min-h-[38px] min-w-[38px] inline-flex items-center justify-center text-rose-700 hover:bg-rose-50 rounded-lg"
                  >
                    <Trash2 class="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
</div>
