<script lang="ts">
	import { formatRupiah } from '@wedding/shared-utils';
	import { invalidateAll } from '$app/navigation';

	let { data } = $props();
	const comp = $derived(data.comparisonData?.comparison);
	const record = $derived(data.comparisonData?.record);

	let showEditModal = $state(false);

	let packagePrice = $state(120000000);
	let includedStr = $state('Venue, Catering, Dekorasi, MUA, Dokumentasi, MC');
	let excludedStr = $state('Busana Pengantin, Souvenir, Undangan');
	let coordHours = $state('2.5');
	let userEffortDesc = $state('Hanya 1 meeting per 2 minggu dengan tim WO.');
	let isSubmitting = $state(false);

	$effect(() => {
		if (record) {
			packagePrice = record.packagePrice;
			includedStr = (record.includedServices as string[]).join(', ');
			excludedStr = (record.excludedServices as string[])?.join(', ') || '';
			coordHours = record.estimatedCoordHoursPerWeek || '2.5';
			userEffortDesc = record.userEffortDescription || '';
		}
	});

	async function handleSaveWo(e: SubmitEvent) {
		e.preventDefault();
		isSubmitting = true;
		try {
			const included = includedStr.split(',').map((s) => s.trim()).filter(Boolean);
			const excluded = excludedStr.split(',').map((s) => s.trim()).filter(Boolean);

			const res = await fetch(`/api/weddings/${data.weddingId}/wo-comparison`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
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
	<div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
		<div>
			<h1 class="text-2xl font-bold text-[#2d2a26]">Komparator WO / All-in vs DIY</h1>
			<p class="text-xs text-[#7a7267] mt-1">
				Perbandingan multi-dimensi objektif: Anggaran biaya, estimasi usaha/waktu, dan faktor risiko
			</p>
		</div>

		<button
			onclick={() => (showEditModal = true)}
			class="px-4 py-2 bg-[#c29b38] hover:bg-[#a88229] text-xs font-semibold text-white rounded-lg shadow-2xs transition-colors cursor-pointer"
		>
			⚙️ Atur Parameter Paket WO
		</button>
	</div>

	{#if !comp}
		<div class="bg-white rounded-xl p-8 text-center border border-[#ede6dd]">
			<p class="text-sm text-[#7a7267]">Data komparator belum siap.</p>
		</div>
	{:else}
		<!-- Difference Summary Banner -->
		<div class="bg-white rounded-2xl p-6 border border-[#ede6dd] shadow-2xs">
			<div class="grid grid-cols-1 md:grid-cols-3 gap-6 text-center divide-y md:divide-y-0 md:divide-x divide-[#ede6dd]">
				<div class="pt-2 md:pt-0">
					<div class="text-xs text-[#7a7267] font-medium">Selisih Biaya</div>
					<div class="text-2xl font-extrabold mt-1 {comp.comparison.costDifference > 0 ? 'text-[#2e7d32]' : 'text-[#c62828]'}">
						{comp.comparison.costDifference > 0
							? `DIY Lebih Hemat ${formatRupiah(comp.comparison.costDifference)}`
							: `WO Lebih Hemat ${formatRupiah(Math.abs(comp.comparison.costDifference))}`}
					</div>
					<div class="text-[11px] text-[#8a8175] mt-1">
						{comp.comparison.costDifference > 0 ? 'DIY memangkas margin WO' : 'Paket WO bundle lebih murah'}
					</div>
				</div>

				<div class="pt-4 md:pt-0 md:px-4">
					<div class="text-xs text-[#7a7267] font-medium">Selisih Waktu & Koordinasi</div>
					<div class="text-2xl font-extrabold mt-1 {comp.comparison.effortDifference > 0 ? 'text-[#c62828]' : 'text-[#2e7d32]'}">
						{comp.comparison.effortDifference > 0
							? `DIY Butuh +${comp.comparison.effortDifference} jam/minggu`
							: 'Effort seimbang'}
					</div>
					<div class="text-[11px] text-[#8a8175] mt-1">
						DIY membutuhkan komunikasi mandiri dengan setiap vendor
					</div>
				</div>

				<div class="pt-4 md:pt-0 md:px-4">
					<div class="text-xs text-[#7a7267] font-medium">Vendor yang Dikoordinasikan</div>
					<div class="text-2xl font-extrabold mt-1 text-[#2d2a26]">
						1 WO vs {comp.diy.vendorCount} Vendor DIY
					</div>
					<div class="text-[11px] text-[#8a8175] mt-1">
						Tingkat risiko DIY: <strong class="uppercase font-bold">{comp.diy.riskLevel}</strong>
					</div>
				</div>
			</div>
		</div>

		<!-- 2 Side-by-Side Comparison Columns -->
		<div class="grid grid-cols-1 md:grid-cols-2 gap-6">
			<!-- WO / All-in Card -->
			<div class="bg-white rounded-2xl border-2 border-[#c29b38]/30 p-6 shadow-xs flex flex-col justify-between">
				<div>
					<div class="flex justify-between items-center pb-3 border-b border-[#f2ece4]">
						<div>
							<span class="text-[11px] uppercase tracking-wider font-bold text-[#c29b38]">Opsi 1</span>
							<h2 class="text-lg font-bold text-[#2d2a26]">Wedding Organizer / All-In</h2>
						</div>
						<span class="text-2xl">👑</span>
					</div>

					<div class="mt-4 space-y-3">
						<div>
							<span class="text-xs text-[#7a7267]">Harga Paket All-in:</span>
							<div class="text-2xl font-black text-[#2d2a26] mt-0.5">{formatRupiah(comp.wo.packagePrice)}</div>
						</div>

						<div class="text-xs text-[#7a7267] space-y-1">
							<div>Koordinasi: <strong>{comp.wo.estimatedCoordHoursPerWeek} jam / minggu</strong></div>
							<div>Vendor yang Anda handle: <strong>1 kontak (Wedding Organizer)</strong></div>
						</div>

						<div class="pt-3 border-t border-[#f5f0e9]">
							<div class="text-xs font-semibold text-[#2d2a26] mb-2">Layanan yang Sudah Termasuk:</div>
							<div class="flex flex-wrap gap-1.5">
								{#each comp.wo.includedServices as s}
									<span class="text-[11px] px-2.5 py-1 bg-[#f4ece1] text-[#8a6820] font-medium rounded-md">
										✓ {s}
									</span>
								{/each}
							</div>
						</div>

						{#if comp.wo.excludedServices.length > 0}
							<div class="pt-2">
								<div class="text-xs font-semibold text-[#c62828] mb-1.5">Belum Termasuk (Biaya Tambahan):</div>
								<div class="flex flex-wrap gap-1.5">
									{#each comp.wo.excludedServices as s}
										<span class="text-[11px] px-2.5 py-1 bg-[#fdf2f0] text-[#c62828] font-medium rounded-md">
											✕ {s}
										</span>
									{/each}
								</div>
							</div>
						{/if}
					</div>
				</div>

				<div class="mt-6 pt-4 border-t border-[#f2ece4] text-xs text-[#8a8175] italic">
					💡 Cocok jika Anda dan pasangan memiliki kesibukan tinggi dan ingin ketenangan pikiran.
				</div>
			</div>

			<!-- DIY Card -->
			<div class="bg-white rounded-2xl border-2 border-[#ede6dd] p-6 shadow-xs flex flex-col justify-between">
				<div>
					<div class="flex justify-between items-center pb-3 border-b border-[#f2ece4]">
						<div>
							<span class="text-[11px] uppercase tracking-wider font-bold text-[#7a7267]">Opsi 2</span>
							<h2 class="text-lg font-bold text-[#2d2a26]">DIY (Atur Vendor Sendiri)</h2>
						</div>
						<span class="text-2xl">🛠️</span>
					</div>

					<div class="mt-4 space-y-3">
						<div>
							<span class="text-xs text-[#7a7267]">Total Estimasi Biaya Vendor:</span>
							<div class="text-2xl font-black text-[#2d2a26] mt-0.5">{formatRupiah(comp.diy.totalCost)}</div>
							<span class="text-[10px] text-[#8a8175]">(Dihitung dari seluruh item pada modul Budget)</span>
						</div>

						<div class="text-xs text-[#7a7267] space-y-1">
							<div>Koordinasi: <strong>&plusmn; {comp.diy.estimatedCoordHoursPerWeek} jam / minggu</strong></div>
							<div>Vendor yang harus dikontrol: <strong>{comp.diy.vendorCount} vendor independen</strong></div>
							<div>Task yang harus dikelola: <strong>{comp.diy.taskCount} task</strong></div>
						</div>

						<div class="pt-3 border-t border-[#f5f0e9]">
							<div class="text-xs font-semibold text-[#2d2a26] mb-1.5">Faktor Risiko DIY:</div>
							<ul class="text-xs text-[#7a7267] space-y-1 list-disc list-inside">
								<li>Miskomunikasi rundown antra vendor di hari H</li>
								<li>Kelelahan koordinasi menjelang hari H (H-1 bulan)</li>
								<li>Tanggung jawab troubleshooting hari H di tangan keluarga</li>
							</ul>
						</div>
					</div>
				</div>

				<div class="mt-6 pt-4 border-t border-[#f2ece4] text-xs text-[#8a8175] italic">
					💡 Cocok jika Anda ingin kontrol penuh atas detail vendor dan ingin menghemat anggaran.
				</div>
			</div>
		</div>
	{/if}
</div>

<!-- Modal Edit WO Parameters -->
{#if showEditModal}
	<div class="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
		<div class="bg-white rounded-xl max-w-lg w-full p-6 space-y-4 shadow-xl">
			<h3 class="font-bold text-base text-[#2d2a26]">Atur Parameter Paket WO / All-in</h3>
			<form onsubmit={handleSaveWo} class="space-y-3">
				<div>
					<label for="wp" class="block text-xs font-semibold text-[#4a453f] mb-1">Harga Total Paket WO (Rp)</label>
					<input id="wp" type="number" bind:value={packagePrice} min="0" required class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]" />
				</div>
				<div>
					<label for="wi" class="block text-xs font-semibold text-[#4a453f] mb-1">Layanan yang Termasuk (pisahkan dengan koma)</label>
					<input id="wi" type="text" bind:value={includedStr} required class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]" />
				</div>
				<div>
					<label for="we" class="block text-xs font-semibold text-[#4a453f] mb-1">Layanan yang Belum Termasuk (pisahkan dengan koma)</label>
					<input id="we" type="text" bind:value={excludedStr} class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]" />
				</div>
				<div>
					<label for="wh" class="block text-xs font-semibold text-[#4a453f] mb-1">Estimasi Jam Koordinasi per Minggu</label>
					<input id="wh" type="text" bind:value={coordHours} placeholder="cth. 2.5" class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]" />
				</div>
				<div class="flex justify-end space-x-2 pt-2">
					<button type="button" onclick={() => (showEditModal = false)} class="px-3 py-1.5 text-xs text-[#7a7267] rounded-lg border border-[#d6cec3]">Batal</button>
					<button type="submit" disabled={isSubmitting} class="px-4 py-1.5 text-xs font-semibold text-white bg-[#c29b38] rounded-lg">Simpan Komparator</button>
				</div>
			</form>
		</div>
	</div>
{/if}
