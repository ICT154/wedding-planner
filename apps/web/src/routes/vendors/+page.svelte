<script lang="ts">
  import { formatRupiah } from "@wedding/shared-utils";
  import { invalidateAll } from "$app/navigation";
  	import Search from 'lucide-svelte/icons/search';
	import Building2 from 'lucide-svelte/icons/building-2';
	import MapPin from 'lucide-svelte/icons/map-pin';
	import MessageSquare from 'lucide-svelte/icons/message-square';
	import Plus from 'lucide-svelte/icons/plus';
	import SlidersHorizontal from 'lucide-svelte/icons/sliders-horizontal';
	import Sparkles from 'lucide-svelte/icons/sparkles';
	import CheckCircle2 from 'lucide-svelte/icons/check-circle-2';
	import Phone from 'lucide-svelte/icons/phone';

  let { data } = $props();

  let activeTab: "list" | "matching" = $state("list");
  let categoryFilter = $state("all");
  let showAddModal = $state(false);

  // Vendor Form
  let vName = $state("");
  let vCategory = $state("venue");
  let vLocation = $state("");
  let vPriceMin = $state<number | null>(null);
  let vPriceMax = $state<number | null>(null);
  let vCapacityMin = $state<number | null>(null);
  let vCapacityMax = $state<number | null>(null);
  let vServiceType = $state("indoor");
  let vEventStyle = $state("");
  let vContactName = $state("");
  let vContactPhone = $state("");
  let vStatus = $state("prospect");
  let vNotes = $state("");
  let isSubmitting = $state(false);

  // Matching Engine Form
  let mCategory = $state("venue");
  let mBudgetMax = $state(50000000);
  let mGuestCount = $state(300);
  let mLocation = $state("");
  let mStyle = $state("");
  let matchingResults = $state<any[] | null>(null);
  let isMatching = $state(false);

  const categories = [
    { id: "venue", name: "Venue / Gedung" },
    { id: "catering", name: "Katering" },
    { id: "decoration", name: "Dekorasi" },
    { id: "wo", name: "Wedding Organizer" },
    { id: "photography", name: "Fotografi" },
    { id: "videography", name: "Videografi" },
    { id: "mua", name: "Makeup Artist (MUA)" },
    { id: "attire", name: "Busana / Gaun" },
    { id: "invitation", name: "Undangan" },
    { id: "entertainment", name: "Musik & Hiburan" },
    { id: "mc", name: "Master of Ceremony" },
    { id: "souvenir", name: "Souvenir" },
    { id: "transportation", name: "Transportasi" },
    { id: "other", name: "Lainnya" },
  ];

  async function handleAddVendor(e: SubmitEvent) {
    e.preventDefault();
    isSubmitting = true;
    try {
      const res = await fetch(`/api/weddings/${data.weddingId}/vendors`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: vName,
          category: vCategory,
          location: vLocation || undefined,
          priceMin: vPriceMin || undefined,
          priceMax: vPriceMax || undefined,
          capacityMin: vCapacityMin || undefined,
          capacityMax: vCapacityMax || undefined,
          serviceType: vServiceType || undefined,
          eventStyle: vEventStyle || undefined,
          contactName: vContactName || undefined,
          contactPhone: vContactPhone || undefined,
          status: vStatus,
          notes: vNotes || undefined,
        }),
      });
      if (res.ok) {
        showAddModal = false;
        vName = "";
        vLocation = "";
        vPriceMin = null;
        vPriceMax = null;
        await invalidateAll();
      }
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

  const filteredVendors = $derived(
    categoryFilter === "all"
      ? data.vendors
      : data.vendors.filter((v: any) => v.category === categoryFilter),
  );
</script>

<div class="space-y-6">
  <!-- Header -->
  <div
    class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
  >
    <div>
      <h1 class="text-2xl font-bold tracking-tight text-stone-900">
        Database & Evaluasi Vendor
      </h1>
      <p class="text-xs text-stone-500 mt-1">
        Kelola daftar vendor dan gunakan scoring engine pembobotan untuk
        rekomendasi vendor terbaik
      </p>
    </div>

    <div class="flex space-x-2">
      <button
        onclick={() => (activeTab = "matching")}
        class="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer {activeTab ===
        'matching'
          ? 'bg-stone-900 text-white border-stone-900'
          : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'}"
      >
        <Sparkles
          class="w-3.5 h-3.5 {activeTab === 'matching'
            ? 'text-[#c29b38]'
            : 'text-stone-500'}"
        />
        <span>Matching Engine</span>
      </button>
      <button
        onclick={() => (activeTab = "list")}
        class="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer {activeTab ===
        'list'
          ? 'bg-stone-900 text-white border-stone-900'
          : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'}"
      >
        <Building2
          class="w-3.5 h-3.5 {activeTab === 'list'
            ? 'text-[#c29b38]'
            : 'text-stone-500'}"
        />
        <span>Daftar Vendor</span>
      </button>
      <button
        onclick={() => (showAddModal = true)}
        class="inline-flex items-center gap-1.5 px-4 py-2 bg-[#947124] hover:bg-[#785a1a] text-xs font-semibold text-white rounded-lg shadow-2xs transition-colors cursor-pointer"
      >
        <Plus class="w-3.5 h-3.5" />
        <span>Tambah Vendor</span>
      </button>
    </div>
  </div>

  {#if activeTab === "list"}
    <!-- Category Filter Pills -->
    <div class="flex space-x-1.5 overflow-x-auto pb-1.5 scrollbar-none">
      <button
        onclick={() => (categoryFilter = "all")}
        class="px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors {categoryFilter ===
        'all'
          ? 'bg-stone-900 text-white'
          : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50'}"
      >
        Semua ({data.vendors.length})
      </button>
      {#each categories as cat}
        {@const count = data.vendors.filter(
          (v: any) => v.category === cat.id,
        ).length}
        {#if count > 0}
          <button
            onclick={() => (categoryFilter = cat.id)}
            class="px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors {categoryFilter ===
            cat.id
              ? 'bg-stone-900 text-white'
              : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50'}"
          >
            {cat.name} ({count})
          </button>
        {/if}
      {/each}
    </div>

    <!-- Vendor Cards Grid -->
    {#if filteredVendors.length === 0}
      <div class="bg-white rounded-xl p-8 text-center border border-stone-200">
        <p class="text-sm text-stone-500">
          Belum ada vendor di kategori ini. Klik "Tambah Vendor" untuk
          memasukkan.
        </p>
      </div>
    {:else}
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {#each filteredVendors as v}
          <div
            class="bg-white rounded-xl border border-stone-200 p-5 shadow-2xs hover:border-stone-300 transition-colors flex flex-col justify-between"
          >
            <div>
              <div class="flex justify-between items-start">
                <div>
                  <span
                    class="text-[10px] font-semibold uppercase tracking-wider text-stone-400"
                  >
                    {categories.find((c) => c.id === v.category)?.name ||
                      v.category}
                  </span>
                  <h3 class="font-bold text-sm text-stone-900 mt-0.5">
                    {v.name}
                  </h3>
                </div>
                <span
                  class="text-[10px] font-medium px-2 py-0.5 rounded border uppercase tracking-wider {v.status ===
                  'booked'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 font-semibold'
                    : v.status === 'negotiating'
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : 'bg-stone-100 text-stone-600 border-stone-200'}"
                >
                  {v.status}
                </span>
              </div>

              {#if v.location}
                <div
                  class="text-xs text-stone-500 mt-2 flex items-center gap-1.5"
                >
                  <MapPin class="w-3.5 h-3.5 text-stone-400 shrink-0" />
                  <span>{v.location}</span>
                </div>
              {/if}

              <div
                class="mt-3.5 py-2.5 border-y border-stone-100 text-xs space-y-1.5"
              >
                <div class="flex justify-between">
                  <span class="text-stone-500">Kisaran Biaya:</span>
                  <span class="font-medium text-stone-900 tabular-nums">
                    {#if v.priceMin || v.priceMax}
                      {formatRupiah(v.priceMin || 0)} - {formatRupiah(
                        v.priceMax || 0,
                      )}
                    {:else}
                      Belum dicatat
                    {/if}
                  </span>
                </div>
                {#if v.capacityMax}
                  <div class="flex justify-between">
                    <span class="text-stone-500">Kapasitas:</span>
                    <span class="font-medium text-stone-900"
                      >{v.capacityMin || 0} - {v.capacityMax} tamu</span
                    >
                  </div>
                {/if}
                {#if v.eventStyle}
                  <div class="flex justify-between">
                    <span class="text-stone-500">Tema:</span>
                    <span class="font-medium text-stone-900"
                      >{v.eventStyle}</span
                    >
                  </div>
                {/if}
              </div>
            </div>

            <div class="mt-4 pt-2 flex justify-between items-center text-xs">
              {#if v.contactPhone}
                <a
                  href="https://wa.me/{v.contactPhone.replace(/\D/g, '')}"
                  target="_blank"
                  class="inline-flex items-center gap-1 text-emerald-700 font-medium hover:underline"
                >
                  <MessageSquare class="w-3.5 h-3.5" />
                  <span>{v.contactPhone}</span>
                </a>
              {:else}
                <span class="text-stone-400 text-[11px]">Tidak ada kontak</span>
              {/if}

              {#if v.packages && v.packages.length > 0}
                <span
                  class="text-[10px] bg-stone-100 text-stone-600 font-medium px-2 py-0.5 rounded border border-stone-200"
                >
                  {v.packages.length} Paket
                </span>
              {/if}
            </div>
          </div>
        {/each}
      </div>
    {/if}
  {:else}
    <!-- Vendor Matching Engine Simulator -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Controls Card -->
      <div
        class="bg-white rounded-xl p-5 border border-stone-200 shadow-2xs h-fit space-y-4"
      >
        <div class="flex items-center space-x-2 border-b border-stone-100 pb-3">
          <SlidersHorizontal class="w-4 h-4 text-stone-700" />
          <h2
            class="font-semibold text-xs tracking-tight text-stone-900 uppercase"
          >
            Parameter Matching Engine
          </h2>
        </div>

        <div class="space-y-3">
          <div>
            <label
              for="mCat"
              class="block text-xs font-medium text-stone-700 mb-1"
              >Kategori Vendor</label
            >
            <select
              id="mCat"
              bind:value={mCategory}
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            >
              {#each categories as c}
                <option value={c.id}>{c.name}</option>
              {/each}
            </select>
          </div>

          <div>
            <label
              for="mBud"
              class="block text-xs font-medium text-stone-700 mb-1"
              >Batas Maksimal Anggaran (Rp)</label
            >
            <input
              id="mBud"
              type="number"
              bind:value={mBudgetMax}
              min="0"
              step="5000000"
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            />
          </div>

          <div>
            <label
              for="mGuests"
              class="block text-xs font-medium text-stone-700 mb-1"
              >Estimasi Tamu</label
            >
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
            <label
              for="mLoc"
              class="block text-xs font-medium text-stone-700 mb-1"
              >Lokasi Preferensi</label
            >
            <input
              id="mLoc"
              type="text"
              bind:value={mLocation}
              placeholder="cth. Jakarta Selatan"
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            />
          </div>

          <div>
            <label
              for="mSty"
              class="block text-xs font-medium text-stone-700 mb-1"
              >Tema / Style</label
            >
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
            <Sparkles class="w-3.5 h-3.5 text-[#c29b38]" />
            <span
              >{isMatching
                ? "Memproses Perhitungan..."
                : "Jalankan Perhitungan Skor"}</span
            >
          </button>
        </div>
      </div>

      <!-- Results Column -->
      <div class="lg:col-span-2 space-y-4">
        {#if matchingResults === null}
          <div
            class="bg-white rounded-xl p-10 text-center border border-stone-200"
          >
            <Search class="w-8 h-8 text-stone-300 mx-auto mb-2" />
            <p class="text-xs font-semibold text-stone-800">
              Simulasi Matching Belum Dijalankan
            </p>
            <p class="text-[11px] text-stone-500 mt-1">
              Tentukan parameter di panel kiri lalu klik tombol perhitungan.
            </p>
          </div>
        {:else if matchingResults.length === 0}
          <div
            class="bg-white rounded-xl p-8 text-center border border-stone-200"
          >
            <p class="text-xs text-rose-700 font-semibold">
              Tidak ada vendor yang lolos kriteria batas minimum (Skor ≥
              50/100).
            </p>
            <p class="text-[11px] text-stone-500 mt-1">
              Sesuaikan alokasi budget atau tambahkan vendor baru pada kategori
              ini.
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

                  <div
                    class="flex flex-wrap gap-2 text-[11px] text-stone-500 mt-1 tabular-nums"
                  >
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

                <div
                  class="text-right flex items-center sm:flex-col sm:items-end justify-between w-full sm:w-auto"
                >
                  <div class="text-xl font-bold text-stone-900 tabular-nums">
                    {res.totalScore}<span
                      class="text-xs font-normal text-stone-400">/100</span
                    >
                  </div>
                  <span
                    class="text-[10px] font-medium px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded mt-1"
                  >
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

<!-- Modal Add Vendor -->
{#if showAddModal}
  <div
    class="fixed inset-0 bg-stone-900/40 flex items-center justify-center p-4 z-50"
  >
    <div
      class="bg-white rounded-xl max-w-lg w-full p-6 space-y-4 shadow-xl border border-stone-200 max-h-[90vh] overflow-y-auto"
    >
      <h3 class="font-bold text-sm text-stone-900">Tambah Vendor Baru</h3>
      <form onsubmit={handleAddVendor} class="space-y-3">
        <div>
          <label for="vn" class="block text-xs font-medium text-stone-700 mb-1"
            >Nama Vendor</label
          >
          <input
            id="vn"
            type="text"
            bind:value={vName}
            required
            placeholder="cth. Grand Ballroom Hotel"
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          />
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label
              for="vc"
              class="block text-xs font-medium text-stone-700 mb-1"
              >Kategori</label
            >
            <select
              id="vc"
              bind:value={vCategory}
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            >
              {#each categories as c}
                <option value={c.id}>{c.name}</option>
              {/each}
            </select>
          </div>
          <div>
            <label
              for="vs"
              class="block text-xs font-medium text-stone-700 mb-1"
              >Status Awal</label
            >
            <select
              id="vs"
              bind:value={vStatus}
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            >
              <option value="prospect">Prospect</option>
              <option value="contacted">Contacted</option>
              <option value="negotiating">Negotiating</option>
              <option value="booked">Booked</option>
            </select>
          </div>
        </div>

        <div>
          <label for="vl" class="block text-xs font-medium text-stone-700 mb-1"
            >Lokasi</label
          >
          <input
            id="vl"
            type="text"
            bind:value={vLocation}
            placeholder="cth. Jakarta Selatan"
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          />
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label
              for="vp1"
              class="block text-xs font-medium text-stone-700 mb-1"
              >Harga Minimum (Rp)</label
            >
            <input
              id="vp1"
              type="number"
              bind:value={vPriceMin}
              min="0"
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            />
          </div>
          <div>
            <label
              for="vp2"
              class="block text-xs font-medium text-stone-700 mb-1"
              >Harga Maksimum (Rp)</label
            >
            <input
              id="vp2"
              type="number"
              bind:value={vPriceMax}
              min="0"
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label
              for="vcap"
              class="block text-xs font-medium text-stone-700 mb-1"
              >Kapasitas Maksimal (Tamu)</label
            >
            <input
              id="vcap"
              type="number"
              bind:value={vCapacityMax}
              min="0"
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            />
          </div>
          <div>
            <label
              for="vstyle"
              class="block text-xs font-medium text-stone-700 mb-1"
              >Tema / Style</label
            >
            <input
              id="vstyle"
              type="text"
              bind:value={vEventStyle}
              placeholder="cth. Modern, Rustic"
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label
              for="vcp"
              class="block text-xs font-medium text-stone-700 mb-1"
              >Nomor Kontak WhatsApp</label
            >
            <input
              id="vcp"
              type="text"
              bind:value={vContactPhone}
              placeholder="0812xxxx"
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            />
          </div>
          <div>
            <label
              for="vcn"
              class="block text-xs font-medium text-stone-700 mb-1"
              >Nama PIC</label
            >
            <input
              id="vcn"
              type="text"
              bind:value={vContactName}
              placeholder="cth. Ibu Maya"
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            />
          </div>
        </div>

        <div class="flex justify-end space-x-2 pt-3">
          <button
            type="button"
            onclick={() => (showAddModal = false)}
            class="px-3 py-1.5 text-xs text-stone-600 rounded-lg border border-stone-200"
            >Batal</button
          >
          <button
            type="submit"
            disabled={isSubmitting}
            class="px-4 py-1.5 text-xs font-semibold text-white bg-stone-900 hover:bg-stone-800 rounded-lg"
            >Simpan Vendor</button
          >
        </div>
      </form>
    </div>
  </div>
{/if}
