<script lang="ts">
  import {
    formatRupiah,
    formatDateId,
    calcPercentage,
  } from "@wedding/shared-utils";
  import { invalidateAll } from "$app/navigation";
  import CurrencyInput from "$lib/components/CurrencyInput.svelte";
  import Plus from "lucide-svelte/icons/plus";
  import AlertCircle from "lucide-svelte/icons/alert-circle";
  import CreditCard from "lucide-svelte/icons/credit-card";
  import FolderPlus from "lucide-svelte/icons/folder-plus";
  import ChevronDown from "lucide-svelte/icons/chevron-down";
  import ChevronRight from "lucide-svelte/icons/chevron-right";
  import Edit3 from "lucide-svelte/icons/edit-3";
  import Trash2 from "lucide-svelte/icons/trash-2";
  import Clock from "lucide-svelte/icons/clock";
  import Calendar from "lucide-svelte/icons/calendar";
  import Building2 from "lucide-svelte/icons/building-2";
  import Check from "lucide-svelte/icons/check";
  import CheckCircle2 from "lucide-svelte/icons/check-circle-2";
  import User from "lucide-svelte/icons/user";
  import Layers from "lucide-svelte/icons/layers";
  import Info from "lucide-svelte/icons/info";
  import Wallet from "lucide-svelte/icons/wallet";

  let { data } = $props();

  // Expanded subgrid state per item ID
  let expandedItemIds = $state<Record<string, boolean>>({});

  function toggleExpandItem(itemId: string) {
    expandedItemIds[itemId] = !expandedItemIds[itemId];
  }

  // Vendors lookup map
  const vendorsMap = $derived(
    new Map<string, any>((data.vendors || []).map((v: any) => [v.id, v])),
  );

  const PAYER_OPTIONS = [
    "Mempelai Pria (CPP)",
    "Mempelai Wanita (CPW)",
    "Mempelai Bersama (CPP & CPW)",
    "Keluarga Pria",
    "Keluarga Wanita",
    "Lainnya",
  ];

  const PAYMENT_METHODS = [
    "Transfer BCA",
    "Transfer Mandiri",
    "Transfer BRI",
    "Transfer BNI",
    "Transfer BSI",
    "Transfer Bank Lain",
    "Tunai (Cash)",
    "QRIS / E-Wallet",
    "Kartu Kredit",
    "Lainnya",
  ];

  // Derived: Breakdown kontribusi & realisasi pembayaran per Payer
  const payerBreakdown = $derived.by(() => {
    const map: Record<string, { committed: number; paid: number; count: number }> = {};
    for (const item of (data.items || [])) {
      const p = (item.payer || "Belum Ditentukan").trim();
      if (!map[p]) {
        map[p] = { committed: 0, paid: 0, count: 0 };
      }
      const cost = item.negotiatedCost != null ? Number(item.negotiatedCost) : Number(item.plannedCost || 0);
      map[p].committed += cost;
      map[p].paid += Number(item.paidAmount || 0);
      map[p].count += 1;
    }
    return Object.entries(map).map(([payer, val]) => ({
      payer,
      committed: val.committed,
      paid: val.paid,
      remaining: Math.max(0, val.committed - val.paid),
      percent: val.committed > 0 ? Math.min(100, Math.round((val.paid / val.committed) * 100)) : 0,
      count: val.count,
    })).sort((a, b) => b.committed - a.committed);
  });

  // =========================================================================
  // MODAL 1: KATEGORI BUDGET (Create & Edit)
  // =========================================================================
  let showCategoryModal = $state(false);
  let editingCategoryId = $state<string | null>(null);
  let categoryName = $state("");
  let categoryPlanned = $state(0);
  let categoryError = $state("");
  let isSavingCategory = $state(false);

  function openCreateCategoryModal() {
    editingCategoryId = null;
    categoryName = "";
    categoryPlanned = 10000000;
    categoryError = "";
    showCategoryModal = true;
  }

  function openEditCategoryModal(cat: any) {
    editingCategoryId = cat.id;
    categoryName = cat.name;
    categoryPlanned = cat.plannedAmount || 0;
    categoryError = "";
    showCategoryModal = true;
  }

  async function handleSaveCategory(e: SubmitEvent) {
    e.preventDefault();
    if (!categoryName.trim()) {
      categoryError = "Nama kategori tidak boleh kosong";
      return;
    }

    isSavingCategory = true;
    categoryError = "";

    try {
      const url = editingCategoryId
        ? `/api/weddings/${data.weddingId}/budget/categories/${editingCategoryId}`
        : `/api/weddings/${data.weddingId}/budget/categories`;

      const method = editingCategoryId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: categoryName.trim(),
          plannedAmount: categoryPlanned,
        }),
      });

      const json = await res.json().catch(() => null);
      if (res.ok && !json?.error) {
        showCategoryModal = false;
        await invalidateAll();
      } else {
        categoryError = json?.error?.message || "Gagal menyimpan kategori";
      }
    } catch (err: any) {
      categoryError = err?.message || "Terjadi kesalahan koneksi";
    } finally {
      isSavingCategory = false;
    }
  }

  async function handleDeleteCategory(cat: any) {
    const confirmMsg = `Hapus kategori "${cat.name}" beserta seluruh item pengeluaran dan riwayat pembayaran di dalamnya?\n\nTindakan ini tidak dapat dibatalkan.`;
    if (!confirm(confirmMsg)) return;

    try {
      const res = await fetch(
        `/api/weddings/${data.weddingId}/budget/categories/${cat.id}`,
        { method: "DELETE" },
      );
      if (res.ok) {
        await invalidateAll();
      } else {
        const json = await res.json().catch(() => null);
        alert(json?.error?.message || "Gagal menghapus kategori");
      }
    } catch (err: any) {
      alert(err?.message || "Terjadi kesalahan koneksi");
    }
  }

  // =========================================================================
  // MODAL 2: ITEM BUDGET (Create & Edit)
  // =========================================================================
  let showItemModal = $state(false);
  let editingItemId = $state<string | null>(null);
  let itemCategoryId = $state("");
  let itemName = $state("");
  let itemPlanned = $state(5000000);
  let itemNegotiated = $state<number | null>(null);
  let itemVendorId = $state("");
  let itemDueDate = $state("");
  let itemPayer = $state("");
  let itemNotes = $state("");
  let itemError = $state("");
  let isSavingItem = $state(false);

  function openCreateItemModal(defaultCategoryId?: string) {
    editingItemId = null;
    itemCategoryId = defaultCategoryId || data.categories[0]?.id || "";
    itemName = "";
    itemPlanned = 5000000;
    itemNegotiated = null;
    itemVendorId = "";
    itemDueDate = "";
    itemPayer = "Mempelai Bersama (CPP & CPW)";
    itemNotes = "";
    itemError = "";
    showItemModal = true;
  }

  function openEditItemModal(item: any) {
    editingItemId = item.id;
    itemCategoryId = item.categoryId;
    itemName = item.name;
    itemPlanned = item.plannedCost || 0;
    itemNegotiated = item.negotiatedCost != null ? item.negotiatedCost : null;
    itemVendorId = item.vendorId || "";
    itemDueDate = item.paymentDueDate
      ? new Date(item.paymentDueDate).toISOString().split("T")[0]
      : "";
    itemPayer = item.payer || "";
    itemNotes = item.notes || "";
    itemError = "";
    showItemModal = true;
  }

  async function handleSaveItem(e: SubmitEvent) {
    e.preventDefault();
    if (!itemName.trim()) {
      itemError = "Nama item tidak boleh kosong";
      return;
    }
    if (!itemCategoryId) {
      itemError = "Pilih kategori item";
      return;
    }

    isSavingItem = true;
    itemError = "";

    try {
      const url = editingItemId
        ? `/api/weddings/${data.weddingId}/budget/items/${editingItemId}`
        : `/api/weddings/${data.weddingId}/budget/items`;

      const method = editingItemId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId: itemCategoryId,
          name: itemName.trim(),
          plannedCost: itemPlanned,
          negotiatedCost: itemNegotiated != null ? itemNegotiated : null,
          vendorId: itemVendorId ? itemVendorId : null,
          paymentDueDate: itemDueDate ? itemDueDate : null,
          payer: itemPayer ? itemPayer.trim() : null,
          notes: itemNotes ? itemNotes.trim() : null,
        }),
      });

      const json = await res.json().catch(() => null);
      if (res.ok && !json?.error) {
        showItemModal = false;
        await invalidateAll();
      } else {
        itemError = json?.error?.message || "Gagal menyimpan item budget";
      }
    } catch (err: any) {
      itemError = err?.message || "Terjadi kesalahan koneksi";
    } finally {
      isSavingItem = false;
    }
  }

  async function handleDeleteItem(item: any) {
    const confirmMsg = `Hapus item "${item.name}" beserta seluruh catatan riwayat pembayarannya?`;
    if (!confirm(confirmMsg)) return;

    try {
      const res = await fetch(
        `/api/weddings/${data.weddingId}/budget/items/${item.id}`,
        { method: "DELETE" },
      );
      if (res.ok) {
        await invalidateAll();
      } else {
        const json = await res.json().catch(() => null);
        alert(json?.error?.message || "Gagal menghapus item");
      }
    } catch (err: any) {
      alert(err?.message || "Terjadi kesalahan koneksi");
    }
  }

  // =========================================================================
  // MODAL 3: PEMBAYARAN / PAYMENT (Create & Edit)
  // =========================================================================
  let showPaymentModal = $state(false);
  let editingPaymentId = $state<string | null>(null);
  let paymentTargetItem = $state<any>(null);
  let payAmount = $state(0);
  let payType: "deposit" | "installment" | "full" = $state("deposit");
  let payDate = $state(new Date().toISOString().split("T")[0]);
  let payPayer = $state("");
  let payMethod = $state("Transfer Bank");
  let payNotes = $state("");
  let payOverride = $state(false);
  let payError = $state("");
  let isSavingPayment = $state(false);

  function openRecordPaymentModal(item: any) {
    editingPaymentId = null;
    paymentTargetItem = item;
    const refCost = item.negotiatedCost ?? item.plannedCost ?? 0;
    const sisa = Math.max(0, refCost - (item.paidAmount || 0));
    payAmount = sisa > 0 ? sisa : 1000000;
    payType =
      item.paidAmount > 0
        ? sisa <= payAmount
          ? "full"
          : "installment"
        : "deposit";
    payDate = new Date().toISOString().split("T")[0];
    payPayer = item.payer || "Mempelai Bersama (CPP & CPW)";
    payMethod = "Transfer BCA";
    payNotes = "";
    payOverride = false;
    payError = "";
    showPaymentModal = true;
  }

  function openEditPaymentModal(item: any, payment: any) {
    editingPaymentId = payment.id;
    paymentTargetItem = item;
    payAmount = payment.amount;
    payType = payment.paymentType;
    payDate = payment.paymentDate
      ? new Date(payment.paymentDate).toISOString().split("T")[0]
      : new Date().toISOString().split("T")[0];
    payPayer = payment.payer || "";
    payMethod = payment.paymentMethod || "Transfer Bank";
    payNotes = payment.notes || "";
    payOverride = false;
    payError = "";
    showPaymentModal = true;
  }

  async function handleSavePayment(e: SubmitEvent) {
    e.preventDefault();
    if (payAmount <= 0) {
      payError = "Nominal pembayaran harus lebih dari 0";
      return;
    }

    isSavingPayment = true;
    payError = "";

    try {
      const url = editingPaymentId
        ? `/api/weddings/${data.weddingId}/budget/items/${paymentTargetItem.id}/payments/${editingPaymentId}`
        : `/api/weddings/${data.weddingId}/budget/items/${paymentTargetItem.id}/payments`;

      const method = editingPaymentId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: payAmount,
          paymentType: payType,
          paymentDate: payDate,
          payer: payPayer ? payPayer.trim() : undefined,
          paymentMethod: payMethod ? payMethod.trim() : undefined,
          notes: payNotes ? payNotes.trim() : undefined,
          override: payOverride,
        }),
      });

      const json = await res.json().catch(() => null);
      if (res.ok && !json?.error) {
        showPaymentModal = false;
        // Automatically expand the item to show updated history
        expandedItemIds[paymentTargetItem.id] = true;
        paymentTargetItem = null;
        await invalidateAll();
      } else {
        payError = json?.error?.message || "Gagal menyimpan pembayaran";
      }
    } catch (err: any) {
      payError = err?.message || "Terjadi kesalahan koneksi";
    } finally {
      isSavingPayment = false;
    }
  }

  async function handleDeletePayment(item: any, payment: any) {
    const confirmMsg = `Hapus catatan pembayaran sebesar ${formatRupiah(payment.amount)} pada tanggal ${formatDateId(payment.paymentDate)}?\n\nSaldo terbayar item akan diperbarui secara otomatis.`;
    if (!confirm(confirmMsg)) return;

    try {
      const res = await fetch(
        `/api/weddings/${data.weddingId}/budget/items/${item.id}/payments/${payment.id}`,
        { method: "DELETE" },
      );
      if (res.ok) {
        await invalidateAll();
      } else {
        const json = await res.json().catch(() => null);
        alert(json?.error?.message || "Gagal menghapus pembayaran");
      }
    } catch (err: any) {
      alert(err?.message || "Terjadi kesalahan koneksi");
    }
  }

  // =========================================================================
  // HELPER: Perhitungan Batas Waktu Pelunasan & Sisa Hari
  // =========================================================================
  function getDueDateStatus(
    dueDateStr: string | null | undefined,
    paymentStatus: string,
  ) {
    if (paymentStatus === "paid") {
      return {
        label: "Lunas",
        sublabel: dueDateStr ? formatDateId(dueDateStr) : undefined,
        type: "paid" as const,
        colorClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
      };
    }

    if (!dueDateStr) {
      return {
        label: "Belum diatur",
        sublabel: undefined,
        type: "unset" as const,
        colorClass: "bg-stone-100 text-stone-500 border-stone-200",
      };
    }

    const dueDate = new Date(dueDateStr);
    const now = new Date();
    const todayMidnight = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );
    const dueMidnight = new Date(
      dueDate.getFullYear(),
      dueDate.getMonth(),
      dueDate.getDate(),
    );
    const diffDays = Math.round(
      (dueMidnight.getTime() - todayMidnight.getTime()) / (1000 * 60 * 60 * 24),
    );

    const formattedDate = formatDateId(dueDate);

    if (diffDays < 0) {
      const overdueDays = Math.abs(diffDays);
      return {
        label: `Terlambat ${overdueDays} hari`,
        sublabel: formattedDate,
        type: "overdue" as const,
        colorClass: "bg-rose-50 text-rose-700 border-rose-200 font-semibold",
      };
    }

    if (diffDays === 0) {
      return {
        label: "Jatuh tempo hari ini!",
        sublabel: formattedDate,
        type: "today" as const,
        colorClass: "bg-rose-100 text-rose-800 border-rose-300 font-bold",
      };
    }

    if (diffDays <= 7) {
      return {
        label: `Tersisa ${diffDays} hari lagi`,
        sublabel: formattedDate,
        type: "urgent" as const,
        colorClass:
          "bg-amber-100 text-amber-900 border-amber-300 font-semibold",
      };
    }

    if (diffDays <= 30) {
      return {
        label: `Tersisa ${diffDays} hari`,
        sublabel: formattedDate,
        type: "soon" as const,
        colorClass: "bg-amber-50 text-amber-800 border-amber-200",
      };
    }

    return {
      label: `Tersisa ${diffDays} hari`,
      sublabel: formattedDate,
      type: "normal" as const,
      colorClass: "bg-stone-100 text-stone-600 border-stone-200",
    };
  }

  function getPaymentTypeLabel(type: string) {
    switch (type) {
      case "deposit":
        return "Deposit / DP";
      case "installment":
        return "Cicilan / Termin";
      case "full":
        return "Pelunasan";
      default:
        return type;
    }
  }

  // Get unique assigned vendors in a category for the category header badge
  function getCategoryVendors(catItems: any[]) {
    const list: string[] = [];
    for (const item of catItems) {
      const vName = item.vendorName || vendorsMap.get(item.vendorId)?.name;
      if (vName && !list.includes(vName)) {
        list.push(vName);
      }
    }
    return list;
  }
</script>

<svelte:head>
  <title>Budget & Anggaran - Personal Wedding Planner</title>
</svelte:head>

<div class="space-y-6">
  <!-- Header & Actions -->
  <div
    class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 rounded-xl border border-stone-200 shadow-2xs"
  >
    <div>
      <div
        class="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-700 text-[11px] font-medium mb-1.5"
      >
        <Wallet class="w-3.5 h-3.5 text-stone-600" />
        <span>Manajemen Anggaran & Biaya</span>
      </div>
      <h1 class="text-xl sm:text-2xl font-bold tracking-tight text-stone-900">
        Budget & Alokasi Anggaran
      </h1>
      <p class="text-xs text-stone-500 mt-1">
        Pengawasan menyeluruh alokasi anggaran: Rencana (Planned) &rarr;
        Kesepakatan (Committed) &rarr; Terbayar (Paid)
      </p>
    </div>

    <div class="flex items-center gap-2">
      <button
        onclick={openCreateCategoryModal}
        class="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-stone-300 text-xs font-semibold text-stone-700 rounded-lg shadow-2xs hover:bg-stone-50 transition-colors cursor-pointer"
      >
        <FolderPlus class="w-3.5 h-3.5 text-stone-500" />
        <span>Kategori Baru</span>
      </button>
      <button
        onclick={() => openCreateItemModal()}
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
  <div class="space-y-6">
    {#if data.categories.length === 0}
      <div class="bg-white rounded-xl p-8 text-center border border-stone-200">
        <p class="text-sm text-stone-500">
          Belum ada kategori budget. Silakan klik tombol "+ Kategori Baru" untuk
          memulai.
        </p>
      </div>
    {:else}
      {#each data.categories as cat}
        {@const catItems = data.items.filter(
          (i: any) => i.categoryId === cat.id,
        )}
        {@const catVendors = getCategoryVendors(catItems)}
        {@const totalPlannedInCat = catItems.reduce(
          (sum: number, it: any) => sum + (it.plannedCost || 0),
          0,
        )}
        {@const totalPaidInCat = catItems.reduce(
          (sum: number, it: any) => sum + (it.paidAmount || 0),
          0,
        )}

        <div
          class="bg-white rounded-xl border border-stone-200 shadow-2xs overflow-hidden"
        >
          <!-- Category Card Header -->
          <div
            class="bg-stone-50/90 px-5 py-3.5 border-b border-stone-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3"
          >
            <div class="flex items-center gap-2.5 flex-wrap">
              <span class="font-bold text-sm tracking-tight text-stone-900">
                {cat.name}
              </span>
              <span
                class="text-[11px] text-stone-500 bg-white px-2 py-0.5 rounded border border-stone-200 font-mono"
              >
                {catItems.length} item
              </span>

              <!-- Vendor badges inside this category -->
              {#if catVendors.length > 0}
                <div
                  class="hidden md:flex items-center gap-1.5 ml-2 text-[11px] text-stone-600"
                >
                  <Building2 class="w-3.5 h-3.5 text-stone-400" />
                  <span class="truncate max-w-[280px]">
                    Vendor: {catVendors.join(", ")}
                  </span>
                </div>
              {/if}
            </div>

            <!-- Category Right: Planned Alokasi & Action Buttons -->
            <div
              class="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end"
            >
              <div class="text-xs text-stone-600 font-medium tabular-nums">
                Target Alokasi: <strong class="text-stone-900 font-bold"
                  >{formatRupiah(cat.plannedAmount)}</strong
                >
                <span class="text-stone-400 text-[11px] ml-1">
                  (Terpakai: {formatRupiah(totalPlannedInCat)})
                </span>
              </div>

              <div class="flex items-center gap-1 shrink-0">
                <button
                  onclick={() => openCreateItemModal(cat.id)}
                  title="Tambah Item Pengeluaran ke Kategori Ini"
                  class="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-stone-700 bg-white hover:bg-stone-100 rounded-md border border-stone-300 transition-colors cursor-pointer shadow-2xs"
                >
                  <Plus class="w-3 h-3" />
                  <span class="hidden sm:inline">Item</span>
                </button>

                <button
                  onclick={() => openEditCategoryModal(cat)}
                  title="Edit Nama & Target Alokasi Kategori"
                  class="p-1.5 text-stone-500 hover:text-stone-900 hover:bg-stone-200/60 rounded-md transition-colors cursor-pointer"
                >
                  <Edit3 class="w-3.5 h-3.5" />
                </button>

                <button
                  onclick={() => handleDeleteCategory(cat)}
                  title="Hapus Kategori Beserta Seluruh Item"
                  class="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                >
                  <Trash2 class="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {#if catItems.length === 0}
            <div
              class="p-6 text-center text-xs text-stone-400 flex flex-col items-center justify-center gap-2"
            >
              <p>Belum ada rincian item pengeluaran di kategori {cat.name}.</p>
              <button
                onclick={() => openCreateItemModal(cat.id)}
                class="inline-flex items-center gap-1 text-xs text-stone-800 font-semibold hover:underline cursor-pointer"
              >
                <Plus class="w-3.5 h-3.5" />
                <span>Tambah Item Pertama</span>
              </button>
            </div>
          {:else}
            <div class="overflow-x-auto">
              <table class="w-full text-left text-xs border-collapse">
                <thead
                  class="bg-stone-100/60 text-stone-500 border-b border-stone-200 uppercase text-[10px] tracking-wider font-semibold"
                >
                  <tr>
                    <th class="w-7 px-3 py-2.5"></th>
                    <th class="px-3 py-2.5 font-semibold text-stone-700"
                      >Rincian Item & Vendor</th
                    >
                    <th class="px-3 py-2.5 font-semibold text-stone-700"
                      >Biaya Planned</th
                    >
                    <th class="px-3 py-2.5 font-semibold text-stone-700"
                      >Biaya Deal</th
                    >
                    <th class="px-3 py-2.5 font-semibold text-stone-700"
                      >Terbayar</th
                    >
                    <th class="px-3 py-2.5 font-semibold text-stone-700"
                      >Sisa Tagihan</th
                    >
                    <th class="px-3 py-2.5 font-semibold text-stone-700"
                      >Batas Pelunasan & Sisa Waktu</th
                    >
                    <th class="px-3 py-2.5 font-semibold text-stone-700"
                      >Status</th
                    >
                    <th
                      class="px-4 py-2.5 text-right font-semibold text-stone-700"
                      >Aksi</th
                    >
                  </tr>
                </thead>
                <tbody class="divide-y divide-stone-100">
                  {#each catItems as item}
                    {@const sisa =
                      (item.negotiatedCost ?? item.plannedCost) -
                      item.paidAmount}
                    {@const isExpanded = Boolean(expandedItemIds[item.id])}
                    {@const dueInfo = getDueDateStatus(
                      item.paymentDueDate,
                      item.paymentStatus,
                    )}
                    {@const assignedVendor = vendorsMap.get(item.vendorId)}
                    {@const paymentsCount = (item.payments || []).length}

                    <!-- Item Row -->
                    <tr
                      class="hover:bg-stone-50/70 transition-colors {isExpanded
                        ? 'bg-amber-50/20'
                        : ''}"
                    >
                      <!-- Chevron toggle button -->
                      <td class="px-2 py-3 text-center">
                        <button
                          type="button"
                          onclick={() => toggleExpandItem(item.id)}
                          title={isExpanded
                            ? "Tutup Detail Riwayat"
                            : "Buka Detail Riwayat Pembayaran"}
                          class="p-1 text-stone-400 hover:text-stone-800 hover:bg-stone-200/60 rounded transition-colors cursor-pointer"
                        >
                          {#if isExpanded}
                            <ChevronDown
                              class="w-3.5 h-3.5 text-amber-700 stroke-[2.5]"
                            />
                          {:else}
                            <ChevronRight class="w-3.5 h-3.5" />
                          {/if}
                        </button>
                      </td>

                      <!-- Name & Assigned Vendor -->
                      <td class="px-3 py-3">
                        <div class="flex items-center gap-1.5 flex-wrap">
                          <span class="font-bold text-stone-900"
                            >{item.name}</span
                          >
                          {#if item.isOverBudget}
                            <span
                              class="px-1.5 py-0.2 bg-rose-50 text-rose-700 border border-rose-200 text-[9px] rounded font-bold"
                            >
                              OVER
                            </span>
                          {/if}
                        </div>

                        <!-- Vendor Assignment Badge -->
                        <div class="mt-1 flex items-center gap-1.5 text-[11px]">
                          {#if item.vendorId && (assignedVendor || item.vendorName)}
                            <span
                              class="inline-flex items-center gap-1 text-stone-600 bg-stone-100/90 px-1.5 py-0.5 rounded border border-stone-200/80 font-medium"
                            >
                              <Building2 class="w-3 h-3 text-stone-500" />
                              <span
                                >{item.vendorName || assignedVendor?.name}</span
                              >
                            </span>
                          {:else}
                            <span class="text-stone-400 text-[10px] italic">
                              Mandiri (Tanpa Vendor)
                            </span>
                          {/if}
                          {#if item.payer}
                            <span class="text-stone-400 text-[10px]">
                              &bull; Payer: {item.payer}
                            </span>
                          {/if}
                        </div>

                        {#if item.notes}
                          <div class="mt-1.5 text-[11px] text-stone-600 bg-stone-100/80 px-2 py-1 rounded border border-stone-200/70 flex items-start gap-1.5 max-w-sm">
                            <Info class="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
                            <span class="break-words leading-tight">{item.notes}</span>
                          </div>
                        {/if}
                      </td>

                      <!-- Planned -->
                      <td class="px-3 py-3 text-stone-600 tabular-nums">
                        {formatRupiah(item.plannedCost)}
                      </td>

                      <!-- Committed (Deal) -->
                      <td
                        class="px-3 py-3 font-medium text-stone-800 tabular-nums"
                      >
                        {item.negotiatedCost != null
                          ? formatRupiah(item.negotiatedCost)
                          : "-"}
                      </td>

                      <!-- Paid -->
                      <td
                        class="px-3 py-3 font-semibold text-emerald-700 tabular-nums"
                      >
                        <button
                          type="button"
                          onclick={() => toggleExpandItem(item.id)}
                          class="hover:underline flex items-center gap-1 cursor-pointer"
                          title="Klik untuk melihat riwayat pembayaran"
                        >
                          <span>{formatRupiah(item.paidAmount)}</span>
                          {#if paymentsCount > 0}
                            <span class="text-[10px] text-stone-400 font-mono"
                              >({paymentsCount}x)</span
                            >
                          {/if}
                        </button>
                      </td>

                      <!-- Sisa -->
                      <td
                        class="px-3 py-3 font-bold text-stone-900 tabular-nums"
                      >
                        {formatRupiah(Math.max(0, sisa))}
                      </td>

                      <!-- Batas Pelunasan & Sisa Hari (Requirement 4) -->
                      <td class="px-3 py-3">
                        <div class="space-y-0.5">
                          <span
                            class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] border {dueInfo.colorClass}"
                          >
                            {#if dueInfo.type === "paid"}
                              <CheckCircle2 class="w-3 h-3 text-emerald-600" />
                            {:else if dueInfo.type === "overdue" || dueInfo.type === "today"}
                              <AlertCircle class="w-3 h-3 text-rose-600" />
                            {:else if dueInfo.type === "urgent" || dueInfo.type === "soon"}
                              <Clock class="w-3 h-3 text-amber-600" />
                            {/if}
                            <span>{dueInfo.label}</span>
                          </span>

                          {#if dueInfo.sublabel && dueInfo.type !== "paid"}
                            <div class="text-[10px] text-stone-400 pl-0.5">
                              Jatuh tempo: {dueInfo.sublabel}
                            </div>
                          {/if}
                        </div>
                      </td>

                      <!-- Status -->
                      <td class="px-3 py-3">
                        <span
                          class="px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider {item.paymentStatus ===
                          'paid'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : item.paymentStatus === 'partial'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-stone-100 text-stone-600'}"
                        >
                          {item.paymentStatus === "paid"
                            ? "Lunas"
                            : item.paymentStatus === "partial"
                              ? "Sebagian"
                              : "Belum Bayar"}
                        </span>
                      </td>

                      <!-- Actions -->
                      <td class="px-4 py-3 text-right">
                        <div class="inline-flex items-center gap-1">
                          <button
                            onclick={() => openRecordPaymentModal(item)}
                            title="Catat Pembayaran Baru"
                            class="inline-flex items-center gap-1 px-2.5 py-1 bg-stone-900 text-white hover:bg-stone-800 font-semibold rounded text-[11px] transition-colors cursor-pointer shadow-2xs"
                          >
                            <CreditCard class="w-3 h-3" />
                            <span>Bayar</span>
                          </button>

                          <button
                            onclick={() => openEditItemModal(item)}
                            title="Edit Item Budget"
                            class="p-1 text-stone-400 hover:text-stone-900 hover:bg-stone-100 rounded transition-colors cursor-pointer"
                          >
                            <Edit3 class="w-3.5 h-3.5" />
                          </button>

                          <button
                            onclick={() => handleDeleteItem(item)}
                            title="Hapus Item Budget"
                            class="p-1 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                          >
                            <Trash2 class="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>

                    <!-- SUBGRID ROW: Detail Riwayat Pembayaran (Requirement 1) -->
                    {#if isExpanded}
                      <tr
                        class="bg-stone-50/90 border-t border-b border-stone-200/90"
                      >
                        <td colspan="9" class="p-4 sm:p-5">
                          <div
                            class="bg-white rounded-xl p-4 border border-stone-200/90 shadow-2xs space-y-4"
                          >
                            <!-- Subgrid Header: Item Progress & Metadata -->
                            <div
                              class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-stone-100 pb-3"
                            >
                              <div class="space-y-1">
                                <div class="flex items-center gap-2">
                                  <h4 class="font-bold text-xs text-stone-900">
                                    Riwayat Pembayaran: {item.name}
                                  </h4>
                                  <span
                                    class="text-[11px] text-stone-500 bg-stone-100 px-2 py-0.5 rounded font-mono"
                                  >
                                    {paymentsCount} Transaksi
                                  </span>
                                </div>
                                <div
                                  class="text-[11px] text-stone-500 flex items-center gap-3 flex-wrap"
                                >
                                  <span>
                                    Kesepakatan: <strong
                                      >{formatRupiah(
                                        item.negotiatedCost ?? item.plannedCost,
                                      )}</strong
                                    >
                                  </span>
                                  <span>&bull;</span>
                                  <span class="text-emerald-700 font-semibold">
                                    Terbayar: {formatRupiah(item.paidAmount)} ({calcPercentage(
                                      item.paidAmount,
                                      item.negotiatedCost ?? item.plannedCost,
                                    )}%)
                                  </span>
                                  <span>&bull;</span>
                                  <span class="text-stone-700">
                                    Sisa: <strong
                                      >{formatRupiah(Math.max(0, sisa))}</strong
                                    >
                                  </span>
                                </div>
                              </div>

                              <div class="flex items-center gap-2">
                                <button
                                  onclick={() => openRecordPaymentModal(item)}
                                  class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
                                >
                                  <Plus class="w-3.5 h-3.5" />
                                  <span>Catat Pembayaran</span>
                                </button>
                              </div>
                            </div>

                            <!-- Progress Bar -->
                            <div
                              class="w-full bg-stone-100 h-2 rounded-full overflow-hidden border border-stone-200/60"
                            >
                              <div
                                class="bg-emerald-600 h-full rounded-full transition-all duration-500"
                                style="width: {Math.min(
                                  100,
                                  calcPercentage(
                                    item.paidAmount,
                                    item.negotiatedCost ?? item.plannedCost,
                                  ),
                                )}%"
                              ></div>
                            </div>

                            <!-- Payments Table -->
                            {#if !item.payments || item.payments.length === 0}
                              <div
                                class="p-5 text-center text-xs text-stone-400 bg-stone-50/50 rounded-lg border border-dashed border-stone-200"
                              >
                                Belum ada riwayat pembayaran yang dicatat untuk
                                item ini.
                                <br />
                                <button
                                  onclick={() => openRecordPaymentModal(item)}
                                  class="mt-2 inline-flex items-center gap-1 text-emerald-700 font-semibold hover:underline cursor-pointer"
                                >
                                  <Plus class="w-3.5 h-3.5" />
                                  <span
                                    >Catat Pembayaran Pertama (DP / Pelunasan)</span
                                  >
                                </button>
                              </div>
                            {:else}
                              <div class="overflow-x-auto">
                                <table
                                  class="w-full text-left text-xs border border-stone-200/70 rounded-lg overflow-hidden"
                                >
                                  <thead
                                    class="bg-stone-100/80 text-stone-600 text-[10px] uppercase font-semibold"
                                  >
                                    <tr>
                                      <th class="px-3 py-2">Tanggal Bayar</th>
                                      <th class="px-3 py-2">Tahap / Jenis</th>
                                      <th class="px-3 py-2">Nominal (Rp)</th>
                                      <th class="px-3 py-2">Metode Bayar</th>
                                      <th class="px-3 py-2">Pihak Pembayar</th>
                                      <th class="px-3 py-2">Catatan</th>
                                      <th class="px-3 py-2 text-right">Aksi</th>
                                    </tr>
                                  </thead>
                                  <tbody
                                    class="divide-y divide-stone-100 bg-white"
                                  >
                                    {#each item.payments as p}
                                      <tr
                                        class="hover:bg-stone-50/80 transition-colors"
                                      >
                                        <td
                                          class="px-3 py-2.5 font-medium text-stone-800 whitespace-nowrap"
                                        >
                                          {formatDateId(p.paymentDate)}
                                        </td>
                                        <td
                                          class="px-3 py-2.5 whitespace-nowrap"
                                        >
                                          <span
                                            class="px-2 py-0.5 rounded text-[10px] font-semibold border {p.paymentType ===
                                            'full'
                                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                              : p.paymentType === 'deposit'
                                                ? 'bg-blue-50 text-blue-800 border-blue-200'
                                                : 'bg-amber-50 text-amber-800 border-amber-200'}"
                                          >
                                            {getPaymentTypeLabel(p.paymentType)}
                                          </span>
                                        </td>
                                        <td
                                          class="px-3 py-2.5 font-bold text-emerald-700 tabular-nums whitespace-nowrap"
                                        >
                                          {formatRupiah(p.amount)}
                                        </td>
                                        <td
                                          class="px-3 py-2.5 text-stone-600 whitespace-nowrap"
                                        >
                                          {p.paymentMethod || "-"}
                                        </td>
                                        <td
                                          class="px-3 py-2.5 text-stone-600 whitespace-nowrap"
                                        >
                                          {p.payer || "-"}
                                        </td>
                                        <td
                                          class="px-3 py-2.5 text-stone-500 italic max-w-[200px] truncate"
                                        >
                                          {p.notes || "-"}
                                        </td>
                                        <td
                                          class="px-3 py-2.5 text-right whitespace-nowrap"
                                        >
                                          <div
                                            class="inline-flex items-center gap-1"
                                          >
                                            <button
                                              onclick={() =>
                                                openEditPaymentModal(item, p)}
                                              title="Edit Catatan Pembayaran"
                                              class="p-1 text-stone-400 hover:text-stone-800 hover:bg-stone-100 rounded transition-colors cursor-pointer"
                                            >
                                              <Edit3 class="w-3.5 h-3.5" />
                                            </button>
                                            <button
                                              onclick={() =>
                                                handleDeletePayment(item, p)}
                                              title="Hapus Catatan Pembayaran"
                                              class="p-1 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                                            >
                                              <Trash2 class="w-3.5 h-3.5" />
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
                        </td>
                      </tr>
                    {/if}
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

<!-- ========================================================================= -->
<!-- MODAL 1: Tambah / Edit Kategori Budget                                     -->
<!-- ========================================================================= -->
{#if showCategoryModal}
  <div
    class="fixed inset-0 bg-stone-900/40 flex items-center justify-center p-4 z-50"
  >
    <div
      class="bg-white rounded-xl max-w-sm w-full p-6 space-y-4 shadow-xl border border-stone-200"
    >
      <div
        class="flex justify-between items-center border-b border-stone-100 pb-3"
      >
        <h3 class="font-bold text-sm text-stone-900">
          {editingCategoryId
            ? "Edit Kategori Budget"
            : "Tambah Kategori Budget Baru"}
        </h3>
        <button
          onclick={() => (showCategoryModal = false)}
          class="text-stone-400 hover:text-stone-700 cursor-pointer"
        >
          &times;
        </button>
      </div>

      {#if categoryError}
        <div
          class="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2"
        >
          <AlertCircle class="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
          <span>{categoryError}</span>
        </div>
      {/if}

      <form onsubmit={handleSaveCategory} class="space-y-3">
        <div>
          <label
            for="catName"
            class="block text-xs font-medium text-stone-700 mb-1"
          >
            Nama Kategori <span class="text-rose-500">*</span>
          </label>
          <input
            id="catName"
            type="text"
            bind:value={categoryName}
            required
            placeholder="cth. Venue & Gedung / Dekorasi"
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          />
        </div>

        <div>
          <label
            for="catPlan"
            class="block text-xs font-medium text-stone-700 mb-1"
          >
            Target Alokasi Anggaran (Rp) <span class="text-rose-500">*</span>
          </label>
          <CurrencyInput id="catPlan" bind:value={categoryPlanned} required />
        </div>

        <div class="flex justify-end space-x-2 pt-2">
          <button
            type="button"
            onclick={() => (showCategoryModal = false)}
            class="px-3.5 py-1.5 text-xs text-stone-600 rounded-lg border border-stone-200 hover:bg-stone-50 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSavingCategory}
            class="px-4 py-1.5 text-xs font-semibold text-white bg-stone-900 hover:bg-stone-800 disabled:opacity-50 rounded-lg cursor-pointer transition-colors shadow-2xs"
          >
            {isSavingCategory ? "Menyimpan..." : "Simpan Kategori"}
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}

<!-- ========================================================================= -->
<!-- MODAL 2: Tambah / Edit Item Budget                                        -->
<!-- ========================================================================= -->
{#if showItemModal}
  <div
    class="fixed inset-0 bg-stone-900/40 flex items-center justify-center p-4 z-50"
  >
    <div
      class="bg-white rounded-xl max-w-lg w-full p-6 space-y-4 shadow-xl border border-stone-200"
    >
      <div
        class="flex justify-between items-center border-b border-stone-100 pb-3"
      >
        <h3 class="font-bold text-sm text-stone-900">
          {editingItemId
            ? "Edit Item Pengeluaran"
            : "Tambah Item Pengeluaran Baru"}
        </h3>
        <button
          onclick={() => (showItemModal = false)}
          class="text-stone-400 hover:text-stone-700 cursor-pointer"
        >
          &times;
        </button>
      </div>

      {#if itemError}
        <div
          class="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2"
        >
          <AlertCircle class="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
          <span>{itemError}</span>
        </div>
      {/if}

      <form onsubmit={handleSaveItem} class="space-y-3">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              for="itemCat"
              class="block text-xs font-medium text-stone-700 mb-1"
            >
              Kategori <span class="text-rose-500">*</span>
            </label>
            <select
              id="itemCat"
              bind:value={itemCategoryId}
              required
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 bg-white"
            >
              {#each data.categories as c}
                <option value={c.id}>{c.name}</option>
              {/each}
            </select>
          </div>

          <!-- Assign Vendor Field (Requirement 3) -->
          <div>
            <label
              for="itemVendor"
              class="block text-xs font-medium text-stone-700 mb-1"
            >
              Assign ke Vendor (Opsional)
            </label>
            <select
              id="itemVendor"
              bind:value={itemVendorId}
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 bg-white"
            >
              <option value="">-- Tanpa Vendor / Mandiri --</option>
              {#each data.vendors || [] as v}
                <option value={v.id}>
                  {v.name} ({v.category.toUpperCase()})
                </option>
              {/each}
            </select>
          </div>
        </div>

        <div>
          <label
            for="itemName"
            class="block text-xs font-medium text-stone-700 mb-1"
          >
            Nama Item Pengeluaran <span class="text-rose-500">*</span>
          </label>
          <input
            id="itemName"
            type="text"
            bind:value={itemName}
            required
            placeholder="cth. Sewa Ballroom Puri Ardhya Garini"
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              for="itemPlan"
              class="block text-xs font-medium text-stone-700 mb-1"
            >
              Biaya Rencana (Planned) <span class="text-rose-500">*</span>
            </label>
            <CurrencyInput id="itemPlan" bind:value={itemPlanned} required />
          </div>

          <div>
            <label
              for="itemDeal"
              class="block text-xs font-medium text-stone-700 mb-1"
            >
              Biaya Kesepakatan / Deal (Committed)
            </label>
            <CurrencyInput
              id="itemDeal"
              bind:value={itemNegotiated}
              placeholder="Kosongkan jika belum deal"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <!-- Batas Waktu Pelunasan (Requirement 4) -->
          <div>
            <label
              for="itemDue"
              class="block text-xs font-medium text-stone-700 mb-1"
            >
              Batas Waktu Pelunasan
            </label>
            <input
              id="itemDue"
              type="date"
              bind:value={itemDueDate}
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            />
            <p class="text-[10px] text-stone-400 mt-0.5">
              Sistem akan menghitung sisa hari menuju pelunasan.
            </p>
          </div>

          <div>
            <label
              for="itemPayer"
              class="block text-xs font-medium text-stone-700 mb-1"
            >
              Pihak Pembayar (Payer)
            </label>
            <select
              id="itemPayer"
              bind:value={itemPayer}
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 bg-white"
            >
              {#each PAYER_OPTIONS as opt}
                <option value={opt}>{opt}</option>
              {/each}
              {#if itemPayer && !PAYER_OPTIONS.includes(itemPayer)}
                <option value={itemPayer}>{itemPayer}</option>
              {/if}
            </select>
          </div>
        </div>

        <div>
          <label
            for="itemNotes"
            class="block text-xs font-medium text-stone-700 mb-1"
          >
            Catatan Tambahan
          </label>
          <textarea
            id="itemNotes"
            rows="2"
            bind:value={itemNotes}
            placeholder="Keterangan termin, nomor rekening vendor, atau detail teknis..."
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          ></textarea>
        </div>

        <div class="flex justify-end space-x-2 pt-2">
          <button
            type="button"
            onclick={() => (showItemModal = false)}
            class="px-3.5 py-1.5 text-xs text-stone-600 rounded-lg border border-stone-200 hover:bg-stone-50 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSavingItem}
            class="px-4 py-1.5 text-xs font-semibold text-white bg-stone-900 hover:bg-stone-800 disabled:opacity-50 rounded-lg cursor-pointer transition-colors shadow-2xs"
          >
            {isSavingItem ? "Menyimpan..." : "Simpan Item"}
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}

<!-- ========================================================================= -->
<!-- MODAL 3: Catat / Edit Pembayaran                                          -->
<!-- ========================================================================= -->
{#if showPaymentModal && paymentTargetItem}
  <div
    class="fixed inset-0 bg-stone-900/40 flex items-center justify-center p-4 z-50"
  >
    <div
      class="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl border border-stone-200"
    >
      <div
        class="flex justify-between items-start border-b border-stone-100 pb-3"
      >
        <div>
          <h3 class="font-bold text-sm text-stone-900">
            {editingPaymentId
              ? "Edit Catatan Pembayaran"
              : "Catat Pembayaran Baru"}
          </h3>
          <p class="text-xs text-stone-500 mt-0.5">
            Item: {paymentTargetItem.name}
          </p>
        </div>
        <button
          onclick={() => (showPaymentModal = false)}
          class="text-stone-400 hover:text-stone-700 cursor-pointer"
        >
          &times;
        </button>
      </div>

      {#if payError}
        <div
          class="p-3 bg-rose-50 text-rose-800 text-xs rounded-lg border border-rose-200 flex items-start gap-2"
        >
          <AlertCircle class="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
          <span>{payError}</span>
        </div>
      {/if}

      <form onsubmit={handleSavePayment} class="space-y-3">
        <div>
          <label
            for="payAmt"
            class="block text-xs font-medium text-stone-700 mb-1"
          >
            Nominal Pembayaran (Rp) <span class="text-rose-500">*</span>
          </label>
          <CurrencyInput id="payAmt" bind:value={payAmount} min={1} required />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              for="payT"
              class="block text-xs font-medium text-stone-700 mb-1"
            >
              Tahap / Tipe Pembayaran <span class="text-rose-500">*</span>
            </label>
            <select
              id="payT"
              bind:value={payType}
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 bg-white"
            >
              <option value="deposit">Deposit / Uang Muka (DP)</option>
              <option value="installment">Cicilan / Termin</option>
              <option value="full">Pelunasan Penuh</option>
            </select>
          </div>

          <div>
            <label
              for="payD"
              class="block text-xs font-medium text-stone-700 mb-1"
            >
              Tanggal Bayar <span class="text-rose-500">*</span>
            </label>
            <input
              id="payD"
              type="date"
              bind:value={payDate}
              required
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              for="payP"
              class="block text-xs font-medium text-stone-700 mb-1"
            >
              Pihak Pembayar (Payer)
            </label>
            <select
              id="payP"
              bind:value={payPayer}
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 bg-white"
            >
              {#each PAYER_OPTIONS as opt}
                <option value={opt}>{opt}</option>
              {/each}
              {#if payPayer && !PAYER_OPTIONS.includes(payPayer)}
                <option value={payPayer}>{payPayer}</option>
              {/if}
            </select>
          </div>

          <div>
            <label
              for="payM"
              class="block text-xs font-medium text-stone-700 mb-1"
            >
              Metode Pembayaran
            </label>
            <select
              id="payM"
              bind:value={payMethod}
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 bg-white"
            >
              {#each PAYMENT_METHODS as opt}
                <option value={opt}>{opt}</option>
              {/each}
              {#if payMethod && !PAYMENT_METHODS.includes(payMethod)}
                <option value={payMethod}>{payMethod}</option>
              {/if}
            </select>
          </div>
        </div>

        <div>
          <label
            for="payNotes"
            class="block text-xs font-medium text-stone-700 mb-1"
          >
            Catatan / Keterangan Pembayaran
          </label>
          <input
            id="payNotes"
            type="text"
            bind:value={payNotes}
            placeholder="cth. DP 30% via transfer m-banking"
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          />
        </div>

        <div
          class="p-3 bg-stone-50 rounded-lg border border-stone-200 flex items-start gap-2"
        >
          <input
            id="overrideCheck"
            type="checkbox"
            bind:checked={payOverride}
            class="mt-0.5"
          />
          <label
            for="overrideCheck"
            class="text-xs text-stone-600 cursor-pointer"
          >
            Konfirmasi override jika total pembayaran ini melebihi kesepakatan
            harga deal item.
          </label>
        </div>

        <div class="flex justify-end space-x-2 pt-2">
          <button
            type="button"
            onclick={() => (showPaymentModal = false)}
            class="px-3.5 py-1.5 text-xs text-stone-600 rounded-lg border border-stone-200 hover:bg-stone-50 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSavingPayment}
            class="px-4 py-1.5 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-700 disabled:opacity-50 rounded-lg cursor-pointer transition-colors shadow-2xs"
          >
            {isSavingPayment ? "Menyimpan..." : "Simpan Pembayaran"}
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}
