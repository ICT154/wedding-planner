<script lang="ts">
  import { invalidateAll } from "$app/navigation";
  import CurrencyInput from "$lib/components/CurrencyInput.svelte";
  import { page } from "$app/stores";
  import { onMount } from "svelte";
  import { formatRupiah, formatDateId } from "@wedding/shared-utils";
  import Gift from "lucide-svelte/icons/gift";
  import Banknote from "lucide-svelte/icons/banknote";
  import CreditCard from "lucide-svelte/icons/credit-card";
  import Package from "lucide-svelte/icons/package";
  import Plus from "lucide-svelte/icons/plus";
  import Search from "lucide-svelte/icons/search";
  import X from "lucide-svelte/icons/x";
  import Edit3 from "lucide-svelte/icons/edit-3";
  import Trash2 from "lucide-svelte/icons/trash-2";
  import CheckCircle2 from "lucide-svelte/icons/check-circle-2";
  import Users from "lucide-svelte/icons/users";
  import Scale from "lucide-svelte/icons/scale";
  import TrendingUp from "lucide-svelte/icons/trending-up";
  import Target from "lucide-svelte/icons/target";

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

  let showModal = $state(false);
  let isEditing = $state(false);
  let editingId = $state<string | null>(null);

  // Filter state
  let searchQuery = $state("");
  let selectedFilter = $state<"all" | "cash" | "transfer" | "physical_gift">("all");

  // Form state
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

  // Derived filtered list
  const filteredGifts = $derived(
    data.gifts.filter((g: any) => {
      if (selectedFilter !== "all" && g.giftType !== selectedFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchGiver = g.giverName?.toLowerCase().includes(q);
        const matchGroup = g.groupName?.toLowerCase().includes(q);
        const matchDesc = g.giftDescription?.toLowerCase().includes(q);
        const matchNotes = g.notes?.toLowerCase().includes(q);
        if (!matchGiver && !matchGroup && !matchDesc && !matchNotes) return false;
      }
      return true;
    }),
  );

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

  function onSelectGroupChange(e: Event) {
    const target = e.target as HTMLSelectElement;
    const val = target.value;
    selectedGroupId = val;
    if (val) {
      const found = data.guestGroups.find((g: any) => g.id === val);
      if (found && !giverName) {
        giverName = found.groupName;
      }
    }
  }

  async function handleSubmit(e: SubmitEvent) {
    e.preventDefault();
    isSubmitting = true;
    feedbackMessage = "";

    const payload = {
      guestGroupId: selectedGroupId || undefined,
      giverName: giverName.trim(),
      giftType,
      amount: giftType === "physical_gift" ? 0 : Number(amount),
      giftDescription: giftType === "physical_gift" ? giftDescription.trim() : undefined,
      bankDestination: giftType === "transfer" ? bankDestination.trim() : undefined,
      receivedBy: receivedBy.trim() || undefined,
      notes: notes.trim() || undefined,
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
    if (!confirm(`Hapus catatan tanda kasih dari "${name}"?`)) return;

    const res = await fetch(`/api/weddings/${data.weddingId}/gifts/${giftId}`, {
      method: "DELETE",
    });

    if (res.ok) {
      await invalidateAll();
    }
  }
</script>

<svelte:head>
  <title>Tanda Kasih - Personal Wedding Planner</title>
</svelte:head>

<div class="space-y-6">
  <!-- Header -->
  <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 rounded-xl border border-stone-200 shadow-2xs">
    <div>
      <div class="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-700 text-[11px] font-medium mb-1.5">
        <Gift class="w-3.5 h-3.5 text-stone-600" />
        <span>Pencatatan Hadiah & Amplop</span>
      </div>
      <h1 class="text-xl sm:text-2xl font-bold tracking-tight text-stone-900">
        Tanda Kasih & Amplop
      </h1>
      <p class="text-xs text-stone-500 mt-1">
        Pencatatan amplop tunai, transfer digital/QRIS, dan kado fisik dari tamu undangan terhubung.
      </p>
    </div>

    <div class="flex flex-wrap gap-2">
      <button
        onclick={() => openCreateModal()}
        class="inline-flex items-center gap-1.5 px-4 py-2 bg-stone-900 hover:bg-stone-800 text-xs font-semibold text-white rounded-lg shadow-2xs transition-colors cursor-pointer"
      >
        <Plus class="w-3.5 h-3.5" />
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
        <Gift class="w-4 h-4 text-amber-700" />
      </div>
      <div class="text-xl font-bold text-stone-900 font-mono tabular-nums">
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
      <div class="text-xl font-bold text-stone-900 font-mono tabular-nums">
        {data.summary.physicalGiftCount} <span class="text-xs font-normal text-stone-500">Barang</span>
      </div>
      <p class="text-[11px] text-stone-500">Hadiah barang langsung di lokasi</p>
    </div>
  </div>

  <!-- Analisis Balik Modal (Break-even) & Rata-rata Pendapatan per Orang -->
  <div class="bg-white rounded-xl border border-stone-200 shadow-2xs p-4 sm:p-5 space-y-4">
    <div class="flex flex-col sm:flex-row justify-between sm:items-center gap-2 border-b border-stone-100 pb-3">
      <div class="flex items-center gap-2.5">
        <div class="w-8 h-8 rounded-lg bg-stone-100 text-stone-700 flex items-center justify-center">
          <Scale class="w-4 h-4 text-[#c29b38]" />
        </div>
        <div>
          <h2 class="text-xs font-bold text-stone-900 uppercase tracking-wider">
            Analisis Rata-Rata Pendapatan & Balik Modal (Break-Even)
          </h2>
          <p class="text-[11px] text-stone-500">
            Perbandingan total tanda kasih terhadap pengeluaran keseluruhan budget pernikahan ({formatRupiah(data.summary.totalBudget)})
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
        <span class="text-lg font-bold text-stone-900 block tabular-nums">
          {formatRupiah(data.summary.avgPerGiver)}
        </span>
        <p class="text-[10px] text-stone-500 leading-tight">
          Dari <strong>{data.summary.monetaryGiversCount}</strong> tamu yang memberikan amplop/transfer
        </p>
      </div>

      <!-- Metrik 2: Rata-rata per Tamu / Pax Keseluruhan -->
      <div class="p-3.5 bg-stone-50/80 rounded-lg border border-stone-200/70 space-y-1">
        <span class="text-[11px] font-medium text-stone-500 block">Rata-Rata per Tamu Terdata</span>
        <span class="text-lg font-bold text-stone-900 block tabular-nums">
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
        <span class="text-lg font-bold {data.summary.netDiff >= 0 ? 'text-emerald-700' : 'text-stone-900'} block tabular-nums">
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
          class="h-full rounded-full transition-all duration-500 {data.summary.recoveryRate >= 100 ? 'bg-emerald-600' : 'bg-[#c29b38]'}"
          style="width: {Math.min(100, data.summary.recoveryRate)}%"
        ></div>
      </div>
    </div>
  </div>

  <!-- Search & Filter Bar -->
  <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 rounded-xl border border-stone-200 shadow-2xs">
    <div class="relative flex-1 max-w-md">
      <Search class="w-3.5 h-3.5 absolute left-3 top-3 text-stone-400" />
      <input
        type="text"
        bind:value={searchQuery}
        placeholder="Cari nama pemberi, kelompok tamu, atau kado..."
        class="w-full pl-9 pr-3 py-1.5 text-xs bg-stone-50/50 border border-stone-200 rounded-lg focus:outline-none focus:border-stone-400"
      />
    </div>

    <div class="flex items-center gap-1.5 overflow-x-auto">
      <button
        onclick={() => (selectedFilter = "all")}
        class="px-3 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer {selectedFilter === 'all'
          ? 'bg-stone-900 text-white'
          : 'bg-stone-100 hover:bg-stone-200 text-stone-700'}"
      >
        Semua
      </button>
      <button
        onclick={() => (selectedFilter = "cash")}
        class="px-3 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer {selectedFilter === 'cash'
          ? 'bg-emerald-800 text-white'
          : 'bg-stone-100 hover:bg-stone-200 text-stone-700'}"
      >
        Amplop Tunai
      </button>
      <button
        onclick={() => (selectedFilter = "transfer")}
        class="px-3 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer {selectedFilter === 'transfer'
          ? 'bg-blue-800 text-white'
          : 'bg-stone-100 hover:bg-stone-200 text-stone-700'}"
      >
        Transfer
      </button>
      <button
        onclick={() => (selectedFilter = "physical_gift")}
        class="px-3 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer {selectedFilter === 'physical_gift'
          ? 'bg-amber-800 text-white'
          : 'bg-stone-100 hover:bg-stone-200 text-stone-700'}"
      >
        Kado Fisik
      </button>
    </div>
  </div>

  <!-- Gifts Table -->
  <div class="bg-white rounded-xl border border-stone-200 shadow-2xs overflow-hidden">
    <div class="bg-stone-50 px-5 py-3 border-b border-stone-200 flex justify-between items-center">
      <span class="font-semibold text-xs text-stone-900">
        Daftar Tanda Kasih Diterima ({filteredGifts.length} Catatan)
      </span>
      <span class="text-xs text-stone-500">
        Subtotal Tampil: <strong class="text-stone-900 tabular-nums">
          {formatRupiah(
            filteredGifts.reduce((acc: number, item: any) => acc + (Number(item.amount) || 0), 0)
          )}
        </strong>
      </span>
    </div>

    {#if filteredGifts.length === 0}
      <div class="p-12 text-center text-xs text-stone-400 space-y-2">
        <Gift class="w-8 h-8 text-stone-300 mx-auto" />
        <p>Belum ada catatan tanda kasih yang sesuai filter.</p>
        <button
          onclick={() => openCreateModal()}
          class="text-xs font-semibold text-stone-800 hover:underline cursor-pointer"
        >
          + Tambah Catatan Pertama
        </button>
      </div>
    {:else}
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead class="bg-stone-50/50 text-stone-500 border-b border-stone-100 uppercase text-[10px]">
            <tr>
              <th class="px-5 py-3 font-medium">Nama Pemberi</th>
              <th class="px-4 py-3 font-medium">Kelompok / Relasi</th>
              <th class="px-4 py-3 font-medium">Jenis Tanda Kasih</th>
              <th class="px-4 py-3 font-medium text-right">Nominal / Rincian</th>
              <th class="px-4 py-3 font-medium">Penerima</th>
              <th class="px-4 py-3 font-medium">Catatan / Doa</th>
              <th class="px-4 py-3 text-right font-medium">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-stone-100">
            {#each filteredGifts as gift}
              <tr class="hover:bg-stone-50/50 transition-colors">
                <!-- Nama Pemberi -->
                <td class="px-5 py-3.5 font-medium text-stone-900">
                  <div class="flex items-center gap-1.5">
                    <span>{gift.giverName}</span>
                  </div>
                  <span class="text-[10px] text-stone-400 font-mono block">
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
                  {:else}
                    <span class="text-stone-400 italic text-[11px]">- Tamu Luar -</span>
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
                    <span class="font-bold text-stone-900 text-sm">
                      {formatRupiah(gift.amount ?? 0)}
                    </span>
                  {/if}
                </td>

                <!-- Penerima -->
                <td class="px-4 py-3.5 text-stone-600">
                  {gift.receivedBy || "-"}
                </td>

                <!-- Catatan / Doa -->
                <td class="px-4 py-3.5 text-stone-500 max-w-xs truncate">
                  {gift.notes || "-"}
                </td>

                <!-- Aksi -->
                <td class="px-4 py-3.5 text-right space-x-1 whitespace-nowrap">
                  <button
                    onclick={() => openEditModal(gift)}
                    title="Edit catatan"
                    class="p-1.5 text-stone-500 hover:text-stone-900 hover:bg-stone-100 rounded-md transition-colors cursor-pointer inline-block"
                  >
                    <Edit3 class="w-3.5 h-3.5" />
                  </button>
                  <button
                    onclick={() => handleDelete(gift.id, gift.giverName)}
                    title="Hapus catatan"
                    class="p-1.5 text-stone-500 hover:text-rose-700 hover:bg-rose-50 rounded-md transition-colors cursor-pointer inline-block"
                  >
                    <Trash2 class="w-3.5 h-3.5" />
                  </button>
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
  <div class="fixed inset-0 bg-stone-900/50 flex items-center justify-center p-4 z-50">
    <div class="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl border border-stone-200">
      <div class="flex justify-between items-center pb-3 border-b border-stone-100">
        <div>
          <h3 class="font-bold text-sm text-stone-900">
            {isEditing ? "Edit Catatan Tanda Kasih" : "Catat Tanda Kasih / Amplop"}
          </h3>
          <p class="text-[11px] text-stone-500">
            Input amplop tunai, transfer, atau kado pernikahan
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
        <!-- Hubungkan dengan Tamu Terdaftar -->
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

        <!-- Nama Pemberi -->
        <div>
          <label for="giverNameInput" class="block font-medium text-stone-700 mb-1">
            Nama Pemberi / Keluarga <span class="text-rose-500">*</span>
          </label>
          <input
            id="giverNameInput"
            type="text"
            bind:value={giverName}
            required
            placeholder="Contoh: Bpk. H. Ahmad & Keluarga"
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

        <!-- Catatan / Doa -->
        <div>
          <label for="notesInput" class="block font-medium text-stone-700 mb-1">
            Nomor Amplop / Catatan / Pesan Ucapan
          </label>
          <textarea
            id="notesInput"
            bind:value={notes}
            rows="2"
            placeholder="Contoh: Amplop No. 042, ucapan selamat samawa..."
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
            class="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white font-semibold rounded-lg shadow-2xs cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? "Menyimpan..." : isEditing ? "Simpan Perubahan" : "Simpan Tanda Kasih"}
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}
