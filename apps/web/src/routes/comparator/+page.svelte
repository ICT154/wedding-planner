<script lang="ts">
  import { formatRupiah } from "@wedding/shared-utils";
  import { invalidateAll } from "$app/navigation";
  import PageHeader from "$lib/components/ui/PageHeader.svelte";
  import ToastBanner from "$lib/components/ui/ToastBanner.svelte";
  import ConfirmDialog from "$lib/components/ui/ConfirmDialog.svelte";
  import StateView from "$lib/components/ui/StateView.svelte";
  import HelpHint from "$lib/components/ui/HelpHint.svelte";
  import ComparatorModals from "$lib/components/comparator/ComparatorModals.svelte";
  import Scale from "lucide-svelte/icons/scale";
  import Layers from "lucide-svelte/icons/layers";
  import Check from "lucide-svelte/icons/check";
  import X from "lucide-svelte/icons/x";
  import Plus from "lucide-svelte/icons/plus";
  import Building2 from "lucide-svelte/icons/building-2";
  import CheckCircle2 from "lucide-svelte/icons/check-circle-2";
  import AlertCircle from "lucide-svelte/icons/alert-circle";
  import Clock from "lucide-svelte/icons/clock";
  import Users from "lucide-svelte/icons/users";
  import Edit3 from "lucide-svelte/icons/edit-3";
  import Trash2 from "lucide-svelte/icons/trash-2";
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

  let activeTab = $state<"matrix" | "diy_vs_wo" | "master_services">("matrix");
  let feedbackMsg = $state("");
  let feedbackTone: "success" | "error" = $state("success");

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

  let serviceSearch = $state("");
  let selectedCategoryFilter = $state("all");

  const categories = $derived<string[]>([
    "all",
    ...Array.from(new Set<string>(masterServices.map((s: any) => (s.category || "Umum") as string))),
  ]);

  const filteredServices = $derived(
    masterServices.filter((s: any) => {
      const matchSearch =
        serviceSearch === "" || s.name.toLowerCase().includes(serviceSearch.toLowerCase());
      const matchCategory =
        selectedCategoryFilter === "all" || s.category === selectedCategoryFilter;
      return matchSearch && matchCategory;
    }),
  );

  interface MasterServiceItem {
    id: string;
    name: string;
    category: string;
    description?: string | null;
  }

  interface ServiceCategoryGroup {
    category: string;
    services: MasterServiceItem[];
  }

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

  // Modal 1: Package
  let showPackageModal = $state(false);
  let editingPackageId = $state<string | null>(null);
  let pkgVendorId = $state("");
  let pkgName = $state("");
  let pkgPrice = $state(150000000);
  let pkgCapacity = $state(500);
  let pkgIsSelected = $state(false);
  let pkgServiceMap = $state<Record<string, "included" | "excluded" | "none">>({});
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
    for (const s of masterServices) initialMap[s.name] = "none";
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
      if (incList.includes(s.name)) initialMap[s.name] = "included";
      else if (excList.includes(s.name)) initialMap[s.name] = "excluded";
      else initialMap[s.name] = "none";
    }
    pkgServiceMap = initialMap;
    packageErrorMsg = "";
    showPackageModal = true;
  }

  async function handleSavePackage(e: SubmitEvent) {
    e.preventDefault();
    if (!pkgVendorId) {
      packageErrorMsg = "Pilih nama Wedding Organizer terlebih dahulu.";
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
      const res = await fetch(`/api/weddings/${data.weddingId}/wo-comparison/packages`, {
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
      });
      const json = await res.json().catch(() => null);
      if (res.ok && !json?.error) {
        showPackageModal = false;
        feedbackTone = "success";
        feedbackMsg = "Paket WO berhasil disimpan.";
        await invalidateAll();
      } else {
        packageErrorMsg = json?.error?.message || "Gagal menyimpan paket WO.";
      }
    } catch (err: any) {
      packageErrorMsg = err?.message || "Terjadi kesalahan koneksi.";
    } finally {
      isSavingPackage = false;
    }
  }

  function handleDeletePackage(packageId: string, name: string) {
    askConfirm(
      `Hapus paket "${name}"?`,
      "Paket ini akan dihapus dari tabel perbandingan.",
      async () => {
        const res = await fetch(
          `/api/weddings/${data.weddingId}/wo-comparison/packages/${packageId}`,
          { method: "DELETE" },
        );
        if (res.ok) {
          feedbackTone = "success";
          feedbackMsg = `Paket "${name}" berhasil dihapus.`;
          await invalidateAll();
        }
      },
    );
  }

  async function handleSelectPackageForDiy(packageId: string) {
    const res = await fetch(`/api/weddings/${data.weddingId}/wo-comparison`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "select_package", packageId }),
    });
    if (res.ok) {
      feedbackTone = "success";
      feedbackMsg = "Paket utama berhasil dipilih untuk perbandingan.";
      await invalidateAll();
    }
  }

  // Modal 2: Service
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
    const categoryToSave = (isCustomCategory ? customCategoryName : svcCategory).trim();
    if (!categoryToSave) {
      serviceErrorMsg = "Kelompok layanan wajib diisi.";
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
        feedbackTone = "success";
        feedbackMsg = "Daftar layanan berhasil diperbarui.";
        await invalidateAll();
      } else {
        serviceErrorMsg = json?.error?.message || "Gagal menyimpan layanan.";
      }
    } catch (err: any) {
      serviceErrorMsg = err?.message || "Terjadi kesalahan koneksi.";
    } finally {
      isSavingService = false;
    }
  }

  function handleDeleteService(serviceId: string, name: string) {
    askConfirm(
      `Hapus layanan "${name}"?`,
      "Layanan ini akan dihapus dari daftar perbandingan paket.",
      async () => {
        const res = await fetch(`/api/weddings/${data.weddingId}/services/${serviceId}`, {
          method: "DELETE",
        });
        if (res.ok) {
          feedbackTone = "success";
          feedbackMsg = `Layanan "${name}" dihapus.`;
          await invalidateAll();
        }
      },
    );
  }

  // Modal 3: Vendor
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
      const res = await fetch(`/api/weddings/${data.weddingId}/wo-comparison/vendors`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: vName.trim(),
          location: vLocation.trim() || undefined,
          contactName: vContactName.trim() || undefined,
          contactPhone: vContactPhone.trim() || undefined,
          notes: vNotes.trim() || undefined,
        }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && !json?.error) {
        showVendorModal = false;
        vName = "";
        vLocation = "";
        vContactName = "";
        vContactPhone = "";
        vNotes = "";
        feedbackTone = "success";
        feedbackMsg = "Vendor WO berhasil ditambahkan.";
        await invalidateAll();
      } else {
        vendorErrorMsg = json?.error?.message || "Gagal menambahkan vendor WO.";
      }
    } catch (err: any) {
      vendorErrorMsg = err?.message || "Terjadi kesalahan koneksi.";
    } finally {
      isSavingVendor = false;
    }
  }
</script>

<svelte:head>
  <title>Bandingkan WO vs Urus Sendiri - Perencana Pernikahan</title>
</svelte:head>

<div class="space-y-6">
  <PageHeader
    title="Bandingkan Paket WO vs Urus Sendiri"
    description="Lihat perbedaan fasilitas antar paket Wedding Organizer (WO) dan hitung apakah lebih hemat memakai paket WO atau mengurus vendor satu per satu."
  >
    {#snippet actions()}
      <button
        type="button"
        onclick={() => (showVendorModal = true)}
        class="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-white border border-stone-300 hover:bg-stone-50 text-sm font-semibold text-stone-800 rounded-xl"
      >
        <Building2 class="w-4 h-4 text-stone-700" aria-hidden="true" />
        <span>Tambah WO</span>
      </button>

      <button
        type="button"
        onclick={() => openCreatePackageModal()}
        class="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-stone-900 hover:bg-stone-800 text-sm font-semibold text-white rounded-xl"
      >
        <Plus class="w-4 h-4" aria-hidden="true" />
        <span>Tambah Paket WO</span>
      </button>
    {/snippet}
  </PageHeader>

  <ToastBanner message={feedbackMsg} tone={feedbackTone} ondismiss={() => (feedbackMsg = "")} />

  <HelpHint
    label="Bagaimana cara memakai fitur perbandingan ini?"
    text="1) Daftarkan Wedding Organizer (WO) dan paketnya. 2) Tandai fasilitas apa saja yang masuk ke paket tersebut. 3) Pilih 1 paket favorit untuk langsung melihat perbandingan biayanya terhadap rencana urus sendiri."
  />

  <!-- Tabs -->
  <div role="tablist" aria-label="Menu perbandingan WO" class="flex flex-wrap gap-2">
    <button
      type="button"
      role="tab"
      aria-selected={activeTab === "matrix"}
      onclick={() => (activeTab = "matrix")}
      class="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl border transition-colors {activeTab === 'matrix'
        ? 'bg-stone-900 text-white border-stone-900'
        : 'bg-white text-stone-800 border-stone-300 hover:bg-stone-50'}"
    >
      <SlidersHorizontal class="w-4 h-4" aria-hidden="true" />
      <span>Bandingkan Paket ({allPackagesWithVendor.length})</span>
    </button>

    <button
      type="button"
      role="tab"
      aria-selected={activeTab === "diy_vs_wo"}
      onclick={() => (activeTab = "diy_vs_wo")}
      class="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl border transition-colors {activeTab === 'diy_vs_wo'
        ? 'bg-stone-900 text-white border-stone-900'
        : 'bg-white text-stone-800 border-stone-300 hover:bg-stone-50'}"
    >
      <Scale class="w-4 h-4" aria-hidden="true" />
      <span>Paket Terpilih vs Urus Sendiri</span>
    </button>

    <button
      type="button"
      role="tab"
      aria-selected={activeTab === "master_services"}
      onclick={() => (activeTab = "master_services")}
      class="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl border transition-colors {activeTab === 'master_services'
        ? 'bg-stone-900 text-white border-stone-900'
        : 'bg-white text-stone-800 border-stone-300 hover:bg-stone-50'}"
    >
      <Layers class="w-4 h-4" aria-hidden="true" />
      <span>Daftar Layanan ({masterServices.length})</span>
    </button>
  </div>

  <!-- TAB 1: BANDINGKAN PAKET WO -->
  {#if activeTab === "matrix"}
    {#if allPackagesWithVendor.length === 0}
      <StateView
        variant="empty"
        title="Belum ada paket WO yang dibandingkan"
        description="Tambahkan paket dari vendor WO (misalnya Paket Silver atau Gold) untuk melihat kelengkapan fasilitas dan harganya."
        actionLabel="Tambah Paket WO Pertama"
        onaction={() => openCreatePackageModal()}
      />
    {:else}
      <!-- Filter Layanan -->
      <div class="bg-[#fefefe] p-4 rounded-2xl border border-stone-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div class="relative">
          <Search class="w-4 h-4 text-stone-500 absolute left-3.5 top-3.5 pointer-events-none" aria-hidden="true" />
          <input
            type="text"
            bind:value={serviceSearch}
            aria-label="Cari layanan pernikahan"
            placeholder="Cari fasilitas (misal: katering, dekorasi, rias)..."
            class="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
          />
        </div>

        <select
          bind:value={selectedCategoryFilter}
          aria-label="Filter kelompok layanan"
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        >
          {#each categories as cat}
            <option value={cat}>{cat === "all" ? "Semua Kelompok Layanan" : cat}</option>
          {/each}
        </select>
      </div>

      <!-- Ringkasan Paket (Responsive Cards di Mobile & Tablet) -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {#each allPackagesWithVendor as pkg}
          <article
            class="bg-[#fefefe] rounded-2xl p-5 border-2 space-y-3 {pkg.isSelected
              ? 'border-[#8f7440] bg-amber-50/30'
              : 'border-stone-200'}"
          >
            <div class="flex items-start justify-between gap-2">
              <div>
                <div class="text-xs font-semibold text-stone-600">{pkg.vendorName}</div>
                <h2 class="text-base font-bold text-stone-900 mt-0.5">{pkg.name}</h2>
              </div>
              {#if pkg.isSelected}
                <span class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-100 text-stone-900 border border-amber-300">
                  Dipilih
                </span>
              {/if}
            </div>

            <div class="text-xl font-bold text-[#735d33] tabular-nums">
              {formatRupiah(pkg.price)}
            </div>

            <div class="flex items-center gap-3 text-xs text-stone-700">
              <span class="inline-flex items-center gap-1">
                <Users class="w-3.5 h-3.5 text-stone-500" aria-hidden="true" />
                {pkg.capacity || 500} tamu
              </span>
              <span class="inline-flex items-center gap-1">
                <CheckCircle2 class="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                {(pkg.inclusions || []).length} layanan termasuk
              </span>
            </div>

            <div class="flex items-center gap-2 pt-2 border-t border-stone-200">
              {#if !pkg.isSelected}
                <button
                  type="button"
                  onclick={() => handleSelectPackageForDiy(pkg.id)}
                  class="flex-1 min-h-[44px] px-3 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-xl"
                >
                  Pilih untuk Bandingkan
                </button>
              {:else}
                <button
                  type="button"
                  onclick={() => (activeTab = "diy_vs_wo")}
                  class="flex-1 min-h-[44px] px-3 py-2 bg-amber-100 text-stone-900 border border-amber-300 text-xs font-semibold rounded-xl"
                >
                  Lihat Hasil Perbandingan
                </button>
              {/if}
              <button
                type="button"
                onclick={() => openEditPackageModal(pkg)}
                aria-label="Ubah paket {pkg.name}"
                class="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-stone-300 bg-white text-stone-700"
              >
                <Edit3 class="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onclick={() => handleDeletePackage(pkg.id, pkg.name)}
                aria-label="Hapus paket {pkg.name}"
                class="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-stone-300 bg-white text-rose-700"
              >
                <Trash2 class="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </article>
        {/each}
      </div>

      <!-- Mobile Service Comparison List (< md) -->
      <div class="md:hidden space-y-4">
        {#each filteredCategoryGroups as group}
          <div class="space-y-2.5">
            <h3 class="text-sm font-bold text-stone-900 px-1">{group.category}</h3>
            {#each group.services as svc}
              <div class="bg-[#fefefe] rounded-2xl border border-stone-200 p-4 space-y-2.5">
                <div>
                  <div class="font-semibold text-sm text-stone-900">{svc.name}</div>
                  {#if svc.description}
                    <div class="text-xs text-stone-600">{svc.description}</div>
                  {/if}
                </div>
                <div class="space-y-1.5 pt-2 border-t border-stone-100">
                  {#each allPackagesWithVendor as pkg}
                    {@const isIncluded = (pkg.inclusions || []).includes(svc.name)}
                    {@const isExcluded = (pkg.exclusions || []).includes(svc.name)}
                    <div class="flex items-center justify-between gap-2 text-xs">
                      <span class="font-medium text-stone-700 truncate">{pkg.vendorName} - {pkg.name}</span>
                      {#if isIncluded}
                        <span class="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-900 border border-emerald-200 font-semibold shrink-0">
                          Termasuk
                        </span>
                      {:else if isExcluded}
                        <span class="px-2 py-0.5 rounded-md bg-rose-50 text-rose-900 border border-rose-200 font-semibold shrink-0">
                          Tidak
                        </span>
                      {:else}
                        <span class="text-stone-600 shrink-0">Belum diisi</span>
                      {/if}
                    </div>
                  {/each}
                </div>
              </div>
            {/each}
          </div>
        {/each}
      </div>

      <!-- Desktop Matrix Table (md+) -->
      <div class="hidden md:block bg-[#fefefe] rounded-2xl border border-stone-200 overflow-x-auto">
        <table class="w-full border-collapse text-left text-sm">
          <thead>
            <tr class="bg-stone-50 border-b border-stone-200">
              <th class="p-4 min-w-[240px] font-bold text-stone-900 sticky left-0 bg-stone-50 z-10 border-r border-stone-200">
                Fasilitas Acara
              </th>
              {#each allPackagesWithVendor as pkg}
                <th class="p-4 min-w-[200px] border-r border-stone-200 last:border-r-0 {pkg.isSelected ? 'bg-amber-50/40' : ''}">
                  <div class="text-xs font-medium text-stone-600">{pkg.vendorName}</div>
                  <div class="font-bold text-stone-900">{pkg.name}</div>
                  <div class="text-sm font-bold text-[#735d33] tabular-nums">{formatRupiah(pkg.price)}</div>
                </th>
              {/each}
            </tr>
          </thead>
          <tbody class="divide-y divide-stone-100 text-xs">
            {#each filteredCategoryGroups as group}
              <tr class="bg-stone-100">
                <td colspan={allPackagesWithVendor.length + 1} class="px-4 py-2 font-bold text-stone-800">
                  {group.category}
                </td>
              </tr>
              {#each group.services as svc}
                <tr class="hover:bg-stone-50">
                  <td class="px-4 py-3 font-medium text-stone-900 sticky left-0 bg-white border-r border-stone-200">
                    {svc.name}
                  </td>
                  {#each allPackagesWithVendor as pkg}
                    {@const isIncluded = (pkg.inclusions || []).includes(svc.name)}
                    {@const isExcluded = (pkg.exclusions || []).includes(svc.name)}
                    <td class="px-4 py-3 text-center border-r border-stone-200 last:border-r-0 {pkg.isSelected ? 'bg-amber-50/20' : ''}">
                      {#if isIncluded}
                        <span class="inline-flex items-center gap-1 text-xs font-semibold text-emerald-900 bg-emerald-50 px-2.5 py-0.5 rounded-lg border border-emerald-200">
                          <Check class="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                          <span>Termasuk</span>
                        </span>
                      {:else if isExcluded}
                        <span class="inline-flex items-center gap-1 text-xs font-semibold text-rose-900 bg-rose-50 px-2 py-0.5 rounded-lg border border-rose-200">
                          <X class="w-3.5 h-3.5 text-rose-700" aria-hidden="true" />
                          <span>Tidak</span>
                        </span>
                      {:else}
                        <span class="text-stone-600">-</span>
                      {/if}
                    </td>
                  {/each}
                </tr>
              {/each}
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  {:else if activeTab === "diy_vs_wo"}
    {#if !selectedPackage}
      <StateView
        variant="empty"
        title="Belum ada paket WO yang dipilih"
        description="Buka tab Bandingkan Paket, lalu pilih salah satu paket WO untuk melihat perbandingan biaya dan waktu dengan urus sendiri."
        actionLabel="Pilih Paket WO"
        onaction={() => (activeTab = "matrix")}
      />
    {:else}
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div class="bg-[#fefefe] p-5 rounded-2xl border border-stone-200 space-y-1">
          <div class="text-sm font-medium text-stone-600">Selisih Biaya</div>
          <div class="text-2xl font-bold tabular-nums {(diffMetrics?.costDifference || 0) > 0 ? 'text-[#735d33]' : 'text-emerald-800'}">
            {formatRupiah(Math.abs(diffMetrics?.costDifference || 0))}
          </div>
          <p class="text-xs text-stone-700">
            {#if diffMetrics?.costDifference && diffMetrics.costDifference > 0}
              Mengurus vendor sendiri lebih hemat {formatRupiah(diffMetrics.costDifference)} dibanding paket ini.
            {:else}
              Paket WO lebih hemat {formatRupiah(Math.abs(diffMetrics?.costDifference || 0))} dibanding total anggaran Anda.
            {/if}
          </p>
        </div>

        <div class="bg-[#fefefe] p-5 rounded-2xl border border-stone-200 space-y-1">
          <div class="text-sm font-medium text-stone-600">Waktu yang Bisa Dihemat</div>
          <div class="text-2xl font-bold text-stone-900 tabular-nums">
            {diffMetrics?.effortDifference || 8} Jam / Minggu
          </div>
          <p class="text-xs text-stone-700">
            Perkiraan waktu koordinasi yang ditangani tim WO agar Anda tidak kewalahan.
          </p>
        </div>

        <div class="bg-[#fefefe] p-5 rounded-2xl border border-stone-200 space-y-1">
          <div class="text-sm font-medium text-stone-600">Jumlah Kontak yang Diurus</div>
          <div class="text-2xl font-bold text-stone-900">
            1 WO vs {diyMetrics?.vendorCount || 6} Vendor
          </div>
          <p class="text-xs text-stone-700">
            Dengan WO, Anda cukup berkoordinasi lewat 1 pintu utama.
          </p>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div class="bg-[#fefefe] rounded-2xl p-5 border-2 border-[#8f7440] space-y-4">
          <div class="flex justify-between items-start gap-2">
            <div>
              <div class="text-xs font-bold text-[#735d33]">Paket WO Terpilih</div>
              <h3 class="text-lg font-bold text-stone-900">{selectedPackage.name}</h3>
              <div class="text-xs text-stone-600">{selectedPackage.vendorName}</div>
            </div>
            <div class="text-right">
              <div class="text-xs text-stone-600">Harga Paket</div>
              <div class="text-xl font-bold text-[#735d33] tabular-nums">
                {formatRupiah(selectedPackage.price)}
              </div>
            </div>
          </div>

          <div class="p-3 bg-stone-50 rounded-xl text-xs text-stone-700 flex items-start gap-2 border border-stone-200">
            <Clock class="w-4 h-4 text-stone-600 shrink-0 mt-0.5" aria-hidden="true" />
            <span>Perkiraan butuh 2 sampai 3 jam per minggu untuk rapat teknis, fitting, dan cicip menu.</span>
          </div>

          <div class="space-y-2">
            <div class="text-sm font-bold text-stone-900">
              Sudah Termasuk ({(selectedPackage.inclusions || []).length} layanan):
            </div>
            <ul class="space-y-1.5 text-sm">
              {#each selectedPackage.inclusions || [] as inc}
                <li class="flex items-start gap-2 text-stone-800">
                  <Check class="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{inc}</span>
                </li>
              {/each}
            </ul>
          </div>

          {#if (selectedPackage.exclusions || []).length > 0}
            <div class="pt-3 border-t border-stone-200 space-y-2">
              <div class="text-sm font-bold text-rose-900 flex items-center gap-1.5">
                <AlertCircle class="w-4 h-4" aria-hidden="true" />
                <span>Belum Termasuk (Perlu Siapkan Sendiri):</span>
              </div>
              <ul class="space-y-1.5 text-sm">
                {#each selectedPackage.exclusions || [] as exc}
                  <li class="flex items-start gap-2 text-stone-700">
                    <X class="w-4 h-4 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{exc}</span>
                  </li>
                {/each}
              </ul>
            </div>
          {/if}
        </div>

        <div class="bg-[#fefefe] rounded-2xl p-5 border border-stone-200 space-y-4">
          <div class="flex justify-between items-start gap-2">
            <div>
              <div class="text-xs font-bold text-stone-600">Opsi Urus Sendiri</div>
              <h3 class="text-lg font-bold text-stone-900">Gabungan Anggaran & Vendor Mandiri</h3>
              <div class="text-xs text-stone-600">Dihitung langsung dari catatan Anggaran & Vendor Anda</div>
            </div>
            <div class="text-right">
              <div class="text-xs text-stone-600">Total Biaya</div>
              <div class="text-xl font-bold text-stone-900 tabular-nums">
                {formatRupiah(diyMetrics?.totalCost || 0)}
              </div>
            </div>
          </div>

          <div class="p-3 bg-stone-50 rounded-xl text-xs text-stone-700 flex items-start gap-2 border border-stone-200">
            <Clock class="w-4 h-4 text-stone-600 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Perkiraan butuh <strong>{diyMetrics?.estimatedCoordHoursPerWeek || 10} jam per minggu</strong> untuk menghubungi dan mengatur {diyMetrics?.vendorCount || 6} vendor berbeda.
            </span>
          </div>

          <div class="space-y-2.5 text-sm">
            <div class="flex justify-between py-2 border-b border-stone-100">
              <span class="text-stone-600">Jumlah Vendor Dikelola</span>
              <strong class="text-stone-900">{diyMetrics?.vendorCount || 6} Vendor</strong>
            </div>
            <div class="flex justify-between py-2 border-b border-stone-100">
              <span class="text-stone-600">Tugas Persiapan Tercatat</span>
              <strong class="text-stone-900">{diyMetrics?.taskCount || 12} Tugas</strong>
            </div>
            <div class="flex justify-between items-center py-2 border-b border-stone-100">
              <span class="text-stone-600">Kerumitan Koordinasi Hari H</span>
              <span class="px-2.5 py-0.5 rounded-lg text-xs font-semibold {diyMetrics?.riskLevel === 'high' ? 'bg-rose-50 text-rose-900 border border-rose-200' : 'bg-amber-50 text-amber-900 border border-amber-200'}">
                {diyMetrics?.riskLevel === "high" ? "Tinggi (Butuh Panitia)" : "Sedang"}
              </span>
            </div>
          </div>
        </div>
      </div>
    {/if}
  {:else}
    <!-- TAB 3: DAFTAR LAYANAN -->
    <div class="bg-[#fefefe] rounded-2xl border border-stone-200 p-5 space-y-5">
      <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-4 border-b border-stone-100">
        <div>
          <h2 class="text-base font-bold text-stone-900">Daftar Layanan Pernikahan</h2>
          <p class="text-sm text-stone-600">
            Acuan fasilitas yang dicek saat membandingkan paket WO.
          </p>
        </div>

        <div class="flex flex-wrap gap-2 w-full sm:w-auto">
          <button
            type="button"
            onclick={() => openCreateCategoryModal()}
            class="min-h-[44px] flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-white text-stone-800 border border-stone-300 rounded-xl text-xs font-semibold hover:bg-stone-50"
          >
            <Plus class="w-4 h-4" aria-hidden="true" />
            <span>Kelompok Baru</span>
          </button>
          <button
            type="button"
            onclick={() => openCreateServiceModal()}
            class="min-h-[44px] flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-stone-900 text-white rounded-xl text-xs font-semibold hover:bg-stone-800"
          >
            <Plus class="w-4 h-4" aria-hidden="true" />
            <span>Tambah Layanan</span>
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        {#each filteredCategoryGroups as group}
          <div class="border border-stone-200 rounded-2xl p-4 bg-stone-50 space-y-3">
            <div class="flex items-center justify-between pb-2 border-b border-stone-200">
              <span class="text-sm font-bold text-stone-900">{group.category}</span>
              <button
                type="button"
                onclick={() => openCreateServiceModal(group.category)}
                aria-label="Tambah layanan di {group.category}"
                class="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg bg-white border border-stone-200 text-stone-700 hover:bg-stone-100"
              >
                <Plus class="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div class="space-y-2">
              {#each group.services as svc}
                <div class="bg-white p-3 rounded-xl border border-stone-200 flex items-center justify-between gap-2">
                  <div class="min-w-0">
                    <div class="text-sm font-semibold text-stone-900">{svc.name}</div>
                    {#if svc.description}
                      <div class="text-xs text-stone-600">{svc.description}</div>
                    {/if}
                  </div>
                  <div class="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onclick={() => openEditServiceModal(svc)}
                      aria-label="Ubah {svc.name}"
                      class="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-stone-700 hover:bg-stone-100"
                    >
                      <Edit3 class="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onclick={() => handleDeleteService(svc.id, svc.name)}
                      aria-label="Hapus {svc.name}"
                      class="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-rose-700 hover:bg-rose-50"
                    >
                      <Trash2 class="w-4 h-4" aria-hidden="true" />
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

<ComparatorModals
  {woVendors}
  {categories}
  {allCategoryGroups}
  {showPackageModal}
  {editingPackageId}
  bind:pkgVendorId
  bind:pkgName
  bind:pkgPrice
  bind:pkgCapacity
  bind:pkgIsSelected
  bind:pkgServiceMap
  {packageErrorMsg}
  {isSavingPackage}
  onClosePackage={() => (showPackageModal = false)}
  onSavePackage={handleSavePackage}
  {showServiceModal}
  {editingServiceId}
  bind:isCustomCategory
  bind:customCategoryName
  bind:svcName
  bind:svcCategory
  bind:svcDescription
  {serviceErrorMsg}
  {isSavingService}
  onCloseService={() => (showServiceModal = false)}
  onSaveService={handleSaveService}
  {showVendorModal}
  bind:vName
  bind:vLocation
  bind:vContactName
  bind:vContactPhone
  bind:vNotes
  {vendorErrorMsg}
  {isSavingVendor}
  onCloseVendor={() => (showVendorModal = false)}
  onSaveVendor={handleSaveVendor}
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
