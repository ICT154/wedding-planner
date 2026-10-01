<script lang="ts">
	import { formatRupiah, calculateMonthlyDeviation } from '@wedding/shared-utils';
	import { invalidateAll } from '$app/navigation';

	let { data } = $props();
	const goalData = $derived(data.goalData);

	let showGoalModal = $state(false);
	let showTxModal = $state(false);

	// Goal Form
	let targetInput = $state(100000000);
	let currentInput = $state(10000000);
	let startDateInput = $state(new Date().toISOString().split('T')[0]);

	// Transaction Form
	let txMonth = $state(new Date().toISOString().slice(0, 7) + '-01');
	let txTarget = $state(0);
	let txActual = $state(0);
	let txNotes = $state('');

	let isSubmitting = $state(false);

	async function handleSaveGoal(e: SubmitEvent) {
		e.preventDefault();
		isSubmitting = true;
		try {
			const res = await fetch(`/api/weddings/${data.weddingId}/savings`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					savingsTarget: targetInput,
					currentSavings: currentInput,
					startDate: startDateInput,
				}),
			});
			if (res.ok) {
				showGoalModal = false;
				await invalidateAll();
			}
		} finally {
			isSubmitting = false;
		}
	}

	async function handleSaveTx(e: SubmitEvent) {
		e.preventDefault();
		isSubmitting = true;
		try {
			const res = await fetch(`/api/weddings/${data.weddingId}/savings/transactions`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					transactionMonth: txMonth,
					targetAmount: txTarget,
					actualAmount: txActual,
					notes: txNotes || undefined,
				}),
			});
			if (res.ok) {
				showTxModal = false;
				txNotes = '';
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
			<h1 class="text-2xl font-bold text-[#2d2a26]">Tabungan & Target Bulanan</h1>
			<p class="text-xs text-[#7a7267] mt-1">
				Simulasi & pelacak deviasi tabungan menuju pernikahan impian Anda
			</p>
		</div>

		<div class="flex space-x-2">
			<button
				onclick={() => {
					if (goalData?.goal) {
						targetInput = goalData.goal.savingsTarget;
						currentInput = goalData.goal.currentSavings;
					}
					showGoalModal = true;
				}}
				class="px-3 py-2 bg-white border border-[#d6cec3] text-xs font-semibold text-[#2d2a26] rounded-lg shadow-2xs hover:bg-[#f5f0e9] transition-colors cursor-pointer"
			>
				⚙️ Atur Target Tabungan
			</button>
			{#if goalData?.goal}
				<button
					onclick={() => {
						txTarget = goalData.calculation?.requiredMonthlySaving || 5000000;
						txActual = txTarget;
						showTxModal = true;
					}}
					class="px-4 py-2 bg-[#c29b38] hover:bg-[#a88229] text-xs font-semibold text-white rounded-lg shadow-2xs transition-colors cursor-pointer"
				>
					+ Catat Tabungan Bulan Ini
				</button>
			{/if}
		</div>
	</div>

	{#if !goalData?.goal}
		<div class="bg-white rounded-2xl p-10 text-center border border-[#ede6dd] max-w-lg mx-auto shadow-2xs">
			<span class="text-5xl">🎯</span>
			<h2 class="text-lg font-bold text-[#2d2a26] mt-4">Belum Ada Target Tabungan</h2>
			<p class="text-xs text-[#7a7267] mt-2 mb-6">
				Tentukan target total dana yang ingin Anda kumpulkan dan sistem akan menghitung target bulanan secara otomatis.
			</p>
			<button
				onclick={() => (showGoalModal = true)}
				class="px-5 py-2.5 bg-[#c29b38] hover:bg-[#a88229] text-white text-xs font-bold rounded-lg shadow-xs cursor-pointer"
			>
				Mulai Buat Target Tabungan
			</button>
		</div>
	{:else}
		{@const calc = goalData.calculation}

		<!-- Metric Grid -->
		<div class="grid grid-cols-2 md:grid-cols-4 gap-4">
			<div class="bg-white p-4 rounded-xl border border-[#ede6dd] shadow-2xs">
				<div class="text-[11px] text-[#7a7267]">Target Tabungan Total</div>
				<div class="text-lg font-extrabold text-[#2d2a26] mt-1">{formatRupiah(calc.savingsTarget)}</div>
				<div class="text-[10px] text-[#8a8175] mt-0.5">Sisa target: {formatRupiah(calc.remainingTarget)}</div>
			</div>

			<div class="bg-white p-4 rounded-xl border border-[#ede6dd] shadow-2xs">
				<div class="text-[11px] text-[#2e7d32]">Tabungan Saat Ini</div>
				<div class="text-lg font-extrabold text-[#2e7d32] mt-1">{formatRupiah(calc.currentSavings)}</div>
				<div class="text-[10px] text-[#8a8175] mt-0.5">
					{calc.savingsTarget > 0 ? Math.round((calc.currentSavings / calc.savingsTarget) * 100) : 0}% tercapai
				</div>
			</div>

			<div class="bg-white p-4 rounded-xl border border-[#ede6dd] shadow-2xs">
				<div class="text-[11px] text-[#c29b38]">Wajib Nabung / Bulan</div>
				<div class="text-lg font-extrabold text-[#c29b38] mt-1">{formatRupiah(calc.requiredMonthlySaving)}</div>
				<div class="text-[10px] text-[#8a8175] mt-0.5">Sisa waktu: {calc.monthsRemaining} bulan</div>
			</div>

			<div class="bg-white p-4 rounded-xl border border-[#ede6dd] shadow-2xs">
				<div class="text-[11px] {calc.projectedShortfall > 0 ? 'text-[#c62828]' : 'text-[#2e7d32]'}">
					Proyeksi Akhir
				</div>
				<div class="text-lg font-extrabold {calc.projectedShortfall > 0 ? 'text-[#c62828]' : 'text-[#2e7d32]'} mt-1">
					{formatRupiah(calc.projectedFinalSavings)}
				</div>
				<div class="text-[10px] font-semibold mt-0.5 {calc.projectedShortfall > 0 ? 'text-[#c62828]' : 'text-[#2e7d32]'}">
					{calc.projectedShortfall > 0 ? `Defisit ${formatRupiah(calc.projectedShortfall)}` : `Surplus ${formatRupiah(calc.projectedSurplus)}`}
				</div>
			</div>
		</div>

		<!-- Monthly Transactions Table -->
		<div class="bg-white rounded-xl border border-[#ede6dd] shadow-2xs overflow-hidden">
			<div class="bg-[#faf8f5] px-5 py-3 border-b border-[#ede6dd] flex justify-between items-center">
				<h2 class="font-bold text-sm text-[#2d2a26]">Riwayat & Deviasi Tabungan Bulanan</h2>
				<span class="text-xs text-[#8a8175]">
					Rata-rata menabung: <strong>{formatRupiah(calc.averageMonthlySaving)}/bln</strong>
				</span>
			</div>

			{#if goalData.transactions.length === 0}
				<div class="p-8 text-center text-xs text-[#8a8175]">
					Belum ada riwayat setoran bulanan. Klik "Catat Tabungan Bulan Ini" untuk memulai.
				</div>
			{:else}
				<div class="overflow-x-auto">
					<table class="w-full text-left text-xs">
						<thead class="bg-[#fcfbf9] text-[#7a7267] border-b border-[#f2ece4] uppercase text-[10px]">
							<tr>
								<th class="px-5 py-2.5">Bulan</th>
								<th class="px-4 py-2.5">Target</th>
								<th class="px-4 py-2.5">Aktual Disimpan</th>
								<th class="px-4 py-2.5">Deviasi</th>
								<th class="px-4 py-2.5">Catatan</th>
							</tr>
						</thead>
						<tbody class="divide-y divide-[#f5f0e9]">
							{#each goalData.transactions as tx}
								{@const dev = calculateMonthlyDeviation(tx.actualAmount, tx.targetAmount)}
								<tr class="hover:bg-[#faf8f5] transition-colors">
									<td class="px-5 py-3 font-semibold text-[#2d2a26]">
										{new Date(tx.transactionMonth).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}
									</td>
									<td class="px-4 py-3 text-[#7a7267]">{formatRupiah(tx.targetAmount)}</td>
									<td class="px-4 py-3 font-bold text-[#2d2a26]">{formatRupiah(tx.actualAmount)}</td>
									<td class="px-4 py-3 font-bold {dev >= 0 ? 'text-[#2e7d32]' : 'text-[#c62828]'}">
										{dev >= 0 ? `+${formatRupiah(dev)}` : formatRupiah(dev)}
										{#if dev < 0}
											<span class="text-[10px] ml-1 px-1 py-0.5 bg-[#fdf2f0] text-[#c62828] rounded">Di bawah target</span>
										{/if}
									</td>
									<td class="px-4 py-3 text-[#8a8175]">{tx.notes || '-'}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{/if}
		</div>
	{/if}
</div>

<!-- Modal Target Tabungan -->
{#if showGoalModal}
	<div class="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
		<div class="bg-white rounded-xl max-w-sm w-full p-6 space-y-4 shadow-xl">
			<h3 class="font-bold text-base text-[#2d2a26]">Konfigurasi Target Tabungan</h3>
			<form onsubmit={handleSaveGoal} class="space-y-3">
				<div>
					<label for="gTarget" class="block text-xs font-semibold text-[#4a453f] mb-1">Target Total Tabungan (Rp)</label>
					<input id="gTarget" type="number" bind:value={targetInput} min="1" required class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]" />
				</div>
				<div>
					<label for="gCurrent" class="block text-xs font-semibold text-[#4a453f] mb-1">Saldo Tabungan Saat Ini (Rp)</label>
					<input id="gCurrent" type="number" bind:value={currentInput} min="0" required class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]" />
				</div>
				<div>
					<label for="gStart" class="block text-xs font-semibold text-[#4a453f] mb-1">Tanggal Mulai Menabung</label>
					<input id="gStart" type="date" bind:value={startDateInput} required class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]" />
				</div>
				<div class="flex justify-end space-x-2 pt-2">
					<button type="button" onclick={() => (showGoalModal = false)} class="px-3 py-1.5 text-xs text-[#7a7267] rounded-lg border border-[#d6cec3]">Batal</button>
					<button type="submit" disabled={isSubmitting} class="px-4 py-1.5 text-xs font-semibold text-white bg-[#c29b38] rounded-lg">Simpan</button>
				</div>
			</form>
		</div>
	</div>
{/if}

<!-- Modal Catat Tabungan Bulanan -->
{#if showTxModal}
	<div class="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
		<div class="bg-white rounded-xl max-w-sm w-full p-6 space-y-4 shadow-xl">
			<h3 class="font-bold text-base text-[#2d2a26]">Catat Tabungan Bulanan</h3>
			<form onsubmit={handleSaveTx} class="space-y-3">
				<div>
					<label for="txM" class="block text-xs font-semibold text-[#4a453f] mb-1">Bulan Transaksi</label>
					<input id="txM" type="date" bind:value={txMonth} required class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]" />
				</div>
				<div>
					<label for="txT" class="block text-xs font-semibold text-[#4a453f] mb-1">Target Bulan Ini (Rp)</label>
					<input id="txT" type="number" bind:value={txTarget} min="0" required class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]" />
				</div>
				<div>
					<label for="txA" class="block text-xs font-semibold text-[#4a453f] mb-1">Jumlah Aktual Ditabung (Rp)</label>
					<input id="txA" type="number" bind:value={txActual} min="0" required class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]" />
				</div>
				<div>
					<label for="txN" class="block text-xs font-semibold text-[#4a453f] mb-1">Catatan</label>
					<input id="txN" type="text" bind:value={txNotes} placeholder="cth. Bonus kantor / THR" class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]" />
				</div>
				<div class="flex justify-end space-x-2 pt-2">
					<button type="button" onclick={() => (showTxModal = false)} class="px-3 py-1.5 text-xs text-[#7a7267] rounded-lg border border-[#d6cec3]">Batal</button>
					<button type="submit" disabled={isSubmitting} class="px-4 py-1.5 text-xs font-semibold text-white bg-[#2e7d32] rounded-lg">Simpan Tabungan</button>
				</div>
			</form>
		</div>
	</div>
{/if}
