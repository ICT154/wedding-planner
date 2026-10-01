<script lang="ts">
  import { formatRupiah } from "@wedding/shared-utils";
  import { invalidateAll } from "$app/navigation";
  	import Plus from 'lucide-svelte/icons/plus';
	import AlertCircle from 'lucide-svelte/icons/alert-circle';
	import CreditCard from 'lucide-svelte/icons/credit-card';
	import FolderPlus from 'lucide-svelte/icons/folder-plus';

  let { data } = $props();

  // Modal states
  let showCategoryModal = $state(false);
  let showItemModal = $state(false);
  let showPaymentModal = $state(false);

  let selectedItem = $state<any>(null);

  // Category Form
  let newCatName = $state("");
  let newCatPlanned = $state(0);

  // Item Form
  let newItemCategoryId = $state("");
  let newItemName = $state("");
  let newItemPlanned = $state(0);
  let newItemNegotiated = $state<number | null>(null);
  let newItemVendorId = $state("");
  let newItemDueDate = $state("");
  let newItemNotes = $state("");

  // Payment Form
  let payAmount = $state(0);
  let payType: "deposit" | "installment" | "full" = $state("deposit");
  let payDate = $state(new Date().toISOString().split("T")[0]);
  let payPayer = $state("");
  let payMethod = $state("Transfer Bank");
  let payNotes = $state("");
  let payOverride = $state(false);
  let payError = $state("");

  let isSubmitting = $state(false);

  async function handleCreateCategory(e: SubmitEvent) {
    e.preventDefault();
    isSubmitting = true;
    try {
      const res = await fetch(
        `/api/weddings/${data.weddingId}/budget/categories`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: newCatName,
            plannedAmount: newCatPlanned,
          }),
        },
      );
      if (res.ok) {
        showCategoryModal = false;
        newCatName = "";
        newCatPlanned = 0;
        await invalidateAll();
      }
    } finally {
      isSubmitting = false;
    }
  }

  async function handleCreateItem(e: SubmitEvent) {
    e.preventDefault();
    isSubmitting = true;
    try {
      const res = await fetch(`/api/weddings/${data.weddingId}/budget/items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId: newItemCategoryId,
          name: newItemName,
          plannedCost: newItemPlanned,
          negotiatedCost: newItemNegotiated || undefined,
          vendorId: newItemVendorId || undefined,
          paymentDueDate: newItemDueDate || undefined,
          notes: newItemNotes || undefined,
        }),
      });
      if (res.ok) {
        showItemModal = false;
        newItemName = "";
        newItemPlanned = 0;
        newItemNegotiated = null;
        await invalidateAll();
      }
    } finally {
      isSubmitting = false;
    }
  }

  async function handleRecordPayment(e: SubmitEvent) {
    e.preventDefault();
    payError = "";
    isSubmitting = true;

    try {
      const res = await fetch(
        `/api/weddings/${data.weddingId}/budget/items/${selectedItem.id}/payments`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            amount: payAmount,
            paymentType: payType,
            paymentDate: payDate,
            payer: payPayer || undefined,
            paymentMethod: payMethod || undefined,
            notes: payNotes || undefined,
            override: payOverride,
          }),
        },
      );

      const json = await res.json();
      if (!res.ok) {
        payError = json.error?.message || "Gagal mencatat pembayaran";
        return;
      }

      showPaymentModal = false;
      selectedItem = null;
      payAmount = 0;
      payOverride = false;
      await invalidateAll();
    } finally {
      isSubmitting = false;
    }
  }

  function openPaymentModal(item: any) {
    selectedItem = item;
    payAmount = (item.negotiatedCost ?? item.plannedCost) - item.paidAmount;
    if (payAmount <= 0) payAmount = 1000000;
    payError = "";
    payOverride = false;
    showPaymentModal = true;
  }
</script>

<div class="space-y-6">
  <!-- Header & Actions -->
  <div
    class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
  >
    <div>
      <h1 class="text-2xl font-bold tracking-tight text-stone-900">
        Alokasi Anggaran & Pengeluaran
      </h1>
      <p class="text-xs text-stone-500 mt-1">
        Pengawasan bertahap alokasi anggaran: Planned &rarr; Committed &rarr;
        Paid
      </p>
    </div>

    <div class="flex space-x-2">
      <button
        onclick={() => (showCategoryModal = true)}
        class="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-stone-200 text-xs font-semibold text-stone-700 rounded-lg shadow-2xs hover:bg-stone-50 transition-colors cursor-pointer"
      >
        <FolderPlus class="w-3.5 h-3.5 text-stone-500" />
        <span>Kategori Baru</span>
      </button>
      <button
        onclick={() => {
          newItemCategoryId = data.categories[0]?.id || "";
          showItemModal = true;
        }}
        class="inline-flex items-center gap-1.5 px-4 py-2 bg-stone-900 hover:bg-stone-800 text-xs font-semibold text-white rounded-lg shadow-2xs transition-colors cursor-pointer"
      >
        <Plus class="w-3.5 h-3.5" />
        <span>Tambah Item Budget</span>
      </button>
    </div>
  </div>

  <!-- Top Metric Summary Cards -->
  {#if data.summary}
    {@const s = data.summary.summary}
    <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      <div class="bg-white p-3.5 rounded-xl border border-stone-200 shadow-2xs">
        <div class="text-[11px] text-stone-500">Planned Budget</div>
        <div class="text-xs font-bold text-stone-900 mt-0.5 tabular-nums">
          {formatRupiah(s.planned)}
        </div>
      </div>
      <div class="bg-white p-3.5 rounded-xl border border-stone-200 shadow-2xs">
        <div class="text-[11px] text-stone-500">Committed (Deal)</div>
        <div class="text-xs font-bold text-stone-900 mt-0.5 tabular-nums">
          {formatRupiah(s.committed)}
        </div>
      </div>
      <div class="bg-white p-3.5 rounded-xl border border-stone-200 shadow-2xs">
        <div class="text-[11px] text-emerald-700 font-medium">
          Paid (Terbayar)
        </div>
        <div class="text-xs font-bold text-emerald-700 mt-0.5 tabular-nums">
          {formatRupiah(s.paid)}
        </div>
      </div>
      <div class="bg-white p-3.5 rounded-xl border border-stone-200 shadow-2xs">
        <div class="text-[11px] text-stone-500">Sisa Tagihan</div>
        <div class="text-xs font-bold text-stone-900 mt-0.5 tabular-nums">
          {formatRupiah(s.remaining)}
        </div>
      </div>
      <div class="bg-white p-3.5 rounded-xl border border-stone-200 shadow-2xs">
        <div class="text-[11px] text-stone-500">
          Cadangan ({s.contingencyPercentage}%)
        </div>
        <div class="text-xs font-medium text-stone-600 mt-0.5 tabular-nums">
          {formatRupiah(s.contingencyFund)}
        </div>
      </div>
      <div class="bg-white p-3.5 rounded-xl border border-stone-200 shadow-2xs">
        <div
          class="text-[11px] {s.variance > 0
            ? 'text-rose-700'
            : 'text-stone-500'}"
        >
          Selisih Variance
        </div>
        <div
          class="text-xs font-bold {s.variance > 0
            ? 'text-rose-700'
            : 'text-stone-900'} mt-0.5 tabular-nums"
        >
          {s.variance > 0
            ? `+${formatRupiah(s.variance)}`
            : formatRupiah(s.variance)}
        </div>
      </div>
    </div>
  {/if}

  <!-- Budget Categories & Items Table -->
  <div class="space-y-5">
    {#if data.categories.length === 0}
      <div class="bg-white rounded-xl p-8 text-center border border-stone-200">
        <p class="text-sm text-stone-500">
          Belum ada kategori budget. Buat kategori terlebih dahulu.
        </p>
      </div>
    {:else}
      {#each data.categories as cat}
        {@const catItems = data.items.filter(
          (i: any) => i.categoryId === cat.id,
        )}
        <div
          class="bg-white rounded-xl border border-stone-200 shadow-2xs overflow-hidden"
        >
          <div
            class="bg-stone-50 px-5 py-3 border-b border-stone-200 flex justify-between items-center"
          >
            <div class="flex items-center space-x-2">
              <span class="font-semibold text-xs tracking-tight text-stone-900"
                >{cat.name}</span
              >
              <span class="text-[11px] text-stone-400"
                >({catItems.length} item)</span
              >
            </div>
            <div class="text-xs font-medium text-stone-600 tabular-nums">
              Alokasi: {formatRupiah(cat.plannedAmount)}
            </div>
          </div>

          {#if catItems.length === 0}
            <div class="p-4 text-center text-xs text-stone-400">
              Belum ada rincian item pengeluaran di kategori ini.
            </div>
          {:else}
            <div class="overflow-x-auto">
              <table class="w-full text-left text-xs">
                <thead
                  class="bg-stone-50/50 text-stone-500 border-b border-stone-100 uppercase text-[10px]"
                >
                  <tr>
                    <th class="px-5 py-2.5 font-medium">Item</th>
                    <th class="px-4 py-2.5 font-medium">Planned</th>
                    <th class="px-4 py-2.5 font-medium">Committed</th>
                    <th class="px-4 py-2.5 font-medium">Paid</th>
                    <th class="px-4 py-2.5 font-medium">Sisa</th>
                    <th class="px-4 py-2.5 font-medium">Status</th>
                    <th class="px-4 py-2.5 text-right font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-stone-100">
                  {#each catItems as item}
                    {@const sisa =
                      (item.negotiatedCost ?? item.plannedCost) -
                      item.paidAmount}
                    <tr class="hover:bg-stone-50/70 transition-colors">
                      <td class="px-5 py-3 font-medium text-stone-900">
                        {item.name}
                        {#if item.isOverBudget}
                          <span
                            class="ml-1.5 px-1.5 py-0.5 bg-rose-50 text-rose-700 border border-rose-200 text-[9px] rounded font-semibold"
                          >
                            OVER
                          </span>
                        {/if}
                      </td>
                      <td class="px-4 py-3 text-stone-500 tabular-nums"
                        >{formatRupiah(item.plannedCost)}</td
                      >
                      <td
                        class="px-4 py-3 font-medium text-stone-800 tabular-nums"
                      >
                        {item.negotiatedCost != null
                          ? formatRupiah(item.negotiatedCost)
                          : "-"}
                      </td>
                      <td
                        class="px-4 py-3 font-semibold text-emerald-700 tabular-nums"
                        >{formatRupiah(item.paidAmount)}</td
                      >
                      <td
                        class="px-4 py-3 font-bold text-stone-900 tabular-nums"
                        >{formatRupiah(Math.max(0, sisa))}</td
                      >
                      <td class="px-4 py-3">
                        <span
                          class="px-2 py-0.5 rounded text-[10px] font-medium uppercase tracking-wider {item.paymentStatus ===
                          'paid'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : item.paymentStatus === 'partial'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-stone-100 text-stone-600'}"
                        >
                          {item.paymentStatus}
                        </span>
                      </td>
                      <td class="px-4 py-3 text-right">
                        <button
                          onclick={() => openPaymentModal(item)}
                          class="inline-flex items-center gap-1 px-2.5 py-1 bg-stone-100 text-stone-800 hover:bg-stone-200 font-medium rounded text-[11px] transition-colors cursor-pointer"
                        >
                          <CreditCard class="w-3 h-3 text-stone-500" />
                          <span>Bayar</span>
                        </button>
                      </td>
                    </tr>
                  {/each}
                </tbody>
              </table>
            </div>
          {/if}
        </div>
      {/each}
    {/if}
  </div>
</div>

<!-- Modal Create Category -->
{#if showCategoryModal}
  <div
    class="fixed inset-0 bg-stone-900/40 flex items-center justify-center p-4 z-50"
  >
    <div
      class="bg-white rounded-xl max-w-sm w-full p-6 space-y-4 shadow-xl border border-stone-200"
    >
      <h3 class="font-bold text-sm text-stone-900">Tambah Kategori Budget</h3>
      <form onsubmit={handleCreateCategory} class="space-y-3">
        <div>
          <label
            for="catName"
            class="block text-xs font-medium text-stone-700 mb-1"
            >Nama Kategori</label
          >
          <input
            id="catName"
            type="text"
            bind:value={newCatName}
            required
            placeholder="cth. Venue & Gedung"
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          />
        </div>
        <div>
          <label
            for="catPlan"
            class="block text-xs font-medium text-stone-700 mb-1"
            >Alokasi Anggaran (Rp)</label
          >
          <input
            id="catPlan"
            type="number"
            bind:value={newCatPlanned}
            min="0"
            required
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          />
        </div>
        <div class="flex justify-end space-x-2 pt-2">
          <button
            type="button"
            onclick={() => (showCategoryModal = false)}
            class="px-3 py-1.5 text-xs text-stone-600 rounded-lg border border-stone-200"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            class="px-4 py-1.5 text-xs font-semibold text-white bg-stone-900 hover:bg-stone-800 rounded-lg"
          >
            Simpan Kategori
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}

<!-- Modal Create Item -->
{#if showItemModal}
  <div
    class="fixed inset-0 bg-stone-900/40 flex items-center justify-center p-4 z-50"
  >
    <div
      class="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl border border-stone-200"
    >
      <h3 class="font-bold text-sm text-stone-900">Tambah Item Pengeluaran</h3>
      <form onsubmit={handleCreateItem} class="space-y-3">
        <div>
          <label
            for="itemCat"
            class="block text-xs font-medium text-stone-700 mb-1"
            >Kategori</label
          >
          <select
            id="itemCat"
            bind:value={newItemCategoryId}
            required
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          >
            {#each data.categories as c}
              <option value={c.id}>{c.name}</option>
            {/each}
          </select>
        </div>
        <div>
          <label
            for="itemName"
            class="block text-xs font-medium text-stone-700 mb-1"
            >Nama Item</label
          >
          <input
            id="itemName"
            type="text"
            bind:value={newItemName}
            required
            placeholder="cth. Sewa Gedung Resepsi"
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label
              for="itemPlan"
              class="block text-xs font-medium text-stone-700 mb-1"
              >Biaya Rencana (Rp)</label
            >
            <input
              id="itemPlan"
              type="number"
              bind:value={newItemPlanned}
              min="0"
              required
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            />
          </div>
          <div>
            <label
              for="itemDeal"
              class="block text-xs font-medium text-stone-700 mb-1"
              >Biaya Deal / DP</label
            >
            <input
              id="itemDeal"
              type="number"
              bind:value={newItemNegotiated}
              min="0"
              placeholder="Jika sudah deal"
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            />
          </div>
        </div>
        <div>
          <label
            for="itemDue"
            class="block text-xs font-medium text-stone-700 mb-1"
            >Batas Waktu Pelunasan</label
          >
          <input
            id="itemDue"
            type="date"
            bind:value={newItemDueDate}
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          />
        </div>
        <div class="flex justify-end space-x-2 pt-2">
          <button
            type="button"
            onclick={() => (showItemModal = false)}
            class="px-3 py-1.5 text-xs text-stone-600 rounded-lg border border-stone-200"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            class="px-4 py-1.5 text-xs font-semibold text-white bg-stone-900 hover:bg-stone-800 rounded-lg"
          >
            Simpan Item
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}

<!-- Modal Record Payment -->
{#if showPaymentModal && selectedItem}
  <div
    class="fixed inset-0 bg-stone-900/40 flex items-center justify-center p-4 z-50"
  >
    <div
      class="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl border border-stone-200"
    >
      <div>
        <h3 class="font-bold text-sm text-stone-900">Catat Pembayaran</h3>
        <p class="text-xs text-stone-500 mt-0.5">Item: {selectedItem.name}</p>
      </div>

      {#if payError}
        <div
          class="p-3 bg-rose-50 text-rose-800 text-xs rounded-lg border border-rose-200 flex items-center gap-1.5"
        >
          <AlertCircle class="w-4 h-4 shrink-0 text-rose-600" />
          <span>{payError}</span>
        </div>
      {/if}

      <form onsubmit={handleRecordPayment} class="space-y-3">
        <div>
          <label
            for="payAmt"
            class="block text-xs font-medium text-stone-700 mb-1"
            >Nominal Pembayaran (Rp)</label
          >
          <input
            id="payAmt"
            type="number"
            bind:value={payAmount}
            min="1"
            required
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label
              for="payT"
              class="block text-xs font-medium text-stone-700 mb-1"
              >Tipe Pembayaran</label
            >
            <select
              id="payT"
              bind:value={payType}
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            >
              <option value="deposit">Deposit / DP</option>
              <option value="installment">Cicilan / Tahap</option>
              <option value="full">Pelunasan Penuh</option>
            </select>
          </div>
          <div>
            <label
              for="payD"
              class="block text-xs font-medium text-stone-700 mb-1"
              >Tanggal Bayar</label
            >
            <input
              id="payD"
              type="date"
              bind:value={payDate}
              required
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            />
          </div>
        </div>
        <div>
          <label
            for="payP"
            class="block text-xs font-medium text-stone-700 mb-1"
            >Pihak Pembayar (Payer)</label
          >
          <input
            id="payP"
            type="text"
            bind:value={payPayer}
            placeholder="cth. Mempelai Pria"
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          />
        </div>

        <div
          class="p-3 bg-stone-50 rounded-lg border border-stone-200 flex items-start space-x-2"
        >
          <input
            id="overrideCheck"
            type="checkbox"
            bind:checked={payOverride}
            class="mt-0.5"
          />
          <label for="overrideCheck" class="text-xs text-stone-600">
            Konfirmasi override jika pembayaran ini melebihi kesepakatan harga
            deal.
          </label>
        </div>

        <div class="flex justify-end space-x-2 pt-2">
          <button
            type="button"
            onclick={() => (showPaymentModal = false)}
            class="px-3 py-1.5 text-xs text-stone-600 rounded-lg border border-stone-200"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            class="px-4 py-1.5 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-700 rounded-lg"
          >
            Simpan Pembayaran
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}
