<script lang="ts">
  import ModalSheet from "$lib/components/ui/ModalSheet.svelte";
  import ToastBanner from "$lib/components/ui/ToastBanner.svelte";
  import CurrencyInput from "$lib/components/CurrencyInput.svelte";
  import ChevronDown from "lucide-svelte/icons/chevron-down";

  interface Props {
    categories: any[];
    vendors: any[];
    payerOptions: string[];
    paymentMethods: string[];
    // Category modal
    showCategoryModal: boolean;
    editingCategoryId: string | null;
    categoryName: string;
    categoryPlanned: number;
    categoryError: string;
    isSavingCategory: boolean;
    onCloseCategory: () => void;
    onSaveCategory: (e: SubmitEvent) => void;
    // Item modal
    showItemModal: boolean;
    editingItemId: string | null;
    itemCategoryId: string;
    itemName: string;
    itemPlanned: number;
    itemNegotiated: number | null;
    itemVendorId: string;
    itemDueDate: string;
    itemPayer: string;
    itemNotes: string;
    itemError: string;
    isSavingItem: boolean;
    onCloseItem: () => void;
    onSaveItem: (e: SubmitEvent) => void;
    // Payment modal
    showPaymentModal: boolean;
    editingPaymentId: string | null;
    paymentTargetItem: any;
    payAmount: number;
    payType: "deposit" | "installment" | "full";
    payDate: string;
    payPayer: string;
    payMethod: string;
    payNotes: string;
    payOverride: boolean;
    payError: string;
    isSavingPayment: boolean;
    onClosePayment: () => void;
    onSavePayment: (e: SubmitEvent) => void;
  }

  let {
    categories,
    vendors,
    payerOptions,
    paymentMethods,
    showCategoryModal = $bindable(),
    editingCategoryId,
    categoryName = $bindable(),
    categoryPlanned = $bindable(),
    categoryError,
    isSavingCategory,
    onCloseCategory,
    onSaveCategory,
    showItemModal = $bindable(),
    editingItemId,
    itemCategoryId = $bindable(),
    itemName = $bindable(),
    itemPlanned = $bindable(),
    itemNegotiated = $bindable(),
    itemVendorId = $bindable(),
    itemDueDate = $bindable(),
    itemPayer = $bindable(),
    itemNotes = $bindable(),
    itemError,
    isSavingItem,
    onCloseItem,
    onSaveItem,
    showPaymentModal = $bindable(),
    editingPaymentId,
    paymentTargetItem,
    payAmount = $bindable(),
    payType = $bindable(),
    payDate = $bindable(),
    payPayer = $bindable(),
    payMethod = $bindable(),
    payNotes = $bindable(),
    payOverride = $bindable(),
    payError,
    isSavingPayment,
    onClosePayment,
    onSavePayment,
  }: Props = $props();

  let showOptionalItemFields = $state(false);
</script>

<!-- Modal 1: Kategori Anggaran -->
<ModalSheet
  open={showCategoryModal}
  title={editingCategoryId ? "Ubah Kategori Biaya" : "Tambah Kategori Biaya"}
  subtitle="Kelompokkan pengeluaran seperti Gedung, Katering, atau Rias."
  maxWidth="max-w-md"
  onclose={onCloseCategory}
>
  <ToastBanner message={categoryError} tone="error" />

  <form onsubmit={onSaveCategory} class="space-y-4">
    <div>
      <label for="catName" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Nama Kategori <span class="text-rose-700">*</span>
      </label>
      <input
        id="catName"
        type="text"
        bind:value={categoryName}
        required
        placeholder="Contoh: Gedung & Katering"
        class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
      />
    </div>

    <div>
      <label for="catPlan" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Batas Rencana Anggaran (Rp) <span class="text-rose-700">*</span>
      </label>
      <CurrencyInput id="catPlan" bind:value={categoryPlanned} required />
    </div>

    <div class="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
      <button
        type="button"
        onclick={onCloseCategory}
        class="min-h-[44px] px-4 py-2 text-sm font-semibold text-stone-700 rounded-xl border border-stone-300 hover:bg-stone-50"
      >
        Batal
      </button>
      <button
        type="submit"
        disabled={isSavingCategory}
        class="min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-stone-900 hover:bg-stone-800 disabled:opacity-50 rounded-xl"
      >
        {isSavingCategory ? "Menyimpan..." : "Simpan Kategori"}
      </button>
    </div>
  </form>
</ModalSheet>

<!-- Modal 2: Item Pengeluaran -->
<ModalSheet
  open={showItemModal}
  title={editingItemId ? "Ubah Rincian Pengeluaran" : "Tambah Pengeluaran Baru"}
  subtitle="Isi nama kebutuhan dan perkiraan biayanya."
  maxWidth="max-w-lg"
  onclose={onCloseItem}
>
  <ToastBanner message={itemError} tone="error" />

  <form onsubmit={onSaveItem} class="space-y-4">
    <div>
      <label for="itemCat" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Masuk ke Kategori <span class="text-rose-700">*</span>
      </label>
      <select
        id="itemCat"
        bind:value={itemCategoryId}
        required
        class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
      >
        {#each categories as c}
          <option value={c.id}>{c.name}</option>
        {/each}
      </select>
    </div>

    <div>
      <label for="itemName" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Nama Kebutuhan / Pos Biaya <span class="text-rose-700">*</span>
      </label>
      <input
        id="itemName"
        type="text"
        bind:value={itemName}
        required
        placeholder="Contoh: Sewa Gedung Resepsi"
        class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
      />
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label for="itemPlan" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Perkiraan Biaya (Rencana) <span class="text-rose-700">*</span>
        </label>
        <CurrencyInput id="itemPlan" bind:value={itemPlanned} required />
      </div>

      <div>
        <label for="itemDeal" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Harga Deal Vendor (Jika Sudah Sepakat)
        </label>
        <CurrencyInput
          id="itemDeal"
          bind:value={itemNegotiated}
          placeholder="Kosongkan jika belum deal"
        />
      </div>
    </div>

    <!-- Detail Opsional yang Bisa Dilipat -->
    <div class="border border-stone-200 rounded-xl overflow-hidden">
      <button
        type="button"
        aria-expanded={showOptionalItemFields}
        onclick={() => (showOptionalItemFields = !showOptionalItemFields)}
        class="w-full min-h-[44px] px-4 py-2.5 bg-stone-50 flex items-center justify-between text-sm font-semibold text-stone-800"
      >
        <span>Detail Tambahan (Vendor, Jatuh Tempo, Pembayar)</span>
        <ChevronDown
          class="w-4 h-4 transition-transform {showOptionalItemFields ? 'rotate-180' : ''}"
          aria-hidden="true"
        />
      </button>

      {#if showOptionalItemFields || editingItemId}
        <div class="p-4 space-y-4 border-t border-stone-200 bg-white">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label for="itemVendor" class="block text-sm font-medium text-stone-800 mb-1.5">
                Pilih Vendor (Opsional)
              </label>
              <select
                id="itemVendor"
                bind:value={itemVendorId}
                class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
              >
                <option value="">Urus Sendiri (Tanpa Vendor)</option>
                {#each vendors || [] as v}
                  <option value={v.id}>{v.name} ({v.category})</option>
                {/each}
              </select>
            </div>

            <div>
              <label for="itemPayer" class="block text-sm font-medium text-stone-800 mb-1.5">
                Siapa yang Membayar?
              </label>
              <select
                id="itemPayer"
                bind:value={itemPayer}
                class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
              >
                {#each payerOptions as opt}
                  <option value={opt}>{opt}</option>
                {/each}
                {#if itemPayer && !payerOptions.includes(itemPayer)}
                  <option value={itemPayer}>{itemPayer}</option>
                {/if}
              </select>
            </div>
          </div>

          <div>
            <label for="itemDue" class="block text-sm font-medium text-stone-800 mb-1.5">
              Batas Waktu Pelunasan (Opsional)
            </label>
            <input
              id="itemDue"
              type="date"
              bind:value={itemDueDate}
              class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
            />
          </div>

          <div>
            <label for="itemNotes" class="block text-sm font-medium text-stone-800 mb-1.5">
              Catatan
            </label>
            <textarea
              id="itemNotes"
              rows="2"
              bind:value={itemNotes}
              placeholder="Nomor rekening vendor atau keterangan termin pembayaran..."
              class="w-full px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
            ></textarea>
          </div>
        </div>
      {/if}
    </div>

    <div class="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
      <button
        type="button"
        onclick={onCloseItem}
        class="min-h-[44px] px-4 py-2 text-sm font-semibold text-stone-700 rounded-xl border border-stone-300 hover:bg-stone-50"
      >
        Batal
      </button>
      <button
        type="submit"
        disabled={isSavingItem}
        class="min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-stone-900 hover:bg-stone-800 disabled:opacity-50 rounded-xl"
      >
        {isSavingItem ? "Menyimpan..." : "Simpan Pengeluaran"}
      </button>
    </div>
  </form>
</ModalSheet>

<!-- Modal 3: Catat Pembayaran -->
<ModalSheet
  open={showPaymentModal && Boolean(paymentTargetItem)}
  title={editingPaymentId ? "Ubah Catatan Pembayaran" : "Catat Pembayaran"}
  subtitle={paymentTargetItem ? `Untuk: ${paymentTargetItem.name}` : ""}
  maxWidth="max-w-md"
  onclose={onClosePayment}
>
  <ToastBanner message={payError} tone="error" />

  <form onsubmit={onSavePayment} class="space-y-4">
    <div>
      <label for="payAmt" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Jumlah yang Dibayar (Rp) <span class="text-rose-700">*</span>
      </label>
      <CurrencyInput id="payAmt" bind:value={payAmount} min={1} required />
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label for="payT" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Tahap Pembayaran <span class="text-rose-700">*</span>
        </label>
        <select
          id="payT"
          bind:value={payType}
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        >
          <option value="deposit">Uang Muka (DP)</option>
          <option value="installment">Cicilan / Termin</option>
          <option value="full">Pelunasan</option>
        </select>
      </div>

      <div>
        <label for="payD" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Tanggal Bayar <span class="text-rose-700">*</span>
        </label>
        <input
          id="payD"
          type="date"
          bind:value={payDate}
          required
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        />
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label for="payP" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Dibayar Oleh
        </label>
        <select
          id="payP"
          bind:value={payPayer}
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        >
          {#each payerOptions as opt}
            <option value={opt}>{opt}</option>
          {/each}
          {#if payPayer && !payerOptions.includes(payPayer)}
            <option value={payPayer}>{payPayer}</option>
          {/if}
        </select>
      </div>

      <div>
        <label for="payM" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Cara Bayar
        </label>
        <select
          id="payM"
          bind:value={payMethod}
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        >
          {#each paymentMethods as opt}
            <option value={opt}>{opt}</option>
          {/each}
          {#if payMethod && !paymentMethods.includes(payMethod)}
            <option value={payMethod}>{payMethod}</option>
          {/if}
        </select>
      </div>
    </div>

    <div>
      <label for="payNotes" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Catatan (Opsional)
      </label>
      <input
        id="payNotes"
        type="text"
        bind:value={payNotes}
        placeholder="Contoh: DP 30% via transfer bank"
        class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
      />
    </div>

    <label class="p-3 bg-stone-50 rounded-xl border border-stone-200 flex items-start gap-2.5 cursor-pointer">
      <input
        id="overrideCheck"
        type="checkbox"
        bind:checked={payOverride}
        class="mt-1 w-4 h-4"
      />
      <span class="text-xs text-stone-700 leading-relaxed">
        Izinkan pencatatan walaupun total bayar melebihi harga kesepakatan (misal ada biaya tambahan).
      </span>
    </label>

    <div class="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
      <button
        type="button"
        onclick={onClosePayment}
        class="min-h-[44px] px-4 py-2 text-sm font-semibold text-stone-700 rounded-xl border border-stone-300 hover:bg-stone-50"
      >
        Batal
      </button>
      <button
        type="submit"
        disabled={isSavingPayment}
        class="min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-emerald-800 hover:bg-emerald-700 disabled:opacity-50 rounded-xl"
      >
        {isSavingPayment ? "Menyimpan..." : "Simpan Pembayaran"}
      </button>
    </div>
  </form>
</ModalSheet>
