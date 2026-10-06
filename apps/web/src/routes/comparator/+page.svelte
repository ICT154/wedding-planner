<script lang="ts">
  import { formatRupiah } from "@wedding/shared-utils";
  import { invalidateAll } from "$app/navigation";
  import CurrencyInput from "$lib/components/CurrencyInput.svelte";
  import Scale from "lucide-svelte/icons/scale";
  import Layers from "lucide-svelte/icons/layers";
  import Check from "lucide-svelte/icons/check";
  import X from "lucide-svelte/icons/x";
  import Plus from "lucide-svelte/icons/plus";
  import Building2 from "lucide-svelte/icons/building-2";
  import Package from "lucide-svelte/icons/package";
  import CheckCircle2 from "lucide-svelte/icons/check-circle-2";
  import AlertCircle from "lucide-svelte/icons/alert-circle";
  import Clock from "lucide-svelte/icons/clock";
  import Users from "lucide-svelte/icons/users";
  import ShieldAlert from "lucide-svelte/icons/shield-alert";
  import ArrowRight from "lucide-svelte/icons/arrow-right";
  import Edit3 from "lucide-svelte/icons/edit-3";
  import Trash2 from "lucide-svelte/icons/trash-2";
  import Sparkles from "lucide-svelte/icons/sparkles";
  import Search from "lucide-svelte/icons/search";
  import SlidersHorizontal from "lucide-svelte/icons/sliders-horizontal";

  let { data } = $props();

  const comparisonData = $derived(data.comparisonData);
  const woVendors = $derived(comparisonData?.woVendors || []);
  const masterServices = $derived(comparisonData?.masterServices || []);
  const comparison = $derived(comparisonData?.comparison);
  const selectedPackage = $derived(comparison?.selectedPackage);
  const diyMetrics = $derived(comparison?.diy);
  const diffMetrics = $derived(comparison?.comparison);

  // Active view tab: 'matrix' | 'diy_vs_wo' | 'master_services'
  let activeTab = $state<"matrix" | "diy_vs_wo" | "master_services">("matrix");

  // Flattened list of all packages across all WO vendors for the matrix
  const allPackagesWithVendor = $derived(
    woVendors.flatMap((v: any) =>
      (v.packages || []).map((p: any) => ({
        ...p,
        vendorName: v.name,
        vendorLocation: v.location,
        vendorStatus: v.status,
      })),
    ),
  );

  // Filter for Master Services in matrix view
  let serviceSearch = $state("");
  let selectedCategoryFilter = $state("all");

  const categories = $derived<string[]>([
    "all",
    ...Array.from(
      new Set<string>(
        masterServices.map((s: any) => (s.category || "Umum") as string),
      ),
    ),
  ]);

  const filteredServices = $derived(
    masterServices.filter((s: any) => {
      const matchSearch =
        serviceSearch === "" ||
        s.name.toLowerCase().includes(serviceSearch.toLowerCase());
      const matchCategory =
        selectedCategoryFilter === "all" ||
        s.category === selectedCategoryFilter;
      return matchSearch && matchCategory;
    }),
  );

  interface MasterServiceItem {
    id: string;
    weddingId?: string;
    name: string;
    category: string;
    description?: string | null;
    isDefault?: boolean;
    sortOrder?: number;
  }

  interface ServiceCategoryGroup {
    category: string;
    services: MasterServiceItem[];
  }

  // Group filtered services by category
  const filteredCategoryGroups = $derived<ServiceCategoryGroup[]>(
    categories
      .filter((c) => c !== "all")
      .map((cat) => ({
        category: cat,
        services: (filteredServices as MasterServiceItem[]).filter(
          (s) => (s.category || "Umum") === cat,
        ),
      }))
      .filter((g) => g.services.length > 0),
  );

  // Group all master services by category for modals
  const allCategoryGroups = $derived<ServiceCategoryGroup[]>(
    categories
      .filter((c) => c !== "all")
      .map((cat) => ({
        category: cat,
        services: (masterServices as MasterServiceItem[]).filter(
          (s) => (s.category || "Umum") === cat,
        ),
      }))
      .filter((g) => g.services.length > 0),
  );

  // =========================================================================
  // MODAL 1: Add / Edit WO Package
  // =========================================================================
  let showPackageModal = $state(false);
  let editingPackageId = $state<string | null>(null);
  let pkgVendorId = $state("");
  let pkgName = $state("");
  let pkgPrice = $state(150000000);
  let pkgCapacity = $state(500);
  let pkgIsSelected = $state(false);

  // Map of serviceName -> 'included' | 'excluded' | 'none'
  let pkgServiceMap = $state<Record<string, "included" | "excluded" | "none">>(
    {},
  );
  let packageErrorMsg = $state("");
  let isSavingPackage = $state(false);

  function openCreatePackageModal(defaultVendorId?: string) {
    editingPackageId = null;
    pkgVendorId = defaultVendorId || woVendors[0]?.id || "";
    pkgName = "";
    pkgPrice = 150000000;
    pkgCapacity = 500;
    pkgIsSelected = allPackagesWithVendor.length === 0;

    const initialMap: Record<string, "included" | "excluded" | "none"> = {};
    for (const s of masterServices) {
      initialMap[s.name] = "none";
    }
    pkgServiceMap = initialMap;
    packageErrorMsg = "";
    showPackageModal = true;
  }

  function openEditPackageModal(pkg: any) {
    editingPackageId = pkg.id;
    pkgVendorId = pkg.vendorId;
    pkgName = pkg.name;
    pkgPrice = pkg.price;
    pkgCapacity = pkg.capacity || 500;
    pkgIsSelected = Boolean(pkg.isSelected);

    const initialMap: Record<string, "included" | "excluded" | "none"> = {};
    const incList: string[] = pkg.inclusions || [];
    const excList: string[] = pkg.exclusions || [];

    for (const s of masterServices) {
      if (incList.includes(s.name)) {
        initialMap[s.name] = "included";
      } else if (excList.includes(s.name)) {
        initialMap[s.name] = "excluded";
      } else {
        initialMap[s.name] = "none";
      }
    }
    pkgServiceMap = initialMap;
    packageErrorMsg = "";
    showPackageModal = true;
  }

  async function handleSavePackage(e: SubmitEvent) {
    e.preventDefault();
    if (!pkgVendorId) {
      packageErrorMsg = "Pilih vendor WO terlebih dahulu";
      return;
    }
    isSavingPackage = true;
    packageErrorMsg = "";

    try {
      const inclusions = Object.keys(pkgServiceMap).filter(
        (name) => pkgServiceMap[name] === "included",
      );
      const exclusions = Object.keys(pkgServiceMap).filter(
        (name) => pkgServiceMap[name] === "excluded",
      );

      const res = await fetch(
        `/api/weddings/${data.weddingId}/wo-comparison/packages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: editingPackageId || undefined,
            vendorId: pkgVendorId,
            name: pkgName.trim(),
            price: Number(pkgPrice),
            capacity: Number(pkgCapacity),
            inclusions,
            exclusions,
            isSelected: pkgIsSelected,
          }),
        },
      );

      const json = await res.json().catch(() => null);
      if (res.ok && !json?.error) {
        showPackageModal = false;
        await invalidateAll();
      } else {
        packageErrorMsg = json?.error?.message || "Gagal menyimpan paket WO";
      }
    } catch (err: any) {
      packageErrorMsg = err?.message || "Terjadi kesalahan saat menyimpan";
    } finally {
      isSavingPackage = false;
    }
  }

  async function handleDeletePackage(packageId: string) {
    if (!confirm("Apakah Anda yakin ingin menghapus paket WO ini?")) return;
    try {
      const res = await fetch(
        `/api/weddings/${data.weddingId}/wo-comparison/packages/${packageId}`,
        { method: "DELETE" },
      );
      if (res.ok) {
        await invalidateAll();
      }
    } catch (err) {
      console.error(err);
    }
  }

  async function handleSelectPackageForDiy(packageId: string) {
    try {
      const res = await fetch(`/api/weddings/${data.weddingId}/wo-comparison`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "select_package",
          packageId,
        }),
      });
      if (res.ok) {
        await invalidateAll();
      }
    } catch (err) {
      console.error(err);
    }
  }

  // =========================================================================
  // MODAL 2: Master Service Add / Edit
  // =========================================================================
  let showServiceModal = $state(false);
  let editingServiceId = $state<string | null>(null);
  let isCustomCategory = $state(false);
  let customCategoryName = $state("");
  let svcName = $state("");
  let svcCategory = $state("Dekorasi & Pelaminan");
  let svcDescription = $state("");
  let serviceErrorMsg = $state("");
  let isSavingService = $state(false);

  function openCreateServiceModal(defaultCat?: string) {
    editingServiceId = null;
    svcName = "";
    isCustomCategory = false;
    customCategoryName = "";
    svcCategory = defaultCat || categories.find((c) => c !== "all") || "Umum";
    svcDescription = "";
    serviceErrorMsg = "";
    showServiceModal = true;
  }

  function openCreateCategoryModal() {
    editingServiceId = null;
    svcName = "";
    isCustomCategory = true;
    customCategoryName = "";
    svcCategory = "";
    svcDescription = "";
    serviceErrorMsg = "";
    showServiceModal = true;
  }

  function openEditServiceModal(svc: any) {
    editingServiceId = svc.id;
    svcName = svc.name;
    const existingCats = categories.filter((c) => c !== "all");
    if (existingCats.includes(svc.category)) {
      isCustomCategory = false;
      svcCategory = svc.category;
      customCategoryName = "";
    } else {
      isCustomCategory = true;
      customCategoryName = svc.category;
      svcCategory = "";
    }
    svcDescription = svc.description || "";
    serviceErrorMsg = "";
    showServiceModal = true;
  }

  async function handleSaveService(e: SubmitEvent) {
    e.preventDefault();
    const categoryToSave = (
      isCustomCategory ? customCategoryName : svcCategory
    ).trim();
    if (!categoryToSave) {
      serviceErrorMsg = "Kategori layanan wajib diisi";
      return;
    }

    isSavingService = true;
    serviceErrorMsg = "";

    try {
      const url = editingServiceId
        ? `/api/weddings/${data.weddingId}/services/${editingServiceId}`
        : `/api/weddings/${data.weddingId}/services`;

      const method = editingServiceId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: svcName.trim(),
          category: categoryToSave,
          description: svcDescription.trim() || undefined,
        }),
      });

      const json = await res.json().catch(() => null);
      if (res.ok && !json?.error) {
        showServiceModal = false;
        await invalidateAll();
      } else {
        serviceErrorMsg =
          json?.error?.message || "Gagal menyimpan layanan master";
      }
    } catch (err: any) {
      serviceErrorMsg = err?.message || "Terjadi kesalahan koneksi";
    } finally {
      isSavingService = false;
    }
  }

  async function handleDeleteService(serviceId: string) {
    if (!confirm("Hapus layanan master ini dari katalog?")) return;
    try {
      const res = await fetch(
        `/api/weddings/${data.weddingId}/services/${serviceId}`,
        { method: "DELETE" },
      );
      if (res.ok) {
        await invalidateAll();
      }
    } catch (err) {
      console.error(err);
    }
  }

  // =========================================================================
  // MODAL 3: Quick Add WO Vendor
  // =========================================================================
  let showVendorModal = $state(false);
  let vName = $state("");
  let vLocation = $state("");
  let vContactName = $state("");
  let vContactPhone = $state("");
  let vNotes = $state("");
  let isSavingVendor = $state(false);
  let vendorErrorMsg = $state("");

  async function handleSaveVendor(e: SubmitEvent) {
    e.preventDefault();
    isSavingVendor = true;
    vendorErrorMsg = "";

    try {
      const res = await fetch(
        `/api/weddings/${data.weddingId}/wo-comparison/vendors`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: vName.trim(),
            location: vLocation.trim() || undefined,
            contactName: vContactName.trim() || undefined,
            contactPhone: vContactPhone.trim() || undefined,
            notes: vNotes.trim() || undefined,
          }),
        },
      );

      const json = await res.json().catch(() => null);
      if (res.ok && !json?.error) {
        showVendorModal = false;
        vName = "";
        vLocation = "";
        vContactName = "";
        vContactPhone = "";
        vNotes = "";
        await invalidateAll();
      } else {
        vendorErrorMsg = json?.error?.message || "Gagal menambahkan vendor WO";
      }
    } catch (err: any) {
      vendorErrorMsg = err?.message || "Terjadi kesalahan saat menyimpan";
    } finally {
      isSavingVendor = false;
    }
  }
</script>

<svelte:head>
  <title>WO vs DIY - Personal Wedding Planner</title>
</svelte:head>

<div class="space-y-6">
  <!-- Page Header -->
  <div
    class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 rounded-xl border border-stone-200 shadow-2xs"
  >
    <div>
      <div
        class="inline-flex items-center gap-1.5 px-2.5 py-1 bg-stone-100 border border-stone-200 rounded-md text-[11px] font-medium text-stone-700 mb-2"
      >
        <Scale class="w-3.5 h-3.5 text-[#c29b38]" />
        <span>Decision Making Engine &bull; WO vs DIY</span>
      </div>
      <h1 class="text-xl sm:text-2xl font-bold tracking-tight text-stone-900">
        Komparator WO vs DIY
      </h1>
      <p class="text-xs text-stone-500 mt-1 max-w-2xl">
        Bandingkan paket antardua atau lebih WO (Bronze, Silver, Gold), kelola
        Master Data Layanan, dan evaluasi penghematan biaya serta alokasi waktu
        dibanding eksekusi mandiri.
      </p>
    </div>

    <!-- Quick Action Buttons -->
    <div class="flex items-center gap-2 flex-wrap">
      <button
        onclick={() => (activeTab = "master_services")}
        class="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-stone-200 hover:bg-stone-50 text-xs font-semibold text-stone-700 rounded-lg shadow-2xs transition-colors cursor-pointer"
        title="Lihat & Kelola Katalog Master Layanan Pernikahan"
      >
        <Layers class="w-3.5 h-3.5 text-[#c29b38]" />
        <span>Master Layanan ({masterServices.length})</span>
      </button>

      <button
        onclick={() => (showVendorModal = true)}
        class="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-stone-200 hover:bg-stone-50 text-xs font-semibold text-stone-700 rounded-lg shadow-2xs transition-colors cursor-pointer"
      >
        <Building2 class="w-3.5 h-3.5 text-stone-500" />
        <span>+ Vendor WO</span>
      </button>

      <button
        onclick={() => openCreatePackageModal()}
        class="inline-flex items-center gap-1.5 px-3.5 py-2 bg-stone-900 hover:bg-stone-800 text-xs font-semibold text-white rounded-lg shadow-2xs transition-colors cursor-pointer"
      >
        <Plus class="w-3.5 h-3.5" />
        <span>Paket WO Baru</span>
      </button>
    </div>
  </div>

  <!-- Main View Tabs Navigation -->
  <div class="flex items-center gap-2 border-b border-stone-200">
    <button
      onclick={() => (activeTab = "matrix")}
      class="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer {activeTab ===
      'matrix'
        ? 'border-stone-900 text-stone-900 font-bold'
        : 'border-transparent text-stone-500 hover:text-stone-800 hover:border-stone-300'}"
    >
      <SlidersHorizontal class="w-4 h-4 text-[#c29b38]" />
      <span
        >Matriks Komparasi Antar WO ({allPackagesWithVendor.length} Paket)</span
      >
    </button>

    <button
      onclick={() => (activeTab = "diy_vs_wo")}
      class="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer {activeTab ===
      'diy_vs_wo'
        ? 'border-stone-900 text-stone-900 font-bold'
        : 'border-transparent text-stone-500 hover:text-stone-800 hover:border-stone-300'}"
    >
      <Scale class="w-4 h-4 text-[#c29b38]" />
      <span>WO Terpilih vs Mandiri (DIY)</span>
      {#if selectedPackage}
        <span
          class="text-[10px] px-1.5 py-0.5 bg-amber-50 text-amber-800 border border-amber-200 rounded font-mono"
        >
          {selectedPackage.name}
        </span>
      {/if}
    </button>

    <button
      onclick={() => (activeTab = "master_services")}
      class="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer {activeTab ===
      'master_services'
        ? 'border-stone-900 text-stone-900 font-bold'
        : 'border-transparent text-stone-500 hover:text-stone-800 hover:border-stone-300'}"
    >
      <Layers class="w-4 h-4 text-[#c29b38]" />
      <span>Master Data Layanan</span>
    </button>
  </div>

  <!-- TAB 1: MATRIKS KOMPARASI ANTAR WO -->
  {#if activeTab === "matrix"}
    {#if allPackagesWithVendor.length === 0}
      <div
        class="bg-white rounded-xl p-10 text-center border border-stone-200 shadow-2xs max-w-lg mx-auto space-y-3"
      >
        <Package class="w-10 h-10 text-stone-400 mx-auto" />
        <h3 class="text-base font-bold text-stone-900">
          Belum Ada Paket WO yang Didaftarkan
        </h3>
        <p class="text-xs text-stone-500">
          Tambahkan paket-paket dari berbagai vendor WO (seperti Bronze, Silver,
          Gold) untuk membandingkan rincian fasilitas dan harganya secara
          langsung.
        </p>
        <button
          onclick={() => openCreatePackageModal()}
          class="inline-flex items-center gap-1.5 px-4 py-2 bg-stone-900 text-white rounded-lg text-xs font-semibold hover:bg-stone-800 cursor-pointer"
        >
          <Plus class="w-3.5 h-3.5" />
          <span>Buat Paket WO Pertama</span>
        </button>
      </div>
    {:else}
      <!-- Filter Bar -->
      <div
        class="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs flex flex-col sm:flex-row justify-between items-center gap-3"
      >
        <div class="flex items-center gap-2 w-full sm:w-auto">
          <div class="relative w-full sm:w-64">
            <Search
              class="w-3.5 h-3.5 text-stone-400 absolute left-3 top-2.5"
            />
            <input
              type="text"
              bind:value={serviceSearch}
              placeholder="Cari layanan (cth: katering, gaun)..."
              class="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-stone-300 bg-stone-50/50 focus:bg-white focus:outline-none focus:border-stone-800"
            />
          </div>

          <select
            bind:value={selectedCategoryFilter}
            class="px-2.5 py-1.5 text-xs rounded-lg border border-stone-300 bg-white text-stone-700"
          >
            {#each categories as cat}
              <option value={cat}>
                {cat === "all" ? "Semua Kategori" : cat}
              </option>
            {/each}
          </select>
        </div>

        <div class="text-[11px] text-stone-500">
          Menampilkan <strong class="text-stone-800"
            >{allPackagesWithVendor.length} paket</strong
          >
          dari
          <strong class="text-stone-800">{woVendors.length} vendor WO</strong>
        </div>
      </div>

      <!-- Matrix Comparison Table -->
      <div
        class="bg-white rounded-xl border border-stone-200 shadow-2xs overflow-hidden"
      >
        <div class="overflow-x-auto">
          <table class="w-full border-collapse text-left">
            <!-- Header: Package Columns -->
            <thead>
              <tr class="bg-stone-50/90 border-b border-stone-200">
                <th
                  class="p-4 w-72 min-w-[260px] text-xs font-bold text-stone-700 uppercase tracking-wider sticky left-0 bg-stone-50 z-20 border-r border-stone-200"
                >
                  Layanan / Fasilitas Acara
                </th>
                {#each allPackagesWithVendor as pkg}
                  <th
                    class="p-4 min-w-[230px] border-r border-stone-200 last:border-r-0 align-top {pkg.isSelected
                      ? 'bg-amber-50/40'
                      : 'bg-white'}"
                  >
                    <div class="space-y-2">
                      <div class="flex items-center justify-between">
                        <span
                          class="text-[10px] font-semibold uppercase tracking-wider text-stone-500"
                        >
                          {pkg.vendorName}
                        </span>
                        {#if pkg.isSelected}
                          <span
                            class="text-[9px] px-2 py-0.5 bg-amber-100 text-amber-900 border border-amber-300 rounded-full font-semibold flex items-center gap-1"
                          >
                            <Sparkles class="w-2.5 h-2.5 text-[#c29b38]" />
                            <span>Pilihan DIY</span>
                          </span>
                        {/if}
                      </div>

                      <div
                        class="text-sm font-bold text-stone-900 leading-snug"
                      >
                        {pkg.name}
                      </div>

                      <div class="text-base font-bold text-[#947124] font-mono">
                        {formatRupiah(pkg.price)}
                      </div>

                      <div
                        class="flex items-center gap-2 text-[11px] text-stone-500 pt-1"
                      >
                        <span class="inline-flex items-center gap-1">
                          <Users class="w-3 h-3 text-stone-400" />
                          <span>{pkg.capacity || 500} Tamu</span>
                        </span>
                        <span>&bull;</span>
                        <span class="inline-flex items-center gap-1">
                          <CheckCircle2 class="w-3 h-3 text-emerald-600" />
                          <span>{(pkg.inclusions || []).length} Layanan</span>
                        </span>
                      </div>

                      <div
                        class="flex items-center gap-1.5 pt-2 border-t border-stone-100"
                      >
                        {#if !pkg.isSelected}
                          <button
                            onclick={() => handleSelectPackageForDiy(pkg.id)}
                            class="flex-1 py-1.5 px-2 bg-stone-900 hover:bg-stone-800 text-white text-[11px] font-semibold rounded-md shadow-2xs transition-colors cursor-pointer text-center"
                          >
                            Pilih utk DIY
                          </button>
                        {:else}
                          <button
                            disabled
                            class="flex-1 py-1.5 px-2 bg-amber-100 text-amber-900 text-[11px] font-semibold rounded-md border border-amber-200 text-center opacity-90 cursor-default"
                          >
                            Sedang Dipilih
                          </button>
                        {/if}

                        <button
                          onclick={() => openEditPackageModal(pkg)}
                          title="Edit Paket"
                          class="p-1.5 text-stone-500 hover:text-stone-900 hover:bg-stone-100 rounded-md border border-stone-200 transition-colors cursor-pointer"
                        >
                          <Edit3 class="w-3.5 h-3.5" />
                        </button>
                        <button
                          onclick={() => handleDeletePackage(pkg.id)}
                          title="Hapus Paket"
                          class="p-1.5 text-stone-500 hover:text-rose-600 hover:bg-stone-100 rounded-md border border-stone-200 transition-colors cursor-pointer"
                        >
                          <Trash2 class="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </th>
                {/each}
              </tr>
            </thead>

            <!-- Matrix Body: Grouped by Master Service Category -->
            <tbody class="divide-y divide-stone-100 text-xs">
              {#each filteredCategoryGroups as group}
                <!-- Category Section Header -->
                <tr class="bg-stone-100/70">
                  <td
                    colspan={allPackagesWithVendor.length + 1}
                    class="px-4 py-2 text-[11px] font-bold text-stone-700 uppercase tracking-wider"
                  >
                    {group.category}
                  </td>
                </tr>

                <!-- Services inside this category -->
                {#each group.services as svc}
                  <tr class="hover:bg-stone-50/80 transition-colors">
                    <!-- Service Title -->
                    <td
                      class="px-4 py-2.5 font-medium text-stone-800 sticky left-0 bg-white hover:bg-stone-50/80 z-10 border-r border-stone-200"
                    >
                      <div class="flex items-center justify-between">
                        <span>{svc.name}</span>
                        {#if svc.description}
                          <span
                            class="text-[10px] text-stone-400 font-normal italic ml-1 truncate max-w-[120px]"
                          >
                            {svc.description}
                          </span>
                        {/if}
                      </div>
                    </td>

                    <!-- Status per WO package -->
                    {#each allPackagesWithVendor as pkg}
                      {@const isIncluded = (pkg.inclusions || []).includes(
                        svc.name,
                      )}
                      {@const isExcluded = (pkg.exclusions || []).includes(
                        svc.name,
                      )}
                      <td
                        class="px-4 py-2.5 text-center border-r border-stone-200 last:border-r-0 {pkg.isSelected
                          ? 'bg-amber-50/20'
                          : ''}"
                      >
                        {#if isIncluded}
                          <span
                            class="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/80"
                          >
                            <Check
                              class="w-3 h-3 text-emerald-600 stroke-[2.5]"
                            />
                            <span>Termasuk</span>
                          </span>
                        {:else if isExcluded}
                          <span
                            class="inline-flex items-center gap-1 text-[10px] font-medium text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded-full border border-rose-200/80"
                          >
                            <X class="w-3 h-3 text-rose-500 stroke-[2]" />
                            <span>Tidak</span>
                          </span>
                        {:else}
                          <span class="text-stone-300 font-mono text-xs">-</span
                          >
                        {/if}
                      </td>
                    {/each}
                  </tr>
                {/each}
              {/each}
            </tbody>
          </table>
        </div>
      </div>
    {/if}
  {/if}

  <!-- TAB 2: WO TERPILIH VS MANDIRI (DIY) -->
  {#if activeTab === "diy_vs_wo"}
    {#if !selectedPackage}
      <div
        class="bg-white rounded-xl p-8 text-center border border-stone-200 shadow-2xs max-w-md mx-auto space-y-3"
      >
        <Scale class="w-8 h-8 text-stone-400 mx-auto" />
        <h3 class="text-sm font-bold text-stone-900">
          Belum Ada Paket WO yang Dipilih
        </h3>
        <p class="text-xs text-stone-500">
          Silakan buka tab "Matriks Komparasi Antar WO" dan klik tombol "Pilih
          utk DIY" pada salah satu paket untuk membandingkan secara head-to-head
          dengan rencana mandiri Anda.
        </p>
        <button
          onclick={() => (activeTab = "matrix")}
          class="px-4 py-2 bg-stone-900 text-white rounded-lg text-xs font-semibold hover:bg-stone-800 cursor-pointer"
        >
          Buka Matriks Komparasi
        </button>
      </div>
    {:else}
      <!-- Comparison KPI Highlights Banner -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <!-- 1. Cost Difference -->
        <div class="bg-white p-5 rounded-xl border border-stone-200 shadow-2xs">
          <div
            class="text-[11px] font-semibold text-stone-500 uppercase tracking-wider"
          >
            Perbandingan Biaya Total
          </div>
          <div
            class="text-2xl font-bold font-mono mt-1 {diffMetrics?.costDifference &&
            diffMetrics.costDifference > 0
              ? 'text-amber-700'
              : 'text-emerald-700'}"
          >
            {formatRupiah(Math.abs(diffMetrics?.costDifference || 0))}
          </div>
          <p class="text-xs text-stone-500 mt-1">
            {#if diffMetrics?.costDifference && diffMetrics.costDifference > 0}
              Opsi Mandiri (DIY) <strong class="text-emerald-700"
                >lebih hemat {formatRupiah(diffMetrics.costDifference)}</strong
              > dibanding paket WO ini.
            {:else}
              Paket WO All-in <strong class="text-emerald-700"
                >lebih efisien {formatRupiah(
                  Math.abs(diffMetrics?.costDifference || 0),
                )}</strong
              > dibanding total akumulasi DIY.
            {/if}
          </p>
        </div>

        <!-- 2. Effort / Coordination Time -->
        <div class="bg-white p-5 rounded-xl border border-stone-200 shadow-2xs">
          <div
            class="text-[11px] font-semibold text-stone-500 uppercase tracking-wider"
          >
            Alokasi Waktu Koordinasi
          </div>
          <div class="text-2xl font-bold font-mono mt-1 text-stone-900">
            {diffMetrics?.effortDifference || 8} Jam / Minggu
          </div>
          <p class="text-xs text-stone-500 mt-1">
            Estimasi waktu yang dapat dihemat oleh kedua mempelai jika
            mempercayakan koordinasi ke tim WO.
          </p>
        </div>

        <!-- 3. Risk & Vendor Management -->
        <div class="bg-white p-5 rounded-xl border border-stone-200 shadow-2xs">
          <div
            class="text-[11px] font-semibold text-stone-500 uppercase tracking-wider"
          >
            Tingkat Kompleksitas Koordinasi
          </div>
          <div class="flex items-center gap-2 mt-1">
            <span class="text-2xl font-bold text-stone-900"
              >1 Vendor vs {diyMetrics?.vendorCount || 6} Vendor</span
            >
          </div>
          <p class="text-xs text-stone-500 mt-1">
            WO menyederhanakan komunikasi melalui 1 narahubung terpusat (single
            point of contact).
          </p>
        </div>
      </div>

      <!-- 2-Column Side-by-Side Detail Cards -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <!-- LEFT: Selected WO Package -->
        <div
          class="bg-white rounded-xl p-6 border-2 border-amber-300/80 shadow-xs space-y-4"
        >
          <div class="flex justify-between items-start">
            <div>
              <div
                class="text-[10px] font-bold uppercase tracking-wider text-[#947124]"
              >
                Paket All-in WO Terpilih
              </div>
              <h3 class="text-lg font-bold text-stone-900 mt-0.5">
                {selectedPackage.name}
              </h3>
              <div class="text-xs text-stone-500 font-medium">
                Vendor: <strong>{selectedPackage.vendorName}</strong>
              </div>
            </div>

            <div class="text-right">
              <div class="text-xs text-stone-400">Harga Paket</div>
              <div class="text-xl font-bold text-[#947124] font-mono">
                {formatRupiah(selectedPackage.price)}
              </div>
            </div>
          </div>

          <div
            class="p-3 bg-stone-50 rounded-lg text-xs text-stone-600 flex items-start gap-2 border border-stone-200"
          >
            <Clock class="w-4 h-4 text-stone-500 shrink-0 mt-0.5" />
            <span
              >Estimasi <strong>2–3 jam/minggu</strong> koordinasi. Pasangan cukup
              hadir pada technical meeting, fitting, & food tasting.</span
            >
          </div>

          <!-- Included Services -->
          <div>
            <div
              class="text-xs font-bold text-stone-800 mb-2 flex items-center justify-between"
            >
              <span>Layanan yang Sudah Termasuk:</span>
              <span
                class="text-[11px] text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200"
              >
                {(selectedPackage.inclusions || []).length} Layanan
              </span>
            </div>
            <ul class="space-y-1.5 text-xs">
              {#each selectedPackage.inclusions || [] as inc}
                <li class="flex items-start gap-2 text-stone-700">
                  <Check
                    class="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5 stroke-[2.5]"
                  />
                  <span>{inc}</span>
                </li>
              {/each}
            </ul>
          </div>

          <!-- Excluded Services (Gap Alert) -->
          {#if (selectedPackage.exclusions || []).length > 0}
            <div class="pt-3 border-t border-stone-100">
              <div
                class="text-xs font-bold text-stone-800 mb-2 text-rose-700 flex items-center gap-1.5"
              >
                <AlertCircle class="w-3.5 h-3.5" />
                <span>Belum Termasuk (Harus Disiapkan Mandiri):</span>
              </div>
              <ul class="space-y-1 text-xs">
                {#each selectedPackage.exclusions || [] as exc}
                  <li class="flex items-start gap-2 text-stone-600">
                    <X
                      class="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5 stroke-[2]"
                    />
                    <span>{exc}</span>
                  </li>
                {/each}
              </ul>
            </div>
          {/if}
        </div>

        <!-- RIGHT: Live DIY Execution -->
        <div
          class="bg-white rounded-xl p-6 border border-stone-200 shadow-2xs space-y-4"
        >
          <div class="flex justify-between items-start">
            <div>
              <div
                class="text-[10px] font-bold uppercase tracking-wider text-stone-500"
              >
                Opsi Eksekusi Mandiri (DIY)
              </div>
              <h3 class="text-lg font-bold text-stone-900 mt-0.5">
                Kompilasi Anggaran & Vendor Mandiri
              </h3>
              <div class="text-xs text-stone-500 font-medium">
                Dihitung live dari modul Budget & Vendor Anda
              </div>
            </div>

            <div class="text-right">
              <div class="text-xs text-stone-400">Total Biaya DIY</div>
              <div class="text-xl font-bold text-stone-900 font-mono">
                {formatRupiah(diyMetrics?.totalCost || 0)}
              </div>
            </div>
          </div>

          <div
            class="p-3 bg-stone-50 rounded-lg text-xs text-stone-600 flex items-start gap-2 border border-stone-200"
          >
            <Clock class="w-4 h-4 text-stone-500 shrink-0 mt-0.5" />
            <span
              >Estimasi <strong
                >{diyMetrics?.estimatedCoordHoursPerWeek || 10} jam/minggu</strong
              >
              koordinasi mandiri dengan {diyMetrics?.vendorCount || 6} vendor terpisah.</span
            >
          </div>

          <!-- DIY Metrics List -->
          <div class="space-y-3 pt-2">
            <div
              class="flex justify-between items-center text-xs py-2 border-b border-stone-100"
            >
              <span class="text-stone-600"
                >Jumlah Vendor yang Harus Dikelola:</span
              >
              <strong class="text-stone-900 font-mono"
                >{diyMetrics?.vendorCount || 6} Vendor</strong
              >
            </div>

            <div
              class="flex justify-between items-center text-xs py-2 border-b border-stone-100"
            >
              <span class="text-stone-600">Total Tugas / Task Persiapan:</span>
              <strong class="text-stone-900 font-mono"
                >{diyMetrics?.taskCount || 12} Task</strong
              >
            </div>

            <div
              class="flex justify-between items-center text-xs py-2 border-b border-stone-100"
            >
              <span class="text-stone-600"
                >Tingkat Risiko Koordinasi Hari H:</span
              >
              <span
                class="px-2 py-0.5 text-[11px] rounded-md font-semibold {diyMetrics?.riskLevel ===
                'high'
                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                  : 'bg-amber-50 text-amber-700 border border-amber-200'}"
              >
                {diyMetrics?.riskLevel === "high"
                  ? "Tinggi (Butuh Tim Tambahan)"
                  : "Sedang"}
              </span>
            </div>

            <div
              class="p-3.5 rounded-lg bg-stone-50 border border-stone-200 text-xs text-stone-600 leading-relaxed"
            >
              <p>
                <strong>Kesimpulan Analisis:</strong> Jika Anda memiliki waktu luang
                yang cukup dan menyukai kontrol langsung terhadap setiap detail vendor,
                opsi DIY memberikan kebebasan kustomisasi penuh. Namun bila kedua
                mempelai sibuk bekerja, paket All-in WO menghemat puluhan jam koordinasi
                berharga menjelang hari H.
              </p>
            </div>
          </div>
        </div>
      </div>
    {/if}
  {/if}

  <!-- TAB 3: MASTER DATA LAYANAN -->
  {#if activeTab === "master_services"}
    <div
      class="bg-white rounded-xl border border-stone-200 shadow-2xs p-6 space-y-5"
    >
      <div
        class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-stone-100 pb-4"
      >
        <div>
          <h2 class="text-base font-bold text-stone-900">
            Katalog Master Data Layanan Pernikahan
          </h2>
          <p class="text-xs text-stone-500 mt-0.5">
            Daftar standar fasilitas/layanan yang digunakan sebagai acuan
            checklist saat membandingkan paket berbagai vendor WO.
          </p>
        </div>

        <div class="flex items-center gap-2">
          <button
            onclick={() => openCreateCategoryModal()}
            class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white text-stone-700 border border-stone-300 rounded-lg text-xs font-semibold hover:bg-stone-50 cursor-pointer shadow-2xs transition-colors"
          >
            <Plus class="w-3.5 h-3.5" />
            <span>+ Kategori Baru</span>
          </button>
          <button
            onclick={() => openCreateServiceModal()}
            class="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-stone-900 text-white rounded-lg text-xs font-semibold hover:bg-stone-800 cursor-pointer shadow-2xs transition-colors"
          >
            <Plus class="w-3.5 h-3.5" />
            <span>Tambah Layanan</span>
          </button>
        </div>
      </div>

      <!-- Categories & List -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        {#each filteredCategoryGroups as group}
          <div
            class="border border-stone-200 rounded-xl p-4 bg-stone-50/50 space-y-3"
          >
            <div
              class="flex items-center justify-between pb-2 border-b border-stone-200"
            >
              <span
                class="text-xs font-bold text-stone-800 uppercase tracking-wider"
              >
                {group.category}
              </span>
              <div class="flex items-center gap-1.5">
                <span
                  class="text-[11px] text-stone-500 bg-white px-2 py-0.5 rounded border border-stone-200 font-mono"
                >
                  {group.services.length} item
                </span>
                <button
                  onclick={() => openCreateServiceModal(group.category)}
                  title={`Tambah layanan di ${group.category}`}
                  class="p-1 text-stone-400 hover:text-stone-800 hover:bg-stone-200/60 rounded transition-colors cursor-pointer"
                >
                  <Plus class="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div class="space-y-1.5">
              {#each group.services as svc}
                <div
                  class="bg-white p-2.5 rounded-lg border border-stone-200/80 flex items-center justify-between gap-2 shadow-2xs hover:border-stone-300 transition-colors"
                >
                  <div>
                    <div class="text-xs font-medium text-stone-900">
                      {svc.name}
                    </div>
                    {#if svc.description}
                      <div class="text-[10px] text-stone-400 mt-0.5">
                        {svc.description}
                      </div>
                    {/if}
                  </div>

                  <div class="flex items-center gap-1 shrink-0">
                    <button
                      onclick={() => openEditServiceModal(svc)}
                      title="Edit Layanan"
                      class="p-1 text-stone-400 hover:text-stone-800 hover:bg-stone-100 rounded transition-colors cursor-pointer"
                    >
                      <Edit3 class="w-3.5 h-3.5" />
                    </button>
                    <button
                      onclick={() => handleDeleteService(svc.id)}
                      title="Hapus Layanan"
                      class="p-1 text-stone-400 hover:text-rose-600 hover:bg-stone-100 rounded transition-colors cursor-pointer"
                    >
                      <Trash2 class="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              {/each}
            </div>
          </div>
        {/each}
      </div>
    </div>
  {/if}
</div>

<!-- ========================================================================= -->
<!-- MODAL: Tambah / Edit Paket WO (With Master Services Picker)               -->
<!-- ========================================================================= -->
{#if showPackageModal}
  <div
    class="fixed inset-0 bg-stone-900/40 flex items-center justify-center p-4 z-50 overflow-y-auto"
  >
    <div
      class="bg-white rounded-xl max-w-2xl w-full p-6 space-y-4 shadow-xl border border-stone-200 my-8"
    >
      <div
        class="flex justify-between items-center border-b border-stone-100 pb-3"
      >
        <h3 class="font-bold text-sm text-stone-900">
          {editingPackageId
            ? "Edit Paket Vendor WO"
            : "Tambah Paket Vendor WO Baru"}
        </h3>
        <button
          onclick={() => (showPackageModal = false)}
          class="text-stone-400 hover:text-stone-700 cursor-pointer"
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      {#if packageErrorMsg}
        <div
          class="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2"
        >
          <AlertCircle class="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
          <span>{packageErrorMsg}</span>
        </div>
      {/if}

      <form onsubmit={handleSavePackage} class="space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              for="pkgVendor"
              class="block text-xs font-medium text-stone-700 mb-1"
            >
              Vendor Wedding Organizer <span class="text-rose-500">*</span>
            </label>
            <select
              id="pkgVendor"
              bind:value={pkgVendorId}
              required
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 bg-white"
            >
              <option value="" disabled>-- Pilih Vendor WO --</option>
              {#each woVendors as v}
                <option value={v.id}>{v.name}</option>
              {/each}
            </select>
          </div>

          <div>
            <label
              for="pkgN"
              class="block text-xs font-medium text-stone-700 mb-1"
            >
              Nama Paket <span class="text-rose-500">*</span>
            </label>
            <input
              id="pkgN"
              type="text"
              bind:value={pkgName}
              placeholder="cth. Paket Gold / Paket All-in Luxury"
              required
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              for="pkgP"
              class="block text-xs font-medium text-stone-700 mb-1"
            >
              Harga Total Paket (Rp) <span class="text-rose-500">*</span>
            </label>
            <CurrencyInput id="pkgP" bind:value={pkgPrice} required />
          </div>

          <div>
            <label
              for="pkgCap"
              class="block text-xs font-medium text-stone-700 mb-1"
            >
              Kapasitas Tamu (Pax)
            </label>
            <input
              id="pkgCap"
              type="number"
              bind:value={pkgCapacity}
              min="0"
              placeholder="500"
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 font-mono"
            />
          </div>
        </div>

        <!-- Master Services Checklist Picker -->
        <div>
          <div class="flex items-center justify-between mb-1.5">
            <span class="block text-xs font-bold text-stone-800">
              Pilih Layanan dari Master Data:
            </span>
            <span class="text-[11px] text-stone-500">
              Centang layanan yang termasuk atau tidak termasuk
            </span>
          </div>

          <div
            class="border border-stone-200 rounded-lg p-3 max-h-60 overflow-y-auto space-y-3 bg-stone-50/50"
          >
            {#each allCategoryGroups as group}
              <div>
                <div
                  class="text-[10px] font-bold text-stone-500 uppercase tracking-wider mb-1"
                >
                  {group.category}
                </div>
                <div class="space-y-1">
                  {#each group.services as svc}
                    <div
                      class="flex items-center justify-between text-xs py-1 px-2 rounded bg-white border border-stone-200/60"
                    >
                      <span
                        class="text-stone-800 font-medium truncate max-w-[280px]"
                      >
                        {svc.name}
                      </span>
                      <div class="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onclick={() =>
                            (pkgServiceMap[svc.name] =
                              pkgServiceMap[svc.name] === "included"
                                ? "none"
                                : "included")}
                          class="px-2 py-0.5 rounded text-[10px] font-semibold border transition-colors cursor-pointer {pkgServiceMap[
                            svc.name
                          ] === 'included'
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-stone-100 text-stone-600 border-stone-200 hover:bg-stone-200'}"
                        >
                          Termasuk
                        </button>
                        <button
                          type="button"
                          onclick={() =>
                            (pkgServiceMap[svc.name] =
                              pkgServiceMap[svc.name] === "excluded"
                                ? "none"
                                : "excluded")}
                          class="px-2 py-0.5 rounded text-[10px] font-semibold border transition-colors cursor-pointer {pkgServiceMap[
                            svc.name
                          ] === 'excluded'
                            ? 'bg-rose-600 text-white border-rose-600'
                            : 'bg-stone-100 text-stone-600 border-stone-200 hover:bg-stone-200'}"
                        >
                          Eksklusi
                        </button>
                      </div>
                    </div>
                  {/each}
                </div>
              </div>
            {/each}
          </div>
        </div>

        <div class="pt-2">
          <label
            class="flex items-center gap-2 cursor-pointer text-xs text-stone-700"
          >
            <input
              type="checkbox"
              bind:checked={pkgIsSelected}
              class="rounded border-stone-300 text-stone-900 focus:ring-0"
            />
            <span
              >Jadikan paket ini sebagai <strong>Opsi Terpilih</strong> untuk dibandingkan
              dengan DIY</span
            >
          </label>
        </div>

        <div class="flex justify-end space-x-2 pt-3 border-t border-stone-100">
          <button
            type="button"
            onclick={() => (showPackageModal = false)}
            class="px-3.5 py-1.5 text-xs text-stone-600 rounded-lg border border-stone-200 hover:bg-stone-50 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSavingPackage}
            class="px-4 py-1.5 text-xs font-semibold text-white bg-stone-900 hover:bg-stone-800 disabled:opacity-50 rounded-lg cursor-pointer transition-colors"
          >
            {isSavingPackage ? "Menyimpan..." : "Simpan Paket"}
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}

<!-- ========================================================================= -->
<!-- MODAL: Tambah / Edit Master Data Layanan                                  -->
<!-- ========================================================================= -->
{#if showServiceModal}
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
          {editingServiceId
            ? "Edit Layanan Master"
            : isCustomCategory
              ? "Tambah Kategori & Layanan Baru"
              : "Tambah Layanan Master Baru"}
        </h3>
        <button
          onclick={() => (showServiceModal = false)}
          class="text-stone-400 hover:text-stone-700 cursor-pointer"
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      {#if serviceErrorMsg}
        <div
          class="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2"
        >
          <AlertCircle class="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
          <span>{serviceErrorMsg}</span>
        </div>
      {/if}

      <form onsubmit={handleSaveService} class="space-y-3">
        <div>
          <label
            for="svN"
            class="block text-xs font-medium text-stone-700 mb-1"
          >
            Nama Layanan <span class="text-rose-500">*</span>
          </label>
          <input
            id="svN"
            type="text"
            bind:value={svcName}
            placeholder="cth. Upacara Adat Midodareni & Siraman"
            required
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          />
        </div>

        <div>
          <div class="flex items-center justify-between mb-1">
            <span class="block text-xs font-medium text-stone-700">
              Kategori Layanan <span class="text-rose-500">*</span>
            </span>
            <button
              type="button"
              onclick={() => {
                isCustomCategory = !isCustomCategory;
                if (!isCustomCategory && !svcCategory) {
                  svcCategory = categories.find((c) => c !== "all") || "Umum";
                }
              }}
              class="text-[11px] font-semibold text-amber-700 hover:text-amber-800 hover:underline cursor-pointer"
            >
              {isCustomCategory
                ? "← Pilih Kategori yang Ada"
                : "+ Buat Kategori Baru"}
            </button>
          </div>

          {#if isCustomCategory}
            <div class="space-y-1">
              <input
                id="svCustomCat"
                type="text"
                bind:value={customCategoryName}
                placeholder="Ketik nama kategori baru (cth. Upacara Adat / Logistik / Spiritual)"
                required
                class="w-full px-3 py-2 text-xs rounded-lg border border-amber-300 bg-amber-50/40 focus:border-amber-500 focus:bg-white focus:outline-none"
              />
              <p class="text-[10px] text-stone-500 leading-tight">
                Kategori ini akan langsung terbentuk dan menjadi bagian dari
                filter matriks begitu layanan disimpan.
              </p>
            </div>
          {:else}
            <select
              id="svCatSelect"
              bind:value={svcCategory}
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 bg-white cursor-pointer"
            >
              {#each categories.filter((c) => c !== "all") as cat}
                <option value={cat}>{cat}</option>
              {/each}
            </select>
          {/if}
        </div>

        <div>
          <label
            for="svDesc"
            class="block text-xs font-medium text-stone-700 mb-1"
          >
            Deskripsi (Opsional)
          </label>
          <input
            id="svDesc"
            type="text"
            bind:value={svcDescription}
            placeholder="cth. Include supir, bensin, & hiasan bunga"
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          />
        </div>

        <div class="flex justify-end space-x-2 pt-2 border-t border-stone-100">
          <button
            type="button"
            onclick={() => (showServiceModal = false)}
            class="px-3.5 py-1.5 text-xs text-stone-600 rounded-lg border border-stone-200 hover:bg-stone-50 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSavingService}
            class="px-4 py-1.5 text-xs font-semibold text-white bg-stone-900 hover:bg-stone-800 disabled:opacity-50 rounded-lg cursor-pointer transition-colors"
          >
            {isSavingService ? "Menyimpan..." : "Simpan Layanan"}
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}

<!-- ========================================================================= -->
<!-- MODAL: Tambah Vendor WO Baru                                              -->
<!-- ========================================================================= -->
{#if showVendorModal}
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
          Daftarkan Vendor WO Baru
        </h3>
        <button
          onclick={() => (showVendorModal = false)}
          class="text-stone-400 hover:text-stone-700 cursor-pointer"
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      {#if vendorErrorMsg}
        <div
          class="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2"
        >
          <AlertCircle class="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
          <span>{vendorErrorMsg}</span>
        </div>
      {/if}

      <form onsubmit={handleSaveVendor} class="space-y-3">
        <div>
          <label for="vn" class="block text-xs font-medium text-stone-700 mb-1">
            Nama Wedding Organizer <span class="text-rose-500">*</span>
          </label>
          <input
            id="vn"
            type="text"
            bind:value={vName}
            placeholder="cth. Kalyana Wedding Planner"
            required
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          />
        </div>

        <div>
          <label
            for="vloc"
            class="block text-xs font-medium text-stone-700 mb-1"
          >
            Lokasi / Area Layanan
          </label>
          <input
            id="vloc"
            type="text"
            bind:value={vLocation}
            placeholder="cth. Jakarta Selatan & Tangerang"
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          />
        </div>

        <div class="grid grid-cols-2 gap-2">
          <div>
            <label
              for="vcn"
              class="block text-xs font-medium text-stone-700 mb-1"
            >
              Nama Kontak
            </label>
            <input
              id="vcn"
              type="text"
              bind:value={vContactName}
              placeholder="Kak Siska"
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            />
          </div>

          <div>
            <label
              for="vcp"
              class="block text-xs font-medium text-stone-700 mb-1"
            >
              No. Telepon / WA
            </label>
            <input
              id="vcp"
              type="tel"
              bind:value={vContactPhone}
              placeholder="0812..."
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            />
          </div>
        </div>

        <div>
          <label
            for="vnt"
            class="block text-xs font-medium text-stone-700 mb-1"
          >
            Catatan / Keunggulan
          </label>
          <input
            id="vnt"
            type="text"
            bind:value={vNotes}
            placeholder="cth. Spesialis adat Sunda & modern"
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          />
        </div>

        <div class="flex justify-end space-x-2 pt-2 border-t border-stone-100">
          <button
            type="button"
            onclick={() => (showVendorModal = false)}
            class="px-3.5 py-1.5 text-xs text-stone-600 rounded-lg border border-stone-200 hover:bg-stone-50 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSavingVendor}
            class="px-4 py-1.5 text-xs font-semibold text-white bg-stone-900 hover:bg-stone-800 disabled:opacity-50 rounded-lg cursor-pointer transition-colors"
          >
            {isSavingVendor ? "Menyimpan..." : "Daftarkan Vendor"}
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}
