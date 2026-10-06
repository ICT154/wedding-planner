<script lang="ts">
  import { formatRupiah } from "@wedding/shared-utils";
  import { invalidateAll } from "$app/navigation";
  import CurrencyInput from "$lib/components/CurrencyInput.svelte";
  import RichTextEditor from "$lib/components/RichTextEditor.svelte";
  import Search from "lucide-svelte/icons/search";
  import Building2 from "lucide-svelte/icons/building-2";
  import MapPin from "lucide-svelte/icons/map-pin";
  import MessageSquare from "lucide-svelte/icons/message-square";
  import Plus from "lucide-svelte/icons/plus";
  import SlidersHorizontal from "lucide-svelte/icons/sliders-horizontal";
  import Sparkles from "lucide-svelte/icons/sparkles";
  import CheckCircle2 from "lucide-svelte/icons/check-circle-2";
  import Phone from "lucide-svelte/icons/phone";
  import Pencil from "lucide-svelte/icons/pencil";
  import Trash2 from "lucide-svelte/icons/trash-2";
  import Eye from "lucide-svelte/icons/eye";
  import Tag from "lucide-svelte/icons/tag";
  import X from "lucide-svelte/icons/x";
  import FileText from "lucide-svelte/icons/file-text";
  import Globe from "lucide-svelte/icons/globe";
  import Camera from "lucide-svelte/icons/camera";
  import ChevronDown from "lucide-svelte/icons/chevron-down";
  import ExternalLink from "lucide-svelte/icons/external-link";

  let { data } = $props();

  let activeTab: "list" | "matching" = $state("list");
  let categoryFilter = $state("all");
  let statusFilter = $state("all");
  let searchQuery = $state("");

  // Modals state
  let showAddModal = $state(false);
  let showEditModal = $state(false);
  let showDeleteModal = $state(false);
  let showDetailModal = $state(false);
  let showCategoryModal = $state(false);

  // Active / Selected Vendor for viewing/editing/deleting
  let viewingVendor = $state<any>(null);
  let deletingVendor = $state<any>(null);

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

  // Matching Engine Form
  let mCategory = $state("");
  let mBudgetMax = $state(50000000);
  let mGuestCount = $state(300);
  let mLocation = $state("");
  let mStyle = $state("");
  let matchingResults = $state<any[] | null>(null);
  let isMatching = $state(false);

  // Fallback categories if none loaded from database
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

  // Derived: Active category list
  const activeCategories = $derived.by(() => {
    if (data.categories && data.categories.length > 0) {
      return data.categories;
    }
    return defaultCategoriesList;
  });

  // Ensure default category is selected
  $effect(() => {
    if (!vCategory && activeCategories.length > 0) {
      vCategory = activeCategories[0].name;
    }
    if (!mCategory && activeCategories.length > 0) {
      mCategory = activeCategories[0].name;
    }
  });

  // Status configuration meta
  const statusMeta: Record<
    string,
    { label: string; badge: string; dot: string; desc: string }
  > = {
    prospect: {
      label: "Prospect",
      badge: "bg-stone-100 text-stone-700 border-stone-200",
      dot: "bg-stone-400",
      desc: "Calon vendor yang sedang dipertimbangkan/survey",
    },
    contacted: {
      label: "Contacted",
      badge: "bg-sky-50 text-sky-700 border-sky-200",
      dot: "bg-sky-500",
      desc: "Sudah dihubungi / meminta pricelist & penawaran",
    },
    negotiating: {
      label: "Negotiating",
      badge: "bg-amber-50 text-amber-800 border-amber-200 font-medium",
      dot: "bg-amber-500",
      desc: "Tahap penyesuaian harga, menu, atau fasilitas",
    },
    booked: {
      label: "Booked (Deal)",
      badge: "bg-emerald-50 text-emerald-800 border-emerald-200 font-semibold",
      dot: "bg-emerald-500",
      desc: "Sudah deal / disepakati dan siap dibayar",
    },
    rejected: {
      label: "Rejected",
      badge: "bg-rose-50 text-rose-700 border-rose-200",
      dot: "bg-rose-400",
      desc: "Batal / tidak sesuai kriteria atau anggaran",
    },
  };

  // Slug to canonical name mapping for robust matching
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
    Object.entries(SLUG_TO_NAME_MAP).map(([slug, name]) => [name.toLowerCase(), slug])
  );

  function normalizeCategory(cat: string | null | undefined): string {
    if (!cat) return "";
    const clean = cat.trim();
    if (SLUG_TO_NAME_MAP[clean.toLowerCase()]) {
      return SLUG_TO_NAME_MAP[clean.toLowerCase()];
    }
    return clean;
  }

  function matchesCategory(vCategory: string | null | undefined, filterCategory: string): boolean {
    if (!filterCategory || filterCategory === "all") return true;
    if (!vCategory) return false;
    const vClean = vCategory.trim().toLowerCase();
    const fClean = filterCategory.trim().toLowerCase();
    if (vClean === fClean) return true;

    const vNorm = normalizeCategory(vCategory).toLowerCase();
    const filterNorm = normalizeCategory(filterCategory).toLowerCase();
    if (vNorm === filterNorm) return true;

    const vSlug = NAME_TO_SLUG_MAP[vNorm] || vClean;
    const fSlug = NAME_TO_SLUG_MAP[filterNorm] || fClean;
    return vSlug === fSlug;
  }

  // Derived: Filtered vendors list
  const filteredVendors = $derived.by(() => {
    return (data.vendors || []).filter((v: any) => {
      // Category filter (supports both slug and full name)
      if (categoryFilter !== "all" && !matchesCategory(v.category, categoryFilter)) {
        return false;
      }
      // Status filter
      if (statusFilter !== "all" && v.status !== statusFilter) {
        return false;
      }
      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = v.name?.toLowerCase().includes(q);
        const matchesLoc = v.location?.toLowerCase().includes(q);
        const matchesPic = v.contactName?.toLowerCase().includes(q);
        const matchesStyle = v.eventStyle?.toLowerCase().includes(q);
        if (!matchesName && !matchesLoc && !matchesPic && !matchesStyle) {
          return false;
        }
      }
      return true;
    });
  });

  // Action: Add Vendor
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
        // Reset form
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
        await invalidateAll();
      } else {
        addErrorMsg =
          json?.error?.message ||
          (json?.error?.details && json?.error?.details[0]?.message) ||
          "Gagal menambahkan vendor";
      }
    } catch (err: any) {
      addErrorMsg = err?.message || "Terjadi kesalahan saat menambahkan vendor";
    } finally {
      isSubmitting = false;
    }
  }

  // Action: Open Edit Modal
  function openEditModal(v: any) {
    editId = v.id;
    editName = v.name || "";
    editCategory = normalizeCategory(v.category) || (activeCategories[0]?.name ?? "Venue / Gedung");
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

  // Action: Update Vendor
  async function handleUpdateVendor(e: SubmitEvent) {
    e.preventDefault();
    isSubmitting = true;
    editErrorMsg = "";
    try {
      const res = await fetch(
        `/api/weddings/${data.weddingId}/vendors/${editId}`,
        {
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
        },
      );

      const json = await res.json().catch(() => null);
      if (res.ok && !json?.error) {
        showEditModal = false;
        if (viewingVendor && viewingVendor.id === editId) {
          viewingVendor = json.data;
        }
        await invalidateAll();
      } else {
        editErrorMsg =
          json?.error?.message ||
          (json?.error?.details && json?.error?.details[0]?.message) ||
          "Gagal memperbarui vendor";
      }
    } catch (err: any) {
      editErrorMsg = err?.message || "Terjadi kesalahan saat memperbarui vendor";
    } finally {
      isSubmitting = false;
    }
  }

  // Action: Quick Status Change (from Card / Detail Modal)
  async function handleQuickStatusChange(vendorId: string, newStatus: string) {
    updatingStatusId = vendorId;
    try {
      const res = await fetch(
        `/api/weddings/${data.weddingId}/vendors/${vendorId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: newStatus }),
        },
      );
      if (res.ok) {
        if (viewingVendor && viewingVendor.id === vendorId) {
          viewingVendor.status = newStatus;
        }
        await invalidateAll();
      }
    } catch (err) {
      console.error("Gagal mengubah status vendor", err);
    } finally {
      updatingStatusId = null;
    }
  }

  // Action: Open Delete Confirmation Modal
  function openDeleteModal(v: any) {
    deletingVendor = v;
    showDeleteModal = true;
  }

  // Action: Confirm Delete Vendor
  async function confirmDeleteVendor() {
    if (!deletingVendor) return;
    isSubmitting = true;
    try {
      const res = await fetch(
        `/api/weddings/${data.weddingId}/vendors/${deletingVendor.id}`,
        {
          method: "DELETE",
        },
      );
      if (res.ok) {
        showDeleteModal = false;
        if (viewingVendor && viewingVendor.id === deletingVendor.id) {
          showDetailModal = false;
          viewingVendor = null;
        }
        deletingVendor = null;
        await invalidateAll();
      }
    } catch (err) {
      console.error("Gagal menghapus vendor", err);
    } finally {
      isSubmitting = false;
    }
  }

  // Action: Add New Custom Category
  async function handleAddCategory(e: SubmitEvent) {
    e.preventDefault();
    if (!newCatName.trim()) return;
    catErrorMsg = "";
    isSubmitting = true;
    try {
      const res = await fetch(
        `/api/weddings/${data.weddingId}/vendor-categories`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: newCatName.trim() }),
        },
      );
      const json = await res.json().catch(() => null);
      if (res.ok && !json?.error) {
        newCatName = "";
        await invalidateAll();
      } else {
        catErrorMsg = json?.error?.message || "Gagal menambahkan kategori";
      }
    } catch (err: any) {
      catErrorMsg = err?.message || "Terjadi kesalahan saat menambahkan kategori";
    } finally {
      isSubmitting = false;
    }
  }

  // Action: Edit Category Name
  async function handleUpdateCategory(catId: string) {
    if (!editingCatName.trim()) return;
    catErrorMsg = "";
    isSubmitting = true;
    try {
      const res = await fetch(
        `/api/weddings/${data.weddingId}/vendor-categories/${catId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: editingCatName.trim() }),
        },
      );
      if (res.ok) {
        editingCatId = null;
        editingCatName = "";
        await invalidateAll();
      }
    } catch (err: any) {
      catErrorMsg = err?.message || "Gagal memperbarui kategori";
    } finally {
      isSubmitting = false;
    }
  }

  // Action: Delete Category
  async function handleDeleteCategory(catId: string) {
    catErrorMsg = "";
    isSubmitting = true;
    try {
      const res = await fetch(
        `/api/weddings/${data.weddingId}/vendor-categories/${catId}`,
        {
          method: "DELETE",
        },
      );
      if (res.ok) {
        await invalidateAll();
      }
    } catch (err: any) {
      catErrorMsg = err?.message || "Gagal menghapus kategori";
    } finally {
      isSubmitting = false;
    }
  }

  // Action: Run Matching Engine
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

      const res = await fetch(
        `/api/weddings/${data.weddingId}/vendors/match?${params.toString()}`,
      );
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
  <title>Vendor Pernikahan - Personal Wedding Planner</title>
</svelte:head>

<div class="space-y-6 max-w-7xl mx-auto pb-16">
  <!-- Header -->
  <div
    class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 rounded-xl border border-stone-200 shadow-2xs"
  >
    <div>
      <div class="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-700 text-[11px] font-medium mb-1.5">
        <Building2 class="w-3.5 h-3.5 text-stone-600" />
        <span>Manajemen Rekanan & Vendor Pernikahan</span>
      </div>
      <h1 class="text-xl sm:text-2xl font-bold tracking-tight text-stone-900">
        Vendor & Rekanan Pernikahan
      </h1>
      <p class="text-xs text-stone-500 mt-1">
        Kelola database vendor, catatan negosiasi lengkap (WYSIWYG), pembaruan status cepat, dan simulasi skor rekomendasi
      </p>
    </div>

    <div class="flex flex-wrap items-center gap-2 w-full sm:w-auto">
      <!-- Tab Switchers -->
      <button
        onclick={() => (activeTab = "matching")}
        class="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer {activeTab ===
        'matching'
          ? 'bg-stone-900 text-white border-stone-900 shadow-2xs'
          : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'}"
      >
        <Sparkles class="w-3.5 h-3.5 {activeTab === 'matching' ? 'text-amber-400' : 'text-stone-500'}" />
        <span>Matching Engine</span>
      </button>

      <button
        onclick={() => (activeTab = "list")}
        class="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer {activeTab ===
        'list'
          ? 'bg-stone-900 text-white border-stone-900 shadow-2xs'
          : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'}"
      >
        <Building2 class="w-3.5 h-3.5 {activeTab === 'list' ? 'text-amber-400' : 'text-stone-500'}" />
        <span>Daftar Vendor</span>
      </button>

      <!-- Manage Categories Button (Permintaan #1) -->
      <button
        onclick={() => (showCategoryModal = true)}
        class="inline-flex items-center gap-1.5 px-3 py-2 bg-stone-100 hover:bg-stone-200 text-xs font-semibold text-stone-800 rounded-lg transition-colors cursor-pointer"
        title="Tambah atau edit kategori vendor"
      >
        <Tag class="w-3.5 h-3.5 text-stone-600" />
        <span>Kelola Kategori</span>
      </button>

      <!-- Add Vendor Button -->
      <button
        onclick={() => {
          addErrorMsg = "";
          showAddModal = true;
        }}
        class="inline-flex items-center gap-1.5 px-4 py-2 bg-stone-900 hover:bg-stone-800 text-xs font-semibold text-white rounded-lg shadow-2xs transition-colors cursor-pointer"
      >
        <Plus class="w-3.5 h-3.5" />
        <span>Tambah Vendor</span>
      </button>
    </div>
  </div>

  {#if activeTab === "list"}
    <!-- Search & Filter Bar -->
    <div class="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs space-y-3">
      <!-- Search Input & Status Filter -->
      <div class="flex flex-col sm:flex-row gap-3 justify-between items-stretch sm:items-center">
        <!-- Search box -->
        <div class="relative flex-1">
          <Search class="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
          <input
            type="text"
            bind:value={searchQuery}
            placeholder="Cari nama vendor, lokasi, gaya tema, atau nama PIC..."
            class="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-800/10 focus:border-stone-800"
          />
          {#if searchQuery}
            <button
              onclick={() => (searchQuery = "")}
              class="absolute right-2.5 top-2.5 text-stone-400 hover:text-stone-600"
            >
              <X class="w-3.5 h-3.5" />
            </button>
          {/if}
        </div>

        <!-- Status Filter Pills (Permintaan #2) -->
        <div class="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          <span class="text-xs text-stone-500 font-medium shrink-0">Status:</span>
          <button
            onclick={() => (statusFilter = "all")}
            class="px-2.5 py-1 text-[11px] font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer {statusFilter ===
            'all'
              ? 'bg-stone-900 text-white font-semibold'
              : 'bg-stone-100 text-stone-600 hover:bg-stone-200'}"
          >
            Semua
          </button>
          {#each Object.entries(statusMeta) as [stKey, stInfo]}
            {@const stCount = (data.vendors || []).filter((v: any) => v.status === stKey).length}
            <button
              onclick={() => (statusFilter = stKey)}
              class="px-2.5 py-1 text-[11px] font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer {statusFilter ===
              stKey
                ? 'bg-stone-900 text-white font-semibold'
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200'}"
            >
              {stInfo.label} ({stCount})
            </button>
          {/each}
        </div>
      </div>

      <!-- Category Filter Pills (Permintaan #1) -->
      <div class="flex items-center gap-1.5 overflow-x-auto pt-2 border-t border-stone-100 scrollbar-none">
        <button
          onclick={() => (categoryFilter = "all")}
          class="px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer {categoryFilter ===
          'all'
            ? 'bg-stone-900 text-white'
            : 'bg-stone-50 text-stone-600 border border-stone-200 hover:bg-stone-100'}"
        >
          Semua Kategori ({(data.vendors || []).length})
        </button>
        {#each activeCategories as cat}
          {@const catName = cat.name}
          {@const count = (data.vendors || []).filter(
            (v: any) => matchesCategory(v.category, catName),
          ).length}
          <button
            onclick={() => (categoryFilter = catName)}
            class="px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer {matchesCategory(categoryFilter, catName)
              ? 'bg-stone-900 text-white font-semibold shadow-2xs'
              : 'bg-stone-50 text-stone-600 border border-stone-200 hover:bg-stone-100'}"
          >
            {catName}
            {#if count > 0}
              <span class="ml-1 text-[10px] opacity-75">({count})</span>
            {/if}
          </button>
        {/each}
      </div>
    </div>

    <!-- Vendor Cards Grid -->
    {#if filteredVendors.length === 0}
      <div class="bg-white rounded-xl p-12 text-center border border-stone-200 shadow-2xs">
        <div class="w-12 h-12 rounded-xl bg-stone-100 flex items-center justify-center text-stone-400 mx-auto mb-3">
          <Building2 class="w-6 h-6" />
        </div>
        <h3 class="text-sm font-bold text-stone-800">
          Tidak Ada Vendor yang Sesuai
        </h3>
        <p class="text-xs text-stone-500 mt-1 mb-4 max-w-sm mx-auto">
          Tidak ditemukan vendor dengan filter atau pencarian saat ini. Anda dapat mengubah filter atau menambahkan vendor baru.
        </p>
        <button
          onclick={() => (showAddModal = true)}
          class="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
        >
          <Plus class="w-3.5 h-3.5" />
          <span>Tambah Vendor Sekarang</span>
        </button>
      </div>
    {:else}
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {#each filteredVendors as v}
          {@const st = statusMeta[v.status] || statusMeta.prospect}
          <div
            class="bg-white rounded-xl border border-stone-200 p-5 shadow-2xs hover:border-stone-300 hover:shadow-xs transition-all flex flex-col justify-between group"
          >
            <div class="space-y-3">
              <!-- Top Row: Category & Quick Status Switcher (Permintaan #2) -->
              <div class="flex justify-between items-start gap-2">
                <div>
                  <span class="text-[10px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200/60 inline-block">
                    {normalizeCategory(v.category)}
                  </span>
                  <h3 class="font-bold text-base text-stone-900 mt-1 leading-snug">
                    {v.name}
                  </h3>
                </div>

                <!-- Interactive Quick Status Dropdown (Permintaan #2) -->
                <div class="relative shrink-0">
                  <select
                    value={v.status}
                    disabled={updatingStatusId === v.id}
                    onchange={(e) => handleQuickStatusChange(v.id, (e.target as HTMLSelectElement).value)}
                    class="text-[10px] font-semibold py-1 px-2.5 rounded-full border uppercase tracking-wider appearance-none pr-6 cursor-pointer focus:outline-none focus:ring-1 focus:ring-stone-400 transition-colors {st.badge} {updatingStatusId === v.id ? 'opacity-50' : ''}"
                    title="Klik untuk mengubah status vendor secara instan"
                  >
                    <option value="prospect">Prospect</option>
                    <option value="contacted">Contacted</option>
                    <option value="negotiating">Negotiating</option>
                    <option value="booked">Booked (Deal)</option>
                    <option value="rejected">Rejected</option>
                  </select>
                  <ChevronDown class="w-3 h-3 text-stone-500 absolute right-1.5 top-2 pointer-events-none" />
                </div>
              </div>

              <!-- Location & Style Info -->
              <div class="space-y-1 text-xs text-stone-500">
                {#if v.location}
                  <div class="flex items-center gap-1.5">
                    <MapPin class="w-3.5 h-3.5 text-stone-400 shrink-0" />
                    <span class="truncate">{v.location}</span>
                  </div>
                {/if}
                {#if v.eventStyle}
                  <div class="flex items-center gap-1.5">
                    <Sparkles class="w-3.5 h-3.5 text-stone-400 shrink-0" />
                    <span class="truncate">Tema: {v.eventStyle}</span>
                  </div>
                {/if}
              </div>

              <!-- Pricing & Capacity Specs -->
              <div class="py-2.5 px-3 bg-stone-50 rounded-lg border border-stone-100 text-xs space-y-1.5">
                <div class="flex justify-between items-center">
                  <span class="text-stone-500">Kisaran Harga:</span>
                  <span class="font-bold text-stone-900 tabular-nums">
                    {#if v.priceMin || v.priceMax}
                      {formatRupiah(v.priceMin || 0)} - {formatRupiah(v.priceMax || 0)}
                    {:else}
                      <span class="text-stone-400 font-normal">Belum dicatat</span>
                    {/if}
                  </span>
                </div>
                {#if v.capacityMax}
                  <div class="flex justify-between items-center">
                    <span class="text-stone-500">Kapasitas:</span>
                    <span class="font-semibold text-stone-800">
                      {v.capacityMin || 0} - {v.capacityMax} tamu
                    </span>
                  </div>
                {/if}
              </div>

              <!-- Note Preview (Permintaan #3) -->
              {#if v.notes}
                <div class="p-2.5 rounded-lg bg-amber-50/50 border border-amber-200/50 text-xs text-stone-700 space-y-1">
                  <div class="flex items-center justify-between text-[11px] font-semibold text-amber-900">
                    <span class="inline-flex items-center gap-1">
                      <FileText class="w-3 h-3 text-amber-700" />
                      Catatan Vendor
                    </span>
                    <button
                      onclick={() => {
                        viewingVendor = v;
                        showDetailModal = true;
                      }}
                      class="text-amber-800 hover:underline cursor-pointer text-[10px]"
                    >
                      Buka Detail
                    </button>
                  </div>
                  <div class="line-clamp-2 text-[11px] text-stone-600 prose-vendor">
                    <!-- Strip or display preview safely -->
                    {@html v.notes}
                  </div>
                </div>
              {/if}
            </div>

            <!-- Card Footer: Contact & Action Buttons (Permintaan #4) -->
            <div class="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                {#if v.contactPhone}
                  <a
                    href="https://wa.me/{v.contactPhone.replace(/\D/g, '')}"
                    target="_blank"
                    class="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-md border border-emerald-200 transition-colors"
                    title="Kirim pesan WhatsApp ke vendor"
                  >
                    <MessageSquare class="w-3 h-3" />
                    <span>WhatsApp</span>
                  </a>
                {:else}
                  <span class="text-stone-400 text-[11px]">Tanpa kontak WA</span>
                {/if}

                {#if v.packages && v.packages.length > 0}
                  <span class="text-[10px] bg-stone-100 text-stone-600 font-medium px-2 py-0.5 rounded border border-stone-200">
                    {v.packages.length} Paket
                  </span>
                {/if}
              </div>

              <!-- Action Buttons: Detail, Edit, Delete (Permintaan #4) -->
              <div class="flex items-center gap-1">
                <button
                  onclick={() => {
                    viewingVendor = v;
                    showDetailModal = true;
                  }}
                  class="p-1.5 text-stone-500 hover:text-stone-900 hover:bg-stone-100 rounded-lg transition-colors cursor-pointer"
                  title="Lihat Detail & Catatan Lengkap"
                >
                  <Eye class="w-4 h-4" />
                </button>

                <button
                  onclick={() => openEditModal(v)}
                  class="p-1.5 text-stone-500 hover:text-stone-900 hover:bg-stone-100 rounded-lg transition-colors cursor-pointer"
                  title="Edit Vendor"
                >
                  <Pencil class="w-4 h-4" />
                </button>

                <button
                  onclick={() => openDeleteModal(v)}
                  class="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                  title="Hapus Vendor"
                >
                  <Trash2 class="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        {/each}
      </div>
    {/if}
  {:else}
    <!-- Vendor Matching Engine Simulator -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Controls Card -->
      <div class="bg-white rounded-xl p-5 border border-stone-200 shadow-2xs h-fit space-y-4">
        <div class="flex items-center space-x-2 border-b border-stone-100 pb-3">
          <SlidersHorizontal class="w-4 h-4 text-stone-700" />
          <h2 class="font-semibold text-xs tracking-tight text-stone-900 uppercase">
            Parameter Matching Engine
          </h2>
        </div>

        <div class="space-y-3">
          <div>
            <label for="mCat" class="block text-xs font-medium text-stone-700 mb-1">
              Kategori Vendor
            </label>
            <select
              id="mCat"
              bind:value={mCategory}
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 bg-white"
            >
              {#each activeCategories as c}
                <option value={c.name}>{c.name}</option>
              {/each}
            </select>
          </div>

          <div>
            <label for="mBud" class="block text-xs font-medium text-stone-700 mb-1">
              Batas Maksimal Anggaran (Rp)
            </label>
            <CurrencyInput id="mBud" bind:value={mBudgetMax} />
          </div>

          <div>
            <label for="mGuests" class="block text-xs font-medium text-stone-700 mb-1">
              Estimasi Tamu
            </label>
            <input
              id="mGuests"
              type="number"
              bind:value={mGuestCount}
              min="10"
              step="50"
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            />
          </div>

          <div>
            <label for="mLoc" class="block text-xs font-medium text-stone-700 mb-1">
              Lokasi Preferensi
            </label>
            <input
              id="mLoc"
              type="text"
              bind:value={mLocation}
              placeholder="cth. Jakarta Selatan"
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            />
          </div>

          <div>
            <label for="mSty" class="block text-xs font-medium text-stone-700 mb-1">
              Tema / Style
            </label>
            <input
              id="mSty"
              type="text"
              bind:value={mStyle}
              placeholder="cth. Modern, Minimalis"
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            />
          </div>

          <button
            onclick={runMatching}
            disabled={isMatching}
            class="w-full py-2.5 bg-stone-900 hover:bg-stone-800 text-white font-semibold text-xs rounded-lg shadow-xs transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
          >
            <Sparkles class="w-3.5 h-3.5 text-amber-400" />
            <span>{isMatching ? "Memproses Perhitungan..." : "Jalankan Perhitungan Skor"}</span>
          </button>
        </div>
      </div>

      <!-- Results Column -->
      <div class="lg:col-span-2 space-y-4">
        {#if matchingResults === null}
          <div class="bg-white rounded-xl p-10 text-center border border-stone-200">
            <Search class="w-8 h-8 text-stone-300 mx-auto mb-2" />
            <p class="text-xs font-semibold text-stone-800">
              Simulasi Matching Belum Dijalankan
            </p>
            <p class="text-[11px] text-stone-500 mt-1">
              Tentukan parameter di panel kiri lalu klik tombol perhitungan skor.
            </p>
          </div>
        {:else if matchingResults.length === 0}
          <div class="bg-white rounded-xl p-8 text-center border border-stone-200">
            <p class="text-xs text-rose-700 font-semibold">
              Tidak ada vendor yang lolos kriteria batas minimum (Skor ≥ 50/100).
            </p>
            <p class="text-[11px] text-stone-500 mt-1">
              Sesuaikan alokasi budget atau tambahkan vendor baru pada kategori ini.
            </p>
          </div>
        {:else}
          <div class="space-y-3">
            <div class="text-xs font-medium text-stone-500">
              Ditemukan {matchingResults.length} vendor yang memenuhi kriteria:
            </div>

            {#each matchingResults as res, idx}
              <div
                class="bg-white rounded-xl p-5 border border-stone-200 shadow-2xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
              >
                <div class="space-y-1">
                  <div class="flex items-center space-x-2">
                    <span
                      class="w-5 h-5 rounded bg-stone-100 text-stone-700 text-[11px] font-bold flex items-center justify-center"
                    >
                      {idx + 1}
                    </span>
                    <h3 class="font-bold text-sm text-stone-900">
                      {res.vendorName}
                    </h3>
                  </div>

                  <div class="flex flex-wrap gap-2 text-[11px] text-stone-500 mt-1 tabular-nums">
                    <span>Lokasi: {res.breakdown.locationScore}/25</span>
                    <span>&bull;</span>
                    <span>Harga: {res.breakdown.priceScore}/20</span>
                    <span>&bull;</span>
                    <span>Tipe: {res.breakdown.eventTypeScore}/20</span>
                    <span>&bull;</span>
                    <span>Tema: {res.breakdown.styleScore}/15</span>
                    <span>&bull;</span>
                    <span>Rating: {res.breakdown.ratingScore}/15</span>
                  </div>
                </div>

                <div class="text-right flex items-center sm:flex-col sm:items-end justify-between w-full sm:w-auto">
                  <div class="text-xl font-bold text-stone-900 tabular-nums">
                    {res.totalScore}<span class="text-xs font-normal text-stone-400">/100</span>
                  </div>
                  <span class="text-[10px] font-medium px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded mt-1">
                    Memenuhi Syarat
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

<!-- ============================================================ -->
<!-- MODAL: DETAIL VENDOR & CATATAN LENGKAP (Permintaan #3)      -->
<!-- ============================================================ -->
{#if showDetailModal && viewingVendor}
  {@const st = statusMeta[viewingVendor.status] || statusMeta.prospect}
  <div class="fixed inset-0 bg-stone-900/50 flex items-center justify-center p-4 z-50 overflow-y-auto">
    <div class="bg-white rounded-xl max-w-2xl w-full p-6 space-y-5 shadow-2xl border border-stone-200 my-8 max-h-[90vh] overflow-y-auto">
      <!-- Header -->
      <div class="flex justify-between items-start border-b border-stone-100 pb-4">
        <div>
          <div class="flex items-center gap-2">
            <span class="text-[10px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
              {viewingVendor.category}
            </span>
            <span class="text-[10px] font-medium px-2 py-0.5 rounded-full border uppercase {st.badge}">
              {st.label}
            </span>
          </div>
          <h2 class="text-xl font-bold text-stone-900 mt-1.5">
            {viewingVendor.name}
          </h2>
          {#if viewingVendor.location}
            <div class="text-xs text-stone-500 mt-1 flex items-center gap-1.5">
              <MapPin class="w-3.5 h-3.5 text-stone-400" />
              <span>{viewingVendor.location}</span>
            </div>
          {/if}
        </div>

        <button
          onclick={() => {
            showDetailModal = false;
            viewingVendor = null;
          }}
          class="text-stone-400 hover:text-stone-600 p-1 rounded-lg cursor-pointer"
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Specs & Pricing Grid -->
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
        <div class="p-3 bg-stone-50 rounded-lg border border-stone-100">
          <span class="text-[11px] text-stone-500 block">Kisaran Biaya</span>
          <span class="font-bold text-stone-900 tabular-nums block mt-0.5">
            {#if viewingVendor.priceMin || viewingVendor.priceMax}
              {formatRupiah(viewingVendor.priceMin || 0)} - {formatRupiah(viewingVendor.priceMax || 0)}
            {:else}
              -
            {/if}
          </span>
        </div>

        <div class="p-3 bg-stone-50 rounded-lg border border-stone-100">
          <span class="text-[11px] text-stone-500 block">Kapasitas Tamu</span>
          <span class="font-bold text-stone-900 block mt-0.5">
            {viewingVendor.capacityMax ? `${viewingVendor.capacityMin || 0} - ${viewingVendor.capacityMax} Tamu` : "-"}
          </span>
        </div>

        <div class="p-3 bg-stone-50 rounded-lg border border-stone-100">
          <span class="text-[11px] text-stone-500 block">Tema & Gaya</span>
          <span class="font-bold text-stone-900 block mt-0.5">
            {viewingVendor.eventStyle || "-"}
          </span>
        </div>
      </div>

      <!-- Contact Section -->
      <div class="p-3.5 bg-stone-50 rounded-lg border border-stone-100 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div>
          <span class="text-[11px] text-stone-500 block">Person in Charge (PIC)</span>
          <span class="font-bold text-stone-900">{viewingVendor.contactName || "Belum dicatat"}</span>
          {#if viewingVendor.contactPhone}
            <span class="text-stone-500 ml-2 font-mono">({viewingVendor.contactPhone})</span>
          {/if}
        </div>

        <div class="flex items-center gap-2">
          {#if viewingVendor.contactPhone}
            <a
              href="https://wa.me/{viewingVendor.contactPhone.replace(/\D/g, '')}"
              target="_blank"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-2xs"
            >
              <MessageSquare class="w-3.5 h-3.5" />
              <span>Chat WhatsApp</span>
            </a>
          {/if}

          {#if viewingVendor.contactIg}
            <span class="px-2.5 py-1.5 bg-stone-200 text-stone-800 rounded-lg text-xs font-mono font-medium">
              {viewingVendor.contactIg}
            </span>
          {/if}
        </div>
      </div>

      <!-- WYSIWYG Notes Section (Permintaan #3) -->
      <div class="space-y-2">
        <h3 class="text-xs font-bold uppercase tracking-wider text-stone-700 flex items-center gap-1.5">
          <FileText class="w-3.5 h-3.5 text-stone-500" />
          <span>Keterangan & Catatan Detail Vendor (Format Khusus)</span>
        </h3>

        {#if viewingVendor.notes}
          <div class="p-4 bg-stone-50/70 rounded-xl border border-stone-200 text-xs text-stone-800 prose-vendor leading-relaxed overflow-x-auto">
            {@html viewingVendor.notes}
          </div>
        {:else}
          <div class="p-6 text-center text-xs text-stone-400 bg-stone-50 rounded-xl border border-stone-200/80">
            Belum ada catatan detail untuk vendor ini. Klik "Edit Vendor" untuk menambahkan rincian kesepakatan fasilitas atau paket.
          </div>
        {/if}
      </div>

      <!-- Packages list if any -->
      {#if viewingVendor.packages && viewingVendor.packages.length > 0}
        <div class="space-y-2 pt-2 border-t border-stone-100">
          <h3 class="text-xs font-bold uppercase tracking-wider text-stone-700">
            Paket yang Tersedia ({viewingVendor.packages.length})
          </h3>
          <div class="space-y-2">
            {#each viewingVendor.packages as pkg}
              <div class="p-3 bg-stone-50 rounded-lg border border-stone-200 text-xs flex justify-between items-center">
                <div>
                  <div class="font-bold text-stone-900">{pkg.name}</div>
                  {#if pkg.capacity}
                    <span class="text-[11px] text-stone-500">Kapasitas {pkg.capacity} tamu</span>
                  {/if}
                </div>
                <div class="text-right font-bold text-stone-900 tabular-nums">
                  {pkg.price ? formatRupiah(pkg.price) : "Sesuai Negosiasi"}
                </div>
              </div>
            {/each}
          </div>
        </div>
      {/if}

      <!-- Modal Footer -->
      <div class="flex justify-between items-center pt-3 border-t border-stone-100">
        <button
          type="button"
          onclick={() => {
            showDetailModal = false;
            openDeleteModal(viewingVendor);
          }}
          class="text-xs font-medium text-rose-600 hover:text-rose-700 inline-flex items-center gap-1 cursor-pointer"
        >
          <Trash2 class="w-3.5 h-3.5" />
          <span>Hapus Vendor</span>
        </button>

        <div class="flex space-x-2">
          <button
            type="button"
            onclick={() => {
              showDetailModal = false;
              openEditModal(viewingVendor);
            }}
            class="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
          >
            <Pencil class="w-3.5 h-3.5" />
            <span>Edit Vendor Ini</span>
          </button>
        </div>
      </div>
    </div>
  </div>
{/if}

<!-- ============================================================ -->
<!-- MODAL: KELOLA KATEGORI VENDOR (Permintaan #1)               -->
<!-- ============================================================ -->
{#if showCategoryModal}
  <div class="fixed inset-0 bg-stone-900/40 flex items-center justify-center p-4 z-50">
    <div class="bg-white rounded-xl max-w-lg w-full p-6 space-y-4 shadow-xl border border-stone-200 max-h-[85vh] overflow-y-auto">
      <div class="flex justify-between items-center border-b border-stone-100 pb-3">
        <div>
          <h3 class="font-bold text-sm text-stone-900 flex items-center gap-2">
            <Tag class="w-4 h-4 text-stone-600" />
            Kelola Kategori Vendor
          </h3>
          <p class="text-xs text-stone-500 mt-0.5">
            Tambah kategori baru atau edit nama kategori yang sudah ada
          </p>
        </div>
        <button onclick={() => (showCategoryModal = false)} class="text-stone-400 hover:text-stone-600 cursor-pointer">
          <X class="w-4 h-4" />
        </button>
      </div>

      {#if catErrorMsg}
        <div class="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
          {catErrorMsg}
        </div>
      {/if}

      <!-- Form Tambah Kategori Baru -->
      <form onsubmit={handleAddCategory} class="flex gap-2">
        <input
          type="text"
          bind:value={newCatName}
          placeholder="Nama kategori baru (cth. Photobooth 360, Drone...)"
          required
          class="flex-1 px-3 py-2 text-xs rounded-lg border border-stone-300 focus:outline-none focus:border-stone-800"
        />
        <button
          type="submit"
          disabled={isSubmitting || !newCatName.trim()}
          class="px-4 py-2 bg-stone-900 hover:bg-stone-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg cursor-pointer shrink-0"
        >
          + Tambah
        </button>
      </form>

      <!-- Category List -->
      <div class="space-y-1.5 pt-2 max-h-64 overflow-y-auto">
        {#each activeCategories as cat}
          {@const catName = cat.name}
          {@const vendorCount = (data.vendors || []).filter(
            (v: any) => v.category === catName || v.category === cat.id,
          ).length}
          <div class="flex items-center justify-between p-2.5 rounded-lg border border-stone-200 hover:bg-stone-50 text-xs">
            {#if editingCatId === cat.id}
              <!-- Edit mode -->
              <div class="flex items-center gap-2 flex-1 mr-2">
                <input
                  type="text"
                  bind:value={editingCatName}
                  class="flex-1 px-2.5 py-1 text-xs border border-stone-300 rounded focus:outline-none"
                />
                <button
                  type="button"
                  onclick={() => handleUpdateCategory(cat.id)}
                  class="px-2 py-1 bg-stone-900 text-white text-[11px] font-semibold rounded cursor-pointer"
                >
                  Simpan
                </button>
                <button
                  type="button"
                  onclick={() => (editingCatId = null)}
                  class="px-2 py-1 bg-stone-200 text-stone-700 text-[11px] rounded cursor-pointer"
                >
                  Batal
                </button>
              </div>
            {:else}
              <div class="flex items-center gap-2">
                <span class="font-semibold text-stone-900">{catName}</span>
                <span class="text-[10px] text-stone-400 bg-stone-100 px-1.5 py-0.2 rounded font-mono">
                  {vendorCount} vendor
                </span>
                {#if cat.isDefault}
                  <span class="text-[9px] text-stone-400">Bawaan</span>
                {/if}
              </div>

              <div class="flex items-center gap-1">
                <button
                  type="button"
                  onclick={() => {
                    editingCatId = cat.id;
                    editingCatName = catName;
                  }}
                  class="p-1 text-stone-400 hover:text-stone-800 rounded hover:bg-stone-200/60 cursor-pointer"
                  title="Ubah nama kategori"
                >
                  <Pencil class="w-3.5 h-3.5" />
                </button>

                {#if !cat.isDefault}
                  <button
                    type="button"
                    onclick={() => handleDeleteCategory(cat.id)}
                    class="p-1 text-stone-400 hover:text-rose-600 rounded hover:bg-rose-50 cursor-pointer"
                    title="Hapus kategori kustom"
                  >
                    <Trash2 class="w-3.5 h-3.5" />
                  </button>
                {/if}
              </div>
            {/if}
          </div>
        {/each}
      </div>

      <div class="flex justify-end pt-2 border-t border-stone-100">
        <button
          type="button"
          onclick={() => (showCategoryModal = false)}
          class="px-4 py-1.5 bg-stone-100 hover:bg-stone-200 text-xs font-semibold text-stone-700 rounded-lg cursor-pointer"
        >
          Selesai
        </button>
      </div>
    </div>
  </div>
{/if}

<!-- ============================================================ -->
<!-- MODAL: TAMBAH VENDOR BARU (Permintaan #2 & #3)              -->
<!-- ============================================================ -->
{#if showAddModal}
  <div class="fixed inset-0 bg-stone-900/40 flex items-center justify-center p-4 z-50 overflow-y-auto">
    <div class="bg-white rounded-xl max-w-xl w-full p-6 space-y-4 shadow-xl border border-stone-200 my-8 max-h-[90vh] overflow-y-auto">
      <div class="flex justify-between items-center border-b border-stone-100 pb-3">
        <h3 class="font-bold text-sm text-stone-900">Tambah Vendor Baru</h3>
        <button onclick={() => (showAddModal = false)} class="text-stone-400 hover:text-stone-600 cursor-pointer">
          <X class="w-4 h-4" />
        </button>
      </div>

      {#if addErrorMsg}
        <div class="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
          {addErrorMsg}
        </div>
      {/if}

      <form onsubmit={handleAddVendor} class="space-y-3.5">
        <div>
          <label for="vn" class="block text-xs font-medium text-stone-700 mb-1">
            Nama Vendor *
          </label>
          <input
            id="vn"
            type="text"
            bind:value={vName}
            required
            placeholder="cth. Grand Ballroom Hotel"
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 focus:outline-none focus:border-stone-800"
          />
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="vc" class="block text-xs font-medium text-stone-700 mb-1">
              Kategori Vendor *
            </label>
            <select
              id="vc"
              bind:value={vCategory}
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 bg-white"
            >
              {#each activeCategories as c}
                <option value={c.name}>{c.name}</option>
              {/each}
            </select>
          </div>

          <!-- Status Awal (Permintaan #2) -->
          <div>
            <label for="vs" class="block text-xs font-medium text-stone-700 mb-1">
              Status Awal Vendor
            </label>
            <select
              id="vs"
              bind:value={vStatus}
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 bg-white font-medium"
            >
              <option value="prospect">Prospect (Calon / Survey)</option>
              <option value="contacted">Contacted (Sudah Dihubungi)</option>
              <option value="negotiating">Negotiating (Tahap Negosiasi)</option>
              <option value="booked">Booked (Deal / Terpilih)</option>
              <option value="rejected">Rejected (Batal / Tidak Cocok)</option>
            </select>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="vl" class="block text-xs font-medium text-stone-700 mb-1">
              Lokasi / Alamat
            </label>
            <input
              id="vl"
              type="text"
              bind:value={vLocation}
              placeholder="cth. Jakarta Selatan"
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            />
          </div>

          <div>
            <label for="vsa" class="block text-xs font-medium text-stone-700 mb-1">
              Jangkauan Layanan (Service Area)
            </label>
            <input
              id="vsa"
              type="text"
              bind:value={vServiceArea}
              placeholder="cth. Jabodetabek & Bandung"
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="vp1" class="block text-xs font-medium text-stone-700 mb-1">
              Estimasi Harga Minimum (Rp)
            </label>
            <CurrencyInput id="vp1" bind:value={vPriceMin} />
          </div>
          <div>
            <label for="vp2" class="block text-xs font-medium text-stone-700 mb-1">
              Estimasi Harga Maksimum (Rp)
            </label>
            <CurrencyInput id="vp2" bind:value={vPriceMax} />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="vcap" class="block text-xs font-medium text-stone-700 mb-1">
              Kapasitas Maksimal Tamu
            </label>
            <input
              id="vcap"
              type="number"
              bind:value={vCapacityMax}
              min="0"
              placeholder="cth. 600"
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            />
          </div>
          <div>
            <label for="vstyle" class="block text-xs font-medium text-stone-700 mb-1">
              Gaya / Tema Desain
            </label>
            <input
              id="vstyle"
              type="text"
              bind:value={vEventStyle}
              placeholder="cth. Modern Editorial, Adat Jawa"
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="vcp" class="block text-xs font-medium text-stone-700 mb-1">
              Nomor Kontak WhatsApp
            </label>
            <input
              id="vcp"
              type="text"
              bind:value={vContactPhone}
              placeholder="0812xxxxxxxx"
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            />
          </div>
          <div>
            <label for="vcn" class="block text-xs font-medium text-stone-700 mb-1">
              Nama PIC / Narahubung
            </label>
            <input
              id="vcn"
              type="text"
              bind:value={vContactName}
              placeholder="cth. Ibu Maya (Marketing)"
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            />
          </div>
        </div>

        <!-- Kolom Keterangan / Notes WYSIWYG (Permintaan #3) -->
        <div class="space-y-1">
          <label for="vNotes" class="block text-xs font-medium text-stone-700">
            Keterangan & Catatan Detail (WYSIWYG Editor)
          </label>
          <RichTextEditor
            bind:value={vNotes}
            placeholder="Tulis rincian kesepakatan, paket include/exclude, termin DP, bonus, atau catatan negosiasi..."
          />
        </div>

        <div class="flex justify-end space-x-2 pt-3 border-t border-stone-100">
          <button
            type="button"
            onclick={() => (showAddModal = false)}
            class="px-3 py-1.5 text-xs text-stone-600 rounded-lg border border-stone-200 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            class="px-4 py-1.5 text-xs font-semibold text-white bg-stone-900 hover:bg-stone-800 rounded-lg cursor-pointer"
          >
            Simpan Vendor
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}

<!-- ============================================================ -->
<!-- MODAL: EDIT VENDOR (Permintaan #4)                          -->
<!-- ============================================================ -->
{#if showEditModal}
  <div class="fixed inset-0 bg-stone-900/40 flex items-center justify-center p-4 z-50 overflow-y-auto">
    <div class="bg-white rounded-xl max-w-xl w-full p-6 space-y-4 shadow-xl border border-stone-200 my-8 max-h-[90vh] overflow-y-auto">
      <div class="flex justify-between items-center border-b border-stone-100 pb-3">
        <h3 class="font-bold text-sm text-stone-900">Edit Data Vendor</h3>
        <button onclick={() => (showEditModal = false)} class="text-stone-400 hover:text-stone-600 cursor-pointer">
          <X class="w-4 h-4" />
        </button>
      </div>

      {#if editErrorMsg}
        <div class="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
          {editErrorMsg}
        </div>
      {/if}

      <form onsubmit={handleUpdateVendor} class="space-y-3.5">
        <div>
          <label for="eVn" class="block text-xs font-medium text-stone-700 mb-1">
            Nama Vendor *
          </label>
          <input
            id="eVn"
            type="text"
            bind:value={editName}
            required
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 focus:outline-none focus:border-stone-800"
          />
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="eVc" class="block text-xs font-medium text-stone-700 mb-1">
              Kategori Vendor *
            </label>
            <select
              id="eVc"
              bind:value={editCategory}
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 bg-white"
            >
              {#each activeCategories as c}
                <option value={c.name}>{c.name}</option>
              {/each}
            </select>
          </div>

          <div>
            <label for="eVs" class="block text-xs font-medium text-stone-700 mb-1">
              Status Vendor
            </label>
            <select
              id="eVs"
              bind:value={editStatus}
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 bg-white font-medium"
            >
              <option value="prospect">Prospect (Calon / Survey)</option>
              <option value="contacted">Contacted (Sudah Dihubungi)</option>
              <option value="negotiating">Negotiating (Tahap Negosiasi)</option>
              <option value="booked">Booked (Deal / Terpilih)</option>
              <option value="rejected">Rejected (Batal / Tidak Cocok)</option>
            </select>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="eVl" class="block text-xs font-medium text-stone-700 mb-1">
              Lokasi / Alamat
            </label>
            <input
              id="eVl"
              type="text"
              bind:value={editLocation}
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            />
          </div>

          <div>
            <label for="eVsa" class="block text-xs font-medium text-stone-700 mb-1">
              Jangkauan Layanan
            </label>
            <input
              id="eVsa"
              type="text"
              bind:value={editServiceArea}
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="eVp1" class="block text-xs font-medium text-stone-700 mb-1">
              Estimasi Harga Minimum (Rp)
            </label>
            <CurrencyInput id="eVp1" bind:value={editPriceMin} />
          </div>
          <div>
            <label for="eVp2" class="block text-xs font-medium text-stone-700 mb-1">
              Estimasi Harga Maksimum (Rp)
            </label>
            <CurrencyInput id="eVp2" bind:value={editPriceMax} />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="eVcap" class="block text-xs font-medium text-stone-700 mb-1">
              Kapasitas Maksimal Tamu
            </label>
            <input
              id="eVcap"
              type="number"
              bind:value={editCapacityMax}
              min="0"
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            />
          </div>
          <div>
            <label for="eVstyle" class="block text-xs font-medium text-stone-700 mb-1">
              Gaya / Tema Desain
            </label>
            <input
              id="eVstyle"
              type="text"
              bind:value={editEventStyle}
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="eVcp" class="block text-xs font-medium text-stone-700 mb-1">
              Nomor Kontak WhatsApp
            </label>
            <input
              id="eVcp"
              type="text"
              bind:value={editContactPhone}
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            />
          </div>
          <div>
            <label for="eVcn" class="block text-xs font-medium text-stone-700 mb-1">
              Nama PIC / Narahubung
            </label>
            <input
              id="eVcn"
              type="text"
              bind:value={editContactName}
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            />
          </div>
        </div>

        <!-- Kolom Keterangan / Notes WYSIWYG (Permintaan #3) -->
        <div class="space-y-1">
          <label for="eNotes" class="block text-xs font-medium text-stone-700">
            Keterangan & Catatan Detail (WYSIWYG Editor)
          </label>
          <RichTextEditor
            bind:value={editNotes}
            placeholder="Tulis rincian kesepakatan, paket include/exclude, termin DP, bonus, atau catatan negosiasi..."
          />
        </div>

        <div class="flex justify-end space-x-2 pt-3 border-t border-stone-100">
          <button
            type="button"
            onclick={() => (showEditModal = false)}
            class="px-3 py-1.5 text-xs text-stone-600 rounded-lg border border-stone-200 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            class="px-4 py-1.5 text-xs font-semibold text-white bg-stone-900 hover:bg-stone-800 rounded-lg cursor-pointer"
          >
            Simpan Perubahan
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}

<!-- ============================================================ -->
<!-- MODAL: KONFIRMASI HAPUS VENDOR (Permintaan #4)              -->
<!-- ============================================================ -->
{#if showDeleteModal && deletingVendor}
  <div class="fixed inset-0 bg-stone-900/40 flex items-center justify-center p-4 z-50">
    <div class="bg-white rounded-xl max-w-sm w-full p-6 space-y-4 shadow-xl border border-stone-200">
      <div class="w-10 h-10 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center mx-auto">
        <Trash2 class="w-5 h-5" />
      </div>

      <div class="text-center space-y-1">
        <h3 class="font-bold text-sm text-stone-900">Hapus Vendor?</h3>
        <p class="text-xs text-stone-500">
          Vendor <strong>{deletingVendor.name}</strong> ({deletingVendor.category}) akan dihapus secara permanen.
          Jika ada paket atau evaluasi terkait, data tersebut juga akan dibersihkan, dan anggaran yang terhubung akan dilepas secara aman.
        </p>
      </div>

      <div class="flex justify-end space-x-2 pt-2">
        <button
          type="button"
          onclick={() => {
            showDeleteModal = false;
            deletingVendor = null;
          }}
          class="w-1/2 py-2 text-xs font-medium text-stone-600 rounded-lg border border-stone-200 cursor-pointer hover:bg-stone-50"
        >
          Batal
        </button>
        <button
          type="button"
          disabled={isSubmitting}
          onclick={confirmDeleteVendor}
          class="w-1/2 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer"
        >
          Hapus Vendor
        </button>
      </div>
    </div>
  </div>
{/if}
