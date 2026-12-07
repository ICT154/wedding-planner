<script lang="ts">
  import { formatRupiah } from "@wedding/shared-utils";
  import ModalSheet from "$lib/components/ui/ModalSheet.svelte";
  import ToastBanner from "$lib/components/ui/ToastBanner.svelte";
  import CurrencyInput from "$lib/components/CurrencyInput.svelte";
  import RichTextEditor from "$lib/components/RichTextEditor.svelte";
  import MapPin from "lucide-svelte/icons/map-pin";
  import MessageSquare from "lucide-svelte/icons/message-square";
  import Pencil from "lucide-svelte/icons/pencil";
  import Trash2 from "lucide-svelte/icons/trash-2";
  import FileText from "lucide-svelte/icons/file-text";

  interface Props {
    activeCategories: any[];
    allVendors: any[];
    statusMeta: Record<string, { label: string; badge: string }>;
    isSubmitting: boolean;
    // Detail modal
    showDetailModal: boolean;
    viewingVendor: any;
    onCloseDetail: () => void;
    onEditFromDetail: (v: any) => void;
    onDeleteFromDetail: (v: any) => void;
    // Category modal
    showCategoryModal: boolean;
    newCatName: string;
    editingCatId: string | null;
    editingCatName: string;
    catErrorMsg: string;
    onCloseCategory: () => void;
    onAddCategory: (e: SubmitEvent) => void;
    onUpdateCategory: (catId: string) => void;
    onDeleteCategory: (catId: string) => void;
    // Add modal
    showAddModal: boolean;
    vName: string;
    vCategory: string;
    vStatus: string;
    vLocation: string;
    vServiceArea: string;
    vPriceMin: number | null;
    vPriceMax: number | null;
    vCapacityMax: number | null;
    vEventStyle: string;
    vContactPhone: string;
    vContactName: string;
    vNotes: string;
    addErrorMsg: string;
    onCloseAdd: () => void;
    onAddVendor: (e: SubmitEvent) => void;
    // Edit modal
    showEditModal: boolean;
    editName: string;
    editCategory: string;
    editStatus: string;
    editLocation: string;
    editServiceArea: string;
    editPriceMin: number | null;
    editPriceMax: number | null;
    editCapacityMax: number | null;
    editEventStyle: string;
    editContactPhone: string;
    editContactName: string;
    editNotes: string;
    editErrorMsg: string;
    onCloseEdit: () => void;
    onUpdateVendor: (e: SubmitEvent) => void;
  }

  let {
    activeCategories,
    allVendors,
    statusMeta,
    isSubmitting,
    showDetailModal,
    viewingVendor,
    onCloseDetail,
    onEditFromDetail,
    onDeleteFromDetail,
    showCategoryModal,
    newCatName = $bindable(),
    editingCatId = $bindable(),
    editingCatName = $bindable(),
    catErrorMsg,
    onCloseCategory,
    onAddCategory,
    onUpdateCategory,
    onDeleteCategory,
    showAddModal,
    vName = $bindable(),
    vCategory = $bindable(),
    vStatus = $bindable(),
    vLocation = $bindable(),
    vServiceArea = $bindable(),
    vPriceMin = $bindable(),
    vPriceMax = $bindable(),
    vCapacityMax = $bindable(),
    vEventStyle = $bindable(),
    vContactPhone = $bindable(),
    vContactName = $bindable(),
    vNotes = $bindable(),
    addErrorMsg,
    onCloseAdd,
    onAddVendor,
    showEditModal,
    editName = $bindable(),
    editCategory = $bindable(),
    editStatus = $bindable(),
    editLocation = $bindable(),
    editServiceArea = $bindable(),
    editPriceMin = $bindable(),
    editPriceMax = $bindable(),
    editCapacityMax = $bindable(),
    editEventStyle = $bindable(),
    editContactPhone = $bindable(),
    editContactName = $bindable(),
    editNotes = $bindable(),
    editErrorMsg,
    onCloseEdit,
    onUpdateVendor,
  }: Props = $props();
</script>

<!-- Modal Detail Vendor -->
<ModalSheet
  open={showDetailModal && Boolean(viewingVendor)}
  title={viewingVendor?.name || "Detail Vendor"}
  subtitle={viewingVendor?.category || ""}
  maxWidth="max-w-2xl"
  onclose={onCloseDetail}
>
  {#if viewingVendor}
    {@const st = statusMeta[viewingVendor.status] || statusMeta.prospect}
    <div class="flex flex-wrap items-center gap-2">
      <span class="text-xs font-semibold px-2.5 py-1 rounded-lg border {st.badge}">
        {st.label}
      </span>
      {#if viewingVendor.location}
        <span class="text-xs text-stone-700 inline-flex items-center gap-1">
          <MapPin class="w-3.5 h-3.5 text-stone-600" aria-hidden="true" />
          {viewingVendor.location}
        </span>
      {/if}
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
      <div class="p-3.5 bg-stone-50 rounded-xl border border-stone-200">
        <div class="text-xs text-stone-600">Kisaran Harga</div>
        <div class="font-bold text-stone-900 tabular-nums mt-0.5">
          {#if viewingVendor.priceMin || viewingVendor.priceMax}
            {formatRupiah(viewingVendor.priceMin || 0)} - {formatRupiah(viewingVendor.priceMax || 0)}
          {:else}
            Belum dicatat
          {/if}
        </div>
      </div>

      <div class="p-3.5 bg-stone-50 rounded-xl border border-stone-200">
        <div class="text-xs text-stone-600">Kapasitas Tamu</div>
        <div class="font-bold text-stone-900 mt-0.5">
          {viewingVendor.capacityMax ? `${viewingVendor.capacityMin || 0} - ${viewingVendor.capacityMax} orang` : "-"}
        </div>
      </div>

      <div class="p-3.5 bg-stone-50 rounded-xl border border-stone-200">
        <div class="text-xs text-stone-600">Konsep / Tema</div>
        <div class="font-bold text-stone-900 mt-0.5">
          {viewingVendor.eventStyle || "-"}
        </div>
      </div>
    </div>

    <div class="p-4 bg-stone-50 rounded-xl border border-stone-200 flex flex-wrap items-center justify-between gap-3">
      <div class="text-sm">
        <div class="text-xs text-stone-600">Narahubung / PIC</div>
        <div class="font-bold text-stone-900">
          {viewingVendor.contactName || "Belum dicatat"}
          {#if viewingVendor.contactPhone}
            <span class="font-normal text-stone-700 ml-1">({viewingVendor.contactPhone})</span>
          {/if}
        </div>
      </div>

      {#if viewingVendor.contactPhone}
        <a
          href="https://wa.me/{viewingVendor.contactPhone.replace(/\D/g, '')}"
          target="_blank"
          rel="noopener noreferrer"
          class="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-800 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold"
        >
          <MessageSquare class="w-4 h-4" aria-hidden="true" />
          <span>Chat WhatsApp</span>
        </a>
      {/if}
    </div>

    <div class="space-y-2">
      <h3 class="text-sm font-bold text-stone-900 flex items-center gap-1.5">
        <FileText class="w-4 h-4 text-stone-600" aria-hidden="true" />
        <span>Catatan Kesepakatan & Paket</span>
      </h3>
      {#if viewingVendor.notes}
        <div class="p-4 bg-stone-50 rounded-xl border border-stone-200 text-sm text-stone-800 prose-vendor leading-relaxed overflow-x-auto">
          {@html viewingVendor.notes}
        </div>
      {:else}
        <p class="p-4 text-center text-sm text-stone-600 bg-stone-50 rounded-xl border border-stone-200">
          Belum ada catatan detail untuk vendor ini.
        </p>
      {/if}
    </div>

    <div class="flex flex-col-reverse sm:flex-row sm:justify-between gap-2.5 pt-3 border-t border-stone-200">
      <button
        type="button"
        onclick={() => {
          const target = viewingVendor;
          onCloseDetail();
          onDeleteFromDetail(target);
        }}
        class="min-h-[44px] px-4 py-2 text-sm font-semibold text-rose-800 hover:bg-rose-50 rounded-xl border border-rose-200 inline-flex items-center justify-center gap-1.5"
      >
        <Trash2 class="w-4 h-4" aria-hidden="true" />
        <span>Hapus Vendor</span>
      </button>

      <button
        type="button"
        onclick={() => {
          const target = viewingVendor;
          onCloseDetail();
          onEditFromDetail(target);
        }}
        class="min-h-[44px] px-5 py-2 bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-1.5"
      >
        <Pencil class="w-4 h-4" aria-hidden="true" />
        <span>Ubah Data Vendor</span>
      </button>
    </div>
  {/if}
</ModalSheet>

<!-- Modal Kelola Kategori -->
<ModalSheet
  open={showCategoryModal}
  title="Kelola Kategori Vendor"
  subtitle="Tambah atau ubah kategori layanan sesuai kebutuhan acara Anda."
  maxWidth="max-w-lg"
  onclose={onCloseCategory}
>
  <ToastBanner message={catErrorMsg} tone="error" />

  <form onsubmit={onAddCategory} class="flex flex-col sm:flex-row gap-2">
    <input
      type="text"
      bind:value={newCatName}
      placeholder="Nama kategori baru (mis. Photobooth)"
      required
      aria-label="Nama kategori vendor baru"
      class="flex-1 min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
    />
    <button
      type="submit"
      disabled={isSubmitting || !newCatName.trim()}
      class="min-h-[44px] px-4 py-2 bg-stone-900 hover:bg-stone-800 disabled:opacity-50 text-white text-sm font-semibold rounded-xl shrink-0"
    >
      Tambah
    </button>
  </form>

  <div class="space-y-2 max-h-72 overflow-y-auto pt-1">
    {#each activeCategories as cat}
      {@const vendorCount = (allVendors || []).filter(
        (v: any) => v.category === cat.name || v.category === cat.id,
      ).length}
      <div class="flex items-center justify-between gap-2 p-3 rounded-xl border border-stone-200 bg-stone-50">
        {#if editingCatId === cat.id}
          <div class="flex items-center gap-2 flex-1">
            <input
              type="text"
              bind:value={editingCatName}
              aria-label="Edit nama kategori"
              class="flex-1 min-h-[40px] px-3 py-1.5 text-sm border border-stone-300 rounded-lg bg-white"
            />
            <button
              type="button"
              onclick={() => onUpdateCategory(cat.id)}
              class="min-h-[40px] px-3 bg-stone-900 text-white text-xs font-semibold rounded-lg"
            >
              Simpan
            </button>
            <button
              type="button"
              onclick={() => (editingCatId = null)}
              class="min-h-[40px] px-3 bg-white border border-stone-300 text-stone-800 text-xs font-semibold rounded-lg"
            >
              Batal
            </button>
          </div>
        {:else}
          <div class="min-w-0">
            <div class="text-sm font-semibold text-stone-900 truncate">{cat.name}</div>
            <div class="text-xs text-stone-600">{vendorCount} vendor</div>
          </div>

          <div class="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onclick={() => {
                editingCatId = cat.id;
                editingCatName = cat.name;
              }}
              aria-label="Ubah nama kategori {cat.name}"
              class="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg bg-white border border-stone-200 text-stone-700"
            >
              <Pencil class="w-4 h-4" aria-hidden="true" />
            </button>
            {#if !cat.isDefault}
              <button
                type="button"
                onclick={() => onDeleteCategory(cat.id)}
                aria-label="Hapus kategori {cat.name}"
                class="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg bg-white border border-stone-200 text-rose-700"
              >
                <Trash2 class="w-4 h-4" aria-hidden="true" />
              </button>
            {/if}
          </div>
        {/if}
      </div>
    {/each}
  </div>
</ModalSheet>

<!-- Modal Tambah Vendor -->
<ModalSheet
  open={showAddModal}
  title="Tambah Vendor Baru"
  subtitle="Catat kontak, perkiraan harga, dan detail paket vendor."
  maxWidth="max-w-xl"
  onclose={onCloseAdd}
>
  <ToastBanner message={addErrorMsg} tone="error" />

  <form onsubmit={onAddVendor} class="space-y-4">
    <div>
      <label for="vn" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Nama Vendor <span class="text-rose-700">*</span>
      </label>
      <input
        id="vn"
        type="text"
        bind:value={vName}
        required
        placeholder="Contoh: Gedung Graha Wisata"
        class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
      />
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label for="vc" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Kategori <span class="text-rose-700">*</span>
        </label>
        <select
          id="vc"
          bind:value={vCategory}
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        >
          {#each activeCategories as c}
            <option value={c.name}>{c.name}</option>
          {/each}
        </select>
      </div>

      <div>
        <label for="vs" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Status Saat Ini
        </label>
        <select
          id="vs"
          bind:value={vStatus}
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        >
          <option value="prospect">Baru Dipilih (Survei)</option>
          <option value="contacted">Sudah Dihubungi</option>
          <option value="negotiating">Sedang Nego Harga</option>
          <option value="booked">Sudah Deal (Dipakai)</option>
          <option value="rejected">Tidak Cocok / Batal</option>
        </select>
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label for="vl" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Lokasi / Kota
        </label>
        <input
          id="vl"
          type="text"
          bind:value={vLocation}
          placeholder="Contoh: Jakarta Selatan"
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        />
      </div>

      <div>
        <label for="vsa" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Area Layanan
        </label>
        <input
          id="vsa"
          type="text"
          bind:value={vServiceArea}
          placeholder="Contoh: Jabodetabek"
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        />
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label for="vp1" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Perkiraan Harga Minimum
        </label>
        <CurrencyInput id="vp1" bind:value={vPriceMin} />
      </div>
      <div>
        <label for="vp2" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Perkiraan Harga Maksimum
        </label>
        <CurrencyInput id="vp2" bind:value={vPriceMax} />
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label for="vcap" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Kapasitas Maksimal Tamu
        </label>
        <input
          id="vcap"
          type="number"
          bind:value={vCapacityMax}
          min="0"
          placeholder="Contoh: 500"
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        />
      </div>
      <div>
        <label for="vstyle" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Tema / Konsep
        </label>
        <input
          id="vstyle"
          type="text"
          bind:value={vEventStyle}
          placeholder="Contoh: Modern, Adat Jawa"
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        />
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label for="vcp" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Nomor WhatsApp
        </label>
        <input
          id="vcp"
          type="tel"
          bind:value={vContactPhone}
          placeholder="0812xxxxxxxx"
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        />
      </div>
      <div>
        <label for="vcn" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Nama Narahubung (PIC)
        </label>
        <input
          id="vcn"
          type="text"
          bind:value={vContactName}
          placeholder="Contoh: Ibu Maya"
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        />
      </div>
    </div>

    <div class="space-y-1.5">
      <span class="block text-sm font-semibold text-stone-800">
        Catatan Fasilitas & Penawaran
      </span>
      <RichTextEditor
        bind:value={vNotes}
        placeholder="Tulis rincian fasilitas yang didapat, bonus, atau jadwal pembayaran DP..."
      />
    </div>

    <div class="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
      <button
        type="button"
        onclick={onCloseAdd}
        class="min-h-[44px] px-4 py-2 text-sm font-semibold text-stone-700 rounded-xl border border-stone-300 hover:bg-stone-50"
      >
        Batal
      </button>
      <button
        type="submit"
        disabled={isSubmitting}
        class="min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-stone-900 hover:bg-stone-800 disabled:opacity-50 rounded-xl"
      >
        {isSubmitting ? "Menyimpan..." : "Simpan Vendor"}
      </button>
    </div>
  </form>
</ModalSheet>

<!-- Modal Edit Vendor -->
<ModalSheet
  open={showEditModal}
  title="Ubah Data Vendor"
  maxWidth="max-w-xl"
  onclose={onCloseEdit}
>
  <ToastBanner message={editErrorMsg} tone="error" />

  <form onsubmit={onUpdateVendor} class="space-y-4">
    <div>
      <label for="eVn" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Nama Vendor <span class="text-rose-700">*</span>
      </label>
      <input
        id="eVn"
        type="text"
        bind:value={editName}
        required
        class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
      />
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label for="eVc" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Kategori <span class="text-rose-700">*</span>
        </label>
        <select
          id="eVc"
          bind:value={editCategory}
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        >
          {#each activeCategories as c}
            <option value={c.name}>{c.name}</option>
          {/each}
        </select>
      </div>

      <div>
        <label for="eVs" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Status
        </label>
        <select
          id="eVs"
          bind:value={editStatus}
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        >
          <option value="prospect">Baru Dipilih (Survei)</option>
          <option value="contacted">Sudah Dihubungi</option>
          <option value="negotiating">Sedang Nego Harga</option>
          <option value="booked">Sudah Deal (Dipakai)</option>
          <option value="rejected">Tidak Cocok / Batal</option>
        </select>
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label for="eVl" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Lokasi / Kota
        </label>
        <input
          id="eVl"
          type="text"
          bind:value={editLocation}
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        />
      </div>

      <div>
        <label for="eVsa" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Area Layanan
        </label>
        <input
          id="eVsa"
          type="text"
          bind:value={editServiceArea}
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        />
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label for="eVp1" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Harga Minimum
        </label>
        <CurrencyInput id="eVp1" bind:value={editPriceMin} />
      </div>
      <div>
        <label for="eVp2" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Harga Maksimum
        </label>
        <CurrencyInput id="eVp2" bind:value={editPriceMax} />
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label for="eVcap" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Kapasitas Maksimal
        </label>
        <input
          id="eVcap"
          type="number"
          bind:value={editCapacityMax}
          min="0"
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        />
      </div>
      <div>
        <label for="eVstyle" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Tema / Konsep
        </label>
        <input
          id="eVstyle"
          type="text"
          bind:value={editEventStyle}
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        />
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label for="eVcp" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Nomor WhatsApp
        </label>
        <input
          id="eVcp"
          type="tel"
          bind:value={editContactPhone}
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        />
      </div>
      <div>
        <label for="eVcn" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Nama Narahubung (PIC)
        </label>
        <input
          id="eVcn"
          type="text"
          bind:value={editContactName}
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        />
      </div>
    </div>

    <div class="space-y-1.5">
      <span class="block text-sm font-semibold text-stone-800">
        Catatan Fasilitas & Penawaran
      </span>
      <RichTextEditor bind:value={editNotes} />
    </div>

    <div class="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
      <button
        type="button"
        onclick={onCloseEdit}
        class="min-h-[44px] px-4 py-2 text-sm font-semibold text-stone-700 rounded-xl border border-stone-300 hover:bg-stone-50"
      >
        Batal
      </button>
      <button
        type="submit"
        disabled={isSubmitting}
        class="min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-stone-900 hover:bg-stone-800 disabled:opacity-50 rounded-xl"
      >
        {isSubmitting ? "Menyimpan..." : "Simpan Perubahan"}
      </button>
    </div>
  </form>
</ModalSheet>
