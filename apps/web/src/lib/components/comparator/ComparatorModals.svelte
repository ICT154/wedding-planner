<script lang="ts">
  import ModalSheet from "$lib/components/ui/ModalSheet.svelte";
  import ToastBanner from "$lib/components/ui/ToastBanner.svelte";
  import CurrencyInput from "$lib/components/CurrencyInput.svelte";

  interface ServiceCategoryGroup {
    category: string;
    services: Array<{ id: string; name: string; category: string; description?: string | null }>;
  }

  interface Props {
    woVendors: any[];
    categories: string[];
    allCategoryGroups: ServiceCategoryGroup[];
    // Package modal
    showPackageModal: boolean;
    editingPackageId: string | null;
    pkgVendorId: string;
    pkgName: string;
    pkgPrice: number;
    pkgCapacity: number;
    pkgIsSelected: boolean;
    pkgServiceMap: Record<string, "included" | "excluded" | "none">;
    packageErrorMsg: string;
    isSavingPackage: boolean;
    onClosePackage: () => void;
    onSavePackage: (e: SubmitEvent) => void;
    // Service modal
    showServiceModal: boolean;
    editingServiceId: string | null;
    isCustomCategory: boolean;
    customCategoryName: string;
    svcName: string;
    svcCategory: string;
    svcDescription: string;
    serviceErrorMsg: string;
    isSavingService: boolean;
    onCloseService: () => void;
    onSaveService: (e: SubmitEvent) => void;
    // Vendor modal
    showVendorModal: boolean;
    vName: string;
    vLocation: string;
    vContactName: string;
    vContactPhone: string;
    vNotes: string;
    vendorErrorMsg: string;
    isSavingVendor: boolean;
    onCloseVendor: () => void;
    onSaveVendor: (e: SubmitEvent) => void;
  }

  let {
    woVendors,
    categories,
    allCategoryGroups,
    showPackageModal,
    editingPackageId,
    pkgVendorId = $bindable(),
    pkgName = $bindable(),
    pkgPrice = $bindable(),
    pkgCapacity = $bindable(),
    pkgIsSelected = $bindable(),
    pkgServiceMap = $bindable(),
    packageErrorMsg,
    isSavingPackage,
    onClosePackage,
    onSavePackage,
    showServiceModal,
    editingServiceId,
    isCustomCategory = $bindable(),
    customCategoryName = $bindable(),
    svcName = $bindable(),
    svcCategory = $bindable(),
    svcDescription = $bindable(),
    serviceErrorMsg,
    isSavingService,
    onCloseService,
    onSaveService,
    showVendorModal,
    vName = $bindable(),
    vLocation = $bindable(),
    vContactName = $bindable(),
    vContactPhone = $bindable(),
    vNotes = $bindable(),
    vendorErrorMsg,
    isSavingVendor,
    onCloseVendor,
    onSaveVendor,
  }: Props = $props();
</script>

<!-- Modal Paket WO -->
<ModalSheet
  open={showPackageModal}
  title={editingPackageId ? "Ubah Paket WO" : "Tambah Paket WO Baru"}
  subtitle="Tentukan harga paket dan tandai layanan apa saja yang sudah termasuk."
  maxWidth="max-w-2xl"
  onclose={onClosePackage}
>
  <ToastBanner message={packageErrorMsg} tone="error" />

  <form onsubmit={onSavePackage} class="space-y-4">
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label for="pkgVendor" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Nama Wedding Organizer <span class="text-rose-700">*</span>
        </label>
        <select
          id="pkgVendor"
          bind:value={pkgVendorId}
          required
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        >
          <option value="" disabled>Pilih Vendor WO</option>
          {#each woVendors as v}
            <option value={v.id}>{v.name}</option>
          {/each}
        </select>
      </div>

      <div>
        <label for="pkgN" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Nama Paket <span class="text-rose-700">*</span>
        </label>
        <input
          id="pkgN"
          type="text"
          bind:value={pkgName}
          placeholder="Contoh: Paket Silver / All-in"
          required
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        />
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label for="pkgP" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Harga Paket (Rp) <span class="text-rose-700">*</span>
        </label>
        <CurrencyInput id="pkgP" bind:value={pkgPrice} required />
      </div>

      <div>
        <label for="pkgCap" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Kapasitas Tamu (Orang)
        </label>
        <input
          id="pkgCap"
          type="number"
          bind:value={pkgCapacity}
          min="0"
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        />
      </div>
    </div>

    <div class="space-y-2">
      <div class="text-sm font-bold text-stone-900">
        Tandai Layanan dalam Paket Ini
      </div>
      <div class="border border-stone-200 rounded-xl p-3 max-h-64 overflow-y-auto space-y-3 bg-stone-50">
        {#each allCategoryGroups as group}
          <div class="space-y-1.5">
            <div class="text-xs font-bold text-stone-700">{group.category}</div>
            {#each group.services as svc}
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-xl bg-white border border-stone-200 text-xs">
                <span class="font-medium text-stone-900">{svc.name}</span>
                <div class="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onclick={() =>
                      (pkgServiceMap[svc.name] =
                        pkgServiceMap[svc.name] === "included" ? "none" : "included")}
                    class="min-h-[36px] px-3 py-1 rounded-lg font-semibold border transition-colors {pkgServiceMap[svc.name] === 'included'
                      ? 'bg-emerald-800 text-white border-emerald-800'
                      : 'bg-stone-100 text-stone-700 border-stone-200'}"
                  >
                    Termasuk
                  </button>
                  <button
                    type="button"
                    onclick={() =>
                      (pkgServiceMap[svc.name] =
                        pkgServiceMap[svc.name] === "excluded" ? "none" : "excluded")}
                    class="min-h-[36px] px-3 py-1 rounded-lg font-semibold border transition-colors {pkgServiceMap[svc.name] === 'excluded'
                      ? 'bg-rose-700 text-white border-rose-700'
                      : 'bg-stone-100 text-stone-700 border-stone-200'}"
                  >
                    Tidak Termasuk
                  </button>
                </div>
              </div>
            {/each}
          </div>
        {/each}
      </div>
    </div>

    <label class="flex items-center gap-2.5 p-3 bg-stone-50 rounded-xl border border-stone-200 text-sm text-stone-800 cursor-pointer">
      <input type="checkbox" bind:checked={pkgIsSelected} class="w-4 h-4" />
      <span>Jadikan paket utama untuk dibandingkan dengan urus sendiri</span>
    </label>

    <div class="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
      <button
        type="button"
        onclick={onClosePackage}
        class="min-h-[44px] px-4 py-2 text-sm font-semibold text-stone-700 rounded-xl border border-stone-300 hover:bg-stone-50"
      >
        Batal
      </button>
      <button
        type="submit"
        disabled={isSavingPackage}
        class="min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-stone-900 hover:bg-stone-800 disabled:opacity-50 rounded-xl"
      >
        {isSavingPackage ? "Menyimpan..." : "Simpan Paket"}
      </button>
    </div>
  </form>
</ModalSheet>

<!-- Modal Layanan Pernikahan -->
<ModalSheet
  open={showServiceModal}
  title={editingServiceId ? "Ubah Layanan" : "Tambah Layanan Pernikahan"}
  maxWidth="max-w-md"
  onclose={onCloseService}
>
  <ToastBanner message={serviceErrorMsg} tone="error" />

  <form onsubmit={onSaveService} class="space-y-4">
    <div>
      <label for="svN" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Nama Layanan <span class="text-rose-700">*</span>
      </label>
      <input
        id="svN"
        type="text"
        bind:value={svcName}
        placeholder="Contoh: Dekorasi Akad & Pelaminan"
        required
        class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
      />
    </div>

    <div>
      <div class="flex items-center justify-between mb-1.5">
        <span class="text-sm font-semibold text-stone-800">
          Kelompok Layanan <span class="text-rose-700">*</span>
        </span>
        <button
          type="button"
          onclick={() => {
            isCustomCategory = !isCustomCategory;
            if (!isCustomCategory && !svcCategory) {
              svcCategory = categories.find((c) => c !== "all") || "Umum";
            }
          }}
          class="text-xs font-semibold text-[#735d33] underline"
        >
          {isCustomCategory ? "Pilih yang sudah ada" : "+ Buat kelompok baru"}
        </button>
      </div>

      {#if isCustomCategory}
        <input
          type="text"
          bind:value={customCategoryName}
          placeholder="Nama kelompok baru (mis. Adat & Siraman)"
          required
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        />
      {:else}
        <select
          bind:value={svcCategory}
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        >
          {#each categories.filter((c) => c !== "all") as cat}
            <option value={cat}>{cat}</option>
          {/each}
        </select>
      {/if}
    </div>

    <div>
      <label for="svDesc" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Keterangan Singkat (Opsional)
      </label>
      <input
        id="svDesc"
        type="text"
        bind:value={svcDescription}
        placeholder="Contoh: Sudah termasuk bunga segar"
        class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
      />
    </div>

    <div class="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
      <button
        type="button"
        onclick={onCloseService}
        class="min-h-[44px] px-4 py-2 text-sm font-semibold text-stone-700 rounded-xl border border-stone-300 hover:bg-stone-50"
      >
        Batal
      </button>
      <button
        type="submit"
        disabled={isSavingService}
        class="min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-stone-900 hover:bg-stone-800 disabled:opacity-50 rounded-xl"
      >
        {isSavingService ? "Menyimpan..." : "Simpan Layanan"}
      </button>
    </div>
  </form>
</ModalSheet>

<!-- Modal Tambah Vendor WO -->
<ModalSheet
  open={showVendorModal}
  title="Tambah Vendor Wedding Organizer"
  maxWidth="max-w-md"
  onclose={onCloseVendor}
>
  <ToastBanner message={vendorErrorMsg} tone="error" />

  <form onsubmit={onSaveVendor} class="space-y-4">
    <div>
      <label for="woVn" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Nama Wedding Organizer <span class="text-rose-700">*</span>
      </label>
      <input
        id="woVn"
        type="text"
        bind:value={vName}
        placeholder="Contoh: Kalyana Wedding Planner"
        required
        class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
      />
    </div>

    <div>
      <label for="woVloc" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Lokasi / Area
      </label>
      <input
        id="woVloc"
        type="text"
        bind:value={vLocation}
        placeholder="Contoh: Jakarta Selatan"
        class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
      />
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label for="woVcn" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Nama Kontak
        </label>
        <input
          id="woVcn"
          type="text"
          bind:value={vContactName}
          placeholder="Kak Siska"
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        />
      </div>

      <div>
        <label for="woVcp" class="block text-sm font-semibold text-stone-800 mb-1.5">
          No. WhatsApp
        </label>
        <input
          id="woVcp"
          type="tel"
          bind:value={vContactPhone}
          placeholder="0812xxxxxxxx"
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        />
      </div>
    </div>

    <div>
      <label for="woVnt" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Catatan
      </label>
      <input
        id="woVnt"
        type="text"
        bind:value={vNotes}
        placeholder="Contoh: Spesialis adat Sunda & modern"
        class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
      />
    </div>

    <div class="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
      <button
        type="button"
        onclick={onCloseVendor}
        class="min-h-[44px] px-4 py-2 text-sm font-semibold text-stone-700 rounded-xl border border-stone-300 hover:bg-stone-50"
      >
        Batal
      </button>
      <button
        type="submit"
        disabled={isSavingVendor}
        class="min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-stone-900 hover:bg-stone-800 disabled:opacity-50 rounded-xl"
      >
        {isSavingVendor ? "Menyimpan..." : "Simpan WO"}
      </button>
    </div>
  </form>
</ModalSheet>
