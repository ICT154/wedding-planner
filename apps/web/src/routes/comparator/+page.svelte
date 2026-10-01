<script lang="ts">
  import { formatRupiah } from "@wedding/shared-utils";
  import { invalidateAll } from "$app/navigation";
  	import Scale from 'lucide-svelte/icons/scale';
	import Check from 'lucide-svelte/icons/check';
	import X from 'lucide-svelte/icons/x';
	import SlidersHorizontal from 'lucide-svelte/icons/sliders-horizontal';
	import ShieldAlert from 'lucide-svelte/icons/shield-alert';
	import Clock from 'lucide-svelte/icons/clock';
	import Users from 'lucide-svelte/icons/users';
	import ArrowRight from 'lucide-svelte/icons/arrow-right';

  let { data } = $props();
  const comp = $derived(data.comparisonData?.comparison);
  const record = $derived(data.comparisonData?.record);

  let showEditModal = $state(false);

  let packagePrice = $state(120000000);
  let includedStr = $state("Venue, Catering, Dekorasi, MUA, Dokumentasi, MC");
  let excludedStr = $state("Busana Pengantin, Souvenir, Undangan");
  let coordHours = $state("2.5");
  let userEffortDesc = $state("Hanya 1 meeting per 2 minggu dengan tim WO.");
  let isSubmitting = $state(false);

  $effect(() => {
    if (record) {
      packagePrice = record.packagePrice;
      includedStr = (record.includedServices as string[]).join(", ");
      excludedStr = (record.excludedServices as string[])?.join(", ") || "";
      coordHours = record.estimatedCoordHoursPerWeek || "2.5";
      userEffortDesc = record.userEffortDescription || "";
    }
  });

  async function handleSaveWo(e: SubmitEvent) {
    e.preventDefault();
    isSubmitting = true;
    try {
      const included = includedStr
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const excluded = excludedStr
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch(`/api/weddings/${data.weddingId}/wo-comparison`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packagePrice,
          includedServices: included,
          excludedServices: excluded,
          estimatedCoordHoursPerWeek: coordHours,
          userEffortDescription: userEffortDesc,
        }),
      });

      if (res.ok) {
        showEditModal = false;
        await invalidateAll();
      }
    } finally {
      isSubmitting = false;
    }
  }
</script>

<div class="space-y-6">
  <!-- Header -->
  <div
    class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
  >
    <div>
      <h1 class="text-2xl font-bold tracking-tight text-stone-900">
        Komparator Paket WO vs Mandiri (DIY)
      </h1>
      <p class="text-xs text-stone-500 mt-1">
        Analisis perbandingan biaya riil, alokasi waktu koordinasi, dan pemetaan
        faktor risiko
      </p>
    </div>

    <button
      onclick={() => (showEditModal = true)}
      class="inline-flex items-center gap-1.5 px-4 py-2 bg-stone-900 hover:bg-stone-800 text-xs font-semibold text-white rounded-lg shadow-2xs transition-colors cursor-pointer"
    >
      <SlidersHorizontal class="w-3.5 h-3.5" />
      <span>Konfigurasi Paket WO</span>
    </button>
  </div>

  {#if !comp}
    <div class="bg-white rounded-xl p-8 text-center border border-stone-200">
      <p class="text-sm text-stone-500">Data komparator belum tersedia.</p>
    </div>
  {:else}
    <!-- Difference Summary Banner -->
    <div class="bg-white rounded-xl p-6 border border-stone-200 shadow-2xs">
      <div
        class="grid grid-cols-1 md:grid-cols-3 gap-6 text-center divide-y md:divide-y-0 md:divide-x divide-stone-100"
      >
        <div class="pt-2 md:pt-0">
          <div class="text-xs text-stone-500 font-medium">
            Selisih Biaya Moneter
          </div>
          <div
            class="text-xl font-bold mt-1 tabular-nums {comp.comparison
              .costDifference > 0
              ? 'text-emerald-700'
              : 'text-rose-700'}"
          >
            {comp.comparison.costDifference > 0
              ? `DIY Lebih Hemat ${formatRupiah(comp.comparison.costDifference)}`
              : `WO Lebih Hemat ${formatRupiah(Math.abs(comp.comparison.costDifference))}`}
          </div>
          <div class="text-[11px] text-stone-400 mt-1">
            {comp.comparison.costDifference > 0
              ? "DIY memangkas margin koordinasi WO"
              : "Paket WO bundle lebih terjangkau"}
          </div>
        </div>

        <div class="pt-4 md:pt-0 md:px-4">
          <div class="text-xs text-stone-500 font-medium">
            Selisih Alokasi Waktu
          </div>
          <div
            class="text-xl font-bold mt-1 tabular-nums {comp.comparison
              .effortDifference > 0
              ? 'text-stone-900'
              : 'text-emerald-700'}"
          >
            {comp.comparison.effortDifference > 0
              ? `DIY Butuh +${comp.comparison.effortDifference} jam/minggu`
              : "Waktu koordinasi seimbang"}
          </div>
          <div class="text-[11px] text-stone-400 mt-1">
            DIY membutuhkan komunikasi mandiri dengan setiap vendor
          </div>
        </div>

        <div class="pt-4 md:pt-0 md:px-4">
          <div class="text-xs text-stone-500 font-medium">
            Jumlah Vendor Terkelola
          </div>
          <div class="text-xl font-bold mt-1 text-stone-900 tabular-nums">
            1 WO vs {comp.diy.vendorCount} Vendor DIY
          </div>
          <div class="text-[11px] text-stone-400 mt-1">
            Tingkat risiko DIY: <strong
              class="uppercase font-semibold text-stone-700"
              >{comp.diy.riskLevel}</strong
            >
          </div>
        </div>
      </div>
    </div>

    <!-- 2 Side-by-Side Comparison Columns -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <!-- WO / All-in Card -->
      <div
        class="bg-white rounded-xl border border-stone-300 p-6 shadow-2xs flex flex-col justify-between"
      >
        <div>
          <div
            class="flex justify-between items-center pb-3 border-b border-stone-100"
          >
            <div>
              <span
                class="text-[10px] uppercase tracking-wider font-semibold text-stone-400"
                >Pilihan 1</span
              >
              <h2 class="text-base font-bold text-stone-900">
                Wedding Organizer All-In
              </h2>
            </div>
            <span
              class="text-xs font-semibold px-2 py-0.5 rounded bg-stone-100 text-stone-700"
              >All-in-One</span
            >
          </div>

          <div class="mt-4 space-y-3.5">
            <div>
              <span class="text-xs text-stone-500"
                >Harga Paket Keseluruhan:</span
              >
              <div
                class="text-2xl font-bold text-stone-900 mt-0.5 tabular-nums"
              >
                {formatRupiah(comp.wo.packagePrice)}
              </div>
            </div>

            <div class="text-xs text-stone-600 space-y-1.5 pt-1">
              <div class="flex items-center gap-1.5">
                <Clock class="w-3.5 h-3.5 text-stone-400" />
                <span
                  >Waktu Koordinasi: <strong
                    >{comp.wo.estimatedCoordHoursPerWeek} jam / minggu</strong
                  ></span
                >
              </div>
              <div class="flex items-center gap-1.5">
                <Users class="w-3.5 h-3.5 text-stone-400" />
                <span
                  >Titik Komunikasi: <strong>1 kontak utama (Tim WO)</strong
                  ></span
                >
              </div>
            </div>

            <div class="pt-3 border-t border-stone-100">
              <div class="text-xs font-medium text-stone-700 mb-2">
                Layanan yang Sudah Termasuk:
              </div>
              <div class="flex flex-wrap gap-1.5">
                {#each comp.wo.includedServices as s}
                  <span
                    class="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 bg-stone-50 border border-stone-200 text-stone-700 rounded"
                  >
                    <Check class="w-3 h-3 text-emerald-600" />
                    <span>{s}</span>
                  </span>
                {/each}
              </div>
            </div>

            {#if comp.wo.excludedServices.length > 0}
              <div class="pt-2">
                <div class="text-xs font-medium text-stone-700 mb-1.5">
                  Layanan di Luar Paket (Biaya Ekstra):
                </div>
                <div class="flex flex-wrap gap-1.5">
                  {#each comp.wo.excludedServices as s}
                    <span
                      class="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 bg-rose-50/50 border border-rose-200 text-rose-700 rounded"
                    >
                      <X class="w-3 h-3 text-rose-500" />
                      <span>{s}</span>
                    </span>
                  {/each}
                </div>
              </div>
            {/if}
          </div>
        </div>

        <div class="mt-6 pt-3 border-t border-stone-100 text-xs text-stone-500">
          Rekomendasi untuk pasangan dengan waktu luang terbatas yang
          memprioritaskan efisiensi koordinasi.
        </div>
      </div>

      <!-- DIY Card -->
      <div
        class="bg-white rounded-xl border border-stone-200 p-6 shadow-2xs flex flex-col justify-between"
      >
        <div>
          <div
            class="flex justify-between items-center pb-3 border-b border-stone-100"
          >
            <div>
              <span
                class="text-[10px] uppercase tracking-wider font-semibold text-stone-400"
                >Pilihan 2</span
              >
              <h2 class="text-base font-bold text-stone-900">
                Koordinasi Mandiri (DIY)
              </h2>
            </div>
            <span
              class="text-xs font-semibold px-2 py-0.5 rounded bg-stone-100 text-stone-700"
              >Custom</span
            >
          </div>

          <div class="mt-4 space-y-3.5">
            <div>
              <span class="text-xs text-stone-500"
                >Estimasi Total Biaya Vendor:</span
              >
              <div
                class="text-2xl font-bold text-stone-900 mt-0.5 tabular-nums"
              >
                {formatRupiah(comp.diy.totalCost)}
              </div>
              <span class="text-[10px] text-stone-400"
                >(Akumulasi dari seluruh item di modul Budget)</span
              >
            </div>

            <div class="text-xs text-stone-600 space-y-1.5 pt-1">
              <div class="flex items-center gap-1.5">
                <Clock class="w-3.5 h-3.5 text-stone-400" />
                <span
                  >Waktu Koordinasi: <strong
                    >&plusmn; {comp.diy.estimatedCoordHoursPerWeek} jam / minggu</strong
                  ></span
                >
              </div>
              <div class="flex items-center gap-1.5">
                <Users class="w-3.5 h-3.5 text-stone-400" />
                <span
                  >Vendor yang Ditangani: <strong
                    >{comp.diy.vendorCount} vendor independen</strong
                  ></span
                >
              </div>
            </div>

            <div class="pt-3 border-t border-stone-100">
              <div class="text-xs font-medium text-stone-700 mb-1.5">
                Faktor Risiko yang Perlu Diantisipasi:
              </div>
              <ul
                class="text-xs text-stone-600 space-y-1 list-disc list-inside"
              >
                <li>
                  Sinkronisasi jadwal rundown teknis antra vendor di hari H
                </li>
                <li>Beban koordinasi teknis di minggu menjelang hari H</li>
                <li>
                  Penanganan kendala darurat di venue memerlukan panitia
                  keluarga yang sigap
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div class="mt-6 pt-3 border-t border-stone-100 text-xs text-stone-500">
          Rekomendasi untuk pasangan yang menghendaki keleluasaan kurasi setiap
          vendor secara independen.
        </div>
      </div>
    </div>
  {/if}
</div>

<!-- Modal Edit WO Parameters -->
{#if showEditModal}
  <div
    class="fixed inset-0 bg-stone-900/40 flex items-center justify-center p-4 z-50"
  >
    <div
      class="bg-white rounded-xl max-w-lg w-full p-6 space-y-4 shadow-xl border border-stone-200"
    >
      <h3 class="font-bold text-sm text-stone-900">
        Konfigurasi Parameter Paket WO
      </h3>
      <form onsubmit={handleSaveWo} class="space-y-3">
        <div>
          <label for="wp" class="block text-xs font-medium text-stone-700 mb-1"
            >Harga Total Paket WO (Rp)</label
          >
          <input
            id="wp"
            type="number"
            bind:value={packagePrice}
            min="0"
            required
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          />
        </div>
        <div>
          <label for="wi" class="block text-xs font-medium text-stone-700 mb-1"
            >Layanan yang Termasuk (pisahkan dengan koma)</label
          >
          <input
            id="wi"
            type="text"
            bind:value={includedStr}
            required
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          />
        </div>
        <div>
          <label for="we" class="block text-xs font-medium text-stone-700 mb-1"
            >Layanan yang Belum Termasuk (pisahkan dengan koma)</label
          >
          <input
            id="we"
            type="text"
            bind:value={excludedStr}
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          />
        </div>
        <div>
          <label for="wh" class="block text-xs font-medium text-stone-700 mb-1"
            >Estimasi Jam Koordinasi per Minggu</label
          >
          <input
            id="wh"
            type="text"
            bind:value={coordHours}
            placeholder="cth. 2.5"
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          />
        </div>
        <div class="flex justify-end space-x-2 pt-2">
          <button
            type="button"
            onclick={() => (showEditModal = false)}
            class="px-3 py-1.5 text-xs text-stone-600 rounded-lg border border-stone-200"
            >Batal</button
          >
          <button
            type="submit"
            disabled={isSubmitting}
            class="px-4 py-1.5 text-xs font-semibold text-white bg-stone-900 hover:bg-stone-800 rounded-lg"
            >Simpan</button
          >
        </div>
      </form>
    </div>
  </div>
{/if}
