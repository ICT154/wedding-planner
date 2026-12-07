<script lang="ts">
  import { formatRupiah, formatDateId } from "@wedding/shared-utils";
  import ModalSheet from "$lib/components/ui/ModalSheet.svelte";
  import ToastBanner from "$lib/components/ui/ToastBanner.svelte";
  import StateView from "$lib/components/ui/StateView.svelte";
  import CurrencyInput from "$lib/components/CurrencyInput.svelte";
  import RotateCcw from "lucide-svelte/icons/rotate-ccw";

  interface Props {
    saverOptions: readonly string[];
    isSubmitting: boolean;
    // Goal modal
    showGoalModal: boolean;
    targetInput: number;
    currentInput: number;
    startDateInput: string;
    goalErrorMsg: string;
    onCloseGoal: () => void;
    onSaveGoal: (e: SubmitEvent) => void;
    // Add Tx modal
    showTxModal: boolean;
    txDepositType: "mandatory" | "extra" | "investment_gain" | "investment_loss";
    txInstrument: "bank" | "gold" | "mutual_fund" | "deposit" | "cash" | "other";
    txSaver: string;
    txMonth: string;
    txActual: number;
    txNotes: string;
    txErrorMsg: string;
    onCloseTx: () => void;
    onSaveTx: (e: SubmitEvent) => void;
    // Edit Tx modal
    showEditModal: boolean;
    editTxDepositType: "mandatory" | "extra" | "investment_gain" | "investment_loss";
    editTxInstrument: "bank" | "gold" | "mutual_fund" | "deposit" | "cash" | "other";
    editTxSaver: string;
    editTxMonth: string;
    editTxActual: number;
    editTxNotes: string;
    editTxErrorMsg: string;
    onCloseEdit: () => void;
    onUpdateTx: (e: SubmitEvent) => void;
    // History modal
    showHistoryModal: boolean;
    historyLoading: boolean;
    historyErrorMsg: string;
    txHistoryData: any;
    onCloseHistory: () => void;
    getFieldDiffs: (oldVal: any, newVal: any) => Array<{ label: string; oldFormatted: string; newFormatted: string }>;
    // Deleted modal
    showDeletedModal: boolean;
    deletedLoading: boolean;
    deletedErrorMsg: string;
    deletedLogs: any[];
    restoringLogId: string | null;
    onCloseDeleted: () => void;
    onRestoreTx: (logId: string) => void;
  }

  let {
    saverOptions,
    isSubmitting,
    showGoalModal = $bindable(),
    targetInput = $bindable(),
    currentInput = $bindable(),
    startDateInput = $bindable(),
    goalErrorMsg,
    onCloseGoal,
    onSaveGoal,
    showTxModal = $bindable(),
    txDepositType = $bindable(),
    txInstrument = $bindable(),
    txSaver = $bindable(),
    txMonth = $bindable(),
    txActual = $bindable(),
    txNotes = $bindable(),
    txErrorMsg,
    onCloseTx,
    onSaveTx,
    showEditModal = $bindable(),
    editTxDepositType = $bindable(),
    editTxInstrument = $bindable(),
    editTxSaver = $bindable(),
    editTxMonth = $bindable(),
    editTxActual = $bindable(),
    editTxNotes = $bindable(),
    editTxErrorMsg,
    onCloseEdit,
    onUpdateTx,
    showHistoryModal,
    historyLoading,
    historyErrorMsg,
    txHistoryData,
    onCloseHistory,
    getFieldDiffs,
    showDeletedModal,
    deletedLoading,
    deletedErrorMsg,
    deletedLogs,
    restoringLogId,
    onCloseDeleted,
    onRestoreTx,
  }: Props = $props();
</script>

<!-- Modal: Atur Target Tabungan -->
<ModalSheet
  open={showGoalModal}
  title="Atur Target Tabungan"
  subtitle="Tentukan total dana yang ingin dikumpulkan hingga Hari H."
  maxWidth="max-w-md"
  onclose={onCloseGoal}
>
  <ToastBanner message={goalErrorMsg} tone="error" />

  <form onsubmit={onSaveGoal} class="space-y-4">
    <div>
      <label for="gTarget" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Target Total Tabungan (Rp)
      </label>
      <CurrencyInput id="gTarget" bind:value={targetInput} required />
    </div>

    <div>
      <label for="gCurrent" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Saldo Awal yang Sudah Ada (Rp)
      </label>
      <CurrencyInput id="gCurrent" bind:value={currentInput} required />
    </div>

    <div>
      <label for="gStart" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Tanggal Mulai Menabung
      </label>
      <input
        id="gStart"
        type="date"
        bind:value={startDateInput}
        required
        class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
      />
    </div>

    <div class="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
      <button
        type="button"
        onclick={onCloseGoal}
        class="min-h-[44px] px-4 py-2 text-sm font-semibold text-stone-700 rounded-xl border border-stone-300 hover:bg-stone-50"
      >
        Batal
      </button>
      <button
        type="submit"
        disabled={isSubmitting}
        class="min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-stone-900 hover:bg-stone-800 disabled:opacity-50 rounded-xl"
      >
        {isSubmitting ? "Menyimpan..." : "Simpan Target"}
      </button>
    </div>
  </form>
</ModalSheet>

<!-- Modal: Catat Tabungan Baru -->
<ModalSheet
  open={showTxModal}
  title="Catat Tabungan / Penyesuaian"
  subtitle="Masukkan jumlah uang yang ditabung beserta tempat menyimpannya."
  maxWidth="max-w-md"
  onclose={onCloseTx}
>
  <ToastBanner message={txErrorMsg} tone="error" />

  <form onsubmit={onSaveTx} class="space-y-4">
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label for="txType" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Jenis Catatan
        </label>
        <select
          id="txType"
          bind:value={txDepositType}
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        >
          <option value="mandatory">Tabungan Rutin Bulanan</option>
          <option value="extra">Uang Tambahan / Bonus</option>
          <option value="investment_gain">Kenaikan Nilai (Emas/RD)</option>
          <option value="investment_loss">Penurunan Nilai (Emas/RD)</option>
        </select>
      </div>

      <div>
        <label for="txInst" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Disimpan di Mana?
        </label>
        <select
          id="txInst"
          bind:value={txInstrument}
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        >
          <option value="bank">Rekening Bank</option>
          <option value="gold">Emas Batangan</option>
          <option value="mutual_fund">Reksadana</option>
          <option value="deposit">Deposito</option>
          <option value="cash">Uang Tunai</option>
          <option value="other">Lainnya</option>
        </select>
      </div>
    </div>

    <div>
      <label for="txSaver" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Siapa yang Menabung?
      </label>
      <select
        id="txSaver"
        bind:value={txSaver}
        class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
      >
        {#each saverOptions as opt}
          <option value={opt}>{opt}</option>
        {/each}
      </select>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label for="txM" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Tanggal
        </label>
        <input
          id="txM"
          type="date"
          bind:value={txMonth}
          required
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        />
      </div>

      <div>
        <label for="txA" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Jumlah (Rp)
        </label>
        <CurrencyInput id="txA" bind:value={txActual} required />
      </div>
    </div>

    <div>
      <label for="txN" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Catatan (Opsional)
      </label>
      <input
        id="txN"
        type="text"
        bind:value={txNotes}
        placeholder="Contoh: Setoran rutin gaji bulan ini"
        class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
      />
    </div>

    <div class="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
      <button
        type="button"
        onclick={onCloseTx}
        class="min-h-[44px] px-4 py-2 text-sm font-semibold text-stone-700 rounded-xl border border-stone-300 hover:bg-stone-50"
      >
        Batal
      </button>
      <button
        type="submit"
        disabled={isSubmitting}
        class="min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-stone-900 hover:bg-stone-800 disabled:opacity-50 rounded-xl"
      >
        {isSubmitting ? "Menyimpan..." : "Simpan Tabungan"}
      </button>
    </div>
  </form>
</ModalSheet>

<!-- Modal: Edit Catatan Tabungan -->
<ModalSheet
  open={showEditModal}
  title="Ubah Catatan Tabungan"
  maxWidth="max-w-md"
  onclose={onCloseEdit}
>
  <ToastBanner message={editTxErrorMsg} tone="error" />

  <form onsubmit={onUpdateTx} class="space-y-4">
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label for="editTxType" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Jenis Catatan
        </label>
        <select
          id="editTxType"
          bind:value={editTxDepositType}
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        >
          <option value="mandatory">Tabungan Rutin Bulanan</option>
          <option value="extra">Uang Tambahan / Bonus</option>
          <option value="investment_gain">Kenaikan Nilai</option>
          <option value="investment_loss">Penurunan Nilai</option>
        </select>
      </div>

      <div>
        <label for="editTxInst" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Wadah Simpan
        </label>
        <select
          id="editTxInst"
          bind:value={editTxInstrument}
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        >
          <option value="bank">Rekening Bank</option>
          <option value="gold">Emas Batangan</option>
          <option value="mutual_fund">Reksadana</option>
          <option value="deposit">Deposito</option>
          <option value="cash">Uang Tunai</option>
          <option value="other">Lainnya</option>
        </select>
      </div>
    </div>

    <div>
      <label for="editTxSaver" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Penabung
      </label>
      <select
        id="editTxSaver"
        bind:value={editTxSaver}
        class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
      >
        {#each saverOptions as opt}
          <option value={opt}>{opt}</option>
        {/each}
      </select>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label for="editTxM" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Tanggal
        </label>
        <input
          id="editTxM"
          type="date"
          bind:value={editTxMonth}
          required
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        />
      </div>

      <div>
        <label for="editTxA" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Jumlah (Rp)
        </label>
        <CurrencyInput id="editTxA" bind:value={editTxActual} required />
      </div>
    </div>

    <div>
      <label for="editTxN" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Catatan
      </label>
      <input
        id="editTxN"
        type="text"
        bind:value={editTxNotes}
        class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
      />
    </div>

    <div class="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
      <button
        type="button"
        onclick={onCloseEdit}
        class="min-h-[44px] px-4 py-2 text-sm font-semibold text-stone-700 rounded-xl border border-stone-300 hover:bg-stone-50"
      >
        Batal
      </button>
      <button
        type="submit"
        disabled={isSubmitting}
        class="min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-stone-900 hover:bg-stone-800 disabled:opacity-50 rounded-xl"
      >
        {isSubmitting ? "Menyimpan..." : "Simpan Perubahan"}
      </button>
    </div>
  </form>
</ModalSheet>

<!-- Modal: Riwayat Perubahan Transaksi -->
<ModalSheet
  open={showHistoryModal}
  title="Riwayat Perubahan Catatan"
  maxWidth="max-w-lg"
  onclose={onCloseHistory}
>
  {#if historyLoading}
    <StateView variant="loading" title="Memuat riwayat perubahan..." />
  {:else if historyErrorMsg}
    <StateView variant="error" title="Gagal memuat riwayat" description={historyErrorMsg} />
  {:else if !txHistoryData?.logs || txHistoryData.logs.length === 0}
    <StateView
      variant="empty"
      title="Belum ada riwayat perubahan"
      description="Catatan ini belum pernah diubah sejak dibuat."
    />
  {:else}
    <div class="space-y-3">
      {#each txHistoryData.logs as log}
        {@const diffs = getFieldDiffs(log.oldValues, log.newValues)}
        <div class="p-3.5 rounded-xl bg-stone-50 border border-stone-200 space-y-2 text-xs">
          <div class="flex justify-between items-center gap-2">
            <span class="font-bold text-stone-900">{log.userName || "Pengguna"}</span>
            <span class="text-stone-600">{formatDateId(log.createdAt)}</span>
          </div>
          {#if diffs.length > 0}
            <div class="space-y-1">
              {#each diffs as d}
                <div class="text-stone-700">
                  <span class="font-semibold">{d.label}:</span>
                  {d.oldFormatted} &rarr; <strong>{d.newFormatted}</strong>
                </div>
              {/each}
            </div>
          {:else}
            <div class="text-stone-600">Aktivitas: {log.action}</div>
          {/if}
        </div>
      {/each}
    </div>
  {/if}
</ModalSheet>

<!-- Modal: Data Dihapus / Pulihkan -->
<ModalSheet
  open={showDeletedModal}
  title="Catatan Tabungan yang Dihapus"
  subtitle="Pulihkan catatan jika sebelumnya terhapus tanpa sengaja."
  maxWidth="max-w-lg"
  onclose={onCloseDeleted}
>
  {#if deletedLoading}
    <StateView variant="loading" title="Memuat data terhapus..." />
  {:else if deletedErrorMsg}
    <StateView variant="error" title="Gagal memuat data" description={deletedErrorMsg} />
  {:else if deletedLogs.length === 0}
    <StateView
      variant="empty"
      title="Tidak ada catatan yang dihapus"
      description="Semua catatan tabungan Anda masih aktif."
    />
  {:else}
    <div class="space-y-3">
      {#each deletedLogs as log}
        {@const val = log.oldValues || {}}
        <div class="p-3.5 rounded-xl bg-stone-50 border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div class="space-y-0.5">
            <div class="font-bold text-stone-900 tabular-nums">
              {formatRupiah(Number(val.actualAmount || 0))}
            </div>
            <div class="text-stone-600">
              {val.saver || "Mempelai Bersama"} • Dihapus {formatDateId(log.createdAt)}
            </div>
            {#if val.notes}
              <div class="text-stone-600 italic">{val.notes}</div>
            {/if}
          </div>
          <button
            type="button"
            disabled={restoringLogId === log.id}
            onclick={() => onRestoreTx(log.id)}
            class="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-semibold disabled:opacity-50"
          >
            <RotateCcw class="w-3.5 h-3.5" aria-hidden="true" />
            <span>{restoringLogId === log.id ? "Memulihkan..." : "Pulihkan"}</span>
          </button>
        </div>
      {/each}
    </div>
  {/if}
</ModalSheet>
