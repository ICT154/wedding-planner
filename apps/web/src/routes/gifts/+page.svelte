<script lang="ts">
  import { invalidateAll } from "$app/navigation";
  import CurrencyInput from "$lib/components/CurrencyInput.svelte";
  import { page } from "$app/stores";
  import { onMount } from "svelte";
  import { formatRupiah, formatDateId } from "@wedding/shared-utils";
  import { parseUserAgent } from "$lib/utils/userAgent";

  import Gift from "lucide-svelte/icons/gift";
  import Banknote from "lucide-svelte/icons/banknote";
  import CreditCard from "lucide-svelte/icons/credit-card";
  import Package from "lucide-svelte/icons/package";
  import Plus from "lucide-svelte/icons/plus";
  import Search from "lucide-svelte/icons/search";
  import X from "lucide-svelte/icons/x";
  import Pencil from "lucide-svelte/icons/pencil";
  import Trash2 from "lucide-svelte/icons/trash-2";
  import Users from "lucide-svelte/icons/users";
  import Scale from "lucide-svelte/icons/scale";
  import TrendingUp from "lucide-svelte/icons/trending-up";
  import Target from "lucide-svelte/icons/target";
  import History from "lucide-svelte/icons/history";
  import Clock from "lucide-svelte/icons/clock";
  import ArrowUpDown from "lucide-svelte/icons/arrow-up-down";
  import ArrowUp from "lucide-svelte/icons/arrow-up";
  import ArrowDown from "lucide-svelte/icons/arrow-down";
  import RotateCcw from "lucide-svelte/icons/rotate-ccw";
  import ShieldCheck from "lucide-svelte/icons/shield-check";
  import AlertCircle from "lucide-svelte/icons/alert-circle";
  import User from "lucide-svelte/icons/user";
  import Globe from "lucide-svelte/icons/globe";
  import Smartphone from "lucide-svelte/icons/smartphone";
  import Tablet from "lucide-svelte/icons/tablet";
  import Monitor from "lucide-svelte/icons/monitor";
  import EyeOff from "lucide-svelte/icons/eye-off";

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

  // Modal Create / Edit State
  let showModal = $state(false);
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

  // Filter State
  let searchQuery = $state("");
  let selectedFilter = $state<"all" | "cash" | "transfer" | "physical_gift">("all");
  let identityFilter = $state<"all" | "named" | "anonymous">("all");

  // Sorting State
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

  // Derived: Filtered and Sorted Gifts
  const filteredAndSortedGifts = $derived.by(() => {
    let list = [...(data.gifts || [])];

    // 1. Filter Type
    if (selectedFilter !== "all") {
      list = list.filter((g) => g.giftType === selectedFilter);
    }

    // 2. Filter Identity (Named vs Anonymous)
    if (identityFilter === "named") {
      list = list.filter((g) => !isItemAnonymous(g));
    } else if (identityFilter === "anonymous") {
      list = list.filter((g) => isItemAnonymous(g));
    }

    // 3. Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter((g) => {
        const matchGiver = (g.giverName || "").toLowerCase().includes(q);
        const matchGroup = (g.groupName || "").toLowerCase().includes(q);
        const matchDesc = (g.giftDescription || "").toLowerCase().includes(q);
        const matchNotes = (g.notes || "").toLowerCase().includes(q);
        const matchReceiver = (g.receivedBy || "").toLowerCase().includes(q);
        const matchBank = (g.bankDestination || "").toLowerCase().includes(q);
        return matchGiver || matchGroup || matchDesc || matchNotes || matchReceiver || matchBank;
      });
    }

    // 4. Sorting
    if (giftSortKey !== "no") {
      list.sort((a, b) => {
        let valA: any = "";
        let valB: any = "";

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
    showModal = true;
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
    showModal = true;
  }

  function onToggleAnonymous() {
    if (isAnonymous) {
      selectedGroupId = "";
      giverName = "Anonim / Hamba Allah";
    } else {
      if (giverName === "Anonim / Hamba Allah") {
        giverName = "";
      }
    }
  }

  function onSelectGroupChange(e: Event) {
    const target = e.target as HTMLSelectElement;
    const val = target.value;
    selectedGroupId = val;
    if (val) {
      const found = data.guestGroups.find((g: any) => g.id === val);
      if (found && (!giverName || isAnonymous || giverName === "Anonim / Hamba Allah")) {
        giverName = found.groupName;
        isAnonymous = false;
      }
    }
  }

  async function handleSubmit(e: SubmitEvent) {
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
      let res: Response;
      if (isEditing && editingId) {
        res = await fetch(`/api/weddings/${data.weddingId}/gifts/${editingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } else {
        res = await fetch(`/api/weddings/${data.weddingId}/gifts`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

      const json = await res.json();
      if (res.ok) {
        showModal = false;
        await invalidateAll();
      } else {
        feedbackMessage = json.error?.message || "Gagal menyimpan tanda kasih";
      }
    } finally {
      isSubmitting = false;
    }
  }

  async function handleDelete(giftId: string, name: string) {
    if (
      !confirm(
        `Hapus catatan tanda kasih dari "${name}"? Data yang dihapus akan disimpan ke log riwayat terhapus dan dapat dipulihkan sewaktu-waktu.`
      )
    ) {
      return;
    }

    const res = await fetch(`/api/weddings/${data.weddingId}/gifts/${giftId}`, {
      method: "DELETE",
    });

    if (res.ok) {
      await invalidateAll();
    } else {
      const json = await res.json().catch(() => null);
      alert(json?.error?.message || "Gagal menghapus catatan tanda kasih");
    }
  }

  // Open History Modal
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

  function getFieldDiffs(oldVal: any, newVal: any) {
    if (!oldVal && !newVal) return [];
    const diffs: Array<{ label: string; oldFormatted: string; newFormatted: string }> = [];

    // Giver Name
    if (oldVal?.giverName !== undefined && newVal?.giverName !== undefined && oldVal.giverName !== newVal.giverName) {
      diffs.push({
        label: "Nama Pemberi",
        oldFormatted: oldVal.giverName || "-",
        newFormatted: newVal.giverName || "-",
      });
    }

    // Gift Type
    if (oldVal?.giftType !== undefined && newVal?.giftType !== undefined && oldVal.giftType !== newVal.giftType) {
      const typeLabel: Record<string, string> = {
        cash: "Amplop Tunai",
        transfer: "Transfer Digital",
        physical_gift: "Kado Fisik",
      };
      diffs.push({
        label: "Jenis Tanda Kasih",
        oldFormatted: typeLabel[oldVal.giftType] || oldVal.giftType,
        newFormatted: typeLabel[newVal.giftType] || newVal.giftType,
      });
    }

    // Amount
    const oldAmt = oldVal?.amount !== undefined ? Number(oldVal.amount) : null;
    const newAmt = newVal?.amount !== undefined ? Number(newVal.amount) : null;
    if (oldAmt !== null && newAmt !== null && oldAmt !== newAmt) {
      diffs.push({
        label: "Nominal",
        oldFormatted: formatRupiah(oldAmt),
        newFormatted: formatRupiah(newAmt),
      });
    }

    // Description
    if (oldVal?.giftDescription !== undefined && newVal?.giftDescription !== undefined && oldVal.giftDescription !== newVal.giftDescription) {
      diffs.push({
        label: "Deskripsi Kado",
        oldFormatted: oldVal.giftDescription || "-",
        newFormatted: newVal.giftDescription || "-",
      });
    }

    // Bank Destination
    if (oldVal?.bankDestination !== undefined && newVal?.bankDestination !== undefined && oldVal.bankDestination !== newVal.bankDestination) {
      diffs.push({
        label: "Bank / Saluran",
        oldFormatted: oldVal.bankDestination || "-",
        newFormatted: newVal.bankDestination || "-",
      });
    }

    // Received By
    if (oldVal?.receivedBy !== undefined && newVal?.receivedBy !== undefined && oldVal.receivedBy !== newVal.receivedBy) {
      diffs.push({
        label: "Penerima",
        oldFormatted: oldVal.receivedBy || "-",
        newFormatted: newVal.receivedBy || "-",
      });
    }

    // Notes
    if (oldVal?.notes !== undefined && newVal?.notes !== undefined && oldVal.notes !== newVal.notes) {
      diffs.push({
        label: "Catatan",
        oldFormatted: oldVal.notes || "-",
        newFormatted: newVal.notes || "-",
      });
    }

    return diffs;
  }

  // Open Deleted Gifts Modal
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

  async function handleRestoreGift(logId: string) {
    if (!confirm("Pulihkan catatan tanda kasih ini kembali ke daftar aktif?")) return;
    restoringLogId = logId;
    try {
      const res = await fetch(`/api/weddings/${data.weddingId}/gifts/deleted/${logId}/restore`, {
        method: "POST",
      });
      const json = await res.json().catch(() => null);
      if (res.ok) {
        deletedLogs = deletedLogs.filter((l) => l.id !== logId);
        await invalidateAll();
      } else {
        alert(json?.error?.message || "Gagal memulihkan catatan tanda kasih");
      }
    } catch (err: any) {
      alert(err?.message || "Terjadi kesalahan saat memulihkan catatan tanda kasih");
    } finally {
      restoringLogId = null;
    }
  }
</script>

<svelte:head>
  <title>Tanda Kasih - Personal Wedding Planner</title>
</svelte:head>

<div class="space-y-6">
  <!-- Header Bar -->
  <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 rounded-xl border border-stone-200 shadow-2xs">
    <div>
      <div class="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#faf6ed] text-[#8f7440] border border-[#8f7440]/20 text-[11px] font-semibold mb-1.5">
        <Gift class="w-3.5 h-3.5 text-[#8f7440]" />
        <span>Pencatatan Hadiah & Amplop</span>
      </div>
      <h1 class="text-xl sm:text-2xl font-bold tracking-tight text-[#2c3834]">
        Tanda Kasih & Amplop
      </h1>
      <p class="text-xs text-stone-500 mt-1">
        Pencatatan amplop tunai, transfer digital/QRIS, dan kado fisik dilengkapi audit trail & pemulihan data terhapus.
      </p>
    </div>

    <div class="flex flex-wrap items-center gap-2">
      <!-- Tombol Riwayat Terhapus -->
      <button
        onclick={openDeletedModal}
        class="inline-flex items-center gap-1.5 px-3 py-2 bg-stone-50 hover:bg-stone-100 text-stone-700 text-xs font-semibold rounded-lg border border-stone-200 shadow-2xs transition-colors cursor-pointer"
        title="Lihat riwayat data yang pernah dihapus"
      >
        <Trash2 class="w-3.5 h-3.5 text-stone-500" />
        <span>Data Dihapus</span>
        {#if data.deletedCount > 0}
          <span class="px-1.5 py-0.2 rounded-full text-[10px] bg-rose-100 text-rose-700 font-bold border border-rose-200">
            {data.deletedCount}
          </span>
        {/if}
      </button>

      <!-- Tombol Catat Tanda Kasih -->
      <button
        onclick={() => openCreateModal()}
        class="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2c3834] hover:bg-[#15211b] text-xs font-semibold text-white rounded-lg shadow-2xs transition-colors cursor-pointer"
      >
        <Plus class="w-3.5 h-3.5 text-[#faf6ed]" />
        <span>Catat Tanda Kasih / Amplop</span>
      </button>
    </div>
  </div>

  <!-- KPI Summary Cards -->
  <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
    <!-- Total Dana Masuk -->
    <div class="bg-white p-4 rounded-xl border border-stone-200/80 shadow-2xs space-y-1">
      <div class="flex items-center justify-between text-stone-500">
        <span class="text-xs font-medium uppercase tracking-wider text-[10px]">Total Dana Tanda Kasih</span>
        <Gift class="w-4 h-4 text-[#8f7440]" />
      </div>
      <div class="text-xl font-bold text-[#2c3834] font-mono tabular-nums">
        {formatRupiah(data.summary.totalAmount)}
      </div>
      <p class="text-[11px] text-stone-500">
        Dari total <strong class="text-stone-800">{data.summary.totalGivers}</strong> catatan tanda kasih
      </p>
    </div>

    <!-- Amplop Tunai -->
    <div class="bg-white p-4 rounded-xl border border-stone-200/80 shadow-2xs space-y-1">
      <div class="flex items-center justify-between text-stone-500">
        <span class="text-xs font-medium uppercase tracking-wider text-[10px]">Amplop Tunai Fisik</span>
        <Banknote class="w-4 h-4 text-emerald-700" />
      </div>
      <div class="text-xl font-bold text-emerald-900 font-mono tabular-nums">
        {formatRupiah(data.summary.totalCash)}
      </div>
      <p class="text-[11px] text-stone-500">Uang tunai di kotak resepsionis</p>
    </div>

    <!-- Transfer / Digital -->
    <div class="bg-white p-4 rounded-xl border border-stone-200/80 shadow-2xs space-y-1">
      <div class="flex items-center justify-between text-stone-500">
        <span class="text-xs font-medium uppercase tracking-wider text-[10px]">Transfer / Digital</span>
        <CreditCard class="w-4 h-4 text-blue-700" />
      </div>
      <div class="text-xl font-bold text-blue-900 font-mono tabular-nums">
        {formatRupiah(data.summary.totalTransfer)}
      </div>
      <p class="text-[11px] text-stone-500">Rekening bank / QRIS tanda kasih</p>
    </div>

    <!-- Kado Fisik -->
    <div class="bg-white p-4 rounded-xl border border-stone-200/80 shadow-2xs space-y-1">
      <div class="flex items-center justify-between text-stone-500">
        <span class="text-xs font-medium uppercase tracking-wider text-[10px]">Kado Fisik</span>
        <Package class="w-4 h-4 text-stone-600" />
      </div>
      <div class="text-xl font-bold text-[#2c3834] font-mono tabular-nums">
        {data.summary.physicalGiftCount} <span class="text-xs font-normal text-stone-500">Barang</span>
      </div>
      <p class="text-[11px] text-stone-500">Hadiah barang langsung di lokasi</p>
    </div>
  </div>

  <!-- Analisis Balik Modal (Break-even) & Rata-rata Pendapatan per Orang -->
  <div class="bg-white rounded-xl border border-stone-200 shadow-2xs p-4 sm:p-5 space-y-4">
    <div class="flex flex-col sm:flex-row justify-between sm:items-center gap-2 border-b border-stone-100 pb-3">
      <div class="flex items-center gap-2.5">
        <div class="w-8 h-8 rounded-lg bg-[#faf6ed] text-[#8f7440] flex items-center justify-center border border-[#8f7440]/25">
          <Scale class="w-4 h-4 text-[#8f7440]" />
        </div>
        <div>
          <h2 class="text-xs font-bold text-[#2c3834] uppercase tracking-wider">
            Analisis Rata-Rata Pendapatan & Balik Modal (Break-Even)
          </h2>
          <p class="text-[11px] text-stone-500">
            Perbandingan total tanda kasih terhadap pengeluaran budget keseluruhan ({formatRupiah(data.summary.totalBudget)})
          </p>
        </div>
      </div>

      <div class="text-right">
        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold {data.summary.recoveryRate >= 100 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'}">
          <TrendingUp class="w-3.5 h-3.5" />
          <span>{data.summary.recoveryRate}% Modal Terpulihkan</span>
        </span>
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
      <!-- Metrik 1: Rata-rata per Orang (Pemberi) -->
      <div class="p-3.5 bg-stone-50/80 rounded-lg border border-stone-200/70 space-y-1">
        <span class="text-[11px] font-medium text-stone-500 block">Rata-Rata per Pemberi Dana</span>
        <span class="text-lg font-bold text-[#2c3834] block tabular-nums">
          {formatRupiah(data.summary.avgPerGiver)}
        </span>
        <p class="text-[10px] text-stone-500 leading-tight">
          Dari <strong>{data.summary.monetaryGiversCount}</strong> tamu yang memberikan amplop/transfer
        </p>
      </div>

      <!-- Metrik 2: Rata-rata per Tamu / Pax Keseluruhan -->
      <div class="p-3.5 bg-stone-50/80 rounded-lg border border-stone-200/70 space-y-1">
        <span class="text-[11px] font-medium text-stone-500 block">Rata-Rata per Tamu Terdata</span>
        <span class="text-lg font-bold text-[#2c3834] block tabular-nums">
          {formatRupiah(data.summary.avgPerGuest)}
        </span>
        <p class="text-[10px] text-stone-500 leading-tight">
          Dibagi total <strong>{data.summary.totalGuestsCount}</strong> tamu/undangan
        </p>
      </div>

      <!-- Metrik 3: Target Balik Modal per Orang -->
      <div class="p-3.5 bg-stone-50/80 rounded-lg border border-stone-200/70 space-y-1">
        <span class="text-[11px] font-semibold text-amber-900 block flex items-center gap-1">
          <Target class="w-3 h-3 text-amber-700" />
          Target Balik Modal per Tamu
        </span>
        <span class="text-lg font-bold text-amber-900 block tabular-nums">
          {formatRupiah(data.summary.breakEvenPerGuest)}
        </span>
        <p class="text-[10px] text-stone-500 leading-tight">
          Nilai rata-rata agar impas dengan total budget pernikahan
        </p>
      </div>

      <!-- Metrik 4: Status Pemulihan Modal -->
      <div class="p-3.5 bg-stone-50/80 rounded-lg border border-stone-200/70 space-y-1">
        <span class="text-[11px] font-medium text-stone-500 block">Status Selisih Modal</span>
        <span class="text-lg font-bold {data.summary.netDiff >= 0 ? 'text-emerald-700' : 'text-[#2c3834]'} block tabular-nums">
          {data.summary.netDiff >= 0 ? '+' : ''}{formatRupiah(data.summary.netDiff)}
        </span>
        <p class="text-[10px] text-stone-500 leading-tight">
          {data.summary.netDiff >= 0
            ? 'Surplus tanda kasih telah menutup pengeluaran budget'
            : 'Sisa beban biaya yang ditutupi oleh tabungan mandiri'}
        </p>
      </div>
    </div>

    <!-- Progress Bar Pemulihan Modal -->
    <div class="space-y-1.5 pt-1">
      <div class="flex justify-between text-[11px] text-stone-600 font-medium">
        <span>Tingkat Pemulihan Modal (Recovery Rate): <strong>{data.summary.recoveryRate}%</strong></span>
        <span>{formatRupiah(data.summary.totalAmount)} / {formatRupiah(data.summary.totalBudget)}</span>
      </div>
      <div class="w-full h-2 bg-stone-100 rounded-full overflow-hidden border border-stone-200/50">
        <div
          class="h-full rounded-full transition-all duration-500 {data.summary.recoveryRate >= 100 ? 'bg-emerald-600' : 'bg-[#8f7440]'}"
          style="width: {Math.min(100, data.summary.recoveryRate)}%"
        ></div>
      </div>
    </div>
  </div>

  <!-- Search, Filter & Toolbar -->
  <div class="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs space-y-3">
    <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
      <!-- Kotak Pencarian -->
      <div class="relative flex-1 max-w-md">
        <Search class="w-3.5 h-3.5 absolute left-3 top-3 text-stone-400" />
        <input
          type="text"
          bind:value={searchQuery}
          placeholder="Cari nama pemberi, kelompok, penerima, catatan/no amplop..."
          class="w-full pl-9 pr-8 py-1.5 text-xs bg-stone-50/50 border border-stone-200 rounded-lg focus:outline-none focus:border-[#8f7440]"
        />
        {#if searchQuery}
          <button
            type="button"
            onclick={() => (searchQuery = "")}
            class="absolute right-2.5 top-2.5 text-stone-400 hover:text-stone-600"
            title="Hapus pencarian"
          >
            <X class="w-3.5 h-3.5" />
          </button>
        {/if}
      </div>

      <!-- Filter Kategori Identitas & Jenis -->
      <div class="flex flex-wrap items-center gap-2">
        <!-- Filter Identitas: Semua / Bernama / Anonim -->
        <div class="inline-flex rounded-lg border border-stone-200 bg-stone-50 p-0.5 text-xs">
          <button
            type="button"
            onclick={() => (identityFilter = "all")}
            class="px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer {identityFilter === 'all'
              ? 'bg-white text-stone-900 shadow-xs'
              : 'text-stone-600 hover:text-stone-900'}"
          >
            Semua Identitas
          </button>
          <button
            type="button"
            onclick={() => (identityFilter = "named")}
            class="px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer {identityFilter === 'named'
              ? 'bg-white text-stone-900 shadow-xs'
              : 'text-stone-600 hover:text-stone-900'}"
          >
            Bernama
          </button>
          <button
            type="button"
            onclick={() => (identityFilter = "anonymous")}
            class="px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer flex items-center gap-1 {identityFilter === 'anonymous'
              ? 'bg-white text-[#8f7440] font-semibold shadow-xs'
              : 'text-stone-600 hover:text-stone-900'}"
          >
            <EyeOff class="w-3 h-3" />
            <span>Tanpa Nama (Anonim)</span>
          </button>
        </div>

        {#if searchQuery || selectedFilter !== "all" || identityFilter !== "all" || giftSortKey !== "no"}
          <button
            type="button"
            onclick={resetFilters}
            class="inline-flex items-center gap-1 px-2.5 py-1 text-xs text-stone-600 hover:text-stone-900 bg-stone-100 hover:bg-stone-200 rounded-lg cursor-pointer transition-colors"
            title="Reset filter & sorting"
          >
            <RotateCcw class="w-3 h-3" />
            <span>Reset</span>
          </button>
        {/if}
      </div>
    </div>

    <!-- Filter Tab Jenis Tanda Kasih -->
    <div class="flex items-center gap-1.5 overflow-x-auto pt-1 border-t border-stone-100">
      <button
        onclick={() => (selectedFilter = "all")}
        class="px-3 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer {selectedFilter === 'all'
          ? 'bg-[#2c3834] text-white'
          : 'bg-stone-100 hover:bg-stone-200 text-stone-700'}"
      >
        Semua Jenis ({data.gifts.length})
      </button>
      <button
        onclick={() => (selectedFilter = "cash")}
        class="px-3 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 {selectedFilter === 'cash'
          ? 'bg-emerald-800 text-white'
          : 'bg-stone-100 hover:bg-stone-200 text-stone-700'}"
      >
        <Banknote class="w-3.5 h-3.5 text-emerald-600 {selectedFilter === 'cash' ? 'text-white' : ''}" />
        <span>Amplop Tunai</span>
      </button>
      <button
        onclick={() => (selectedFilter = "transfer")}
        class="px-3 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 {selectedFilter === 'transfer'
          ? 'bg-blue-800 text-white'
          : 'bg-stone-100 hover:bg-stone-200 text-stone-700'}"
      >
        <CreditCard class="w-3.5 h-3.5 text-blue-600 {selectedFilter === 'transfer' ? 'text-white' : ''}" />
        <span>Transfer Digital / QRIS</span>
      </button>
      <button
        onclick={() => (selectedFilter = "physical_gift")}
        class="px-3 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 {selectedFilter === 'physical_gift'
          ? 'bg-amber-800 text-white'
          : 'bg-stone-100 hover:bg-stone-200 text-stone-700'}"
      >
        <Package class="w-3.5 h-3.5 text-amber-600 {selectedFilter === 'physical_gift' ? 'text-white' : ''}" />
        <span>Kado Fisik ({data.summary.physicalGiftCount})</span>
      </button>
    </div>
  </div>

  <!-- Gifts Table -->
  <div class="bg-white rounded-xl border border-stone-200 shadow-2xs overflow-hidden">
    <div class="bg-stone-50 px-5 py-3 border-b border-stone-200 flex flex-wrap justify-between items-center gap-2">
      <span class="font-semibold text-xs text-stone-900">
        Daftar Tanda Kasih ({filteredAndSortedGifts.length} dari {data.gifts.length} Catatan)
      </span>
      <span class="text-xs text-stone-500">
        Subtotal Tampil: <strong class="text-stone-900 tabular-nums">
          {formatRupiah(
            filteredAndSortedGifts.reduce((acc: number, item: any) => acc + (Number(item.amount) || 0), 0)
          )}
        </strong>
      </span>
    </div>

    {#if filteredAndSortedGifts.length === 0}
      <div class="p-12 text-center text-xs text-stone-400 space-y-2">
        <Gift class="w-8 h-8 text-stone-300 mx-auto" />
        <p>Belum ada catatan tanda kasih yang sesuai filter.</p>
        <button
          onclick={() => openCreateModal()}
          class="text-xs font-semibold text-[#8f7440] hover:underline cursor-pointer"
        >
          + Tambah Catatan Pertama
        </button>
      </div>
    {:else}
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead class="bg-stone-50/70 text-stone-500 border-b border-stone-200 uppercase text-[10px]">
            <tr>
              <!-- Kolom No -->
              <th class="px-4 py-3 font-semibold w-12 text-center">
                <button
                  type="button"
                  onclick={() => toggleGiftSort("no")}
                  class="inline-flex items-center justify-center gap-1 hover:text-stone-900 cursor-pointer"
                  title="Urutkan Nomor"
                >
                  <span>No</span>
                  {#if giftSortKey === "no"}
                    {#if giftSortDirection === "asc"}
                      <ArrowUp class="w-3 h-3 text-[#8f7440]" />
                    {:else}
                      <ArrowDown class="w-3 h-3 text-[#8f7440]" />
                    {/if}
                  {:else}
                    <ArrowUpDown class="w-2.5 h-2.5 text-stone-300" />
                  {/if}
                </button>
              </th>

              <!-- Nama Pemberi / Tanggal -->
              <th class="px-4 py-3 font-semibold">
                <button
                  type="button"
                  onclick={() => toggleGiftSort("giver")}
                  class="inline-flex items-center gap-1 hover:text-stone-900 cursor-pointer"
                  title="Urutkan Nama Pemberi"
                >
                  <span>Nama Pemberi</span>
                  {#if giftSortKey === "giver"}
                    {#if giftSortDirection === "asc"}
                      <ArrowUp class="w-3 h-3 text-[#8f7440]" />
                    {:else}
                      <ArrowDown class="w-3 h-3 text-[#8f7440]" />
                    {/if}
                  {:else}
                    <ArrowUpDown class="w-2.5 h-2.5 text-stone-300" />
                  {/if}
                </button>
              </th>

              <!-- Kelompok / Relasi -->
              <th class="px-4 py-3 font-semibold">
                <button
                  type="button"
                  onclick={() => toggleGiftSort("group")}
                  class="inline-flex items-center gap-1 hover:text-stone-900 cursor-pointer"
                  title="Urutkan Kelompok"
                >
                  <span>Kelompok / Relasi</span>
                  {#if giftSortKey === "group"}
                    {#if giftSortDirection === "asc"}
                      <ArrowUp class="w-3 h-3 text-[#8f7440]" />
                    {:else}
                      <ArrowDown class="w-3 h-3 text-[#8f7440]" />
                    {/if}
                  {:else}
                    <ArrowUpDown class="w-2.5 h-2.5 text-stone-300" />
                  {/if}
                </button>
              </th>

              <!-- Jenis Tanda Kasih -->
              <th class="px-4 py-3 font-semibold">
                <button
                  type="button"
                  onclick={() => toggleGiftSort("type")}
                  class="inline-flex items-center gap-1 hover:text-stone-900 cursor-pointer"
                  title="Urutkan Jenis"
                >
                  <span>Jenis Tanda Kasih</span>
                  {#if giftSortKey === "type"}
                    {#if giftSortDirection === "asc"}
                      <ArrowUp class="w-3 h-3 text-[#8f7440]" />
                    {:else}
                      <ArrowDown class="w-3 h-3 text-[#8f7440]" />
                    {/if}
                  {:else}
                    <ArrowUpDown class="w-2.5 h-2.5 text-stone-300" />
                  {/if}
                </button>
              </th>

              <!-- Nominal / Rincian -->
              <th class="px-4 py-3 font-semibold text-right">
                <button
                  type="button"
                  onclick={() => toggleGiftSort("amount")}
                  class="inline-flex items-center gap-1 hover:text-stone-900 cursor-pointer ml-auto"
                  title="Urutkan Nominal"
                >
                  <span>Nominal / Nilai</span>
                  {#if giftSortKey === "amount"}
                    {#if giftSortDirection === "asc"}
                      <ArrowUp class="w-3 h-3 text-[#8f7440]" />
                    {:else}
                      <ArrowDown class="w-3 h-3 text-[#8f7440]" />
                    {/if}
                  {:else}
                    <ArrowUpDown class="w-2.5 h-2.5 text-stone-300" />
                  {/if}
                </button>
              </th>

              <!-- Penerima -->
              <th class="px-4 py-3 font-semibold">
                <button
                  type="button"
                  onclick={() => toggleGiftSort("receiver")}
                  class="inline-flex items-center gap-1 hover:text-stone-900 cursor-pointer"
                  title="Urutkan Penerima"
                >
                  <span>Penerima</span>
                  {#if giftSortKey === "receiver"}
                    {#if giftSortDirection === "asc"}
                      <ArrowUp class="w-3 h-3 text-[#8f7440]" />
                    {:else}
                      <ArrowDown class="w-3 h-3 text-[#8f7440]" />
                    {/if}
                  {:else}
                    <ArrowUpDown class="w-2.5 h-2.5 text-stone-300" />
                  {/if}
                </button>
              </th>

              <!-- Catatan / Doa -->
              <th class="px-4 py-3 font-semibold">
                <button
                  type="button"
                  onclick={() => toggleGiftSort("notes")}
                  class="inline-flex items-center gap-1 hover:text-stone-900 cursor-pointer"
                  title="Urutkan Catatan"
                >
                  <span>Catatan / No. Amplop</span>
                  {#if giftSortKey === "notes"}
                    {#if giftSortDirection === "asc"}
                      <ArrowUp class="w-3 h-3 text-[#8f7440]" />
                    {:else}
                      <ArrowDown class="w-3 h-3 text-[#8f7440]" />
                    {/if}
                  {:else}
                    <ArrowUpDown class="w-2.5 h-2.5 text-stone-300" />
                  {/if}
                </button>
              </th>

              <!-- Aksi -->
              <th class="px-4 py-3 text-right font-semibold">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-stone-100">
            {#each filteredAndSortedGifts as gift, idx}
              {@const isAnon = isItemAnonymous(gift)}
              <tr class="hover:bg-stone-50/60 transition-colors {gift.isEdited ? 'bg-[#faf6ed]/20' : ''}">
                <!-- Kolom No -->
                <td class="px-4 py-3.5 text-center font-mono text-stone-500 font-medium">
                  {idx + 1}
                </td>

                <!-- Nama Pemberi -->
                <td class="px-4 py-3.5 font-medium text-stone-900">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    {#if isAnon}
                      <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-stone-100 text-stone-700 border border-stone-200">
                        <EyeOff class="w-3 h-3 text-stone-500" />
                        <span>Anonim</span>
                      </span>
                    {/if}
                    <span class="font-semibold text-stone-900">{gift.giverName}</span>
                  </div>
                  <span class="text-[10px] text-stone-400 font-mono block mt-0.5">
                    {formatDateId(gift.receivedAt ?? new Date())}
                  </span>
                </td>

                <!-- Kelompok Tamu -->
                <td class="px-4 py-3.5 text-stone-600">
                  {#if gift.groupName}
                    <span class="inline-flex items-center gap-1 text-stone-800 font-medium">
                      <Users class="w-3 h-3 text-stone-400" />
                      {gift.groupName}
                    </span>
                    {#if gift.relationshipCategory}
                      <span class="text-[10px] text-stone-400 block">
                        {formatRelation(gift.relationshipCategory)}
                      </span>
                    {/if}
                  {:else if isAnon}
                    <span class="text-stone-400 italic text-[11px]">- Kotak Resepsi / Anonim -</span>
                  {:else}
                    <span class="text-stone-400 italic text-[11px]">- Tamu Luar / Bebas -</span>
                  {/if}
                </td>

                <!-- Jenis Tanda Kasih -->
                <td class="px-4 py-3.5">
                  {#if gift.giftType === "cash"}
                    <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                      <Banknote class="w-3 h-3 text-emerald-600" />
                      Amplop Tunai
                    </span>
                  {:else if gift.giftType === "transfer"}
                    <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-50 text-blue-800 border border-blue-200">
                      <CreditCard class="w-3 h-3 text-blue-600" />
                      Transfer ({gift.bankDestination || "Bank"})
                    </span>
                  {:else}
                    <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                      <Package class="w-3 h-3 text-amber-600" />
                      Kado Fisik
                    </span>
                  {/if}
                </td>

                <!-- Nominal / Rincian -->
                <td class="px-4 py-3.5 text-right font-mono tabular-nums">
                  {#if gift.giftType === "physical_gift"}
                    <span class="font-sans font-medium text-stone-800 text-xs">
                      {gift.giftDescription || "Kado Barang"}
                    </span>
                  {:else}
                    <span class="font-bold text-[#2c3834] text-sm">
                      {formatRupiah(gift.amount ?? 0)}
                    </span>
                  {/if}
                </td>

                <!-- Penerima -->
                <td class="px-4 py-3.5 text-stone-600">
                  {gift.receivedBy || "-"}
                </td>

                <!-- Catatan / Doa -->
                <td class="px-4 py-3.5 text-stone-500 max-w-xs truncate" title={gift.notes || ""}>
                  {gift.notes || "-"}
                </td>

                <!-- Aksi -->
                <td class="px-4 py-3.5 text-right whitespace-nowrap">
                  <div class="inline-flex items-center gap-1">
                    <!-- Tombol Riwayat (dengan penanda visual jika pernah diubah) -->
                    <button
                      type="button"
                      onclick={() => openHistoryModal(gift)}
                      title={gift.isEdited ? `Lihat riwayat (${gift.editCount}x perubahan)` : "Lihat riwayat catatan"}
                      class="relative p-1.5 rounded-lg border transition-all cursor-pointer {gift.isEdited
                        ? 'bg-[#faf6ed] text-[#8f7440] border-[#8f7440]/40 hover:bg-[#8f7440] hover:text-white shadow-2xs'
                        : 'text-stone-400 border-transparent hover:text-stone-700 hover:bg-stone-100'}"
                    >
                      <History class="w-3.5 h-3.5" />
                      {#if gift.isEdited}
                        <!-- Indicator dot pulse -->
                        <span class="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                          <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#8f7440] opacity-75"></span>
                          <span class="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#8f7440]"></span>
                        </span>
                      {/if}
                    </button>

                    <!-- Tombol Edit -->
                    <button
                      type="button"
                      onclick={() => openEditModal(gift)}
                      title="Edit catatan tanda kasih"
                      class="p-1.5 text-stone-400 hover:text-stone-800 hover:bg-stone-100 rounded-lg transition-colors cursor-pointer"
                    >
                      <Pencil class="w-3.5 h-3.5" />
                    </button>

                    <!-- Tombol Hapus -->
                    <button
                      type="button"
                      onclick={() => handleDelete(gift.id, gift.giverName)}
                      title="Hapus catatan (tersimpan di riwayat)"
                      class="p-1.5 text-stone-400 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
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
</div>

<!-- Modal Tambah / Edit Tanda Kasih -->
{#if showModal}
  <div class="fixed inset-0 bg-[#15211b]/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
    <div class="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl border border-stone-200 my-auto">
      <div class="flex justify-between items-center pb-3 border-b border-stone-100">
        <div>
          <h3 class="font-bold text-sm text-[#2c3834]">
            {isEditing ? "Edit Catatan Tanda Kasih" : "Catat Tanda Kasih / Amplop"}
          </h3>
          <p class="text-[11px] text-stone-500">
            Pencatatan amplop resepsi, transfer QRIS, atau kado fisik
          </p>
        </div>
        <button onclick={() => (showModal = false)} class="text-stone-400 hover:text-stone-600 cursor-pointer">
          <X class="w-4 h-4" />
        </button>
      </div>

      {#if feedbackMessage}
        <div class="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg">
          {feedbackMessage}
        </div>
      {/if}

      <form onsubmit={handleSubmit} class="space-y-3.5 text-xs">
        <!-- Opsi Amplop Tanpa Nama / Anonim -->
        <div class="p-3 bg-[#faf6ed] rounded-xl border border-[#8f7440]/25 space-y-2">
          <label class="flex items-start gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              bind:checked={isAnonymous}
              onchange={onToggleAnonymous}
              class="mt-0.5 rounded border-stone-300 text-[#8f7440] focus:ring-[#8f7440]"
            />
            <div>
              <span class="font-bold text-stone-900 block">Amplop Tanpa Nama / Anonim (Hamba Allah)</span>
              <span class="text-[11px] text-stone-600 block mt-0.5">
                Centang opsi ini jika amplop ditemukan di kotak resepsi tanpa nama. Nomor amplop dapat dicatat di kolom catatan.
              </span>
            </div>
          </label>
        </div>

        <!-- Hubungkan dengan Tamu Terdaftar (Non-Anonim) -->
        {#if !isAnonymous}
          <div>
            <label for="selectGuestGroup" class="block font-medium text-stone-700 mb-1">
              Hubungkan dengan Tamu Terdaftar (Opsional)
            </label>
            <select
              id="selectGuestGroup"
              value={selectedGroupId}
              onchange={onSelectGroupChange}
              class="w-full px-3 py-2 border border-stone-300 rounded-lg bg-stone-50/50 text-xs"
            >
              <option value="">-- Tamu Luar / Tanpa Kelompok Terdaftar --</option>
              {#each data.guestGroups as g}
                <option value={g.id}>
                  {g.groupName} ({formatRelation(g.relationshipCategory)})
                </option>
              {/each}
            </select>
          </div>
        {/if}

        <!-- Nama Pemberi -->
        <div>
          <label for="giverNameInput" class="block font-medium text-stone-700 mb-1">
            Nama Pemberi / Identitas <span class="text-rose-500">*</span>
          </label>
          <input
            id="giverNameInput"
            type="text"
            bind:value={giverName}
            required
            placeholder={isAnonymous ? "Anonim / Hamba Allah" : "Contoh: Bpk. H. Ahmad & Keluarga"}
            class="w-full px-3 py-2 border border-stone-300 rounded-lg bg-white"
          />
        </div>

        <!-- Jenis Tanda Kasih -->
        <div>
          <div class="block font-medium text-stone-700 mb-1">Jenis Tanda Kasih</div>
          <div class="grid grid-cols-3 gap-2">
            <label
              class="p-2.5 border rounded-lg text-center cursor-pointer transition-all {giftType === 'cash'
                ? 'border-emerald-600 bg-emerald-50/50 text-emerald-900 font-semibold'
                : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'}"
            >
              <input type="radio" name="giftType" value="cash" bind:group={giftType} class="sr-only" />
              <Banknote class="w-4 h-4 mx-auto mb-1 text-emerald-700" />
              <span class="text-[11px] block">Tunai</span>
            </label>

            <label
              class="p-2.5 border rounded-lg text-center cursor-pointer transition-all {giftType === 'transfer'
                ? 'border-blue-600 bg-blue-50/50 text-blue-900 font-semibold'
                : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'}"
            >
              <input type="radio" name="giftType" value="transfer" bind:group={giftType} class="sr-only" />
              <CreditCard class="w-4 h-4 mx-auto mb-1 text-blue-700" />
              <span class="text-[11px] block">Transfer</span>
            </label>

            <label
              class="p-2.5 border rounded-lg text-center cursor-pointer transition-all {giftType === 'physical_gift'
                ? 'border-amber-600 bg-amber-50/50 text-amber-900 font-semibold'
                : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'}"
            >
              <input type="radio" name="giftType" value="physical_gift" bind:group={giftType} class="sr-only" />
              <Package class="w-4 h-4 mx-auto mb-1 text-amber-700" />
              <span class="text-[11px] block">Kado Fisik</span>
            </label>
          </div>
        </div>

        {#if giftType !== "physical_gift"}
          <!-- Nominal Rupiah -->
          <div>
            <label for="amountInput" class="block font-medium text-stone-700 mb-1">
              Nominal Amplop / Transfer (Rp) <span class="text-rose-500">*</span>
            </label>
            <CurrencyInput
              id="amountInput"
              bind:value={amount}
              required
            />
            {#if amount > 0}
              <span class="text-[11px] text-stone-500 font-mono block mt-1">
                Terbilang: {formatRupiah(amount)}
              </span>
            {/if}
          </div>

          {#if giftType === "transfer"}
            <!-- Bank Tujuan -->
            <div>
              <label for="bankDestInput" class="block font-medium text-stone-700 mb-1">
                Bank Tujuan / Saluran Digital
              </label>
              <input
                id="bankDestInput"
                type="text"
                bind:value={bankDestination}
                placeholder="Contoh: BCA, Mandiri, QRIS Wedding"
                class="w-full px-3 py-2 border border-stone-300 rounded-lg bg-white"
              />
            </div>
          {/if}
        {:else}
          <!-- Deskripsi Kado Fisik -->
          <div>
            <label for="giftDescInput" class="block font-medium text-stone-700 mb-1">
              Deskripsi Barang / Kado Fisik <span class="text-rose-500">*</span>
            </label>
            <input
              id="giftDescInput"
              type="text"
              bind:value={giftDescription}
              required
              placeholder="Contoh: Smart TV 43 Inch, Microwave, Perhiasan Emas"
              class="w-full px-3 py-2 border border-stone-300 rounded-lg bg-white"
            />
          </div>
        {/if}

        <!-- Penerima -->
        <div>
          <label for="receivedByInput" class="block font-medium text-stone-700 mb-1">
            Diterima Oleh (Panitia / Meja Penerima)
          </label>
          <input
            id="receivedByInput"
            type="text"
            bind:value={receivedBy}
            placeholder="Contoh: Meja Resepsi A, Tante Rina"
            class="w-full px-3 py-2 border border-stone-300 rounded-lg bg-white"
          />
        </div>

        <!-- Catatan / Nomor Amplop -->
        <div>
          <label for="notesInput" class="block font-medium text-stone-700 mb-1">
            {isAnonymous ? "Nomor Amplop Kotak / Keterangan Ciri-ciri" : "Nomor Amplop / Catatan / Pesan Ucapan"}
          </label>
          <textarea
            id="notesInput"
            bind:value={notes}
            rows="2"
            placeholder={isAnonymous ? "Contoh: Amplop No. 042 (polos putih), dimasukkan kotak meja barat..." : "Contoh: Amplop No. 042, ucapan selamat samawa..."}
            class="w-full px-3 py-2 border border-stone-300 rounded-lg bg-white"
          ></textarea>
        </div>

        <!-- Modal Actions -->
        <div class="flex justify-end gap-2 pt-3 border-t border-stone-100">
          <button
            type="button"
            onclick={() => (showModal = false)}
            class="px-3.5 py-2 border border-stone-300 text-stone-600 rounded-lg hover:bg-stone-50 cursor-pointer font-medium"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            class="px-4 py-2 bg-[#2c3834] hover:bg-[#15211b] text-white font-semibold rounded-lg shadow-2xs cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? "Menyimpan..." : isEditing ? "Simpan Perubahan" : "Simpan Tanda Kasih"}
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}

<!-- Modal Riwayat Perubahan & Audit Trail -->
{#if showHistoryModal}
  <div
    class="fixed inset-0 bg-[#15211b]/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto"
    role="dialog"
    aria-modal="true"
  >
    <div
      class="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-2xl border border-[#8f7440]/25 max-h-[90vh] flex flex-col my-auto"
    >
      <!-- Header Modal -->
      <div class="flex items-start justify-between pb-3 border-b border-stone-200">
        <div class="flex items-center gap-3">
          <div
            class="w-10 h-10 rounded-xl bg-[#faf6ed] text-[#8f7440] flex items-center justify-center border border-[#8f7440]/30 shadow-xs"
          >
            <History class="w-5 h-5" />
          </div>
          <div>
            <h3 class="font-bold text-base text-[#2c3834]">
              Riwayat Perubahan Tanda Kasih
            </h3>
            {#if selectedGiftForHistory}
              <p class="text-xs text-stone-500">
                Pemberi: <strong class="text-stone-800">{selectedGiftForHistory.giverName}</strong>
                {#if selectedGiftForHistory.giftType !== "physical_gift"}
                  • {formatRupiah(selectedGiftForHistory.amount)}
                {:else}
                  • {selectedGiftForHistory.giftDescription || "Kado Fisik"}
                {/if}
              </p>
            {/if}
          </div>
        </div>
        <button
          type="button"
          onclick={() => {
            showHistoryModal = false;
            selectedGiftForHistory = null;
            giftHistoryData = null;
          }}
          class="p-1.5 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-lg cursor-pointer transition-colors"
          title="Tutup riwayat"
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Content Area -->
      <div class="flex-1 overflow-y-auto pr-1 space-y-4">
        {#if historyLoading}
          <div class="py-12 flex flex-col items-center justify-center text-center space-y-3">
            <div
              class="w-8 h-8 border-3 border-[#8f7440]/30 border-t-[#8f7440] rounded-full animate-spin"
            ></div>
            <p class="text-xs text-stone-500 font-medium">
              Memuat data riwayat perubahan & audit trail...
            </p>
          </div>
        {:else if historyErrorMsg}
          <div
            class="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2"
          >
            <AlertCircle class="w-4 h-4 shrink-0" />
            <span>{historyErrorMsg}</span>
          </div>
        {:else if giftHistoryData}
          {@const updateLogs = giftHistoryData.logs.filter((l) => l.action === "gift.update")}
          {@const createLog = giftHistoryData.logs.find((l) => l.action === "gift.create")}
          {@const restoreLogs = giftHistoryData.logs.filter((l) => l.action === "gift.restore")}

          <!-- Status Ringkasan -->
          <div
            class="bg-[#faf6ed] rounded-xl p-3.5 border border-[#8f7440]/25 flex flex-wrap items-center justify-between gap-2.5 text-xs"
          >
            <div class="flex items-center gap-2">
              <span class="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#8f7440] text-white text-[11px] font-bold">
                {updateLogs.length}
              </span>
              <span class="text-[#2c3834] font-medium">
                {#if updateLogs.length === 0}
                  Data belum pernah diedit sejak dibuat
                {:else}
                  Total {updateLogs.length} kali perubahan tercatat
                {/if}
              </span>
            </div>
            <div class="text-[11px] text-stone-500 font-mono">
              ID: {giftHistoryData.gift.id}
            </div>
          </div>

          <!-- Timeline Logs -->
          <div class="space-y-3">
            {#if updateLogs.length === 0 && !createLog && restoreLogs.length === 0}
              <div class="p-8 text-center text-stone-400 text-xs">
                Belum ada catatan log aktivitas untuk item ini.
              </div>
            {/if}

            {#each giftHistoryData.logs as log}
              {@const parsedUa = parseUserAgent(log.userAgent)}
              {@const diffs = log.action === "gift.update" ? getFieldDiffs(log.oldValues, log.newValues) : []}
              <div
                class="bg-white rounded-xl border p-4 shadow-xs space-y-3 transition-colors {log.action === 'gift.update'
                  ? 'border-amber-200/80 bg-amber-50/20'
                  : log.action === 'gift.restore'
                    ? 'border-emerald-200/80 bg-emerald-50/20'
                    : 'border-stone-200'}"
              >
                <!-- Header Log -->
                <div class="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-stone-100 text-xs">
                  <div class="flex items-center gap-2">
                    {#if log.action === "gift.update"}
                      <span class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#faf6ed] text-[#8f7440] border border-[#8f7440]/30">
                        Perubahan Data
                      </span>
                    {:else if log.action === "gift.restore"}
                      <span class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                        Dipulihkan dari Terhapus
                      </span>
                    {:else if log.action === "gift.create"}
                      <span class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
                        Pencatatan Pertama
                      </span>
                    {:else}
                      <span class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-stone-100 text-stone-700">
                        {log.action}
                      </span>
                    {/if}

                    <span class="text-stone-400">•</span>
                    <div class="inline-flex items-center gap-1 text-stone-600 text-[11px]">
                      <Clock class="w-3.5 h-3.5 text-stone-400" />
                      <span>
                        {new Date(log.createdAt).toLocaleString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })} WIB
                      </span>
                    </div>
                  </div>

                  <div class="inline-flex items-center gap-1.5 text-stone-700 text-xs">
                    <User class="w-3.5 h-3.5 text-stone-400" />
                    <span>Oleh: <strong>{log.userName || "Pengguna"}</strong></span>
                    {#if log.userEmail}
                      <span class="text-[10px] text-stone-400">({log.userEmail})</span>
                    {/if}
                  </div>
                </div>

                <!-- Info Audit IP & Perangkat (Device) -->
                <div class="p-2.5 rounded-lg bg-stone-50 border border-stone-200/80 space-y-1.5 text-xs">
                  <div class="flex flex-wrap items-center gap-2">
                    <div class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-white border border-stone-200 font-mono text-[11px] text-stone-800">
                      <Globe class="w-3 h-3 text-[#8f7440]" />
                      <span>IP: <strong>{log.ipAddress || "127.0.0.1"}</strong></span>
                    </div>

                    <div class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-white border border-stone-200 text-[11px] text-stone-800">
                      {#if parsedUa.deviceType === "Mobile"}
                        <Smartphone class="w-3 h-3 text-sky-600" />
                      {:else if parsedUa.deviceType === "Tablet"}
                        <Tablet class="w-3 h-3 text-amber-600" />
                      {:else}
                        <Monitor class="w-3 h-3 text-emerald-600" />
                      {/if}
                      <span>{parsedUa.summary}</span>
                    </div>
                  </div>

                  <details class="text-[11px] text-stone-500 cursor-pointer pt-1 border-t border-stone-200/60">
                    <summary class="hover:text-stone-800 select-none text-[10px] font-medium">Detail User-Agent</summary>
                    <div class="mt-1 p-2 bg-stone-100 rounded text-[10px] font-mono break-all text-stone-700 select-all border border-stone-200/60">
                      {log.userAgent || "Tidak ada data User-Agent"}
                    </div>
                  </details>
                </div>

                <!-- Perbandingan Perubahan (Diff) -->
                {#if log.action === "gift.update"}
                  {#if diffs.length > 0}
                    <div class="space-y-1.5 pt-1">
                      <div class="text-[11px] font-semibold text-stone-700">Rincian Nilai yang Diubah:</div>
                      <div class="grid grid-cols-1 gap-1.5 text-xs">
                        {#each diffs as diff}
                          <div class="p-2 rounded bg-stone-50 border border-stone-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px]">
                            <span class="font-medium text-stone-700 sm:w-1/3">{diff.label}:</span>
                            <div class="flex items-center gap-2 sm:w-2/3">
                              <span class="text-rose-700 line-through bg-rose-50 px-1.5 py-0.5 rounded">
                                {diff.oldFormatted}
                              </span>
                              <span class="text-stone-400">➔</span>
                              <span class="text-emerald-800 font-semibold bg-emerald-50 px-1.5 py-0.5 rounded">
                                {diff.newFormatted}
                              </span>
                            </div>
                          </div>
                        {/each}
                      </div>
                    </div>
                  {:else}
                    <p class="text-[11px] text-stone-500 italic">
                      Catatan tanda kasih diperbarui tanpa perubahan field utama (re-save).
                    </p>
                  {/if}
                {:else if log.action === "gift.create"}
                  <p class="text-[11px] text-stone-500">
                    Catatan awal dibuat pada waktu tersebut.
                  </p>
                {/if}
              </div>
            {/each}
          </div>
        {/if}
      </div>

      <!-- Footer Modal -->
      <div class="flex justify-end pt-3 border-t border-stone-100">
        <button
          type="button"
          onclick={() => {
            showHistoryModal = false;
            selectedGiftForHistory = null;
            giftHistoryData = null;
          }}
          class="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white rounded-lg text-xs font-semibold cursor-pointer"
        >
          Tutup
        </button>
      </div>
    </div>
  </div>
{/if}

<!-- Modal Data Tanda Kasih Dihapus -->
{#if showDeletedModal}
  <div
    class="fixed inset-0 bg-[#15211b]/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto"
    role="dialog"
    aria-modal="true"
  >
    <div
      class="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-2xl border border-rose-200 max-h-[90vh] flex flex-col my-auto"
    >
      <!-- Header Modal -->
      <div class="flex items-start justify-between pb-3 border-b border-stone-200">
        <div class="flex items-center gap-3">
          <div
            class="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center border border-rose-200 shadow-xs"
          >
            <Trash2 class="w-5 h-5" />
          </div>
          <div>
            <h3 class="font-bold text-base text-rose-950">
              Riwayat Data Tanda Kasih Dihapus
            </h3>
            <p class="text-xs text-stone-500">
              Semua amplop dan kado yang pernah dihapus tersimpan aman di sini dan dapat dipulihkan.
            </p>
          </div>
        </div>
        <button
          type="button"
          onclick={() => (showDeletedModal = false)}
          class="p-1.5 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-lg cursor-pointer transition-colors"
          title="Tutup riwayat terhapus"
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Content Area -->
      <div class="flex-1 overflow-y-auto pr-1 space-y-3.5">
        {#if deletedLoading}
          <div class="py-12 flex flex-col items-center justify-center text-center space-y-3">
            <div class="w-8 h-8 border-3 border-rose-300 border-t-rose-600 rounded-full animate-spin"></div>
            <p class="text-xs text-stone-500 font-medium">
              Memuat data tanda kasih yang dihapus...
            </p>
          </div>
        {:else if deletedErrorMsg}
          <div class="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
            <AlertCircle class="w-4 h-4 shrink-0" />
            <span>{deletedErrorMsg}</span>
          </div>
        {:else if deletedLogs.length === 0}
          <div class="py-12 text-center space-y-2">
            <ShieldCheck class="w-10 h-10 text-emerald-600 mx-auto opacity-70" />
            <div class="font-bold text-stone-800 text-sm">Tidak Ada Catatan yang Dihapus</div>
            <p class="text-xs text-stone-500 max-w-sm mx-auto">
              Semua tanda kasih dan amplop masih tersimpan rapi dan aktif pada sistem.
            </p>
          </div>
        {:else}
          <div class="text-xs text-stone-500 font-medium mb-1">
            Ditemukan {deletedLogs.length} catatan tanda kasih yang pernah dihapus:
          </div>
          {#each deletedLogs as log}
            {@const parsedUa = parseUserAgent(log.userAgent)}
            {@const old = log.oldValues || {}}
            <div class="bg-white rounded-xl border border-rose-100/90 hover:border-rose-300 p-4 shadow-xs space-y-3 transition-colors">
              <!-- Header Bar Card -->
              <div class="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-stone-100 text-xs">
                <div class="flex items-center gap-2">
                  <span class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                    Dihapus
                  </span>
                  <span class="text-stone-400">•</span>
                  <div class="inline-flex items-center gap-1 text-stone-600 text-[11px]">
                    <Clock class="w-3.5 h-3.5 text-stone-400" />
                    <span>
                      {new Date(log.createdAt).toLocaleString("id-ID", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })} WIB
                    </span>
                  </div>
                </div>

                <div class="inline-flex items-center gap-1.5 text-stone-700 text-xs">
                  <User class="w-3.5 h-3.5 text-stone-400" />
                  <span>Dihapus oleh: <strong>{log.userName || "Pengguna"}</strong></span>
                  {#if log.userEmail}
                    <span class="text-[10px] text-stone-400">({log.userEmail})</span>
                  {/if}
                </div>
              </div>

              <!-- Info Audit IP & Perangkat (Device) -->
              <div class="p-2.5 rounded-lg bg-stone-50 border border-stone-200/80 space-y-1.5 text-xs">
                <div class="flex flex-wrap items-center gap-2">
                  <div class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-white border border-stone-200 font-mono text-[11px] text-stone-800">
                    <Globe class="w-3 h-3 text-[#8f7440]" />
                    <span>IP: <strong>{log.ipAddress || "127.0.0.1"}</strong></span>
                  </div>

                  <div class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-white border border-stone-200 text-[11px] text-stone-800">
                    {#if parsedUa.deviceType === "Mobile"}
                      <Smartphone class="w-3 h-3 text-sky-600" />
                    {:else if parsedUa.deviceType === "Tablet"}
                      <Tablet class="w-3 h-3 text-amber-600" />
                    {:else}
                      <Monitor class="w-3 h-3 text-emerald-600" />
                    {/if}
                    <span>{parsedUa.summary}</span>
                  </div>
                </div>

                <details class="text-[11px] text-stone-500 cursor-pointer pt-1 border-t border-stone-200/60">
                  <summary class="hover:text-stone-800 select-none text-[10px] font-medium">Detail User-Agent</summary>
                  <div class="mt-1 p-2 bg-stone-100 rounded text-[10px] font-mono break-all text-stone-700 select-all border border-stone-200/60">
                    {log.userAgent || "Tidak ada User-Agent"}
                  </div>
                </details>
              </div>

              <!-- Rincian Nilai yang Dihapus -->
              <div class="p-3 rounded-lg bg-rose-50/40 border border-rose-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div class="space-y-0.5">
                  <div class="font-bold text-stone-900 text-sm">
                    {old.giverName || "Anonim / Hamba Allah"}
                  </div>
                  <div class="text-[11px] text-stone-600">
                    {#if old.giftType === "cash"}
                      <span class="text-emerald-700 font-semibold font-mono">{formatRupiah(Number(old.amount) || 0)}</span> (Amplop Tunai)
                    {:else if old.giftType === "transfer"}
                      <span class="text-blue-700 font-semibold font-mono">{formatRupiah(Number(old.amount) || 0)}</span> (Transfer {old.bankDestination || "Bank"})
                    {:else}
                      <span class="text-amber-700 font-semibold">{old.giftDescription || "Kado Fisik"}</span>
                    {/if}
                    {#if old.receivedBy}
                      • Diterima: {old.receivedBy}
                    {/if}
                  </div>
                  {#if old.notes}
                    <div class="text-[10px] text-stone-500 italic mt-0.5">
                      Catatan: {old.notes}
                    </div>
                  {/if}
                </div>

                <!-- Tombol Pulihkan -->
                <button
                  type="button"
                  disabled={restoringLogId === log.id}
                  onclick={() => handleRestoreGift(log.id)}
                  class="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50 shrink-0 shadow-2xs transition-colors"
                >
                  {restoringLogId === log.id ? "Memulihkan..." : "Pulihkan / Restore"}
                </button>
              </div>
            </div>
          {/each}
        {/if}
      </div>

      <!-- Footer Modal -->
      <div class="flex justify-end pt-3 border-t border-stone-100">
        <button
          type="button"
          onclick={() => (showDeletedModal = false)}
          class="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white rounded-lg text-xs font-semibold cursor-pointer"
        >
          Tutup
        </button>
      </div>
    </div>
  </div>
{/if}
