<script lang="ts">
  import { formatRupiah } from "@wedding/shared-utils";
  import { invalidateAll } from "$app/navigation";
  import { softReveal } from "$lib/utils/motion";
  import PageHeader from "$lib/components/ui/PageHeader.svelte";
  import ToastBanner from "$lib/components/ui/ToastBanner.svelte";
  import ConfirmDialog from "$lib/components/ui/ConfirmDialog.svelte";
  import StateView from "$lib/components/ui/StateView.svelte";
  import CurrencyInput from "$lib/components/CurrencyInput.svelte";
  import VendorModals from "$lib/components/vendors/VendorModals.svelte";
  import Search from "lucide-svelte/icons/search";
  import Building2 from "lucide-svelte/icons/building-2";
  import MapPin from "lucide-svelte/icons/map-pin";
  import MessageSquare from "lucide-svelte/icons/message-square";
  import Plus from "lucide-svelte/icons/plus";
  import SlidersHorizontal from "lucide-svelte/icons/sliders-horizontal";
  import Pencil from "lucide-svelte/icons/pencil";
  import Trash2 from "lucide-svelte/icons/trash-2";
  import Eye from "lucide-svelte/icons/eye";
  import Tag from "lucide-svelte/icons/tag";
  import X from "lucide-svelte/icons/x";
  import ChevronDown from "lucide-svelte/icons/chevron-down";

  let { data } = $props();

  let activeTab: "list" | "matching" = $state("list");
  let categoryFilter = $state("all");
  let statusFilter = $state("all");
  let searchQuery = $state("");

  let feedbackMsg = $state("");
  let feedbackTone: "success" | "error" = $state("success");

  let showAddModal = $state(false);
  let showEditModal = $state(false);
  let showDetailModal = $state(false);
  let showCategoryModal = $state(false);

  let viewingVendor = $state<any>(null);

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

  // Add Vendor Form
  let vName = $state("");
  let vCategory = $state("");
  let vLocation = $state("");
  let vServiceArea = $state("");
  let vPriceMin = $state<number | null>(null);
  let vPriceMax = $state<number | null>(null);
  let vCapacityMin = $state<number | null>(null);
  let vCapacityMax = $state<number | null>(null);
  let vServiceType = $state("indoor");
  let vEventStyle = $state("");
  let vContactName = $state("");
  let vContactPhone = $state("");
  let vContactIg = $state("");
  let vPortfolioUrl = $state("");
  let vStatus = $state("prospect");
  let vNotes = $state("");
  let addErrorMsg = $state("");

  // Edit Vendor Form
  let editId = $state("");
  let editName = $state("");
  let editCategory = $state("");
  let editLocation = $state("");
  let editServiceArea = $state("");
  let editPriceMin = $state<number | null>(null);
  let editPriceMax = $state<number | null>(null);
  let editCapacityMin = $state<number | null>(null);
  let editCapacityMax = $state<number | null>(null);
  let editServiceType = $state("indoor");
  let editEventStyle = $state("");
  let editContactName = $state("");
  let editContactPhone = $state("");
  let editContactIg = $state("");
  let editPortfolioUrl = $state("");
  let editStatus = $state("prospect");
  let editNotes = $state("");
  let editErrorMsg = $state("");

  // Category Management Form
  let newCatName = $state("");
  let editingCatId = $state<string | null>(null);
  let editingCatName = $state("");
  let catErrorMsg = $state("");

  let isSubmitting = $state(false);
  let updatingStatusId = $state<string | null>(null);

  // Recommendation Form
  let mCategory = $state("");
  let mBudgetMax = $state(50000000);
  let mGuestCount = $state(300);
  let mLocation = $state("");
  let mStyle = $state("");
  let matchingResults = $state<any[] | null>(null);
  let isMatching = $state(false);

  const defaultCategoriesList = [
    { id: "venue", name: "Venue / Gedung" },
    { id: "catering", name: "Katering (Catering)" },
    { id: "decoration", name: "Dekorasi & Pelaminan" },
    { id: "wo", name: "Wedding Organizer (WO)" },
    { id: "photography", name: "Fotografi Liputan" },
    { id: "videography", name: "Videografi & Drone" },
    { id: "mua", name: "Makeup Artist (MUA)" },
    { id: "attire", name: "Busana / Gaun Pengantin" },
    { id: "invitation", name: "Undangan Fisik & Digital" },
    { id: "entertainment", name: "Musik & Hiburan" },
    { id: "mc", name: "Master of Ceremony (MC)" },
    { id: "souvenir", name: "Souvenir Pernikahan" },
    { id: "transportation", name: "Transportasi & Mobil" },
    { id: "other", name: "Lainnya" },
  ];

  const activeCategories = $derived.by(() => {
    if (data.categories && data.categories.length > 0) return data.categories;
    return defaultCategoriesList;
  });

  $effect(() => {
    if (!vCategory && activeCategories.length > 0) vCategory = activeCategories[0].name;
    if (!mCategory && activeCategories.length > 0) mCategory = activeCategories[0].name;
  });

  const statusMeta: Record<string, { label: string; badge: string }> = {
    prospect: {
      label: "Baru Dipilih",
      badge: "bg-stone-100 text-stone-800 border-stone-300",
    },
    contacted: {
      label: "Sudah Dihubungi",
      badge: "bg-sky-50 text-sky-900 border-sky-200",
    },
    negotiating: {
      label: "Sedang Nego",
      badge: "bg-amber-50 text-amber-900 border-amber-200",
    },
    booked: {
      label: "Sudah Deal",
      badge: "bg-emerald-50 text-emerald-900 border-emerald-200",
    },
    rejected: {
      label: "Batal / Tidak Cocok",
      badge: "bg-rose-50 text-rose-900 border-rose-200",
    },
  };

  const SLUG_TO_NAME_MAP: Record<string, string> = {
    venue: "Venue / Gedung",
    catering: "Katering (Catering)",
    decoration: "Dekorasi & Pelaminan",
    wo: "Wedding Organizer (WO)",
    photography: "Fotografi Liputan",
    videography: "Videografi & Drone",
    mua: "Makeup Artist (MUA)",
    attire: "Busana / Gaun Pengantin",
    invitation: "Undangan Fisik & Digital",
    entertainment: "Musik & Hiburan",
    mc: "Master of Ceremony (MC)",
    souvenir: "Souvenir Pernikahan",
    transportation: "Transportasi & Mobil Pengantin",
    other: "Lainnya",
  };

  const NAME_TO_SLUG_MAP: Record<string, string> = Object.fromEntries(
    Object.entries(SLUG_TO_NAME_MAP).map(([slug, name]) => [name.toLowerCase(), slug]),
  );

  function normalizeCategory(cat: string | null | undefined): string {
    if (!cat) return "";
    const clean = cat.trim();
    if (SLUG_TO_NAME_MAP[clean.toLowerCase()]) return SLUG_TO_NAME_MAP[clean.toLowerCase()];
    return clean;
  }

  function matchesCategory(vCat: string | null | undefined, filterCat: string): boolean {
    if (!filterCat || filterCat === "all") return true;
    if (!vCat) return false;
    const vClean = vCat.trim().toLowerCase();
    const fClean = filterCat.trim().toLowerCase();
    if (vClean === fClean) return true;
    const vNorm = normalizeCategory(vCat).toLowerCase();
    const fNorm = normalizeCategory(filterCat).toLowerCase();
    if (vNorm === fNorm) return true;
    return (NAME_TO_SLUG_MAP[vNorm] || vClean) === (NAME_TO_SLUG_MAP[fNorm] || fClean);
  }

  const filteredVendors = $derived.by(() => {
    return (data.vendors || []).filter((v: any) => {
      if (categoryFilter !== "all" && !matchesCategory(v.category, categoryFilter)) return false;
      if (statusFilter !== "all" && v.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          v.name?.toLowerCase().includes(q) ||
          v.location?.toLowerCase().includes(q) ||
          v.contactName?.toLowerCase().includes(q) ||
          v.eventStyle?.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  });

  async function handleAddVendor(e: SubmitEvent) {
    e.preventDefault();
    isSubmitting = true;
    addErrorMsg = "";
    try {
      const res = await fetch(`/api/weddings/${data.weddingId}/vendors`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: vName.trim(),
          category: vCategory,
          location: vLocation || undefined,
          serviceArea: vServiceArea || undefined,
          priceMin: vPriceMin || undefined,
          priceMax: vPriceMax || undefined,
          capacityMin: vCapacityMin || undefined,
          capacityMax: vCapacityMax || undefined,
          serviceType: vServiceType || undefined,
          eventStyle: vEventStyle || undefined,
          contactName: vContactName || undefined,
          contactPhone: vContactPhone || undefined,
          contactIg: vContactIg || undefined,
          portfolioUrl: vPortfolioUrl || undefined,
          status: vStatus,
          notes: vNotes || undefined,
        }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && !json?.error) {
        showAddModal = false;
        vName = "";
        vLocation = "";
        vServiceArea = "";
        vPriceMin = null;
        vPriceMax = null;
        vCapacityMin = null;
        vCapacityMax = null;
        vEventStyle = "";
        vContactName = "";
        vContactPhone = "";
        vContactIg = "";
        vPortfolioUrl = "";
        vStatus = "prospect";
        vNotes = "";
        feedbackTone = "success";
        feedbackMsg = "Vendor baru berhasil ditambahkan.";
        await invalidateAll();
      } else {
        addErrorMsg =
          json?.error?.message ||
          json?.error?.details?.[0]?.message ||
          "Gagal menambahkan vendor.";
      }
    } catch (err: any) {
      addErrorMsg = err?.message || "Terjadi kesalahan koneksi.";
    } finally {
      isSubmitting = false;
    }
  }

  function openEditModal(v: any) {
    editId = v.id;
    editName = v.name || "";
    editCategory = normalizeCategory(v.category) || activeCategories[0]?.name || "Venue / Gedung";
    editLocation = v.location || "";
    editServiceArea = v.serviceArea || "";
    editPriceMin = v.priceMin || null;
    editPriceMax = v.priceMax || null;
    editCapacityMin = v.capacityMin || null;
    editCapacityMax = v.capacityMax || null;
    editServiceType = v.serviceType || "indoor";
    editEventStyle = v.eventStyle || "";
    editContactName = v.contactName || "";
    editContactPhone = v.contactPhone || "";
    editContactIg = v.contactIg || "";
    editPortfolioUrl = v.portfolioUrl || "";
    editStatus = v.status || "prospect";
    editNotes = v.notes || "";
    editErrorMsg = "";
    showEditModal = true;
  }

  async function handleUpdateVendor(e: SubmitEvent) {
    e.preventDefault();
    isSubmitting = true;
    editErrorMsg = "";
    try {
      const res = await fetch(`/api/weddings/${data.weddingId}/vendors/${editId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName.trim(),
          category: editCategory,
          location: editLocation || null,
          serviceArea: editServiceArea || null,
          priceMin: editPriceMin || null,
          priceMax: editPriceMax || null,
          capacityMin: editCapacityMin || null,
          capacityMax: editCapacityMax || null,
          serviceType: editServiceType || null,
          eventStyle: editEventStyle || null,
          contactName: editContactName || null,
          contactPhone: editContactPhone || null,
          contactIg: editContactIg || null,
          portfolioUrl: editPortfolioUrl || null,
          status: editStatus,
          notes: editNotes || null,
        }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && !json?.error) {
        showEditModal = false;
        if (viewingVendor && viewingVendor.id === editId) viewingVendor = json.data;
        feedbackTone = "success";
        feedbackMsg = "Data vendor berhasil diperbarui.";
        await invalidateAll();
      } else {
        editErrorMsg =
          json?.error?.message ||
          json?.error?.details?.[0]?.message ||
          "Gagal memperbarui vendor.";
      }
    } catch (err: any) {
      editErrorMsg = err?.message || "Terjadi kesalahan koneksi.";
    } finally {
      isSubmitting = false;
    }
  }

  async function handleQuickStatusChange(vendorId: string, newStatus: string) {
    updatingStatusId = vendorId;
    try {
      const res = await fetch(`/api/weddings/${data.weddingId}/vendors/${vendorId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        if (viewingVendor && viewingVendor.id === vendorId) viewingVendor.status = newStatus;
        await invalidateAll();
      }
    } finally {
      updatingStatusId = null;
    }
  }

  function handleDeleteVendor(v: any) {
    askConfirm(
      `Hapus vendor "${v.name}"?`,
      "Data kontak dan catatan penawaran vendor ini akan dihapus permanen.",
      async () => {
        const res = await fetch(`/api/weddings/${data.weddingId}/vendors/${v.id}`, {
          method: "DELETE",
        });
        if (res.ok) {
          feedbackTone = "success";
          feedbackMsg = `Vendor "${v.name}" berhasil dihapus.`;
          await invalidateAll();
        } else {
          feedbackTone = "error";
          feedbackMsg = "Gagal menghapus vendor.";
        }
      },
    );
  }

  async function handleAddCategory(e: SubmitEvent) {
    e.preventDefault();
    if (!newCatName.trim()) return;
    catErrorMsg = "";
    isSubmitting = true;
    try {
      const res = await fetch(`/api/weddings/${data.weddingId}/vendor-categories`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newCatName.trim() }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && !json?.error) {
        newCatName = "";
        await invalidateAll();
      } else {
        catErrorMsg = json?.error?.message || "Gagal menambahkan kategori.";
      }
    } catch (err: any) {
      catErrorMsg = err?.message || "Terjadi kesalahan koneksi.";
    } finally {
      isSubmitting = false;
    }
  }

  async function handleUpdateCategory(catId: string) {
    if (!editingCatName.trim()) return;
    catErrorMsg = "";
    isSubmitting = true;
    try {
      const res = await fetch(`/api/weddings/${data.weddingId}/vendor-categories/${catId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editingCatName.trim() }),
      });
      if (res.ok) {
        editingCatId = null;
        editingCatName = "";
        await invalidateAll();
      }
    } catch (err: any) {
      catErrorMsg = err?.message || "Gagal memperbarui kategori.";
    } finally {
      isSubmitting = false;
    }
  }

  async function handleDeleteCategory(catId: string) {
    catErrorMsg = "";
    isSubmitting = true;
    try {
      const res = await fetch(`/api/weddings/${data.weddingId}/vendor-categories/${catId}`, {
        method: "DELETE",
      });
      if (res.ok) await invalidateAll();
    } catch (err: any) {
      catErrorMsg = err?.message || "Gagal menghapus kategori.";
    } finally {
      isSubmitting = false;
    }
  }

  async function runMatching() {
    isMatching = true;
    try {
      const params = new URLSearchParams({
        category: mCategory,
        budgetMax: mBudgetMax.toString(),
      });
      if (mGuestCount) params.set("guestCount", mGuestCount.toString());
      if (mLocation) params.set("location", mLocation);
      if (mStyle) params.set("style", mStyle);

      const res = await fetch(`/api/weddings/${data.weddingId}/vendors/match?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        matchingResults = json.data?.results || [];
      }
    } finally {
      isMatching = false;
    }
  }
</script>

<svelte:head>
  <title>Daftar Vendor - Perencana Pernikahan</title>
</svelte:head>

<div class="space-y-6">
  <PageHeader
    title="Daftar Vendor Pernikahan"
    description="Simpan kontak penyedia jasa (gedung, katering, rias, foto), catat hasil negosiasi, dan ubah status kesepakatan."
  >
    {#snippet actions()}
      <button
        type="button"
        onclick={() => (showCategoryModal = true)}
        class="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-white border border-stone-300 text-sm font-semibold text-stone-800 rounded-xl hover:bg-stone-50"
      >
        <Tag class="w-4 h-4 text-stone-700" aria-hidden="true" />
        <span>Kategori</span>
      </button>

      <button
        type="button"
        onclick={() => {
          addErrorMsg = "";
          showAddModal = true;
        }}
        class="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-stone-900 hover:bg-stone-800 text-sm font-semibold text-white rounded-xl"
      >
        <Plus class="w-4 h-4" aria-hidden="true" />
        <span>Tambah Vendor</span>
      </button>
    {/snippet}
  </PageHeader>

  <ToastBanner message={feedbackMsg} tone={feedbackTone} ondismiss={() => (feedbackMsg = "")} />

  <!-- Tab Mode -->
  <div role="tablist" aria-label="Tampilan vendor" class="flex flex-wrap gap-2">
    <button
      type="button"
      role="tab"
      aria-selected={activeTab === "list"}
      onclick={() => (activeTab = "list")}
      class="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl border transition-colors {activeTab === 'list'
        ? 'bg-stone-900 text-white border-stone-900'
        : 'bg-white text-stone-800 border-stone-300 hover:bg-stone-50'}"
    >
      <Building2 class="w-4 h-4" aria-hidden="true" />
      <span>Daftar Vendor ({(data.vendors || []).length})</span>
    </button>

    <button
      type="button"
      role="tab"
      aria-selected={activeTab === "matching"}
      onclick={() => (activeTab = "matching")}
      class="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl border transition-colors {activeTab === 'matching'
        ? 'bg-stone-900 text-white border-stone-900'
        : 'bg-white text-stone-800 border-stone-300 hover:bg-stone-50'}"
    >
      <SlidersHorizontal class="w-4 h-4" aria-hidden="true" />
      <span>Cari Vendor Paling Cocok</span>
    </button>
  </div>

  {#if activeTab === "list"}
    <div in:softReveal={{ direction: "in", y: 6, duration: 180 }} class="space-y-6">
    <!-- Bar Pencarian & Filter Responsif -->
    <div class="bg-[#fefefe] p-4 rounded-2xl border border-stone-200 grid grid-cols-1 md:grid-cols-3 gap-3">
      <div class="relative">
        <Search class="w-4 h-4 text-stone-500 absolute left-3.5 top-3.5 pointer-events-none" aria-hidden="true" />
        <input
          type="text"
          bind:value={searchQuery}
          aria-label="Cari vendor"
          placeholder="Cari nama vendor, lokasi, atau PIC..."
          class="w-full min-h-[44px] pl-10 pr-9 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        />
        {#if searchQuery}
          <button
            type="button"
            onclick={() => (searchQuery = "")}
            aria-label="Hapus pencarian"
            class="min-h-[36px] min-w-[36px] absolute right-1.5 top-1 inline-flex items-center justify-center text-stone-600 hover:text-stone-900"
          >
            <X class="w-4 h-4" aria-hidden="true" />
          </button>
        {/if}
      </div>

      <div>
        <select
          bind:value={categoryFilter}
          aria-label="Filter kategori vendor"
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        >
          <option value="all">Semua Kategori ({(data.vendors || []).length})</option>
          {#each activeCategories as cat}
            <option value={cat.name}>{cat.name}</option>
          {/each}
        </select>
      </div>

      <div>
        <select
          bind:value={statusFilter}
          aria-label="Filter status vendor"
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        >
          <option value="all">Semua Status</option>
          {#each Object.entries(statusMeta) as [stKey, stInfo]}
            <option value={stKey}>{stInfo.label}</option>
          {/each}
        </select>
      </div>
    </div>

    {#if filteredVendors.length === 0}
      <StateView
        variant="empty"
        title="Belum ada vendor yang cocok"
        description="Coba ubah kata kunci pencarian atau tambahkan vendor baru ke daftar Anda."
        actionLabel="Tambah Vendor Baru"
        onaction={() => {
          addErrorMsg = "";
          showAddModal = true;
        }}
      />
    {:else}
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {#each filteredVendors as v}
          {@const st = statusMeta[v.status] || statusMeta.prospect}
          <article class="bg-[#fefefe] rounded-2xl border border-stone-200 p-5 flex flex-col justify-between gap-4">
            <div class="space-y-3">
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <span class="text-xs font-semibold text-[#735d33]">
                    {normalizeCategory(v.category)}
                  </span>
                  <h2 class="font-bold text-base text-stone-900 mt-0.5 leading-snug">
                    {v.name}
                  </h2>
                </div>

                <div class="relative shrink-0">
                  <select
                    value={v.status}
                    disabled={updatingStatusId === v.id}
                    aria-label="Status vendor {v.name}"
                    onchange={(e) => handleQuickStatusChange(v.id, (e.target as HTMLSelectElement).value)}
                    class="min-h-[38px] text-xs font-semibold py-1.5 pl-2.5 pr-7 rounded-lg border appearance-none {st.badge}"
                  >
                    <option value="prospect">Baru Dipilih</option>
                    <option value="contacted">Sudah Dihubungi</option>
                    <option value="negotiating">Sedang Nego</option>
                    <option value="booked">Sudah Deal</option>
                    <option value="rejected">Batal</option>
                  </select>
                  <ChevronDown class="w-3.5 h-3.5 text-stone-700 absolute right-2 top-3 pointer-events-none" aria-hidden="true" />
                </div>
              </div>

              {#if v.location}
                <div class="flex items-center gap-1.5 text-xs text-stone-600">
                  <MapPin class="w-4 h-4 text-stone-500 shrink-0" aria-hidden="true" />
                  <span class="truncate">{v.location}</span>
                </div>
              {/if}

              <div class="p-3 bg-stone-50 rounded-xl border border-stone-200 text-xs space-y-1.5">
                <div class="flex justify-between gap-2">
                  <span class="text-stone-600">Kisaran Harga</span>
                  <span class="font-bold text-stone-900 tabular-nums text-right">
                    {#if v.priceMin || v.priceMax}
                      {formatRupiah(v.priceMin || 0)} - {formatRupiah(v.priceMax || 0)}
                    {:else}
                      Belum dicatat
                    {/if}
                  </span>
                </div>
                {#if v.capacityMax}
                  <div class="flex justify-between gap-2">
                    <span class="text-stone-600">Kapasitas</span>
                    <span class="font-semibold text-stone-900">
                      {v.capacityMin || 0} - {v.capacityMax} tamu
                    </span>
                  </div>
                {/if}
              </div>
            </div>

            <div class="pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
              {#if v.contactPhone}
                <a
                  href="https://wa.me/{v.contactPhone.replace(/\D/g, '')}"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="wp-tactile min-h-[44px] inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 px-3 py-2 rounded-xl border border-emerald-200"
                >
                  <MessageSquare class="w-4 h-4" aria-hidden="true" />
                  <span>WhatsApp</span>
                </a>
              {:else}
                <span class="text-xs text-stone-600">Belum ada nomor WA</span>
              {/if}

              <div class="flex items-center gap-1">
                <button
                  type="button"
                  onclick={() => {
                    viewingVendor = v;
                    showDetailModal = true;
                  }}
                  aria-label="Lihat detail {v.name}"
                  class="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700"
                >
                  <Eye class="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onclick={() => openEditModal(v)}
                  aria-label="Ubah {v.name}"
                  class="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700"
                >
                  <Pencil class="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onclick={() => handleDeleteVendor(v)}
                  aria-label="Hapus {v.name}"
                  class="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-stone-200 bg-white hover:bg-rose-50 text-rose-700"
                >
                  <Trash2 class="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </article>
        {/each}
      </div>
    {/if}
    </div>
  {:else}
    <!-- Pencocokan Vendor -->
    <div in:softReveal={{ direction: "in", y: 6, duration: 180 }} class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div class="bg-[#fefefe] rounded-2xl p-5 border border-stone-200 h-fit space-y-4">
        <div>
          <h2 class="font-bold text-base text-stone-900">Kriteria Pencarian</h2>
          <p class="text-xs text-stone-600 mt-0.5">
            Sistem akan menilai vendor dari daftar Anda berdasarkan kecocokan harga, lokasi, dan kapasitas.
          </p>
        </div>

        <div class="space-y-3.5">
          <div>
            <label for="mCat" class="block text-sm font-semibold text-stone-800 mb-1">
              Kategori Vendor
            </label>
            <select
              id="mCat"
              bind:value={mCategory}
              class="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
            >
              {#each activeCategories as c}
                <option value={c.name}>{c.name}</option>
              {/each}
            </select>
          </div>

          <div>
            <label for="mBud" class="block text-sm font-semibold text-stone-800 mb-1">
              Anggaran Maksimal (Rp)
            </label>
            <CurrencyInput id="mBud" bind:value={mBudgetMax} />
          </div>

          <div>
            <label for="mGuests" class="block text-sm font-semibold text-stone-800 mb-1">
              Perkiraan Jumlah Tamu
            </label>
            <input
              id="mGuests"
              type="number"
              bind:value={mGuestCount}
              min="10"
              step="50"
              class="w-full min-h-[44px] px-3.5 py-2 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
            />
          </div>

          <div>
            <label for="mLoc" class="block text-sm font-semibold text-stone-800 mb-1">
              Lokasi yang Diinginkan
            </label>
            <input
              id="mLoc"
              type="text"
              bind:value={mLocation}
              placeholder="Contoh: Jakarta Selatan"
              class="w-full min-h-[44px] px-3.5 py-2 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
            />
          </div>

          <div>
            <label for="mSty" class="block text-sm font-semibold text-stone-800 mb-1">
              Konsep / Tema
            </label>
            <input
              id="mSty"
              type="text"
              bind:value={mStyle}
              placeholder="Contoh: Modern, Minimalis"
              class="w-full min-h-[44px] px-3.5 py-2 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
            />
          </div>

          <button
            type="button"
            onclick={runMatching}
            disabled={isMatching}
            class="w-full min-h-[46px] py-2.5 bg-stone-900 hover:bg-stone-800 text-white font-semibold text-sm rounded-xl"
          >
            {isMatching ? "Sedang mencocokkan..." : "Cari Vendor yang Cocok"}
          </button>
        </div>
      </div>

      <div class="lg:col-span-2 space-y-4">
        {#if matchingResults === null}
          <StateView
            variant="empty"
            title="Siap membantu mencari vendor terbaik"
            description="Isi batas anggaran dan kriteria di sebelah kiri, lalu tekan tombol Cari Vendor yang Cocok."
          />
        {:else if matchingResults.length === 0}
          <StateView
            variant="empty"
            title="Belum ada vendor yang memenuhi syarat"
            description="Coba naikkan batas anggaran atau tambahkan lebih banyak pilihan vendor di kategori ini."
          />
        {:else}
          <div class="space-y-3">
            <p class="text-sm font-semibold text-stone-700">
              Ditemukan {matchingResults.length} vendor yang cocok:
            </p>
            {#each matchingResults as res, idx}
              <div class="bg-[#fefefe] rounded-2xl p-5 border border-stone-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div class="space-y-1">
                  <div class="flex items-center gap-2">
                    <span class="w-6 h-6 rounded-lg bg-stone-900 text-white text-xs font-bold flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <h3 class="font-bold text-base text-stone-900">{res.vendorName}</h3>
                  </div>
                  <div class="flex flex-wrap gap-x-3 gap-y-1 text-xs text-stone-600 tabular-nums">
                    <span>Lokasi: {res.breakdown.locationScore}/25</span>
                    <span>Harga: {res.breakdown.priceScore}/20</span>
                    <span>Acara: {res.breakdown.eventTypeScore}/20</span>
                    <span>Tema: {res.breakdown.styleScore}/15</span>
                    <span>Nilai: {res.breakdown.ratingScore}/15</span>
                  </div>
                </div>
                <div class="sm:text-right flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto">
                  <div class="text-2xl font-bold text-stone-900 tabular-nums">
                    {res.totalScore}<span class="text-sm font-normal text-stone-600">/100</span>
                  </div>
                  <span class="text-xs font-semibold px-2.5 py-0.5 bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-lg mt-1">
                    Direkomendasikan
                  </span>
                </div>
              </div>
            {/each}
          </div>
        {/if}
      </div>
    </div>
  {/if}
</div>

<VendorModals
  {activeCategories}
  allVendors={data.vendors || []}
  {statusMeta}
  {isSubmitting}
  {showDetailModal}
  {viewingVendor}
  onCloseDetail={() => {
    showDetailModal = false;
    viewingVendor = null;
  }}
  onEditFromDetail={openEditModal}
  onDeleteFromDetail={handleDeleteVendor}
  {showCategoryModal}
  bind:newCatName
  bind:editingCatId
  bind:editingCatName
  {catErrorMsg}
  onCloseCategory={() => (showCategoryModal = false)}
  onAddCategory={handleAddCategory}
  onUpdateCategory={handleUpdateCategory}
  onDeleteCategory={handleDeleteCategory}
  {showAddModal}
  bind:vName
  bind:vCategory
  bind:vStatus
  bind:vLocation
  bind:vServiceArea
  bind:vPriceMin
  bind:vPriceMax
  bind:vCapacityMax
  bind:vEventStyle
  bind:vContactPhone
  bind:vContactName
  bind:vNotes
  {addErrorMsg}
  onCloseAdd={() => (showAddModal = false)}
  onAddVendor={handleAddVendor}
  {showEditModal}
  bind:editName
  bind:editCategory
  bind:editStatus
  bind:editLocation
  bind:editServiceArea
  bind:editPriceMin
  bind:editPriceMax
  bind:editCapacityMax
  bind:editEventStyle
  bind:editContactPhone
  bind:editContactName
  bind:editNotes
  {editErrorMsg}
  onCloseEdit={() => (showEditModal = false)}
  onUpdateVendor={handleUpdateVendor}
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
