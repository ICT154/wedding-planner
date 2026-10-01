<script lang="ts">
	import { formatRupiah } from '@wedding/shared-utils';
	import { invalidateAll } from '$app/navigation';

	let { data } = $props();

	let activeTab: 'list' | 'matching' = $state('list');
	let categoryFilter = $state('all');
	let showAddModal = $state(false);

	// Vendor Form
	let vName = $state('');
	let vCategory = $state('venue');
	let vLocation = $state('');
	let vPriceMin = $state<number | null>(null);
	let vPriceMax = $state<number | null>(null);
	let vCapacityMin = $state<number | null>(null);
	let vCapacityMax = $state<number | null>(null);
	let vServiceType = $state('indoor');
	let vEventStyle = $state('');
	let vContactName = $state('');
	let vContactPhone = $state('');
	let vStatus = $state('prospect');
	let vNotes = $state('');
	let isSubmitting = $state(false);

	// Matching Engine Form
	let mCategory = $state('venue');
	let mBudgetMax = $state(50000000);
	let mGuestCount = $state(300);
	let mLocation = $state('');
	let mStyle = $state('');
	let matchingResults = $state<any[] | null>(null);
	let isMatching = $state(false);

	const categories = [
		{ id: 'venue', name: 'Venue / Gedung' },
		{ id: 'catering', name: 'Katering' },
		{ id: 'decoration', name: 'Dekorasi' },
		{ id: 'wo', name: 'Wedding Organizer' },
		{ id: 'photography', name: 'Fotografi' },
		{ id: 'videography', name: 'Videografi' },
		{ id: 'mua', name: 'Makeup Artist (MUA)' },
		{ id: 'attire', name: 'Busana / Gaun' },
		{ id: 'invitation', name: 'Undangan' },
		{ id: 'entertainment', name: 'Musik & Hiburan' },
		{ id: 'mc', name: 'Master of Ceremony' },
		{ id: 'souvenir', name: 'Souvenir' },
		{ id: 'transportation', name: 'Transportasi' },
		{ id: 'other', name: 'Lainnya' },
	];

	async function handleAddVendor(e: SubmitEvent) {
		e.preventDefault();
		isSubmitting = true;
		try {
			const res = await fetch(`/api/weddings/${data.weddingId}/vendors`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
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
				vName = '';
				vLocation = '';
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
			if (mGuestCount) params.set('guestCount', mGuestCount.toString());
			if (mLocation) params.set('location', mLocation);
			if (mStyle) params.set('style', mStyle);

			const res = await fetch(`/api/weddings/${data.weddingId}/vendors/match?${params.toString()}`);
			if (res.ok) {
				const json = await res.json();
				matchingResults = json.data?.results || [];
			}
		} finally {
			isMatching = false;
		}
	}

	const filteredVendors = $derived(
		categoryFilter === 'all'
			? data.vendors
			: data.vendors.filter((v: any) => v.category === categoryFilter)
	);
</script>

<div class="space-y-6">
	<!-- Header -->
	<div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
		<div>
			<h1 class="text-2xl font-bold text-[#2d2a26]">Database & Matching Vendor</h1>
			<p class="text-xs text-[#7a7267] mt-1">
				Kelola daftar vendor dan gunakan scoring engine untuk menemukan vendor terbaik
			</p>
		</div>

		<div class="flex space-x-2">
			<button
				onclick={() => (activeTab = 'matching')}
				class="px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer {activeTab === 'matching'
					? 'bg-[#c29b38] text-white border-[#c29b38]'
					: 'bg-white text-[#2d2a26] border-[#d6cec3]'}"
			>
				🔍 Matching Engine
			</button>
			<button
				onclick={() => (activeTab = 'list')}
				class="px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer {activeTab === 'list'
					? 'bg-[#c29b38] text-white border-[#c29b38]'
					: 'bg-white text-[#2d2a26] border-[#d6cec3]'}"
			>
				📋 Daftar Vendor
			</button>
			<button
				onclick={() => (showAddModal = true)}
				class="px-4 py-2 bg-[#2d2a26] hover:bg-[#443e36] text-xs font-semibold text-white rounded-lg shadow-2xs transition-colors cursor-pointer"
			>
				+ Tambah Vendor
			</button>
		</div>
	</div>

	{#if activeTab === 'list'}
		<!-- Category Filter Pills -->
		<div class="flex space-x-2 overflow-x-auto pb-2 scrollbar-none">
			<button
				onclick={() => (categoryFilter = 'all')}
				class="px-3 py-1.5 text-xs font-semibold rounded-full whitespace-nowrap transition-colors {categoryFilter === 'all'
					? 'bg-[#2d2a26] text-white'
					: 'bg-white text-[#6b645c] border border-[#ede6dd] hover:bg-[#f5f0e9]'}"
			>
				Semua ({data.vendors.length})
			</button>
			{#each categories as cat}
				{@const count = data.vendors.filter((v: any) => v.category === cat.id).length}
				{#if count > 0}
					<button
						onclick={() => (categoryFilter = cat.id)}
						class="px-3 py-1.5 text-xs font-semibold rounded-full whitespace-nowrap transition-colors {categoryFilter === cat.id
							? 'bg-[#2d2a26] text-white'
							: 'bg-white text-[#6b645c] border border-[#ede6dd] hover:bg-[#f5f0e9]'}"
					>
						{cat.name} ({count})
					</button>
				{/if}
			{/each}
		</div>

		<!-- Vendor Cards Grid -->
		{#if filteredVendors.length === 0}
			<div class="bg-white rounded-xl p-8 text-center border border-[#ede6dd]">
				<p class="text-sm text-[#7a7267]">Belum ada vendor di kategori ini. Klik "+ Tambah Vendor" untuk memasukkan.</p>
			</div>
		{:else}
			<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
				{#each filteredVendors as v}
					<div class="bg-white rounded-xl border border-[#ede6dd] p-5 shadow-2xs hover:shadow-xs transition-shadow flex flex-col justify-between">
						<div>
							<div class="flex justify-between items-start">
								<div>
									<span class="text-[10px] font-bold uppercase tracking-wider text-[#c29b38]">
										{categories.find((c) => c.id === v.category)?.name || v.category}
									</span>
									<h3 class="font-bold text-base text-[#2d2a26] mt-0.5">{v.name}</h3>
								</div>
								<span class="text-[10px] font-bold px-2 py-0.5 rounded-full capitalize {v.status === 'booked'
									? 'bg-[#e8f5e9] text-[#2e7d32]'
									: v.status === 'negotiating'
									? 'bg-[#fff8e1] text-[#f57f17]'
									: 'bg-[#faf8f5] text-[#8a8175]'}">
									{v.status}
								</span>
							</div>

							{#if v.location}
								<div class="text-xs text-[#7a7267] mt-1.5 flex items-center">
									<span class="mr-1">📍</span> {v.location}
								</div>
							{/if}

							<div class="mt-3 py-2 border-y border-[#f5f0e9] text-xs space-y-1">
								<div class="flex justify-between">
									<span class="text-[#7a7267]">Kisaran Harga:</span>
									<span class="font-semibold text-[#2d2a26]">
										{#if v.priceMin || v.priceMax}
											{formatRupiah(v.priceMin || 0)} - {formatRupiah(v.priceMax || 0)}
										{:else}
											Belum dicatat
										{/if}
									</span>
								</div>
								{#if v.capacityMax}
									<div class="flex justify-between">
										<span class="text-[#7a7267]">Kapasitas:</span>
										<span class="font-medium text-[#2d2a26]">{v.capacityMin || 0} - {v.capacityMax} tamu</span>
									</div>
								{/if}
								{#if v.eventStyle}
									<div class="flex justify-between">
										<span class="text-[#7a7267]">Gaya:</span>
										<span class="font-medium text-[#2d2a26]">{v.eventStyle}</span>
									</div>
								{/if}
							</div>
						</div>

						<div class="mt-4 pt-2 flex justify-between items-center text-xs">
							{#if v.contactPhone}
								<a
									href="https://wa.me/{v.contactPhone.replace(/\D/g, '')}"
									target="_blank"
									class="text-[#2e7d32] font-semibold hover:underline flex items-center"
								>
									💬 {v.contactPhone}
								</a>
							{:else}
								<span class="text-[#8a8175] text-[11px]">Tidak ada kontak</span>
							{/if}

							{#if v.packages && v.packages.length > 0}
								<span class="text-[11px] bg-[#f4ece1] text-[#8a6820] font-medium px-2 py-0.5 rounded">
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
			<div class="bg-white rounded-xl p-5 border border-[#ede6dd] shadow-2xs h-fit space-y-4">
				<h2 class="font-bold text-sm text-[#2d2a26] flex items-center">
					<span class="mr-2">⚙️</span> Parameter Matching
				</h2>

				<div class="space-y-3">
					<div>
						<label for="mCat" class="block text-xs font-semibold text-[#4a453f] mb-1">Kategori Vendor</label>
						<select id="mCat" bind:value={mCategory} class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]">
							{#each categories as c}
								<option value={c.id}>{c.name}</option>
							{/each}
						</select>
					</div>

					<div>
						<label for="mBud" class="block text-xs font-semibold text-[#4a453f] mb-1">Budget Maksimal (Rp)</label>
						<input id="mBud" type="number" bind:value={mBudgetMax} min="0" step="5000000" class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]" />
					</div>

					<div>
						<label for="mGuests" class="block text-xs font-semibold text-[#4a453f] mb-1">Jumlah Tamu</label>
						<input id="mGuests" type="number" bind:value={mGuestCount} min="10" step="50" class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]" />
					</div>

					<div>
						<label for="mLoc" class="block text-xs font-semibold text-[#4a453f] mb-1">Lokasi Preferensi</label>
						<input id="mLoc" type="text" bind:value={mLocation} placeholder="cth. Jakarta Selatan" class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]" />
					</div>

					<div>
						<label for="mSty" class="block text-xs font-semibold text-[#4a453f] mb-1">Tema / Style</label>
						<input id="mSty" type="text" bind:value={mStyle} placeholder="cth. Modern / Garden" class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]" />
					</div>

					<button
						onclick={runMatching}
						disabled={isMatching}
						class="w-full py-2.5 bg-[#c29b38] hover:bg-[#a88229] text-white font-bold text-xs rounded-lg shadow-xs transition-colors cursor-pointer"
					>
						{isMatching ? 'Menghitung Skor...' : 'Jalankan Matching Engine ⚡'}
					</button>
				</div>
			</div>

			<!-- Results Column -->
			<div class="lg:col-span-2 space-y-4">
				{#if matchingResults === null}
					<div class="bg-white rounded-xl p-10 text-center border border-[#ede6dd]">
						<span class="text-4xl">🎯</span>
						<p class="text-sm font-semibold text-[#2d2a26] mt-3">Belum ada pencarian matching yang dijalankan.</p>
						<p class="text-xs text-[#7a7267] mt-1">Sesuaikan parameter di sebelah kiri dan klik "Jalankan Matching Engine".</p>
					</div>
				{:else if matchingResults.length === 0}
					<div class="bg-white rounded-xl p-8 text-center border border-[#ede6dd]">
						<p class="text-sm text-[#c62828] font-bold">Tidak ada vendor yang lolos kriteria minimum (Skor ≥ 50).</p>
						<p class="text-xs text-[#7a7267] mt-1">Coba naikkan budget maksimal atau tambahkan lebih banyak vendor pada database.</p>
					</div>
				{:else}
					<div class="space-y-3">
						<div class="text-xs font-bold text-[#6b645c]">
							Ditemukan {matchingResults.length} vendor yang sesuai (peringkat berdasarkan skor):
						</div>

						{#each matchingResults as res, idx}
							<div class="bg-white rounded-xl p-5 border border-[#ede6dd] shadow-2xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
								<div class="space-y-1">
									<div class="flex items-center space-x-2">
										<span class="w-6 h-6 rounded-full bg-[#f4ece1] text-[#8a6820] text-xs font-extrabold flex items-center justify-center">
											#{idx + 1}
										</span>
										<h3 class="font-bold text-base text-[#2d2a26]">{res.vendorName}</h3>
									</div>

									<div class="flex flex-wrap gap-2 text-[11px] text-[#7a7267] mt-1">
										<span>Lokasi: {res.breakdown.locationScore}/25</span>
										<span>•</span>
										<span>Harga: {res.breakdown.priceScore}/20</span>
										<span>•</span>
										<span>Event: {res.breakdown.eventTypeScore}/20</span>
										<span>•</span>
										<span>Style: {res.breakdown.styleScore}/15</span>
										<span>•</span>
										<span>Rating: {res.breakdown.ratingScore}/15</span>
									</div>
								</div>

								<div class="text-right flex items-center sm:flex-col sm:items-end justify-between w-full sm:w-auto">
									<div class="text-2xl font-extrabold text-[#c29b38]">{res.totalScore}<span class="text-xs text-[#8a8175]">/100</span></div>
									<span class="text-[10px] font-semibold px-2 py-0.5 bg-[#e8f5e9] text-[#2e7d32] rounded-full">
										Sangat Cocok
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
	<div class="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
		<div class="bg-white rounded-xl max-w-lg w-full p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
			<h3 class="font-bold text-base text-[#2d2a26]">Tambah Vendor Baru</h3>
			<form onsubmit={handleAddVendor} class="space-y-3">
				<div>
					<label for="vn" class="block text-xs font-semibold text-[#4a453f] mb-1">Nama Vendor</label>
					<input id="vn" type="text" bind:value={vName} required placeholder="cth. Grand Ballroom Hotel" class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]" />
				</div>

				<div class="grid grid-cols-2 gap-3">
					<div>
						<label for="vc" class="block text-xs font-semibold text-[#4a453f] mb-1">Kategori</label>
						<select id="vc" bind:value={vCategory} class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]">
							{#each categories as c}
								<option value={c.id}>{c.name}</option>
							{/each}
						</select>
					</div>
					<div>
						<label for="vs" class="block text-xs font-semibold text-[#4a453f] mb-1">Status Awal</label>
						<select id="vs" bind:value={vStatus} class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]">
							<option value="prospect">Prospect</option>
							<option value="contacted">Contacted</option>
							<option value="negotiating">Negotiating</option>
							<option value="booked">Booked</option>
						</select>
					</div>
				</div>

				<div>
					<label for="vl" class="block text-xs font-semibold text-[#4a453f] mb-1">Lokasi</label>
					<input id="vl" type="text" bind:value={vLocation} placeholder="cth. Jakarta Selatan" class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]" />
				</div>

				<div class="grid grid-cols-2 gap-3">
					<div>
						<label for="vp1" class="block text-xs font-semibold text-[#4a453f] mb-1">Harga Terendah (Rp)</label>
						<input id="vp1" type="number" bind:value={vPriceMin} min="0" class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]" />
					</div>
					<div>
						<label for="vp2" class="block text-xs font-semibold text-[#4a453f] mb-1">Harga Tertinggi (Rp)</label>
						<input id="vp2" type="number" bind:value={vPriceMax} min="0" class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]" />
					</div>
				</div>

				<div class="grid grid-cols-2 gap-3">
					<div>
						<label for="vcap" class="block text-xs font-semibold text-[#4a453f] mb-1">Kapasitas Maksimal (Tamu)</label>
						<input id="vcap" type="number" bind:value={vCapacityMax} min="0" class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]" />
					</div>
					<div>
						<label for="vstyle" class="block text-xs font-semibold text-[#4a453f] mb-1">Gaya / Tema</label>
						<input id="vstyle" type="text" bind:value={vEventStyle} placeholder="cth. Modern, Rustic" class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]" />
					</div>
				</div>

				<div class="grid grid-cols-2 gap-3">
					<div>
						<label for="vcp" class="block text-xs font-semibold text-[#4a453f] mb-1">Nomor WhatsApp</label>
						<input id="vcp" type="text" bind:value={vContactPhone} placeholder="0812xxxx" class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]" />
					</div>
					<div>
						<label for="vcn" class="block text-xs font-semibold text-[#4a453f] mb-1">Nama Kontak / PIC</label>
						<input id="vcn" type="text" bind:value={vContactName} placeholder="cth. Ibu Maya" class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]" />
					</div>
				</div>

				<div class="flex justify-end space-x-2 pt-3">
					<button type="button" onclick={() => (showAddModal = false)} class="px-3 py-1.5 text-xs text-[#7a7267] rounded-lg border border-[#d6cec3]">Batal</button>
					<button type="submit" disabled={isSubmitting} class="px-4 py-1.5 text-xs font-semibold text-white bg-[#c29b38] rounded-lg">Simpan Vendor</button>
				</div>
			</form>
		</div>
	</div>
{/if}
