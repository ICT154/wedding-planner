<script lang="ts">
  import { invalidateAll } from "$app/navigation";
  import { page } from "$app/stores";
  import { onMount } from "svelte";
  import { formatRupiah, formatDateId } from "@wedding/shared-utils";

  import PageHeader from "$lib/components/ui/PageHeader.svelte";
  import HelpHint from "$lib/components/ui/HelpHint.svelte";
  import ToastBanner from "$lib/components/ui/ToastBanner.svelte";
  import ConfirmDialog from "$lib/components/ui/ConfirmDialog.svelte";
  import StateView from "$lib/components/ui/StateView.svelte";
  import GiftModals from "$lib/components/gifts/GiftModals.svelte";

  import Banknote from "lucide-svelte/icons/banknote";
  import CreditCard from "lucide-svelte/icons/credit-card";
  import Package from "lucide-svelte/icons/package";
  import Plus from "lucide-svelte/icons/plus";
  import Search from "lucide-svelte/icons/search";
  import X from "lucide-svelte/icons/x";
  import Pencil from "lucide-svelte/icons/pencil";
  import Trash2 from "lucide-svelte/icons/trash-2";
  import Users from "lucide-svelte/icons/users";
  import History from "lucide-svelte/icons/history";
  import ArrowUpDown from "lucide-svelte/icons/arrow-up-down";
  import ArrowUp from "lucide-svelte/icons/arrow-up";
  import ArrowDown from "lucide-svelte/icons/arrow-down";
  import RotateCcw from "lucide-svelte/icons/rotate-ccw";
  import EyeOff from "lucide-svelte/icons/eye-off";
  import ChevronDown from "lucide-svelte/icons/chevron-down";

  let { data } = $props();

  const REL_LABELS: Record<string, string> = {
    family_bride: "Keluarga Wanita",
    family_groom: "Keluarga Pria",
    friend_bride: "Teman Wanita",
    friend_groom: "Teman Pria",
    colleague: "Rekan Kerja",
    other: "Lainnya",
  };

  function formatRelation(rel: string | null | undefined): string {
    if (!rel) return "";
    return REL_LABELS[rel] || rel.replace(/_/g, " ");
  }

  function isItemAnonymous(g: any): boolean {
    if (!g) return false;
    const name = (g.giverName || "").toLowerCase();
    return (
      name.includes("anonim") ||
      name.includes("hamba allah") ||
      name.includes("tanpa nama") ||
      (!g.guestGroupId && name === "anonim / hamba allah")
    );
  }

  // Toast feedback
  let toastMessage = $state("");
  let toastTone = $state<"success" | "error" | "info">("info");

  function showToast(message: string, tone: "success" | "error" | "info" = "info") {
    toastMessage = message;
    toastTone = tone;
  }

  // Confirm Dialog State (Delete / Restore)
  let confirmState = $state<{
    open: boolean;
    title: string;
    message: string;
    confirmLabel: string;
    tone: "danger" | "primary";
    loading: boolean;
    action: (() => Promise<void>) | null;
  }>({
    open: false,
    title: "",
    message: "",
    confirmLabel: "Ya, Lanjutkan",
    tone: "primary",
    loading: false,
    action: null,
  });

  function closeConfirm() {
    if (confirmState.loading) return;
    confirmState.open = false;
    confirmState.action = null;
  }

  async function runConfirmAction() {
    if (!confirmState.action) return;
    confirmState.loading = true;
    try {
      await confirmState.action();
    } finally {
      confirmState.loading = false;
      confirmState.open = false;
      confirmState.action = null;
    }
  }

  // Modal Create / Edit State
  let showFormModal = $state(false);
  let isEditing = $state(false);
  let editingId = $state<string | null>(null);

  // Form Fields
  let isAnonymous = $state(false);
  let selectedGroupId = $state<string>("");
  let giverName = $state("");
  let giftType = $state<"cash" | "transfer" | "physical_gift">("cash");
  let amount = $state<number>(100000);
  let giftDescription = $state("");
  let bankDestination = $state("BCA");
  let receivedBy = $state("");
  let notes = $state("");
  let feedbackMessage = $state("");
  let isSubmitting = $state(false);

  // Filter & Sorting State
  let searchQuery = $state("");
  let selectedFilter = $state<"all" | "cash" | "transfer" | "physical_gift">("all");
  let identityFilter = $state<"all" | "named" | "anonymous">("all");
  type GiftSortKey = "no" | "giver" | "group" | "type" | "amount" | "receiver" | "notes";
  let giftSortKey = $state<GiftSortKey>("no");
  let giftSortDirection = $state<"asc" | "desc">("asc");

  function toggleGiftSort(key: GiftSortKey) {
    if (giftSortKey === key) {
      giftSortDirection = giftSortDirection === "asc" ? "desc" : "asc";
    } else {
      giftSortKey = key;
      giftSortDirection = "asc";
    }
  }

  function resetFilters() {
    searchQuery = "";
    selectedFilter = "all";
    identityFilter = "all";
    giftSortKey = "no";
    giftSortDirection = "asc";
  }

  const hasActiveFilter = $derived(
    Boolean(searchQuery || selectedFilter !== "all" || identityFilter !== "all" || giftSortKey !== "no"),
  );

  const filteredAndSortedGifts = $derived.by(() => {
    let list = [...(data.gifts || [])];

    if (selectedFilter !== "all") {
      list = list.filter((g) => g.giftType === selectedFilter);
    }

    if (identityFilter === "named") {
      list = list.filter((g) => !isItemAnonymous(g));
    } else if (identityFilter === "anonymous") {
      list = list.filter((g) => isItemAnonymous(g));
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter((g) => {
        return (
          (g.giverName || "").toLowerCase().includes(q) ||
          (g.groupName || "").toLowerCase().includes(q) ||
          (g.giftDescription || "").toLowerCase().includes(q) ||
          (g.notes || "").toLowerCase().includes(q) ||
          (g.receivedBy || "").toLowerCase().includes(q) ||
          (g.bankDestination || "").toLowerCase().includes(q)
        );
      });
    }

    if (giftSortKey !== "no") {
      list.sort((a, b) => {
        let valA: string | number = "";
        let valB: string | number = "";

        switch (giftSortKey) {
          case "giver":
            valA = (a.giverName || "").toLowerCase();
            valB = (b.giverName || "").toLowerCase();
            break;
          case "group":
            valA = (a.groupName || "").toLowerCase();
            valB = (b.groupName || "").toLowerCase();
            break;
          case "type":
            valA = (a.giftType || "").toLowerCase();
            valB = (b.giftType || "").toLowerCase();
            break;
          case "amount":
            valA = Number(a.amount) || 0;
            valB = Number(b.amount) || 0;
            break;
          case "receiver":
            valA = (a.receivedBy || "").toLowerCase();
            valB = (b.receivedBy || "").toLowerCase();
            break;
          case "notes":
            valA = (a.notes || "").toLowerCase();
            valB = (b.notes || "").toLowerCase();
            break;
        }

        if (valA < valB) return giftSortDirection === "asc" ? -1 : 1;
        if (valA > valB) return giftSortDirection === "asc" ? 1 : -1;
        return 0;
      });
    }

    return list;
  });

  const filteredSubtotal = $derived(
    filteredAndSortedGifts.reduce((acc: number, item: any) => acc + (Number(item.amount) || 0), 0),
  );

  // History & Audit Log State
  let showHistoryModal = $state(false);
  let selectedGiftForHistory = $state<any | null>(null);
  let giftHistoryData = $state<{ gift: any; logs: any[] } | null>(null);
  let historyLoading = $state(false);
  let historyErrorMsg = $state("");

  // Deleted Gifts Modal State
  let showDeletedModal = $state(false);
  let deletedLogs = $state<any[]>([]);
  let deletedLoading = $state(false);
  let deletedErrorMsg = $state("");
  let restoringLogId = $state<string | null>(null);

  onMount(() => {
    const prefilledGroupId = $page.url.searchParams.get("groupId");
    const prefilledName = $page.url.searchParams.get("name");
    if (prefilledGroupId || prefilledName) {
      openCreateModal(prefilledGroupId || undefined, prefilledName || undefined);
    }
  });

  function openCreateModal(prefilledGroupId?: string, prefilledName?: string) {
    isEditing = false;
    editingId = null;
    isAnonymous = false;
    selectedGroupId = prefilledGroupId || "";
    giverName = prefilledName || "";
    giftType = "cash";
    amount = 100000;
    giftDescription = "";
    bankDestination = "BCA";
    receivedBy = "";
    notes = "";
    feedbackMessage = "";
    showFormModal = true;
  }

  function openEditModal(gift: any) {
    isEditing = true;
    editingId = gift.id;
    isAnonymous = isItemAnonymous(gift);
    selectedGroupId = gift.guestGroupId || "";
    giverName = gift.giverName || "";
    giftType = gift.giftType;
    amount = Number(gift.amount || 0);
    giftDescription = gift.giftDescription || "";
    bankDestination = gift.bankDestination || "BCA";
    receivedBy = gift.receivedBy || "";
    notes = gift.notes || "";
    feedbackMessage = "";
    showFormModal = true;
  }

  function onToggleAnonymous() {
    if (isAnonymous) {
      selectedGroupId = "";
      giverName = "Anonim / Hamba Allah";
    } else if (giverName === "Anonim / Hamba Allah") {
      giverName = "";
    }
  }

  function onSelectGroup(val: string) {
    selectedGroupId = val;
    if (val) {
      const found = data.guestGroups.find((g: any) => g.id === val);
      if (found && (!giverName || isAnonymous || giverName === "Anonim / Hamba Allah")) {
        giverName = found.groupName;
        isAnonymous = false;
      }
    }
  }

  async function handleSubmitForm(e: SubmitEvent) {
    e.preventDefault();
    isSubmitting = true;
    feedbackMessage = "";

    const payload = {
      guestGroupId: isAnonymous ? null : selectedGroupId || null,
      giverName: giverName.trim() || (isAnonymous ? "Anonim / Hamba Allah" : ""),
      giftType,
      amount: giftType === "physical_gift" ? 0 : Number(amount),
      giftDescription: giftType === "physical_gift" ? giftDescription.trim() : null,
      bankDestination: giftType === "transfer" ? bankDestination.trim() : null,
      receivedBy: receivedBy.trim() || null,
      notes: notes.trim() || null,
    };

    try {
      const url =
        isEditing && editingId
          ? `/api/weddings/${data.weddingId}/gifts/${editingId}`
          : `/api/weddings/${data.weddingId}/gifts`;
      const method = isEditing && editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json().catch(() => null);
      if (res.ok) {
        showFormModal = false;
        showToast(
          isEditing ? "Catatan tanda kasih berhasil diperbarui." : "Catatan tanda kasih berhasil disimpan.",
          "success",
        );
        await invalidateAll();
      } else {
        feedbackMessage = json?.error?.message || "Gagal menyimpan tanda kasih";
      }
    } catch {
      feedbackMessage = "Terjadi gangguan jaringan saat menyimpan data.";
    } finally {
      isSubmitting = false;
    }
  }

  function requestDelete(giftId: string, name: string) {
    confirmState = {
      open: true,
      title: "Hapus Catatan Tanda Kasih?",
      message: `Catatan dari "${name}" akan dipindahkan ke arsip terhapus dan tetap bisa dipulihkan kembali kapan saja.`,
      confirmLabel: "Ya, Hapus",
      tone: "danger",
      loading: false,
      action: async () => {
        const res = await fetch(`/api/weddings/${data.weddingId}/gifts/${giftId}`, {
          method: "DELETE",
        });
        if (res.ok) {
          showToast(`Catatan dari "${name}" dipindahkan ke arsip terhapus.`, "success");
          await invalidateAll();
        } else {
          const json = await res.json().catch(() => null);
          showToast(json?.error?.message || "Gagal menghapus catatan tanda kasih.", "error");
        }
      },
    };
  }

  async function openHistoryModal(gift: any) {
    selectedGiftForHistory = gift;
    showHistoryModal = true;
    historyLoading = true;
    historyErrorMsg = "";
    giftHistoryData = null;

    try {
      const res = await fetch(`/api/weddings/${data.weddingId}/gifts/${gift.id}/history`);
      const json = await res.json().catch(() => null);
      if (res.ok && json?.data) {
        giftHistoryData = json.data;
      } else {
        historyErrorMsg = json?.error?.message || "Gagal memuat riwayat perubahan tanda kasih";
      }
    } catch (err: any) {
      historyErrorMsg = err?.message || "Terjadi kesalahan saat memuat riwayat tanda kasih";
    } finally {
      historyLoading = false;
    }
  }

  async function openDeletedModal() {
    showDeletedModal = true;
    deletedLoading = true;
    deletedErrorMsg = "";
    try {
      const res = await fetch(`/api/weddings/${data.weddingId}/gifts/deleted`);
      const json = await res.json().catch(() => null);
      if (res.ok && json?.data) {
        deletedLogs = json.data;
      } else {
        deletedErrorMsg = json?.error?.message || "Gagal memuat catatan yang dihapus";
      }
    } catch (err: any) {
      deletedErrorMsg = err?.message || "Terjadi kesalahan saat memuat catatan yang dihapus";
    } finally {
      deletedLoading = false;
    }
  }

  function requestRestoreGift(logId: string, label: string) {
    confirmState = {
      open: true,
      title: "Pulihkan Catatan?",
      message: `Kembalikan catatan tanda kasih "${label}" ke daftar utama?`,
      confirmLabel: "Ya, Pulihkan",
      tone: "primary",
      loading: false,
      action: async () => {
        restoringLogId = logId;
        try {
          const res = await fetch(`/api/weddings/${data.weddingId}/gifts/deleted/${logId}/restore`, {
            method: "POST",
          });
          const json = await res.json().catch(() => null);
          if (res.ok) {
            deletedLogs = deletedLogs.filter((l) => l.id !== logId);
            showToast(`Catatan "${label}" berhasil dipulihkan.`, "success");
            await invalidateAll();
          } else {
            showToast(json?.error?.message || "Gagal memulihkan catatan tanda kasih.", "error");
          }
        } finally {
          restoringLogId = null;
        }
      },
    };
  }
</script>

<svelte:head>
  <title>Tanda Kasih & Amplop - Personal Wedding Planner</title>
</svelte:head>

<div class="space-y-6">
  <PageHeader
    title="Tanda Kasih & Amplop"
    description="Catat amplop tunai, transfer rekening atau QRIS, serta kado fisik dari tamu agar mudah direkap bersama keluarga."
  >
    {#snippet actions()}
      <button
        type="button"
        onclick={openDeletedModal}
        class="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white hover:bg-stone-50 text-stone-800 text-sm font-semibold rounded-xl border border-stone-300 transition-colors"
      >
        <Trash2 class="w-4 h-4 text-stone-600" aria-hidden="true" />
        <span>Arsip Terhapus</span>
        {#if data.deletedCount > 0}
          <span class="px-2 py-0.5 rounded-full text-xs bg-rose-100 text-rose-800 font-bold">
            {data.deletedCount}
          </span>
        {/if}
      </button>

      <button
        type="button"
        onclick={() => openCreateModal()}
        class="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#2c3834] hover:bg-[#15211b] text-white text-sm font-semibold rounded-xl transition-colors"
      >
        <Plus class="w-4 h-4" aria-hidden="true" />
        <span>Catat Tanda Kasih</span>
      </button>
    {/snippet}
  </PageHeader>

  <div class="-mt-3">
    <HelpHint
      label="Cara memakai catatan tanda kasih"
      text="Gunakan 'Catat Tanda Kasih' saat menerima amplop di kotak resepsi, transfer bank/QRIS, atau kado barang. Setiap perubahan dan penghapusan tercatat otomatis di Riwayat dan bisa dipulihkan."
    />
  </div>

  {#if toastMessage}
    <ToastBanner message={toastMessage} tone={toastTone} ondismiss={() => (toastMessage = "")} />
  {/if}

  <!-- 3 Kartu Ringkasan Utama -->
  <section aria-label="Ringkasan Tanda Kasih" class="grid grid-cols-1 md:grid-cols-3 gap-4">
    <div class="bg-[#fefefe] p-5 rounded-2xl border border-stone-200 space-y-1.5">
      <p class="text-xs font-semibold uppercase tracking-wide text-[#5c5447]">Total Uang Masuk</p>
      <p class="text-2xl font-bold text-stone-900 tabular-nums">
        {formatRupiah(data.summary.totalAmount)}
      </p>
      <p class="text-sm text-stone-600">
        Dari <strong>{data.summary.totalGivers}</strong> catatan pemberi
      </p>
    </div>

    <div class="bg-[#fefefe] p-5 rounded-2xl border border-stone-200 space-y-2">
      <p class="text-xs font-semibold uppercase tracking-wide text-[#5c5447]">Rincian Tunai & Transfer</p>
      <div class="grid grid-cols-2 gap-3 pt-0.5">
        <div>
          <span class="text-xs text-stone-600 block">Amplop Tunai</span>
          <span class="text-base font-bold text-emerald-900 tabular-nums">
            {formatRupiah(data.summary.totalCash)}
          </span>
        </div>
        <div>
          <span class="text-xs text-stone-600 block">Transfer / QRIS</span>
          <span class="text-base font-bold text-blue-900 tabular-nums">
            {formatRupiah(data.summary.totalTransfer)}
          </span>
        </div>
      </div>
    </div>

    <div class="bg-[#fefefe] p-5 rounded-2xl border border-stone-200 space-y-1.5">
      <p class="text-xs font-semibold uppercase tracking-wide text-[#5c5447]">Kado Fisik / Barang</p>
      <p class="text-2xl font-bold text-stone-900 tabular-nums">
        {data.summary.physicalGiftCount} <span class="text-base font-medium text-stone-600">Barang</span>
      </p>
      <p class="text-sm text-stone-600">Bingkisan barang tercatat</p>
    </div>
  </section>

  <!-- Ringkasan Perbandingan dengan Total Anggaran (Opsional / Lipat) -->
  <details class="group bg-[#fefefe] rounded-2xl border border-stone-200 overflow-hidden">
    <summary class="px-5 py-4 flex items-center justify-between gap-3 cursor-pointer list-none hover:bg-stone-50 transition-colors min-h-[52px]">
      <div class="space-y-0.5 min-w-0">
        <span class="text-sm font-bold text-stone-900 block">
          Perbandingan dengan Total Biaya Acara ({data.summary.recoveryRate}% tertutup)
        </span>
        <span class="text-xs text-stone-600 block">
          Lihat perkiraan rata-rata per tamu dan selisih terhadap anggaran pernikahan.
        </span>
      </div>
      <ChevronDown class="w-5 h-5 text-stone-600 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
    </summary>

    <div class="px-5 pb-5 pt-3 border-t border-stone-200 space-y-4">
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div class="p-3.5 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
          <span class="text-xs font-medium text-stone-600 block">Rata-Rata per Pemberi Dana</span>
          <span class="text-lg font-bold text-stone-900 block tabular-nums">
            {formatRupiah(data.summary.avgPerGiver)}
          </span>
          <span class="text-xs text-stone-600 block">
            Dari {data.summary.monetaryGiversCount} pemberi uang/transfer
          </span>
        </div>

        <div class="p-3.5 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
          <span class="text-xs font-medium text-stone-600 block">Rata-Rata per Tamu Terdata</span>
          <span class="text-lg font-bold text-stone-900 block tabular-nums">
            {formatRupiah(data.summary.avgPerGuest)}
          </span>
          <span class="text-xs text-stone-600 block">
            Dibagi {data.summary.totalGuestsCount} tamu undangan
          </span>
        </div>

        <div class="p-3.5 rounded-xl bg-[#faf6ed] border border-stone-200 space-y-1">
          <span class="text-xs font-semibold text-[#735d33] block">Patokan Impas per Tamu</span>
          <span class="text-lg font-bold text-stone-900 block tabular-nums">
            {formatRupiah(data.summary.breakEvenPerGuest)}
          </span>
          <span class="text-xs text-stone-600 block">
            Jika dibandingkan dengan total anggaran
          </span>
        </div>

        <div class="p-3.5 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
          <span class="text-xs font-medium text-stone-600 block">Selisih terhadap Biaya</span>
          <span
            class="text-lg font-bold block tabular-nums {data.summary.netDiff >= 0
              ? 'text-emerald-800'
              : 'text-stone-900'}"
          >
            {data.summary.netDiff >= 0 ? "+" : ""}{formatRupiah(data.summary.netDiff)}
          </span>
          <span class="text-xs text-stone-600 block">
            {data.summary.netDiff >= 0
              ? "Tanda kasih melebihi total anggaran"
              : "Kekurangan biaya ditutup dana pribadi"}
          </span>
        </div>
      </div>

      <div class="space-y-1.5">
        <div class="flex flex-wrap justify-between gap-2 text-xs text-stone-700 font-medium">
          <span>Porsi anggaran tertutup tanda kasih: <strong>{data.summary.recoveryRate}%</strong></span>
          <span class="tabular-nums">
            {formatRupiah(data.summary.totalAmount)} / {formatRupiah(data.summary.totalBudget)}
          </span>
        </div>
        <div class="w-full h-2.5 bg-stone-200 rounded-full overflow-hidden">
          <div
            class="h-full rounded-full transition-[width] duration-300 ease-out {data.summary.recoveryRate >= 100
              ? 'bg-emerald-700'
              : 'bg-[#735d33]'}"
            style="width: {Math.min(100, data.summary.recoveryRate)}%"
          ></div>
        </div>
      </div>
    </div>
  </details>

  <!-- Pencarian & Filter -->
  <section aria-label="Pencarian dan Filter Tanda Kasih" class="bg-[#fefefe] p-4 rounded-2xl border border-stone-200 space-y-3">
    <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      <div class="relative flex-1">
        <Search class="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-500 pointer-events-none" aria-hidden="true" />
        <input
          type="search"
          bind:value={searchQuery}
          aria-label="Cari pemberi, kelompok, penerima, atau catatan amplop"
          placeholder="Cari nama pemberi, penerima, atau nomor amplop..."
          class="w-full min-h-[44px] pl-10 pr-10 py-2 bg-stone-50 border border-stone-300 rounded-xl text-base sm:text-sm text-stone-900"
        />
        {#if searchQuery}
          <button
            type="button"
            onclick={() => (searchQuery = "")}
            aria-label="Hapus kata kunci pencarian"
            class="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] rounded-lg inline-flex items-center justify-center text-stone-500 hover:text-stone-900"
          >
            <X class="w-4 h-4" aria-hidden="true" />
          </button>
        {/if}
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <div class="inline-flex flex-wrap rounded-xl border border-stone-300 bg-stone-50 p-1 gap-1">
          <button
            type="button"
            onclick={() => (identityFilter = "all")}
            class="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors {identityFilter === 'all'
              ? 'bg-[#2c3834] text-white'
              : 'text-stone-700 hover:bg-white'}"
          >
            Semua
          </button>
          <button
            type="button"
            onclick={() => (identityFilter = "named")}
            class="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors {identityFilter === 'named'
              ? 'bg-[#2c3834] text-white'
              : 'text-stone-700 hover:bg-white'}"
          >
            Bernama
          </button>
          <button
            type="button"
            onclick={() => (identityFilter = "anonymous")}
            class="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors {identityFilter === 'anonymous'
              ? 'bg-[#2c3834] text-white'
              : 'text-stone-700 hover:bg-white'}"
          >
            <EyeOff class="w-3.5 h-3.5" aria-hidden="true" />
            <span>Tanpa Nama</span>
          </button>
        </div>

        {#if hasActiveFilter}
          <button
            type="button"
            onclick={resetFilters}
            class="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-stone-800 bg-stone-100 hover:bg-stone-200 rounded-xl transition-colors"
          >
            <RotateCcw class="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        {/if}
      </div>
    </div>

    <!-- Filter Jenis -->
    <div class="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-100">
      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onclick={() => (selectedFilter = "all")}
          class="min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors {selectedFilter === 'all'
            ? 'bg-[#2c3834] text-white'
            : 'bg-stone-100 hover:bg-stone-200 text-stone-800'}"
        >
          Semua ({data.gifts.length})
        </button>
        <button
          type="button"
          onclick={() => (selectedFilter = "cash")}
          class="min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors {selectedFilter === 'cash'
            ? 'bg-emerald-800 text-white'
            : 'bg-stone-100 hover:bg-stone-200 text-stone-800'}"
        >
          <Banknote class="w-3.5 h-3.5" aria-hidden="true" />
          <span>Tunai</span>
        </button>
        <button
          type="button"
          onclick={() => (selectedFilter = "transfer")}
          class="min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors {selectedFilter === 'transfer'
            ? 'bg-blue-800 text-white'
            : 'bg-stone-100 hover:bg-stone-200 text-stone-800'}"
        >
          <CreditCard class="w-3.5 h-3.5" aria-hidden="true" />
          <span>Transfer / QRIS</span>
        </button>
        <button
          type="button"
          onclick={() => (selectedFilter = "physical_gift")}
          class="min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors {selectedFilter === 'physical_gift'
            ? 'bg-[#735d33] text-white'
            : 'bg-stone-100 hover:bg-stone-200 text-stone-800'}"
        >
          <Package class="w-3.5 h-3.5" aria-hidden="true" />
          <span>Kado Barang ({data.summary.physicalGiftCount})</span>
        </button>
      </div>

      <!-- Sort Mobile -->
      <div class="flex md:hidden items-center gap-2 w-full sm:w-auto">
        <label for="gift-mobile-sort" class="text-xs font-semibold text-stone-700 shrink-0">Urutkan:</label>
        <select
          id="gift-mobile-sort"
          bind:value={giftSortKey}
          class="flex-1 min-h-[40px] px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-xl text-sm text-stone-900"
        >
          <option value="no">Urutan Catatan</option>
          <option value="amount">Nominal</option>
          <option value="giver">Nama Pemberi</option>
          <option value="type">Jenis</option>
        </select>
      </div>
    </div>
  </section>

  <!-- Daftar Tanda Kasih -->
  <section aria-label="Daftar Tanda Kasih" class="bg-[#fefefe] rounded-2xl border border-stone-200 overflow-hidden">
    <div class="bg-stone-50 px-5 py-3.5 border-b border-stone-200 flex flex-wrap justify-between items-center gap-2">
      <span class="font-bold text-sm text-stone-900">
        Daftar Catatan ({filteredAndSortedGifts.length} dari {data.gifts.length})
      </span>
      <span class="text-sm text-stone-600">
        Subtotal tampil:
        <strong class="text-stone-900 tabular-nums">{formatRupiah(filteredSubtotal)}</strong>
      </span>
    </div>

    {#if filteredAndSortedGifts.length === 0}
      <div class="p-4">
        <StateView
          variant="empty"
          title={hasActiveFilter ? "Tidak ada catatan yang cocok" : "Belum ada tanda kasih tercatat"}
          description={hasActiveFilter
            ? "Coba ubah kata kunci pencarian atau reset filter untuk melihat semua catatan."
            : "Mulai catat amplop tunai, transfer, atau kado barang yang diterima."}
          actionLabel={hasActiveFilter ? "Reset Filter" : "Catat Tanda Kasih Pertama"}
          onaction={hasActiveFilter ? resetFilters : () => openCreateModal()}
        />
      </div>
    {:else}
      <!-- Tampilan Kartu untuk Mobile (< md) -->
      <div class="md:hidden divide-y divide-stone-200">
        {#each filteredAndSortedGifts as gift, idx}
          {@const isAnon = isItemAnonymous(gift)}
          <article class="p-4 space-y-3 {gift.isEdited ? 'bg-[#faf6ed]/50' : ''}">
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0 space-y-1">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="text-xs font-mono text-stone-500">#{idx + 1}</span>
                  {#if isAnon}
                    <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-stone-100 text-stone-800 border border-stone-300">
                      <EyeOff class="w-3 h-3" aria-hidden="true" />
                      Anonim
                    </span>
                  {/if}
                  {#if gift.isEdited}
                    <span class="px-2 py-0.5 rounded-md text-xs font-semibold bg-[#faf6ed] text-[#735d33] border border-stone-300">
                      Pernah diubah
                    </span>
                  {/if}
                </div>
                <h3 class="text-base font-bold text-stone-900 break-words">
                  {gift.giverName}
                </h3>
                <p class="text-xs text-stone-600">
                  {formatDateId(gift.receivedAt ?? new Date())}
                </p>
              </div>

              <div class="text-right shrink-0">
                {#if gift.giftType === "physical_gift"}
                  <span class="text-sm font-bold text-stone-900 block max-w-[140px] break-words">
                    {gift.giftDescription || "Kado Barang"}
                  </span>
                {:else}
                  <span class="text-base font-bold text-stone-900 tabular-nums block">
                    {formatRupiah(gift.amount ?? 0)}
                  </span>
                {/if}
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-2 text-xs">
              {#if gift.giftType === "cash"}
                <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold bg-emerald-50 text-emerald-900 border border-emerald-200">
                  <Banknote class="w-3.5 h-3.5" aria-hidden="true" />
                  Amplop Tunai
                </span>
              {:else if gift.giftType === "transfer"}
                <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold bg-blue-50 text-blue-900 border border-blue-200">
                  <CreditCard class="w-3.5 h-3.5" aria-hidden="true" />
                  Transfer ({gift.bankDestination || "Bank"})
                </span>
              {:else}
                <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold bg-[#faf6ed] text-[#735d33] border border-stone-300">
                  <Package class="w-3.5 h-3.5" aria-hidden="true" />
                  Kado Barang
                </span>
              {/if}

              {#if gift.groupName}
                <span class="inline-flex items-center gap-1 text-stone-700 font-medium">
                  <Users class="w-3.5 h-3.5 text-stone-500" aria-hidden="true" />
                  {gift.groupName}
                  {#if gift.relationshipCategory}
                    ({formatRelation(gift.relationshipCategory)})
                  {/if}
                </span>
              {/if}
            </div>

            {#if gift.receivedBy || gift.notes}
              <div class="text-xs text-stone-700 bg-stone-50 rounded-xl p-2.5 border border-stone-200 space-y-1">
                {#if gift.receivedBy}
                  <p><span class="font-semibold">Diterima:</span> {gift.receivedBy}</p>
                {/if}
                {#if gift.notes}
                  <p><span class="font-semibold">Catatan:</span> {gift.notes}</p>
                {/if}
              </div>
            {/if}

            <div class="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onclick={() => openHistoryModal(gift)}
                class="min-h-[44px] px-3 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-xs font-semibold text-stone-800 inline-flex items-center gap-1.5"
              >
                <History class="w-4 h-4" aria-hidden="true" />
                <span>Riwayat</span>
              </button>
              <button
                type="button"
                onclick={() => openEditModal(gift)}
                class="min-h-[44px] px-3 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-xs font-semibold text-stone-800 inline-flex items-center gap-1.5"
              >
                <Pencil class="w-4 h-4" aria-hidden="true" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onclick={() => requestDelete(gift.id, gift.giverName)}
                class="min-h-[44px] px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-800 inline-flex items-center gap-1.5"
              >
                <Trash2 class="w-4 h-4" aria-hidden="true" />
                <span>Hapus</span>
              </button>
            </div>
          </article>
        {/each}
      </div>

      <!-- Tampilan Tabel untuk Desktop (md+) -->
      <div class="hidden md:block overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead class="bg-stone-50 text-stone-700 border-b border-stone-200 text-xs uppercase tracking-wide">
            <tr>
              <th class="px-4 py-3 font-semibold w-14 text-center">
                <button
                  type="button"
                  onclick={() => toggleGiftSort("no")}
                  class="inline-flex items-center justify-center gap-1 hover:text-stone-900"
                >
                  <span>No</span>
                  {#if giftSortKey === "no"}
                    {#if giftSortDirection === "asc"}
                      <ArrowUp class="w-3.5 h-3.5 text-[#735d33]" aria-hidden="true" />
                    {:else}
                      <ArrowDown class="w-3.5 h-3.5 text-[#735d33]" aria-hidden="true" />
                    {/if}
                  {:else}
                    <ArrowUpDown class="w-3.5 h-3.5 text-stone-400" aria-hidden="true" />
                  {/if}
                </button>
              </th>
              <th class="px-4 py-3 font-semibold">
                <button
                  type="button"
                  onclick={() => toggleGiftSort("giver")}
                  class="inline-flex items-center gap-1 hover:text-stone-900"
                >
                  <span>Nama Pemberi</span>
                  {#if giftSortKey === "giver"}
                    {#if giftSortDirection === "asc"}
                      <ArrowUp class="w-3.5 h-3.5 text-[#735d33]" aria-hidden="true" />
                    {:else}
                      <ArrowDown class="w-3.5 h-3.5 text-[#735d33]" aria-hidden="true" />
                    {/if}
                  {:else}
                    <ArrowUpDown class="w-3.5 h-3.5 text-stone-400" aria-hidden="true" />
                  {/if}
                </button>
              </th>
              <th class="px-4 py-3 font-semibold">
                <button
                  type="button"
                  onclick={() => toggleGiftSort("group")}
                  class="inline-flex items-center gap-1 hover:text-stone-900"
                >
                  <span>Kelompok Tamu</span>
                  {#if giftSortKey === "group"}
                    {#if giftSortDirection === "asc"}
                      <ArrowUp class="w-3.5 h-3.5 text-[#735d33]" aria-hidden="true" />
                    {:else}
                      <ArrowDown class="w-3.5 h-3.5 text-[#735d33]" aria-hidden="true" />
                    {/if}
                  {:else}
                    <ArrowUpDown class="w-3.5 h-3.5 text-stone-400" aria-hidden="true" />
                  {/if}
                </button>
              </th>
              <th class="px-4 py-3 font-semibold">
                <button
                  type="button"
                  onclick={() => toggleGiftSort("type")}
                  class="inline-flex items-center gap-1 hover:text-stone-900"
                >
                  <span>Jenis</span>
                  {#if giftSortKey === "type"}
                    {#if giftSortDirection === "asc"}
                      <ArrowUp class="w-3.5 h-3.5 text-[#735d33]" aria-hidden="true" />
                    {:else}
                      <ArrowDown class="w-3.5 h-3.5 text-[#735d33]" aria-hidden="true" />
                    {/if}
                  {:else}
                    <ArrowUpDown class="w-3.5 h-3.5 text-stone-400" aria-hidden="true" />
                  {/if}
                </button>
              </th>
              <th class="px-4 py-3 font-semibold text-right">
                <button
                  type="button"
                  onclick={() => toggleGiftSort("amount")}
                  class="inline-flex items-center gap-1 hover:text-stone-900 ml-auto"
                >
                  <span>Nominal / Barang</span>
                  {#if giftSortKey === "amount"}
                    {#if giftSortDirection === "asc"}
                      <ArrowUp class="w-3.5 h-3.5 text-[#735d33]" aria-hidden="true" />
                    {:else}
                      <ArrowDown class="w-3.5 h-3.5 text-[#735d33]" aria-hidden="true" />
                    {/if}
                  {:else}
                    <ArrowUpDown class="w-3.5 h-3.5 text-stone-400" aria-hidden="true" />
                  {/if}
                </button>
              </th>
              <th class="px-4 py-3 font-semibold">
                <button
                  type="button"
                  onclick={() => toggleGiftSort("receiver")}
                  class="inline-flex items-center gap-1 hover:text-stone-900"
                >
                  <span>Penerima</span>
                  {#if giftSortKey === "receiver"}
                    {#if giftSortDirection === "asc"}
                      <ArrowUp class="w-3.5 h-3.5 text-[#735d33]" aria-hidden="true" />
                    {:else}
                      <ArrowDown class="w-3.5 h-3.5 text-[#735d33]" aria-hidden="true" />
                    {/if}
                  {:else}
                    <ArrowUpDown class="w-3.5 h-3.5 text-stone-400" aria-hidden="true" />
                  {/if}
                </button>
              </th>
              <th class="px-4 py-3 font-semibold">
                <button
                  type="button"
                  onclick={() => toggleGiftSort("notes")}
                  class="inline-flex items-center gap-1 hover:text-stone-900"
                >
                  <span>Catatan / No. Amplop</span>
                  {#if giftSortKey === "notes"}
                    {#if giftSortDirection === "asc"}
                      <ArrowUp class="w-3.5 h-3.5 text-[#735d33]" aria-hidden="true" />
                    {:else}
                      <ArrowDown class="w-3.5 h-3.5 text-[#735d33]" aria-hidden="true" />
                    {/if}
                  {:else}
                    <ArrowUpDown class="w-3.5 h-3.5 text-stone-400" aria-hidden="true" />
                  {/if}
                </button>
              </th>
              <th class="px-4 py-3 text-right font-semibold">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-stone-200">
            {#each filteredAndSortedGifts as gift, idx}
              {@const isAnon = isItemAnonymous(gift)}
              <tr class="hover:bg-stone-50 transition-colors {gift.isEdited ? 'bg-[#faf6ed]/40' : ''}">
                <td class="px-4 py-3.5 text-center font-mono text-xs text-stone-600">
                  {idx + 1}
                </td>
                <td class="px-4 py-3.5">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    {#if isAnon}
                      <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-stone-100 text-stone-800 border border-stone-300">
                        <EyeOff class="w-3 h-3" aria-hidden="true" />
                        Anonim
                      </span>
                    {/if}
                    <span class="font-semibold text-stone-900">{gift.giverName}</span>
                  </div>
                  <span class="text-xs text-stone-500 block mt-0.5">
                    {formatDateId(gift.receivedAt ?? new Date())}
                  </span>
                </td>
                <td class="px-4 py-3.5 text-stone-700 text-xs">
                  {#if gift.groupName}
                    <span class="font-medium text-stone-900 block">{gift.groupName}</span>
                    {#if gift.relationshipCategory}
                      <span class="text-stone-600">{formatRelation(gift.relationshipCategory)}</span>
                    {/if}
                  {:else if isAnon}
                    <span class="text-stone-500">Kotak Resepsi</span>
                  {:else}
                    <span class="text-stone-500">Tamu Luar</span>
                  {/if}
                </td>
                <td class="px-4 py-3.5">
                  {#if gift.giftType === "cash"}
                    <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-900 border border-emerald-200">
                      <Banknote class="w-3.5 h-3.5" aria-hidden="true" />
                      Tunai
                    </span>
                  {:else if gift.giftType === "transfer"}
                    <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-50 text-blue-900 border border-blue-200">
                      <CreditCard class="w-3.5 h-3.5" aria-hidden="true" />
                      {gift.bankDestination || "Transfer"}
                    </span>
                  {:else}
                    <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#faf6ed] text-[#735d33] border border-stone-300">
                      <Package class="w-3.5 h-3.5" aria-hidden="true" />
                      Kado Barang
                    </span>
                  {/if}
                </td>
                <td class="px-4 py-3.5 text-right tabular-nums">
                  {#if gift.giftType === "physical_gift"}
                    <span class="font-medium text-stone-900 text-xs">
                      {gift.giftDescription || "Kado Barang"}
                    </span>
                  {:else}
                    <span class="font-bold text-stone-900">
                      {formatRupiah(gift.amount ?? 0)}
                    </span>
                  {/if}
                </td>
                <td class="px-4 py-3.5 text-xs text-stone-700">
                  {gift.receivedBy || "-"}
                </td>
                <td class="px-4 py-3.5 text-xs text-stone-600 max-w-xs truncate" title={gift.notes || ""}>
                  {gift.notes || "-"}
                </td>
                <td class="px-4 py-3.5 text-right whitespace-nowrap">
                  <div class="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onclick={() => openHistoryModal(gift)}
                      aria-label={gift.isEdited ? `Riwayat (${gift.editCount} perubahan)` : "Lihat riwayat"}
                      title={gift.isEdited ? `Lihat riwayat (${gift.editCount}x perubahan)` : "Lihat riwayat"}
                      class="relative min-h-[40px] min-w-[40px] rounded-xl border inline-flex items-center justify-center transition-colors {gift.isEdited
                        ? 'bg-[#faf6ed] text-[#735d33] border-stone-300 hover:bg-[#735d33] hover:text-white'
                        : 'text-stone-600 border-transparent hover:text-stone-900 hover:bg-stone-100'}"
                    >
                      <History class="w-4 h-4" aria-hidden="true" />
                      {#if gift.isEdited}
                        <span class="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#735d33]" aria-hidden="true"></span>
                      {/if}
                    </button>
                    <button
                      type="button"
                      onclick={() => openEditModal(gift)}
                      aria-label={`Edit catatan ${gift.giverName}`}
                      title="Edit catatan"
                      class="min-h-[40px] min-w-[40px] text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-xl inline-flex items-center justify-center transition-colors"
                    >
                      <Pencil class="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onclick={() => requestDelete(gift.id, gift.giverName)}
                      aria-label={`Hapus catatan ${gift.giverName}`}
                      title="Hapus catatan"
                      class="min-h-[40px] min-w-[40px] text-stone-600 hover:text-rose-800 hover:bg-rose-50 rounded-xl inline-flex items-center justify-center transition-colors"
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
  </section>
</div>

<GiftModals
  guestGroups={data.guestGroups}
  {showFormModal}
  {isEditing}
  bind:isAnonymous
  bind:selectedGroupId
  bind:giverName
  bind:giftType
  bind:amount
  bind:giftDescription
  bind:bankDestination
  bind:receivedBy
  bind:notes
  {feedbackMessage}
  {isSubmitting}
  onCloseForm={() => (showFormModal = false)}
  onToggleAnonymous={onToggleAnonymous}
  onSelectGroup={onSelectGroup}
  onSubmitForm={handleSubmitForm}
  {showHistoryModal}
  {selectedGiftForHistory}
  {giftHistoryData}
  {historyLoading}
  {historyErrorMsg}
  onCloseHistory={() => {
    showHistoryModal = false;
    selectedGiftForHistory = null;
    giftHistoryData = null;
  }}
  {showDeletedModal}
  {deletedLogs}
  {deletedLoading}
  {deletedErrorMsg}
  {restoringLogId}
  onCloseDeleted={() => (showDeletedModal = false)}
  onRequestRestore={requestRestoreGift}
/>

<ConfirmDialog
  open={confirmState.open}
  title={confirmState.title}
  message={confirmState.message}
  confirmLabel={confirmState.confirmLabel}
  tone={confirmState.tone}
  loading={confirmState.loading}
  onconfirm={runConfirmAction}
  oncancel={closeConfirm}
/>
