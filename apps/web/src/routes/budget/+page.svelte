<script lang="ts">
	import { formatRupiah } from '@wedding/shared-utils';
	import { invalidateAll } from '$app/navigation';

	let { data } = $props();

	// Modal states
	let showCategoryModal = $state(false);
	let showItemModal = $state(false);
	let showPaymentModal = $state(false);

	let selectedItem = $state<any>(null);

	// Category Form
	let newCatName = $state('');
	let newCatPlanned = $state(0);

	// Item Form
	let newItemCategoryId = $state('');
	let newItemName = $state('');
	let newItemPlanned = $state(0);
	let newItemNegotiated = $state<number | null>(null);
	let newItemVendorId = $state('');
	let newItemDueDate = $state('');
	let newItemNotes = $state('');

	// Payment Form
	let payAmount = $state(0);
	let payType: 'deposit' | 'installment' | 'full' = $state('deposit');
	let payDate = $state(new Date().toISOString().split('T')[0]);
	let payPayer = $state('');
	let payMethod = $state('Transfer Bank');
	let payNotes = $state('');
	let payOverride = $state(false);
	let payError = $state('');

	let isSubmitting = $state(false);

	async function handleCreateCategory(e: SubmitEvent) {
		e.preventDefault();
		isSubmitting = true;
		try {
			const res = await fetch(`/api/weddings/${data.weddingId}/budget/categories`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ name: newCatName, plannedAmount: newCatPlanned }),
			});
			if (res.ok) {
				showCategoryModal = false;
				newCatName = '';
				newCatPlanned = 0;
				await invalidateAll();
			}
		} finally {
			isSubmitting = false;
		}
	}

	async function handleCreateItem(e: SubmitEvent) {
		e.preventDefault();
		isSubmitting = true;
		try {
			const res = await fetch(`/api/weddings/${data.weddingId}/budget/items`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					categoryId: newItemCategoryId,
					name: newItemName,
					plannedCost: newItemPlanned,
					negotiatedCost: newItemNegotiated || undefined,
					vendorId: newItemVendorId || undefined,
					paymentDueDate: newItemDueDate || undefined,
					notes: newItemNotes || undefined,
				}),
			});
			if (res.ok) {
				showItemModal = false;
				newItemName = '';
				newItemPlanned = 0;
				newItemNegotiated = null;
				await invalidateAll();
			}
		} finally {
			isSubmitting = false;
		}
	}

	async function handleRecordPayment(e: SubmitEvent) {
		e.preventDefault();
		payError = '';
		isSubmitting = true;

		try {
			const res = await fetch(
				`/api/weddings/${data.weddingId}/budget/items/${selectedItem.id}/payments`,
				{
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({
						amount: payAmount,
						paymentType: payType,
						paymentDate: payDate,
						payer: payPayer || undefined,
						paymentMethod: payMethod || undefined,
						notes: payNotes || undefined,
						override: payOverride,
					}),
				}
			);

			const json = await res.json();
			if (!res.ok) {
				payError = json.error?.message || 'Gagal mencatat pembayaran';
				return;
			}

			showPaymentModal = false;
			selectedItem = null;
			payAmount = 0;
			payOverride = false;
			await invalidateAll();
		} finally {
			isSubmitting = false;
		}
	}

	function openPaymentModal(item: any) {
		selectedItem = item;
		payAmount = (item.negotiatedCost ?? item.plannedCost) - item.paidAmount;
		if (payAmount <= 0) payAmount = 1000000;
		payError = '';
		payOverride = false;
		showPaymentModal = true;
	}
</script>

<div class="space-y-6">
	<!-- Header & Actions -->
	<div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
		<div>
			<h1 class="text-2xl font-bold text-[#2d2a26]">Budget & Pengeluaran</h1>
			<p class="text-xs text-[#7a7267] mt-1">
				Kontrol penuh alokasi anggaran: Planned &rarr; Committed &rarr; Paid
			</p>
		</div>

		<div class="flex space-x-2">
			<button
				onclick={() => (showCategoryModal = true)}
				class="px-3 py-2 bg-white border border-[#d6cec3] text-xs font-semibold text-[#2d2a26] rounded-lg shadow-2xs hover:bg-[#f5f0e9] transition-colors cursor-pointer"
			>
				+ Kategori
			</button>
			<button
				onclick={() => {
					newItemCategoryId = data.categories[0]?.id || '';
					showItemModal = true;
				}}
				class="px-4 py-2 bg-[#c29b38] hover:bg-[#a88229] text-xs font-semibold text-white rounded-lg shadow-2xs transition-colors cursor-pointer"
			>
				+ Tambah Item Budget
			</button>
		</div>
	</div>

	<!-- Top Metric Summary Cards -->
	{#if data.summary}
		{@const s = data.summary.summary}
		<div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
			<div class="bg-white p-3.5 rounded-xl border border-[#ede6dd] shadow-2xs">
				<div class="text-[11px] text-[#7a7267]">Planned Budget</div>
				<div class="text-sm font-bold text-[#2d2a26] mt-0.5">{formatRupiah(s.planned)}</div>
			</div>
			<div class="bg-white p-3.5 rounded-xl border border-[#ede6dd] shadow-2xs">
				<div class="text-[11px] text-[#7a7267]">Committed (Deal)</div>
				<div class="text-sm font-bold text-[#2d2a26] mt-0.5">{formatRupiah(s.committed)}</div>
			</div>
			<div class="bg-white p-3.5 rounded-xl border border-[#ede6dd] shadow-2xs">
				<div class="text-[11px] text-[#2e7d32]">Paid (Terbayar)</div>
				<div class="text-sm font-bold text-[#2e7d32] mt-0.5">{formatRupiah(s.paid)}</div>
			</div>
			<div class="bg-white p-3.5 rounded-xl border border-[#ede6dd] shadow-2xs">
				<div class="text-[11px] text-[#c29b38]">Sisa Bayar</div>
				<div class="text-sm font-bold text-[#c29b38] mt-0.5">{formatRupiah(s.remaining)}</div>
			</div>
			<div class="bg-white p-3.5 rounded-xl border border-[#ede6dd] shadow-2xs">
				<div class="text-[11px] text-[#7a7267]">Dana Cadangan ({s.contingencyPercentage}%)</div>
				<div class="text-sm font-bold text-[#7a7267] mt-0.5">{formatRupiah(s.contingencyFund)}</div>
			</div>
			<div class="bg-white p-3.5 rounded-xl border border-[#ede6dd] shadow-2xs">
				<div class="text-[11px] {s.variance > 0 ? 'text-[#c62828]' : 'text-[#2e7d32]'}">Variance</div>
				<div class="text-sm font-bold {s.variance > 0 ? 'text-[#c62828]' : 'text-[#2e7d32]'} mt-0.5">
					{s.variance > 0 ? `+${formatRupiah(s.variance)}` : formatRupiah(s.variance)}
				</div>
			</div>
		</div>
	{/if}

	<!-- Budget Categories & Items Table -->
	<div class="space-y-6">
		{#if data.categories.length === 0}
			<div class="bg-white rounded-xl p-8 text-center border border-[#ede6dd]">
				<p class="text-sm text-[#7a7267]">Belum ada kategori budget. Buat kategori terlebih dahulu.</p>
			</div>
		{:else}
			{#each data.categories as cat}
				{@const catItems = data.items.filter((i: any) => i.categoryId === cat.id)}
				<div class="bg-white rounded-xl border border-[#ede6dd] shadow-2xs overflow-hidden">
					<div class="bg-[#faf8f5] px-5 py-3 border-b border-[#ede6dd] flex justify-between items-center">
						<div class="flex items-center space-x-2">
							<span class="font-bold text-sm text-[#2d2a26]">{cat.name}</span>
							<span class="text-xs text-[#8a8175]">({catItems.length} item)</span>
						</div>
						<div class="text-xs font-semibold text-[#6b645c]">
							Alokasi: {formatRupiah(cat.plannedAmount)}
						</div>
					</div>

					{#if catItems.length === 0}
						<div class="p-4 text-center text-xs text-[#8a8175]">
							Belum ada item di kategori ini.
						</div>
					{:else}
						<div class="overflow-x-auto">
							<table class="w-full text-left text-xs">
								<thead class="bg-[#fcfbf9] text-[#7a7267] border-b border-[#f2ece4] uppercase text-[10px]">
									<tr>
										<th class="px-5 py-2.5">Item</th>
										<th class="px-4 py-2.5">Planned</th>
										<th class="px-4 py-2.5">Deal/Committed</th>
										<th class="px-4 py-2.5">Paid</th>
										<th class="px-4 py-2.5">Sisa</th>
										<th class="px-4 py-2.5">Status</th>
										<th class="px-4 py-2.5 text-right">Aksi</th>
									</tr>
								</thead>
								<tbody class="divide-y divide-[#f5f0e9]">
									{#each catItems as item}
										{@const sisa = (item.negotiatedCost ?? item.plannedCost) - item.paidAmount}
										<tr class="hover:bg-[#faf8f5] transition-colors">
											<td class="px-5 py-3 font-semibold text-[#2d2a26]">
												{item.name}
												{#if item.isOverBudget}
													<span class="ml-1.5 px-1.5 py-0.5 bg-[#fdf2f0] text-[#c62828] text-[9px] rounded-sm font-bold">
														OVER
													</span>
												{/if}
											</td>
											<td class="px-4 py-3 text-[#7a7267]">{formatRupiah(item.plannedCost)}</td>
											<td class="px-4 py-3 font-medium text-[#2d2a26]">
												{item.negotiatedCost != null ? formatRupiah(item.negotiatedCost) : '-'}
											</td>
											<td class="px-4 py-3 font-bold text-[#2e7d32]">{formatRupiah(item.paidAmount)}</td>
											<td class="px-4 py-3 font-bold text-[#c29b38]">{formatRupiah(Math.max(0, sisa))}</td>
											<td class="px-4 py-3">
												<span class="px-2 py-0.5 rounded-full text-[10px] font-semibold {item.paymentStatus === 'paid'
													? 'bg-[#e8f5e9] text-[#2e7d32]'
													: item.paymentStatus === 'partial'
													? 'bg-[#fff8e1] text-[#f57f17]'
													: 'bg-[#faf8f5] text-[#8a8175]'}">
													{item.paymentStatus}
												</span>
											</td>
											<td class="px-4 py-3 text-right">
												<button
													onclick={() => openPaymentModal(item)}
													class="px-2.5 py-1 bg-[#f4ece1] text-[#8a6820] hover:bg-[#eadecc] font-semibold rounded-md text-[11px] transition-colors cursor-pointer"
												>
													+ Bayar
												</button>
											</td>
										</tr>
									{/each}
								</tbody>
							</table>
						</div>
					{/if}
				</div>
			{/each}
		{/if}
	</div>
</div>

<!-- Modal Create Category -->
{#if showCategoryModal}
	<div class="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
		<div class="bg-white rounded-xl max-w-sm w-full p-6 space-y-4 shadow-xl">
			<h3 class="font-bold text-base text-[#2d2a26]">Tambah Kategori Budget</h3>
			<form onsubmit={handleCreateCategory} class="space-y-3">
				<div>
					<label for="catName" class="block text-xs font-semibold text-[#4a453f] mb-1">Nama Kategori</label>
					<input
						id="catName"
						type="text"
						bind:value={newCatName}
						required
						placeholder="cth. Venue & Gedung"
						class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]"
					/>
				</div>
				<div>
					<label for="catPlan" class="block text-xs font-semibold text-[#4a453f] mb-1">Alokasi Anggaran (Rp)</label>
					<input
						id="catPlan"
						type="number"
						bind:value={newCatPlanned}
						min="0"
						required
						class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]"
					/>
				</div>
				<div class="flex justify-end space-x-2 pt-2">
					<button
						type="button"
						onclick={() => (showCategoryModal = false)}
						class="px-3 py-1.5 text-xs text-[#7a7267] rounded-lg border border-[#d6cec3]"
					>
						Batal
					</button>
					<button
						type="submit"
						disabled={isSubmitting}
						class="px-4 py-1.5 text-xs font-semibold text-white bg-[#c29b38] rounded-lg"
					>
						Simpan
					</button>
				</div>
			</form>
		</div>
	</div>
{/if}

<!-- Modal Create Item -->
{#if showItemModal}
	<div class="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
		<div class="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl">
			<h3 class="font-bold text-base text-[#2d2a26]">Tambah Item Pengeluaran</h3>
			<form onsubmit={handleCreateItem} class="space-y-3">
				<div>
					<label for="itemCat" class="block text-xs font-semibold text-[#4a453f] mb-1">Kategori</label>
					<select
						id="itemCat"
						bind:value={newItemCategoryId}
						required
						class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]"
					>
						{#each data.categories as c}
							<option value={c.id}>{c.name}</option>
						{/each}
					</select>
				</div>
				<div>
					<label for="itemName" class="block text-xs font-semibold text-[#4a453f] mb-1">Nama Item</label>
					<input
						id="itemName"
						type="text"
						bind:value={newItemName}
						required
						placeholder="cth. Sewa Gedung Resepsi"
						class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]"
					/>
				</div>
				<div class="grid grid-cols-2 gap-3">
					<div>
						<label for="itemPlan" class="block text-xs font-semibold text-[#4a453f] mb-1">Biaya Rencana (Rp)</label>
						<input
							id="itemPlan"
							type="number"
							bind:value={newItemPlanned}
							min="0"
							required
							class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]"
						/>
					</div>
					<div>
						<label for="itemDeal" class="block text-xs font-semibold text-[#4a453f] mb-1">Biaya Deal / DP (opsional)</label>
						<input
							id="itemDeal"
							type="number"
							bind:value={newItemNegotiated}
							min="0"
							placeholder="Jika sudah deal"
							class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]"
						/>
					</div>
				</div>
				<div>
					<label for="itemDue" class="block text-xs font-semibold text-[#4a453f] mb-1">Batas Waktu Pelunasan</label>
					<input
						id="itemDue"
						type="date"
						bind:value={newItemDueDate}
						class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]"
					/>
				</div>
				<div class="flex justify-end space-x-2 pt-2">
					<button
						type="button"
						onclick={() => (showItemModal = false)}
						class="px-3 py-1.5 text-xs text-[#7a7267] rounded-lg border border-[#d6cec3]"
					>
						Batal
					</button>
					<button
						type="submit"
						disabled={isSubmitting}
						class="px-4 py-1.5 text-xs font-semibold text-white bg-[#c29b38] rounded-lg"
					>
						Simpan Item
					</button>
				</div>
			</form>
		</div>
	</div>
{/if}

<!-- Modal Record Payment -->
{#if showPaymentModal && selectedItem}
	<div class="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
		<div class="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl">
			<div>
				<h3 class="font-bold text-base text-[#2d2a26]">Catat Pembayaran</h3>
				<p class="text-xs text-[#7a7267] mt-0.5">Item: {selectedItem.name}</p>
			</div>

			{#if payError}
				<div class="p-3 bg-[#fdf2f0] text-[#c62828] text-xs rounded-lg border border-[#f5c6cb]">
					⚠️ {payError}
				</div>
			{/if}

			<form onsubmit={handleRecordPayment} class="space-y-3">
				<div>
					<label for="payAmt" class="block text-xs font-semibold text-[#4a453f] mb-1">Nominal Pembayaran (Rp)</label>
					<input
						id="payAmt"
						type="number"
						bind:value={payAmount}
						min="1"
						required
						class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]"
					/>
				</div>
				<div class="grid grid-cols-2 gap-3">
					<div>
						<label for="payT" class="block text-xs font-semibold text-[#4a453f] mb-1">Tipe Pembayaran</label>
						<select id="payT" bind:value={payType} class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]">
							<option value="deposit">Deposit / DP</option>
							<option value="installment">Cicilan / Tahap</option>
							<option value="full">Pelunasan Penuh</option>
						</select>
					</div>
					<div>
						<label for="payD" class="block text-xs font-semibold text-[#4a453f] mb-1">Tanggal Bayar</label>
						<input id="payD" type="date" bind:value={payDate} required class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]" />
					</div>
				</div>
				<div>
					<label for="payP" class="block text-xs font-semibold text-[#4a453f] mb-1">Siapa yang Membayar (Payer)</label>
					<input id="payP" type="text" bind:value={payPayer} placeholder="cth. Mempelai Pria / Keluarga Wanita" class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]" />
				</div>

				<div class="p-3 bg-[#fbf6ec] rounded-lg border border-[#f5dfa6] flex items-start space-x-2">
					<input id="overrideCheck" type="checkbox" bind:checked={payOverride} class="mt-0.5" />
					<label for="overrideCheck" class="text-xs text-[#8a6820]">
						Konfirmasi override jika pembayaran ini melebihi harga deal yang direncanakan.
					</label>
				</div>

				<div class="flex justify-end space-x-2 pt-2">
					<button
						type="button"
						onclick={() => (showPaymentModal = false)}
						class="px-3 py-1.5 text-xs text-[#7a7267] rounded-lg border border-[#d6cec3]"
					>
						Batal
					</button>
					<button
						type="submit"
						disabled={isSubmitting}
						class="px-4 py-1.5 text-xs font-semibold text-white bg-[#2e7d32] hover:bg-[#1b5e20] rounded-lg"
					>
						Simpan Pembayaran
					</button>
				</div>
			</form>
		</div>
	</div>
{/if}
