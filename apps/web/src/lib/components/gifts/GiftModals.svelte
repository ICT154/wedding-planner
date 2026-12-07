<script lang="ts">
  import { formatRupiah } from "@wedding/shared-utils";
  import { parseUserAgent } from "$lib/utils/userAgent";
  import CurrencyInput from "$lib/components/CurrencyInput.svelte";
  import ModalSheet from "$lib/components/ui/ModalSheet.svelte";
  import StateView from "$lib/components/ui/StateView.svelte";
  import ToastBanner from "$lib/components/ui/ToastBanner.svelte";

  import Banknote from "lucide-svelte/icons/banknote";
  import CreditCard from "lucide-svelte/icons/credit-card";
  import Package from "lucide-svelte/icons/package";
  import Clock from "lucide-svelte/icons/clock";
  import User from "lucide-svelte/icons/user";
  import Globe from "lucide-svelte/icons/globe";
  import Smartphone from "lucide-svelte/icons/smartphone";
  import Tablet from "lucide-svelte/icons/tablet";
  import Monitor from "lucide-svelte/icons/monitor";
  import EyeOff from "lucide-svelte/icons/eye-off";
  import RotateCcw from "lucide-svelte/icons/rotate-ccw";

  interface Props {
    guestGroups: any[];
    showFormModal: boolean;
    isEditing: boolean;
    isAnonymous: boolean;
    selectedGroupId: string;
    giverName: string;
    giftType: "cash" | "transfer" | "physical_gift";
    amount: number;
    giftDescription: string;
    bankDestination: string;
    receivedBy: string;
    notes: string;
    feedbackMessage: string;
    isSubmitting: boolean;
    onCloseForm: () => void;
    onToggleAnonymous: () => void;
    onSelectGroup: (groupId: string) => void;
    onSubmitForm: (e: SubmitEvent) => void;

    showHistoryModal: boolean;
    selectedGiftForHistory: any | null;
    giftHistoryData: { gift: any; logs: any[] } | null;
    historyLoading: boolean;
    historyErrorMsg: string;
    onCloseHistory: () => void;

    showDeletedModal: boolean;
    deletedLogs: any[];
    deletedLoading: boolean;
    deletedErrorMsg: string;
    restoringLogId: string | null;
    onCloseDeleted: () => void;
    onRequestRestore: (logId: string, label: string) => void;
  }

  let {
    guestGroups,
    showFormModal,
    isEditing,
    isAnonymous = $bindable(),
    selectedGroupId = $bindable(),
    giverName = $bindable(),
    giftType = $bindable(),
    amount = $bindable(),
    giftDescription = $bindable(),
    bankDestination = $bindable(),
    receivedBy = $bindable(),
    notes = $bindable(),
    feedbackMessage,
    isSubmitting,
    onCloseForm,
    onToggleAnonymous,
    onSelectGroup,
    onSubmitForm,
    showHistoryModal,
    selectedGiftForHistory,
    giftHistoryData,
    historyLoading,
    historyErrorMsg,
    onCloseHistory,
    showDeletedModal,
    deletedLogs,
    deletedLoading,
    deletedErrorMsg,
    restoringLogId,
    onCloseDeleted,
    onRequestRestore,
  }: Props = $props();

  const GIFT_TYPE_OPTIONS: Array<{
    value: "cash" | "transfer" | "physical_gift";
    label: string;
    hint: string;
  }> = [
    { value: "cash", label: "Amplop Tunai", hint: "Uang tunai di kotak" },
    { value: "transfer", label: "Transfer / QRIS", hint: "Masuk rekening bank" },
    { value: "physical_gift", label: "Kado Barang", hint: "Bingkisan fisik" },
  ];

  function getFieldDiffs(oldVal: any, newVal: any) {
    if (!oldVal && !newVal) return [];
    const diffs: Array<{ label: string; oldFormatted: string; newFormatted: string }> = [];

    if (oldVal?.giverName !== undefined && newVal?.giverName !== undefined && oldVal.giverName !== newVal.giverName) {
      diffs.push({
        label: "Nama Pemberi",
        oldFormatted: oldVal.giverName || "-",
        newFormatted: newVal.giverName || "-",
      });
    }

    if (oldVal?.giftType !== undefined && newVal?.giftType !== undefined && oldVal.giftType !== newVal.giftType) {
      const typeLabel: Record<string, string> = {
        cash: "Amplop Tunai",
        transfer: "Transfer / QRIS",
        physical_gift: "Kado Barang",
      };
      diffs.push({
        label: "Jenis Tanda Kasih",
        oldFormatted: typeLabel[oldVal.giftType] || oldVal.giftType,
        newFormatted: typeLabel[newVal.giftType] || newVal.giftType,
      });
    }

    const oldAmt = oldVal?.amount !== undefined ? Number(oldVal.amount) : null;
    const newAmt = newVal?.amount !== undefined ? Number(newVal.amount) : null;
    if (oldAmt !== null && newAmt !== null && oldAmt !== newAmt) {
      diffs.push({
        label: "Nominal",
        oldFormatted: formatRupiah(oldAmt),
        newFormatted: formatRupiah(newAmt),
      });
    }

    if (
      oldVal?.giftDescription !== undefined &&
      newVal?.giftDescription !== undefined &&
      oldVal.giftDescription !== newVal.giftDescription
    ) {
      diffs.push({
        label: "Deskripsi Kado",
        oldFormatted: oldVal.giftDescription || "-",
        newFormatted: newVal.giftDescription || "-",
      });
    }

    if (
      oldVal?.bankDestination !== undefined &&
      newVal?.bankDestination !== undefined &&
      oldVal.bankDestination !== newVal.bankDestination
    ) {
      diffs.push({
        label: "Bank / Saluran",
        oldFormatted: oldVal.bankDestination || "-",
        newFormatted: newVal.bankDestination || "-",
      });
    }

    if (oldVal?.receivedBy !== undefined && newVal?.receivedBy !== undefined && oldVal.receivedBy !== newVal.receivedBy) {
      diffs.push({
        label: "Penerima",
        oldFormatted: oldVal.receivedBy || "-",
        newFormatted: newVal.receivedBy || "-",
      });
    }

    if (oldVal?.notes !== undefined && newVal?.notes !== undefined && oldVal.notes !== newVal.notes) {
      diffs.push({
        label: "Catatan",
        oldFormatted: oldVal.notes || "-",
        newFormatted: newVal.notes || "-",
      });
    }

    return diffs;
  }

  function formatAuditTime(dateValue: string | Date): string {
    return `${new Date(dateValue).toLocaleString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })} WIB`;
  }
</script>

<!-- Modal Tambah / Edit Tanda Kasih -->
<ModalSheet
  open={showFormModal}
  title={isEditing ? "Edit Catatan Tanda Kasih" : "Catat Tanda Kasih Baru"}
  subtitle="Simpan catatan amplop, transfer rekening/QRIS, atau kado barang dari tamu."
  maxWidth="max-w-lg"
  onclose={onCloseForm}
>
  <form id="gift-form" onsubmit={onSubmitForm} class="space-y-4">
    {#if feedbackMessage}
      <ToastBanner message={feedbackMessage} tone="error" />
    {/if}

    <!-- Pilihan Pemberi Anonim -->
    <label
      class="flex items-start gap-3 p-3.5 rounded-xl border border-stone-200 bg-[#faf6ed] cursor-pointer min-h-[44px]"
    >
      <input
        type="checkbox"
        bind:checked={isAnonymous}
        onchange={onToggleAnonymous}
        class="mt-0.5 h-5 w-5 rounded border-stone-400 text-[#2c3834] focus:ring-[#2c3834]"
      />
      <div class="space-y-0.5">
        <span class="text-sm font-semibold text-stone-900 flex items-center gap-1.5">
          <EyeOff class="w-4 h-4 text-[#735d33]" aria-hidden="true" />
          Pemberi Tanpa Nama (Anonim)
        </span>
        <span class="block text-xs text-stone-600 leading-relaxed">
          Centang jika amplop tidak mencantumkan nama pengirim.
        </span>
      </div>
    </label>

    <!-- Hubungkan ke Kelompok Tamu -->
    {#if !isAnonymous}
      <div class="space-y-1.5">
        <label for="gift-group" class="block text-sm font-semibold text-stone-900">
          Hubungkan dengan Daftar Tamu (Opsional)
        </label>
        <select
          id="gift-group"
          value={selectedGroupId}
          onchange={(e) => onSelectGroup((e.currentTarget as HTMLSelectElement).value)}
          class="w-full min-h-[44px] px-3.5 py-2.5 bg-[#fefefe] border border-stone-300 rounded-xl text-base sm:text-sm text-stone-900"
        >
          <option value="">Tamu di luar daftar / isi nama manual</option>
          {#each guestGroups as group}
            <option value={group.id}>{group.groupName}</option>
          {/each}
        </select>
      </div>
    {/if}

    <!-- Nama Pemberi -->
    <div class="space-y-1.5">
      <label for="gift-giver-name" class="block text-sm font-semibold text-stone-900">
        Nama Pemberi <span class="text-rose-700">*</span>
      </label>
      <input
        id="gift-giver-name"
        type="text"
        required
        bind:value={giverName}
        placeholder={isAnonymous ? "Anonim / Hamba Allah" : "Contoh: Bpk. Budi Santoso & Keluarga"}
        class="w-full min-h-[44px] px-3.5 py-2.5 bg-[#fefefe] border border-stone-300 rounded-xl text-base sm:text-sm text-stone-900"
      />
    </div>

    <!-- Jenis Tanda Kasih -->
    <fieldset class="space-y-2">
      <legend class="text-sm font-semibold text-stone-900">Jenis Tanda Kasih</legend>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {#each GIFT_TYPE_OPTIONS as opt}
          {@const selected = giftType === opt.value}
          <label
            class="flex sm:flex-col items-center sm:items-start gap-3 sm:gap-1 p-3 rounded-xl border min-h-[44px] cursor-pointer transition-colors {selected
              ? 'bg-[#2c3834] text-white border-[#2c3834]'
              : 'bg-[#fefefe] text-stone-800 border-stone-300 hover:bg-stone-50'}"
          >
            <input
              type="radio"
              name="giftType"
              value={opt.value}
              bind:group={giftType}
              class="sr-only"
            />
            <span class="flex items-center gap-1.5 text-sm font-semibold">
              {#if opt.value === "cash"}
                <Banknote class="w-4 h-4 shrink-0" aria-hidden="true" />
              {:else if opt.value === "transfer"}
                <CreditCard class="w-4 h-4 shrink-0" aria-hidden="true" />
              {:else}
                <Package class="w-4 h-4 shrink-0" aria-hidden="true" />
              {/if}
              <span>{opt.label}</span>
            </span>
            <span class="text-xs {selected ? 'text-stone-200' : 'text-stone-600'}">
              {opt.hint}
            </span>
          </label>
        {/each}
      </div>
    </fieldset>

    <!-- Nominal atau Keterangan Barang -->
    {#if giftType === "physical_gift"}
      <div class="space-y-1.5">
        <label for="gift-description" class="block text-sm font-semibold text-stone-900">
          Nama / Rincian Barang <span class="text-rose-700">*</span>
        </label>
        <input
          id="gift-description"
          type="text"
          required
          bind:value={giftDescription}
          placeholder="Contoh: Set Peralatan Masak / Sprei King"
          class="w-full min-h-[44px] px-3.5 py-2.5 bg-[#fefefe] border border-stone-300 rounded-xl text-base sm:text-sm text-stone-900"
        />
      </div>
    {:else}
      <div class="space-y-1.5">
        <label for="gift-amount" class="block text-sm font-semibold text-stone-900">
          Nominal (Rp) <span class="text-rose-700">*</span>
        </label>
        <CurrencyInput
          id="gift-amount"
          bind:value={amount}
          required
          min={0}
          placeholder="100.000"
        />
      </div>

      {#if giftType === "transfer"}
        <div class="space-y-1.5">
          <label for="gift-bank" class="block text-sm font-semibold text-stone-900">
            Bank / Saluran Tujuan
          </label>
          <input
            id="gift-bank"
            type="text"
            bind:value={bankDestination}
            placeholder="Contoh: BCA / Mandiri / QRIS"
            class="w-full min-h-[44px] px-3.5 py-2.5 bg-[#fefefe] border border-stone-300 rounded-xl text-base sm:text-sm text-stone-900"
          />
        </div>
      {/if}
    {/if}

    <!-- Detail Tambahan (Opsional) -->
    <details class="rounded-xl border border-stone-200 bg-stone-50/70 p-3.5" open={Boolean(receivedBy || notes)}>
      <summary class="text-sm font-semibold text-stone-800 cursor-pointer select-none">
        Detail Tambahan: Penerima & Nomor Amplop (Opsional)
      </summary>
      <div class="mt-3 space-y-3">
        <div class="space-y-1.5">
          <label for="gift-received-by" class="block text-sm font-medium text-stone-800">
            Dicatat / Diterima Oleh
          </label>
          <input
            id="gift-received-by"
            type="text"
            bind:value={receivedBy}
            placeholder="Contoh: Adik / Ibu / Panitia Meja 1"
            class="w-full min-h-[44px] px-3.5 py-2 bg-[#fefefe] border border-stone-300 rounded-xl text-base sm:text-sm text-stone-900"
          />
        </div>
        <div class="space-y-1.5">
          <label for="gift-notes" class="block text-sm font-medium text-stone-800">
            Nomor Amplop / Catatan
          </label>
          <textarea
            id="gift-notes"
            rows="2"
            bind:value={notes}
            placeholder="Contoh: Amplop no. 14, berisi doa dan pesan"
            class="w-full px-3.5 py-2.5 bg-[#fefefe] border border-stone-300 rounded-xl text-base sm:text-sm text-stone-900"
          ></textarea>
        </div>
      </div>
    </details>
  </form>

  {#snippet footer()}
    <button
      type="button"
      onclick={onCloseForm}
      class="min-h-[44px] px-4 py-2.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-sm font-semibold text-stone-800 transition-colors"
    >
      Batal
    </button>
    <button
      type="submit"
      form="gift-form"
      disabled={isSubmitting}
      class="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#2c3834] hover:bg-[#15211b] text-white text-sm font-semibold transition-colors disabled:opacity-50"
    >
      {isSubmitting ? "Menyimpan..." : isEditing ? "Simpan Perubahan" : "Simpan Catatan"}
    </button>
  {/snippet}
</ModalSheet>

<!-- Modal Riwayat Perubahan -->
<ModalSheet
  open={showHistoryModal}
  title="Riwayat Perubahan Catatan"
  subtitle={selectedGiftForHistory
    ? `${selectedGiftForHistory.giverName} (${
        selectedGiftForHistory.giftType === "physical_gift"
          ? selectedGiftForHistory.giftDescription || "Kado Barang"
          : formatRupiah(selectedGiftForHistory.amount ?? 0)
      })`
    : undefined}
  maxWidth="max-w-2xl"
  onclose={onCloseHistory}
>
  {#if historyLoading}
    <StateView
      variant="loading"
      title="Memuat riwayat perubahan"
      description="Sedang mengambil catatan perubahan data tanda kasih ini."
    />
  {:else if historyErrorMsg}
    <StateView variant="error" title="Gagal memuat riwayat" description={historyErrorMsg} />
  {:else if giftHistoryData}
    {@const updateLogs = giftHistoryData.logs.filter((l) => l.action === "gift.update")}
    <div class="rounded-xl bg-[#faf6ed] border border-stone-200 px-4 py-3 text-sm text-stone-800 font-medium">
      {#if updateLogs.length === 0}
        Data ini belum pernah diubah sejak pertama dicatat.
      {:else}
        Tercatat {updateLogs.length} kali perubahan pada data ini.
      {/if}
    </div>

    {#if giftHistoryData.logs.length === 0}
      <StateView
        variant="empty"
        title="Belum ada log aktivitas"
        description="Belum ada catatan pembuatan maupun perubahan untuk data ini."
      />
    {:else}
      <div class="space-y-3">
        {#each giftHistoryData.logs as log}
          {@const parsedUa = parseUserAgent(log.userAgent)}
          {@const diffs = log.action === "gift.update" ? getFieldDiffs(log.oldValues, log.newValues) : []}
          <article class="rounded-xl border border-stone-200 bg-[#fefefe] p-4 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-stone-100 text-xs">
              <div class="flex flex-wrap items-center gap-2">
                {#if log.action === "gift.update"}
                  <span class="px-2.5 py-1 rounded-md font-semibold bg-[#faf6ed] text-[#735d33] border border-stone-300">
                    Perubahan Data
                  </span>
                {:else if log.action === "gift.restore"}
                  <span class="px-2.5 py-1 rounded-md font-semibold bg-emerald-50 text-emerald-900 border border-emerald-200">
                    Dipulihkan
                  </span>
                {:else if log.action === "gift.create"}
                  <span class="px-2.5 py-1 rounded-md font-semibold bg-stone-100 text-stone-900 border border-stone-300">
                    Catatan Pertama
                  </span>
                {:else}
                  <span class="px-2.5 py-1 rounded-md font-semibold bg-stone-100 text-stone-800">
                    {log.action}
                  </span>
                {/if}
                <span class="inline-flex items-center gap-1 text-stone-600">
                  <Clock class="w-3.5 h-3.5" aria-hidden="true" />
                  {formatAuditTime(log.createdAt)}
                </span>
              </div>

              <span class="inline-flex items-center gap-1 text-stone-700">
                <User class="w-3.5 h-3.5 text-stone-500" aria-hidden="true" />
                <strong>{log.userName || "Pengguna"}</strong>
              </span>
            </div>

            {#if log.action === "gift.update"}
              {#if diffs.length > 0}
                <div class="space-y-1.5">
                  <p class="text-xs font-semibold text-stone-700">Nilai yang diubah:</p>
                  {#each diffs as diff}
                    <div class="p-2.5 rounded-lg bg-stone-50 border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs">
                      <span class="font-medium text-stone-700">{diff.label}</span>
                      <div class="flex flex-wrap items-center gap-2">
                        <span class="line-through text-rose-800 bg-rose-50 px-2 py-0.5 rounded">
                          {diff.oldFormatted}
                        </span>
                        <span class="text-stone-500">menjadi</span>
                        <span class="font-semibold text-emerald-900 bg-emerald-50 px-2 py-0.5 rounded">
                          {diff.newFormatted}
                        </span>
                      </div>
                    </div>
                  {/each}
                </div>
              {:else}
                <p class="text-xs text-stone-600">Catatan disimpan ulang tanpa perubahan nilai utama.</p>
              {/if}
            {:else if log.action === "gift.create"}
              <p class="text-xs text-stone-600">Catatan awal dibuat pada waktu tersebut.</p>
            {/if}

            <details class="text-xs text-stone-600 pt-1">
              <summary class="cursor-pointer font-medium text-stone-700 hover:text-stone-900 select-none">
                Info Perangkat & Alamat IP
              </summary>
              <div class="mt-2 p-2.5 rounded-lg bg-stone-50 border border-stone-200 space-y-1.5">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-stone-200 font-mono text-stone-800">
                    <Globe class="w-3.5 h-3.5 text-[#735d33]" aria-hidden="true" />
                    IP: {log.ipAddress || "127.0.0.1"}
                  </span>
                  <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-stone-200 text-stone-800">
                    {#if parsedUa.deviceType === "Mobile"}
                      <Smartphone class="w-3.5 h-3.5 text-[#2c3834]" aria-hidden="true" />
                    {:else if parsedUa.deviceType === "Tablet"}
                      <Tablet class="w-3.5 h-3.5 text-[#735d33]" aria-hidden="true" />
                    {:else}
                      <Monitor class="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                    {/if}
                    {parsedUa.summary}
                  </span>
                </div>
              </div>
            </details>
          </article>
        {/each}
      </div>
    {/if}
  {/if}

  {#snippet footer()}
    <button
      type="button"
      onclick={onCloseHistory}
      class="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#2c3834] hover:bg-[#15211b] text-white text-sm font-semibold transition-colors"
    >
      Tutup
    </button>
  {/snippet}
</ModalSheet>

<!-- Modal Data Tanda Kasih Terhapus -->
<ModalSheet
  open={showDeletedModal}
  title="Catatan yang Pernah Dihapus"
  subtitle="Catatan terhapus tetap disimpan aman dan bisa dipulihkan kapan saja."
  maxWidth="max-w-2xl"
  onclose={onCloseDeleted}
>
  {#if deletedLoading}
    <StateView
      variant="loading"
      title="Memuat daftar catatan terhapus"
      description="Sedang memeriksa arsip catatan tanda kasih."
    />
  {:else if deletedErrorMsg}
    <StateView variant="error" title="Gagal memuat arsip" description={deletedErrorMsg} />
  {:else if deletedLogs.length === 0}
    <StateView
      variant="empty"
      title="Tidak ada catatan yang dihapus"
      description="Semua catatan amplop dan kado saat ini masih aktif di daftar utama."
    />
  {:else}
    <p class="text-sm text-stone-600 font-medium">
      Ditemukan {deletedLogs.length} catatan terhapus yang dapat dipulihkan:
    </p>
    <div class="space-y-3">
      {#each deletedLogs as log}
        {@const old = log.oldValues || {}}
        {@const parsedUa = parseUserAgent(log.userAgent)}
        <article class="rounded-xl border border-stone-200 bg-[#fefefe] p-4 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-stone-100 text-xs">
            <div class="flex flex-wrap items-center gap-2">
              <span class="px-2.5 py-0.5 rounded-md font-semibold bg-rose-50 text-rose-800 border border-rose-200">
                Dihapus
              </span>
              <span class="inline-flex items-center gap-1 text-stone-600">
                <Clock class="w-3.5 h-3.5" aria-hidden="true" />
                {formatAuditTime(log.createdAt)}
              </span>
            </div>
            <span class="inline-flex items-center gap-1 text-stone-700">
              <User class="w-3.5 h-3.5 text-stone-500" aria-hidden="true" />
              Oleh: <strong>{log.userName || "Pengguna"}</strong>
            </span>
          </div>

          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-stone-50 rounded-xl p-3.5 border border-stone-200">
            <div class="space-y-1 min-w-0">
              <div class="font-bold text-stone-900 text-sm break-words">
                {old.giverName || "Anonim / Hamba Allah"}
              </div>
              <div class="text-xs text-stone-700">
                {#if old.giftType === "cash"}
                  <span class="font-bold text-emerald-800 tabular-nums">{formatRupiah(Number(old.amount) || 0)}</span> (Amplop Tunai)
                {:else if old.giftType === "transfer"}
                  <span class="font-bold text-blue-800 tabular-nums">{formatRupiah(Number(old.amount) || 0)}</span> (Transfer {old.bankDestination || "Bank"})
                {:else}
                  <span class="font-semibold text-[#735d33]">{old.giftDescription || "Kado Barang"}</span>
                {/if}
                {#if old.receivedBy}
                  <span class="text-stone-600"> | Diterima: {old.receivedBy}</span>
                {/if}
              </div>
              {#if old.notes}
                <p class="text-xs text-stone-600">Catatan: {old.notes}</p>
              {/if}
            </div>

            <button
              type="button"
              disabled={restoringLogId === log.id}
              onclick={() => onRequestRestore(log.id, old.giverName || "Anonim / Hamba Allah")}
              class="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50 transition-colors"
            >
              <RotateCcw class="w-4 h-4" aria-hidden="true" />
              <span>{restoringLogId === log.id ? "Memulihkan..." : "Pulihkan"}</span>
            </button>
          </div>

          <details class="text-xs text-stone-600">
            <summary class="cursor-pointer font-medium text-stone-700 hover:text-stone-900 select-none">
              Info Perangkat ({parsedUa.summary})
            </summary>
            <p class="mt-1.5 text-xs font-mono text-stone-700">IP: {log.ipAddress || "127.0.0.1"}</p>
          </details>
        </article>
      {/each}
    </div>
  {/if}

  {#snippet footer()}
    <button
      type="button"
      onclick={onCloseDeleted}
      class="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#2c3834] hover:bg-[#15211b] text-white text-sm font-semibold transition-colors"
    >
      Tutup
    </button>
  {/snippet}
</ModalSheet>
