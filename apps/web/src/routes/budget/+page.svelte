<script lang="ts">
  import { formatRupiah, formatDateId, calcPercentage } from "@wedding/shared-utils";
  import { invalidateAll } from "$app/navigation";
  import PageHeader from "$lib/components/ui/PageHeader.svelte";
  import HelpHint from "$lib/components/ui/HelpHint.svelte";
  import ToastBanner from "$lib/components/ui/ToastBanner.svelte";
  import ConfirmDialog from "$lib/components/ui/ConfirmDialog.svelte";
  import StateView from "$lib/components/ui/StateView.svelte";
  import BudgetItemCard from "$lib/components/budget/BudgetItemCard.svelte";
  import BudgetModals from "$lib/components/budget/BudgetModals.svelte";
  import Plus from "lucide-svelte/icons/plus";
  import AlertCircle from "lucide-svelte/icons/alert-circle";
  import CreditCard from "lucide-svelte/icons/credit-card";
  import FolderPlus from "lucide-svelte/icons/folder-plus";
  import ChevronDown from "lucide-svelte/icons/chevron-down";
  import ChevronRight from "lucide-svelte/icons/chevron-right";
  import Edit3 from "lucide-svelte/icons/edit-3";
  import Trash2 from "lucide-svelte/icons/trash-2";
  import Clock from "lucide-svelte/icons/clock";
  import Building2 from "lucide-svelte/icons/building-2";
  import CheckCircle2 from "lucide-svelte/icons/check-circle-2";
  import Info from "lucide-svelte/icons/info";

  let { data } = $props();

  let expandedItemIds = $state<Record<string, boolean>>({});
  let showPayerSummary = $state(false);
  let feedbackMsg = $state("");
  let feedbackTone: "success" | "error" = $state("success");

  function toggleExpandItem(itemId: string) {
    expandedItemIds[itemId] = !expandedItemIds[itemId];
  }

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

  const payerBreakdown = $derived.by(() => {
    const map: Record<string, { committed: number; paid: number; count: number }> = {};
    for (const item of data.items || []) {
      const p = (item.payer || "Belum Ditentukan").trim();
      if (!map[p]) {
        map[p] = { committed: 0, paid: 0, count: 0 };
      }
      const cost =
        item.negotiatedCost != null
          ? Number(item.negotiatedCost)
          : Number(item.plannedCost || 0);
      map[p].committed += cost;
      map[p].paid += Number(item.paidAmount || 0);
      map[p].count += 1;
    }
    return Object.entries(map)
      .map(([payer, val]) => ({
        payer,
        committed: val.committed,
        paid: val.paid,
        remaining: Math.max(0, val.committed - val.paid),
        percent:
          val.committed > 0
            ? Math.min(100, Math.round((val.paid / val.committed) * 100))
            : 0,
        count: val.count,
      }))
      .sort((a, b) => b.committed - a.committed);
  });

  // Confirm Dialog State
  let confirmState = $state<{
    open: boolean;
    title: string;
    message: string;
    loading: boolean;
    action: (() => Promise<void>) | null;
  }>({ open: false, title: "", message: "", loading: false, action: null });

  function askConfirm(title: string, message: string, action: () => Promise<void>) {
    confirmState = { open: true, title, message, loading: false, action };
  }

  async function runConfirmedAction() {
    if (!confirmState.action) return;
    confirmState.loading = true;
    try {
      await confirmState.action();
    } finally {
      confirmState = { open: false, title: "", message: "", loading: false, action: null };
    }
  }

  // Modal 1: Category State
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
      categoryError = "Nama kategori tidak boleh kosong.";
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
        feedbackTone = "success";
        feedbackMsg = editingCategoryId
          ? "Kategori biaya berhasil diperbarui."
          : "Kategori biaya baru berhasil ditambahkan.";
        await invalidateAll();
      } else {
        categoryError = json?.error?.message || "Gagal menyimpan kategori.";
      }
    } catch (err: any) {
      categoryError = err?.message || "Terjadi kesalahan koneksi.";
    } finally {
      isSavingCategory = false;
    }
  }

  function handleDeleteCategory(cat: any) {
    askConfirm(
      `Hapus kategori "${cat.name}"?`,
      "Seluruh pos pengeluaran dan riwayat pembayaran di dalam kategori ini juga akan terhapus permanen.",
      async () => {
        const res = await fetch(
          `/api/weddings/${data.weddingId}/budget/categories/${cat.id}`,
          { method: "DELETE" },
        );
        if (res.ok) {
          feedbackTone = "success";
          feedbackMsg = `Kategori "${cat.name}" berhasil dihapus.`;
          await invalidateAll();
        } else {
          const json = await res.json().catch(() => null);
          feedbackTone = "error";
          feedbackMsg = json?.error?.message || "Gagal menghapus kategori.";
        }
      },
    );
  }

  // Modal 2: Item State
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
      itemError = "Nama kebutuhan tidak boleh kosong.";
      return;
    }
    if (!itemCategoryId) {
      itemError = "Pilih kategori terlebih dahulu.";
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
        feedbackTone = "success";
        feedbackMsg = editingItemId
          ? "Rincian pengeluaran diperbarui."
          : "Pos pengeluaran baru berhasil ditambahkan.";
        await invalidateAll();
      } else {
        itemError = json?.error?.message || "Gagal menyimpan pengeluaran.";
      }
    } catch (err: any) {
      itemError = err?.message || "Terjadi kesalahan koneksi.";
    } finally {
      isSavingItem = false;
    }
  }

  function handleDeleteItem(item: any) {
    askConfirm(
      `Hapus "${item.name}"?`,
      "Pos pengeluaran ini beserta catatan cicilan/pelunasan di dalamnya akan dihapus.",
      async () => {
        const res = await fetch(
          `/api/weddings/${data.weddingId}/budget/items/${item.id}`,
          { method: "DELETE" },
        );
        if (res.ok) {
          feedbackTone = "success";
          feedbackMsg = `"${item.name}" berhasil dihapus.`;
          await invalidateAll();
        } else {
          const json = await res.json().catch(() => null);
          feedbackTone = "error";
          feedbackMsg = json?.error?.message || "Gagal menghapus pengeluaran.";
        }
      },
    );
  }

  // Modal 3: Payment State
  let showPaymentModal = $state(false);
  let editingPaymentId = $state<string | null>(null);
  let paymentTargetItem = $state<any>(null);
  let payAmount = $state(0);
  let payType: "deposit" | "installment" | "full" = $state("deposit");
  let payDate = $state(new Date().toISOString().split("T")[0]);
  let payPayer = $state("");
  let payMethod = $state("Transfer BCA");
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
    payMethod = payment.paymentMethod || "Transfer BCA";
    payNotes = payment.notes || "";
    payOverride = false;
    payError = "";
    showPaymentModal = true;
  }

  async function handleSavePayment(e: SubmitEvent) {
    e.preventDefault();
    if (payAmount <= 0) {
      payError = "Jumlah pembayaran harus lebih dari Rp 0.";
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
        const targetName = paymentTargetItem?.name;
        expandedItemIds[paymentTargetItem.id] = true;
        showPaymentModal = false;
        paymentTargetItem = null;
        feedbackTone = "success";
        feedbackMsg = editingPaymentId
          ? `Catatan pembayaran untuk "${targetName}" diperbarui.`
          : `Pembayaran untuk "${targetName}" berhasil dicatat.`;
        await invalidateAll();
      } else {
        payError = json?.error?.message || "Gagal menyimpan pembayaran.";
      }
    } catch (err: any) {
      payError = err?.message || "Terjadi kesalahan koneksi.";
    } finally {
      isSavingPayment = false;
    }
  }

  function handleDeletePayment(item: any, payment: any) {
    askConfirm(
      "Hapus catatan pembayaran ini?",
      `Pembayaran sebesar ${formatRupiah(payment.amount)} pada ${formatDateId(payment.paymentDate)} akan dihapus dan sisa tagihan otomatis dihitung ulang.`,
      async () => {
        const res = await fetch(
          `/api/weddings/${data.weddingId}/budget/items/${item.id}/payments/${payment.id}`,
          { method: "DELETE" },
        );
        if (res.ok) {
          feedbackTone = "success";
          feedbackMsg = "Catatan pembayaran berhasil dihapus.";
          await invalidateAll();
        } else {
          const json = await res.json().catch(() => null);
          feedbackTone = "error";
          feedbackMsg = json?.error?.message || "Gagal menghapus pembayaran.";
        }
      },
    );
  }

  function getDueDateStatus(dueDateStr: string | null | undefined, paymentStatus: string) {
    if (paymentStatus === "paid") {
      return {
        label: "Lunas",
        sublabel: dueDateStr ? formatDateId(dueDateStr) : undefined,
        type: "paid" as const,
        colorClass: "bg-emerald-50 text-emerald-900 border-emerald-200",
      };
    }

    if (!dueDateStr) {
      return {
        label: "Belum diatur",
        sublabel: undefined,
        type: "unset" as const,
        colorClass: "bg-stone-100 text-stone-700 border-stone-200",
      };
    }

    const dueDate = new Date(dueDateStr);
    const now = new Date();
    const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const dueMidnight = new Date(dueDate.getFullYear(), dueDate.getMonth(), dueDate.getDate());
    const diffDays = Math.round(
      (dueMidnight.getTime() - todayMidnight.getTime()) / (1000 * 60 * 60 * 24),
    );
    const formattedDate = formatDateId(dueDate);

    if (diffDays < 0) {
      return {
        label: `Lewat ${Math.abs(diffDays)} hari`,
        sublabel: formattedDate,
        type: "overdue" as const,
        colorClass: "bg-rose-50 text-rose-900 border-rose-200 font-semibold",
      };
    }
    if (diffDays === 0) {
      return {
        label: "Jatuh tempo hari ini",
        sublabel: formattedDate,
        type: "today" as const,
        colorClass: "bg-rose-100 text-rose-950 border-rose-300 font-bold",
      };
    }
    if (diffDays <= 7) {
      return {
        label: `${diffDays} hari lagi`,
        sublabel: formattedDate,
        type: "urgent" as const,
        colorClass: "bg-amber-100 text-amber-950 border-amber-300 font-semibold",
      };
    }
    if (diffDays <= 30) {
      return {
        label: `${diffDays} hari lagi`,
        sublabel: formattedDate,
        type: "soon" as const,
        colorClass: "bg-amber-50 text-amber-900 border-amber-200",
      };
    }
    return {
      label: `${diffDays} hari lagi`,
      sublabel: formattedDate,
      type: "normal" as const,
      colorClass: "bg-stone-100 text-stone-700 border-stone-200",
    };
  }

  function getPaymentTypeLabel(type: string) {
    switch (type) {
      case "deposit":
        return "Uang Muka (DP)";
      case "installment":
        return "Cicilan";
      case "full":
        return "Pelunasan";
      default:
        return type;
    }
  }

  function getCategoryVendors(catItems: any[]) {
    const list: string[] = [];
    for (const item of catItems) {
      const vName = item.vendorName || vendorsMap.get(item.vendorId)?.name;
      if (vName && !list.includes(vName)) list.push(vName);
    }
    return list;
  }
</script>

<svelte:head>
  <title>Anggaran Biaya - Perencana Pernikahan</title>
</svelte:head>

<div class="space-y-6">
  <PageHeader
    title="Anggaran & Cicilan Biaya"
    description="Catat perkiraan biaya, harga kesepakatan dengan vendor, serta cicilan DP hingga lunas."
  >
    {#snippet actions()}
      <button
        type="button"
        onclick={openCreateCategoryModal}
        class="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-white border border-stone-300 text-sm font-semibold text-stone-800 rounded-xl hover:bg-stone-50 transition-colors"
      >
        <FolderPlus class="w-4 h-4 text-stone-700" aria-hidden="true" />
        <span>Kategori Baru</span>
      </button>
      <button
        type="button"
        onclick={() => openCreateItemModal()}
        disabled={data.categories.length === 0}
        class="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-stone-900 hover:bg-stone-800 text-sm font-semibold text-white rounded-xl transition-colors disabled:opacity-50"
      >
        <Plus class="w-4 h-4" aria-hidden="true" />
        <span>Tambah Pengeluaran</span>
      </button>
    {/snippet}
  </PageHeader>

  <ToastBanner message={feedbackMsg} tone={feedbackTone} ondismiss={() => (feedbackMsg = "")} />

  <HelpHint
    label="Apa beda Rencana Biaya, Harga Deal, dan Sudah Dibayar?"
    text="Rencana Biaya adalah perkiraan awal Anda. Harga Deal adalah harga resmi setelah sepakat dengan vendor. Sudah Dibayar adalah uang DP atau cicilan yang sudah Anda transfer, dan Sisa Tagihan adalah jumlah yang masih perlu dilunasi."
  />

  <!-- Ringkasan 3 Angka Inti -->
  {#if data.summary}
    {@const s = data.summary.summary}
    <section aria-label="Ringkasan Anggaran" class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div class="bg-[#fefefe] p-5 rounded-2xl border border-stone-200 space-y-1.5">
        <div class="text-sm font-medium text-stone-600">Total Rencana Biaya</div>
        <div class="text-2xl font-bold text-stone-900 tabular-nums">{formatRupiah(s.planned)}</div>
        <div class="text-xs text-stone-600">
          Dana cadangan ({s.contingencyPercentage}%): {formatRupiah(s.contingencyFund)}
        </div>
      </div>

      <div class="bg-[#fefefe] p-5 rounded-2xl border border-stone-200 space-y-1.5">
        <div class="text-sm font-medium text-stone-600">Harga Deal Keseluruhan</div>
        <div class="text-2xl font-bold text-stone-900 tabular-nums">{formatRupiah(s.committed)}</div>
        <div class="text-xs font-medium {s.variance > 0 ? 'text-rose-800' : 'text-emerald-800'}">
          {#if s.variance > 0}
            Lebih mahal {formatRupiah(s.variance)} dari rencana
          {:else if s.variance < 0}
            Lebih hemat {formatRupiah(Math.abs(s.variance))} dari rencana
          {:else}
            Sesuai dengan rencana awal
          {/if}
        </div>
      </div>

      <div class="bg-[#fefefe] p-5 rounded-2xl border border-stone-200 space-y-1.5">
        <div class="text-sm font-medium text-emerald-900">Sudah Dibayar</div>
        <div class="text-2xl font-bold text-emerald-800 tabular-nums">{formatRupiah(s.paid)}</div>
        <div class="text-xs font-semibold text-stone-800">
          Sisa tagihan belum lunas: {formatRupiah(s.remaining)}
        </div>
      </div>
    </section>
  {/if}

  <!-- Rincian Pembayar (Collapsible) -->
  {#if payerBreakdown.length > 0}
    <section class="bg-[#fefefe] rounded-2xl border border-stone-200 overflow-hidden">
      <button
        type="button"
        aria-expanded={showPayerSummary}
        onclick={() => (showPayerSummary = !showPayerSummary)}
        class="w-full min-h-[48px] px-5 py-3.5 flex items-center justify-between text-left hover:bg-stone-50"
      >
        <span class="text-sm font-bold text-stone-900">
          Pembagian Biaya per Pihak Pembayar ({payerBreakdown.length} pihak)
        </span>
        <ChevronDown
          class="w-4 h-4 text-stone-700 transition-transform {showPayerSummary ? 'rotate-180' : ''}"
          aria-hidden="true"
        />
      </button>

      {#if showPayerSummary}
        <div class="p-4 sm:p-5 border-t border-stone-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {#each payerBreakdown as pb}
            <div class="p-3.5 rounded-xl bg-stone-50 border border-stone-200 space-y-2 text-xs">
              <div class="flex items-center justify-between font-bold text-stone-900">
                <span>{pb.payer}</span>
                <span class="text-stone-600 font-normal">{pb.count} pos</span>
              </div>
              <div class="flex justify-between text-stone-700">
                <span>Total Tanggungan</span>
                <strong class="tabular-nums">{formatRupiah(pb.committed)}</strong>
              </div>
              <div class="flex justify-between text-emerald-800">
                <span>Sudah Dibayar</span>
                <strong class="tabular-nums">{formatRupiah(pb.paid)} ({pb.percent}%)</strong>
              </div>
              <div class="w-full bg-stone-200 h-1.5 rounded-full overflow-hidden">
                <div class="bg-emerald-700 h-full rounded-full" style="width: {pb.percent}%"></div>
              </div>
            </div>
          {/each}
        </div>
      {/if}
    </section>
  {/if}

  <!-- Daftar Kategori & Pos Pengeluaran -->
  <section class="space-y-5">
    {#if data.categories.length === 0}
      <StateView
        variant="empty"
        title="Belum ada kategori biaya"
        description="Buat kategori pertama terlebih dahulu (misalnya Gedung, Katering, atau Rias Pengantin) agar Anda bisa mulai mencatat pengeluaran."
        actionLabel="Buat Kategori Pertama"
        onaction={openCreateCategoryModal}
      />
    {:else}
      {#each data.categories as cat}
        {@const catItems = data.items.filter((i: any) => i.categoryId === cat.id)}
        {@const catVendors = getCategoryVendors(catItems)}
        {@const totalPlannedInCat = catItems.reduce(
          (sum: number, it: any) => sum + (it.plannedCost || 0),
          0,
        )}

        <div class="bg-[#fefefe] rounded-2xl border border-stone-200 overflow-hidden">
          <!-- Header Kategori -->
          <div class="bg-stone-50 px-4 sm:px-5 py-4 border-b border-stone-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div class="space-y-1">
              <div class="flex items-center gap-2 flex-wrap">
                <h3 class="font-bold text-base text-stone-900">{cat.name}</h3>
                <span class="text-xs font-semibold text-stone-700 bg-white px-2.5 py-0.5 rounded-lg border border-stone-200">
                  {catItems.length} item
                </span>
              </div>
              <div class="text-xs text-stone-600 tabular-nums">
                Target kategori: <strong class="text-stone-900">{formatRupiah(cat.plannedAmount)}</strong>
                (Terisi: {formatRupiah(totalPlannedInCat)})
              </div>
              {#if catVendors.length > 0}
                <div class="text-xs text-stone-600 flex items-center gap-1.5">
                  <Building2 class="w-3.5 h-3.5 text-stone-500 shrink-0" aria-hidden="true" />
                  <span>Vendor: {catVendors.join(", ")}</span>
                </div>
              {/if}
            </div>

            <div class="flex items-center gap-2 w-full sm:w-auto justify-end">
              <button
                type="button"
                onclick={() => openCreateItemModal(cat.id)}
                class="min-h-[44px] flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-stone-900 bg-white hover:bg-stone-100 rounded-xl border border-stone-300"
              >
                <Plus class="w-4 h-4" aria-hidden="true" />
                <span>Tambah Item</span>
              </button>
              <button
                type="button"
                onclick={() => openEditCategoryModal(cat)}
                aria-label="Ubah kategori {cat.name}"
                class="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-stone-700 hover:bg-stone-200/70 rounded-xl border border-stone-200 bg-white"
              >
                <Edit3 class="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onclick={() => handleDeleteCategory(cat)}
                aria-label="Hapus kategori {cat.name}"
                class="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-rose-700 hover:bg-rose-50 rounded-xl border border-stone-200 bg-white"
              >
                <Trash2 class="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {#if catItems.length === 0}
            <div class="p-6 text-center space-y-2">
              <p class="text-sm text-stone-600">
                Belum ada pengeluaran di kategori {cat.name}.
              </p>
              <button
                type="button"
                onclick={() => openCreateItemModal(cat.id)}
                class="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-[#735d33] hover:text-stone-900 underline underline-offset-4"
              >
                <Plus class="w-4 h-4" aria-hidden="true" />
                <span>Tambah Pengeluaran Pertama</span>
              </button>
            </div>
          {:else}
            <!-- Mobile Card View (< md) -->
            <div class="md:hidden p-3 space-y-3 bg-stone-50/50">
              {#each catItems as item}
                <BudgetItemCard
                  {item}
                  assignedVendor={vendorsMap.get(item.vendorId)}
                  dueInfo={getDueDateStatus(item.paymentDueDate, item.paymentStatus)}
                  isExpanded={Boolean(expandedItemIds[item.id])}
                  onToggleExpand={() => toggleExpandItem(item.id)}
                  onRecordPayment={() => openRecordPaymentModal(item)}
                  onEditItem={() => openEditItemModal(item)}
                  onDeleteItem={() => handleDeleteItem(item)}
                  onEditPayment={(p) => openEditPaymentModal(item, p)}
                  onDeletePayment={(p) => handleDeletePayment(item, p)}
                  {getPaymentTypeLabel}
                />
              {/each}
            </div>

            <!-- Desktop Table View (md+) -->
            <div class="hidden md:block overflow-x-auto">
              <table class="w-full text-left text-sm border-collapse">
                <thead class="bg-stone-100 text-stone-700 border-b border-stone-200 text-xs font-semibold">
                  <tr>
                    <th class="w-10 px-3 py-3"><span class="sr-only">Detail</span></th>
                    <th class="px-3 py-3">Pos Biaya & Vendor</th>
                    <th class="px-3 py-3">Rencana</th>
                    <th class="px-3 py-3">Harga Deal</th>
                    <th class="px-3 py-3">Terbayar</th>
                    <th class="px-3 py-3">Sisa Tagihan</th>
                    <th class="px-3 py-3">Batas Pelunasan</th>
                    <th class="px-3 py-3">Status</th>
                    <th class="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-stone-100">
                  {#each catItems as item}
                    {@const sisa = (item.negotiatedCost ?? item.plannedCost) - item.paidAmount}
                    {@const isExpanded = Boolean(expandedItemIds[item.id])}
                    {@const dueInfo = getDueDateStatus(item.paymentDueDate, item.paymentStatus)}
                    {@const assignedVendor = vendorsMap.get(item.vendorId)}
                    {@const paymentsCount = (item.payments || []).length}

                    <tr class="hover:bg-stone-50 transition-colors {isExpanded ? 'bg-amber-50/30' : ''}">
                      <td class="px-2 py-3 text-center">
                        <button
                          type="button"
                          onclick={() => toggleExpandItem(item.id)}
                          aria-expanded={isExpanded}
                          aria-label="Lihat riwayat pembayaran {item.name}"
                          class="min-h-[36px] min-w-[36px] inline-flex items-center justify-center text-stone-600 hover:text-stone-900 hover:bg-stone-200/60 rounded-lg"
                        >
                          {#if isExpanded}
                            <ChevronDown class="w-4 h-4 text-[#735d33]" aria-hidden="true" />
                          {:else}
                            <ChevronRight class="w-4 h-4" aria-hidden="true" />
                          {/if}
                        </button>
                      </td>

                      <td class="px-3 py-3">
                        <div class="flex items-center gap-2 flex-wrap">
                          <span class="font-bold text-stone-900">{item.name}</span>
                          {#if item.isOverBudget}
                            <span class="px-2 py-0.5 bg-rose-50 text-rose-900 border border-rose-200 text-xs rounded font-semibold">
                              Melebihi Rencana
                            </span>
                          {/if}
                        </div>

                        <div class="mt-1 flex items-center gap-2 flex-wrap text-xs text-stone-600">
                          {#if item.vendorId && (assignedVendor || item.vendorName)}
                            <span class="inline-flex items-center gap-1 bg-stone-100 px-2 py-0.5 rounded border border-stone-200 font-medium text-stone-800">
                              <Building2 class="w-3 h-3 text-stone-600" aria-hidden="true" />
                              {item.vendorName || assignedVendor?.name}
                            </span>
                          {:else}
                            <span>Urus sendiri</span>
                          {/if}
                          {#if item.payer}
                            <span>• {item.payer}</span>
                          {/if}
                        </div>

                        {#if item.notes}
                          <div class="mt-1.5 text-xs text-stone-700 bg-stone-100 px-2.5 py-1 rounded-lg border border-stone-200 inline-flex items-start gap-1.5 max-w-sm">
                            <Info class="w-3.5 h-3.5 text-stone-600 shrink-0 mt-0.5" aria-hidden="true" />
                            <span>{item.notes}</span>
                          </div>
                        {/if}
                      </td>

                      <td class="px-3 py-3 text-stone-700 tabular-nums whitespace-nowrap">
                        {formatRupiah(item.plannedCost)}
                      </td>

                      <td class="px-3 py-3 font-medium text-stone-900 tabular-nums whitespace-nowrap">
                        {item.negotiatedCost != null ? formatRupiah(item.negotiatedCost) : "-"}
                      </td>

                      <td class="px-3 py-3 font-semibold text-emerald-800 tabular-nums whitespace-nowrap">
                        <button
                          type="button"
                          onclick={() => toggleExpandItem(item.id)}
                          class="hover:underline inline-flex items-center gap-1"
                        >
                          <span>{formatRupiah(item.paidAmount)}</span>
                          {#if paymentsCount > 0}
                            <span class="text-xs text-stone-600">({paymentsCount}x)</span>
                          {/if}
                        </button>
                      </td>

                      <td class="px-3 py-3 font-bold text-stone-900 tabular-nums whitespace-nowrap">
                        {formatRupiah(Math.max(0, sisa))}
                      </td>

                      <td class="px-3 py-3">
                        <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs border {dueInfo.colorClass}">
                          {#if dueInfo.type === "paid"}
                            <CheckCircle2 class="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                          {:else if dueInfo.type === "overdue" || dueInfo.type === "today"}
                            <AlertCircle class="w-3.5 h-3.5 text-rose-700" aria-hidden="true" />
                          {:else if dueInfo.type === "urgent" || dueInfo.type === "soon"}
                            <Clock class="w-3.5 h-3.5 text-amber-800" aria-hidden="true" />
                          {/if}
                          <span>{dueInfo.label}</span>
                        </span>
                        {#if dueInfo.sublabel && dueInfo.type !== "paid"}
                          <div class="text-xs text-stone-600 mt-0.5">{dueInfo.sublabel}</div>
                        {/if}
                      </td>

                      <td class="px-3 py-3 whitespace-nowrap">
                        <span
                          class="px-2.5 py-1 rounded-lg text-xs font-semibold {item.paymentStatus === 'paid'
                            ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                            : item.paymentStatus === 'partial'
                              ? 'bg-amber-50 text-amber-900 border border-amber-200'
                              : 'bg-stone-100 text-stone-800'}"
                        >
                          {item.paymentStatus === "paid"
                            ? "Lunas"
                            : item.paymentStatus === "partial"
                              ? "Cicilan"
                              : "Belum Bayar"}
                        </span>
                      </td>

                      <td class="px-4 py-3 text-right whitespace-nowrap">
                        <div class="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onclick={() => openRecordPaymentModal(item)}
                            class="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 bg-stone-900 text-white hover:bg-stone-800 font-semibold rounded-lg text-xs"
                          >
                            <CreditCard class="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Bayar</span>
                          </button>
                          <button
                            type="button"
                            onclick={() => openEditItemModal(item)}
                            aria-label="Ubah {item.name}"
                            class="min-h-[38px] min-w-[38px] inline-flex items-center justify-center text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-lg"
                          >
                            <Edit3 class="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onclick={() => handleDeleteItem(item)}
                            aria-label="Hapus {item.name}"
                            class="min-h-[38px] min-w-[38px] inline-flex items-center justify-center text-rose-700 hover:bg-rose-50 rounded-lg"
                          >
                            <Trash2 class="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>

                    {#if isExpanded}
                      <tr class="bg-stone-50 border-t border-b border-stone-200">
                        <td colspan="9" class="p-4">
                          <div class="bg-white rounded-xl p-4 border border-stone-200 space-y-4">
                            <div class="flex flex-wrap justify-between items-center gap-3 pb-3 border-b border-stone-100">
                              <div class="space-y-1">
                                <h4 class="font-bold text-sm text-stone-900">
                                  Riwayat Pembayaran: {item.name} ({paymentsCount} transaksi)
                                </h4>
                                <div class="text-xs text-stone-600 flex flex-wrap items-center gap-3">
                                  <span>Patokan Biaya: <strong>{formatRupiah(item.negotiatedCost ?? item.plannedCost)}</strong></span>
                                  <span class="text-emerald-800 font-semibold">
                                    Terbayar: {formatRupiah(item.paidAmount)} ({calcPercentage(item.paidAmount, item.negotiatedCost ?? item.plannedCost)}%)
                                  </span>
                                  <span>Sisa: <strong>{formatRupiah(Math.max(0, sisa))}</strong></span>
                                </div>
                              </div>

                              <button
                                type="button"
                                onclick={() => openRecordPaymentModal(item)}
                                class="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-800 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold"
                              >
                                <Plus class="w-4 h-4" aria-hidden="true" />
                                <span>Catat Pembayaran</span>
                              </button>
                            </div>

                            {#if !item.payments || item.payments.length === 0}
                              <p class="p-4 text-center text-xs text-stone-600 bg-stone-50 rounded-xl border border-dashed border-stone-300">
                                Belum ada pembayaran untuk pos ini.
                              </p>
                            {:else}
                              <table class="w-full text-left text-xs border border-stone-200 rounded-lg overflow-hidden">
                                <thead class="bg-stone-100 text-stone-700 font-semibold">
                                  <tr>
                                    <th class="px-3 py-2.5">Tanggal</th>
                                    <th class="px-3 py-2.5">Tahap</th>
                                    <th class="px-3 py-2.5">Nominal</th>
                                    <th class="px-3 py-2.5">Cara Bayar</th>
                                    <th class="px-3 py-2.5">Pembayar</th>
                                    <th class="px-3 py-2.5">Catatan</th>
                                    <th class="px-3 py-2.5 text-right">Aksi</th>
                                  </tr>
                                </thead>
                                <tbody class="divide-y divide-stone-100 bg-white">
                                  {#each item.payments as p}
                                    <tr>
                                      <td class="px-3 py-2.5 font-medium text-stone-900 whitespace-nowrap">
                                        {formatDateId(p.paymentDate)}
                                      </td>
                                      <td class="px-3 py-2.5 whitespace-nowrap">
                                        {getPaymentTypeLabel(p.paymentType)}
                                      </td>
                                      <td class="px-3 py-2.5 font-bold text-emerald-800 tabular-nums whitespace-nowrap">
                                        {formatRupiah(p.amount)}
                                      </td>
                                      <td class="px-3 py-2.5 text-stone-700 whitespace-nowrap">
                                        {p.paymentMethod || "-"}
                                      </td>
                                      <td class="px-3 py-2.5 text-stone-700 whitespace-nowrap">
                                        {p.payer || "-"}
                                      </td>
                                      <td class="px-3 py-2.5 text-stone-600 max-w-[200px] truncate">
                                        {p.notes || "-"}
                                      </td>
                                      <td class="px-3 py-2.5 text-right whitespace-nowrap">
                                        <div class="inline-flex items-center gap-1">
                                          <button
                                            type="button"
                                            onclick={() => openEditPaymentModal(item, p)}
                                            aria-label="Edit catatan pembayaran"
                                            class="min-h-[34px] min-w-[34px] inline-flex items-center justify-center text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-lg"
                                          >
                                            <Edit3 class="w-3.5 h-3.5" aria-hidden="true" />
                                          </button>
                                          <button
                                            type="button"
                                            onclick={() => handleDeletePayment(item, p)}
                                            aria-label="Hapus catatan pembayaran"
                                            class="min-h-[34px] min-w-[34px] inline-flex items-center justify-center text-rose-700 hover:bg-rose-50 rounded-lg"
                                          >
                                            <Trash2 class="w-3.5 h-3.5" aria-hidden="true" />
                                          </button>
                                        </div>
                                      </td>
                                    </tr>
                                  {/each}
                                </tbody>
                              </table>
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
  </section>
</div>

<BudgetModals
  categories={data.categories}
  vendors={data.vendors || []}
  payerOptions={PAYER_OPTIONS}
  paymentMethods={PAYMENT_METHODS}
  bind:showCategoryModal
  {editingCategoryId}
  bind:categoryName
  bind:categoryPlanned
  {categoryError}
  {isSavingCategory}
  onCloseCategory={() => (showCategoryModal = false)}
  onSaveCategory={handleSaveCategory}
  bind:showItemModal
  {editingItemId}
  bind:itemCategoryId
  bind:itemName
  bind:itemPlanned
  bind:itemNegotiated
  bind:itemVendorId
  bind:itemDueDate
  bind:itemPayer
  bind:itemNotes
  {itemError}
  {isSavingItem}
  onCloseItem={() => (showItemModal = false)}
  onSaveItem={handleSaveItem}
  bind:showPaymentModal
  {editingPaymentId}
  {paymentTargetItem}
  bind:payAmount
  bind:payType
  bind:payDate
  bind:payPayer
  bind:payMethod
  bind:payNotes
  bind:payOverride
  {payError}
  {isSavingPayment}
  onClosePayment={() => (showPaymentModal = false)}
  onSavePayment={handleSavePayment}
/>

<ConfirmDialog
  open={confirmState.open}
  title={confirmState.title}
  message={confirmState.message}
  tone="danger"
  confirmLabel="Ya, Hapus"
  loading={confirmState.loading}
  onconfirm={runConfirmedAction}
  oncancel={() => (confirmState = { ...confirmState, open: false })}
/>
