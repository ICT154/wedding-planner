<script lang="ts">
	import { formatRupiah, formatDateId } from '@wedding/shared-utils';

	let { data } = $props();
	const kpi = $derived(data.kpi);
</script>

<div class="space-y-6">
	{#if !kpi}
		<div class="bg-white rounded-xl p-8 text-center border border-[#ede6dd]">
			<p class="text-sm text-[#7a7267]">Data dashboard belum tersedia atau wedding date belum ditentukan.</p>
		</div>
	{:else}
		<!-- Header Countdown Card -->
		<div class="bg-gradient-to-r from-[#3b332b] via-[#54493e] to-[#6b5d4f] rounded-2xl p-6 sm:p-8 text-white shadow-md relative overflow-hidden">
			<div class="absolute -right-6 -bottom-6 opacity-10 text-9xl">💍</div>
			<div class="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
				<div>
					<span class="inline-block px-3 py-1 bg-[#c29b38]/30 border border-[#c29b38]/50 rounded-full text-xs font-semibold text-[#f5dfa6] mb-2">
						Countdown Hari H
					</span>
					<h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight">
						{formatDateId(kpi.weddingDate)}
					</h1>
					<p class="text-xs sm:text-sm text-stone-300 mt-1">
						{#if kpi.daysRemaining > 0}
							Tersisa <strong class="text-[#f5dfa6]">{kpi.daysRemaining} hari</strong> lagi menuju hari bahagia Anda!
						{:else if kpi.daysRemaining === 0}
							🎉 Hari ini adalah Hari Pernikahan Anda! Selamat berbahagia!
						{:else}
							Pernikahan telah terlaksana {Math.abs(kpi.daysRemaining)} hari yang lalu.
						{/if}
					</p>
				</div>

				<div class="bg-white/10 backdrop-blur-md rounded-xl p-4 text-center border border-white/15 min-w-[130px]">
					<div class="text-4xl font-extrabold text-[#f5dfa6]">{Math.max(0, kpi.daysRemaining)}</div>
					<div class="text-[11px] font-medium tracking-wide uppercase text-stone-300 mt-0.5">Hari Tersisa</div>
				</div>
			</div>
		</div>

		<!-- KPI 3-Column Highlights -->
		<div class="grid grid-cols-1 md:grid-cols-3 gap-5">
			<!-- 1. Budget Card -->
			<div class="bg-white rounded-xl p-5 border border-[#ede6dd] shadow-2xs hover:shadow-xs transition-shadow">
				<div class="flex items-center justify-between pb-3 border-b border-[#f2ece4]">
					<span class="text-xs font-bold text-[#8a8175] uppercase tracking-wider">Ringkasan Budget</span>
					<span class="text-xl">💰</span>
				</div>
				<div class="mt-3 space-y-2">
					<div class="flex justify-between items-baseline">
						<span class="text-xs text-[#7a7267]">Budget Terencana:</span>
						<span class="text-sm font-semibold text-[#2d2a26]">{formatRupiah(kpi.budget.planned)}</span>
					</div>
					<div class="flex justify-between items-baseline">
						<span class="text-xs text-[#7a7267]">Komitmen Deal:</span>
						<span class="text-sm font-semibold text-[#2d2a26]">{formatRupiah(kpi.budget.committed)}</span>
					</div>
					<div class="flex justify-between items-baseline">
						<span class="text-xs text-[#7a7267]">Telah Terbayar:</span>
						<span class="text-sm font-bold text-[#2e7d32]">{formatRupiah(kpi.budget.paid)}</span>
					</div>
					<div class="flex justify-between items-baseline">
						<span class="text-xs text-[#7a7267]">Sisa Pembayaran:</span>
						<span class="text-sm font-bold text-[#c29b38]">{formatRupiah(kpi.budget.remaining)}</span>
					</div>

					<div class="pt-2">
						<div class="flex justify-between text-xs mb-1">
							<span class="text-[#7a7267]">Persentase Terpakai</span>
							<span class="font-bold text-[#2d2a26]">{kpi.budget.percentageUsed}%</span>
						</div>
						<div class="w-full bg-[#f2ece4] rounded-full h-2 overflow-hidden">
							<div
								class="h-2 rounded-full transition-all {kpi.budget.percentageUsed > 100 ? 'bg-[#c62828]' : 'bg-[#c29b38]'}"
								style="width: {Math.min(100, kpi.budget.percentageUsed)}%"
							></div>
						</div>
					</div>

					{#if kpi.budget.variance > 0}
						<div class="text-[11px] text-[#c62828] bg-[#fdf2f0] p-1.5 rounded-md text-center font-medium">
							⚠️ Over budget sebesar {formatRupiah(kpi.budget.variance)}
						</div>
					{/if}
				</div>
			</div>

			<!-- 2. Tabungan Card -->
			<div class="bg-white rounded-xl p-5 border border-[#ede6dd] shadow-2xs hover:shadow-xs transition-shadow">
				<div class="flex items-center justify-between pb-3 border-b border-[#f2ece4]">
					<span class="text-xs font-bold text-[#8a8175] uppercase tracking-wider">Tabungan & Target</span>
					<span class="text-xl">📈</span>
				</div>
				<div class="mt-3 space-y-2">
					<div class="flex justify-between items-baseline">
						<span class="text-xs text-[#7a7267]">Tabungan Terkumpul:</span>
						<span class="text-sm font-bold text-[#2e7d32]">{formatRupiah(kpi.savings.currentSavings)}</span>
					</div>
					<div class="flex justify-between items-baseline">
						<span class="text-xs text-[#7a7267]">Target Total:</span>
						<span class="text-sm font-semibold text-[#2d2a26]">{formatRupiah(kpi.savings.savingsTarget)}</span>
					</div>
					<div class="flex justify-between items-baseline">
						<span class="text-xs text-[#7a7267]">Target Wajib Bulanan:</span>
						<span class="text-sm font-bold text-[#c29b38]">{formatRupiah(kpi.savings.requiredMonthlySaving)}/bln</span>
					</div>
					<div class="flex justify-between items-baseline">
						<span class="text-xs text-[#7a7267]">Sisa Waktu Menabung:</span>
						<span class="text-sm font-semibold text-[#2d2a26]">{kpi.savings.monthsRemaining} bulan</span>
					</div>

					<div class="pt-2">
						{#if kpi.savings.projectedShortfall > 0}
							<div class="text-[11px] text-[#c62828] bg-[#fdf2f0] p-2 rounded-md font-medium">
								⚠️ Proyeksi defisit tabungan sebesar <strong>{formatRupiah(kpi.savings.projectedShortfall)}</strong> pada hari H.
							</div>
						{:else}
							<div class="text-[11px] text-[#2e7d32] bg-[#f1f8f3] p-2 rounded-md font-medium">
								✅ Tabungan on-track! Surplus terproyeksi {formatRupiah(kpi.savings.projectedSurplus)}.
							</div>
						{/if}
					</div>
				</div>
			</div>

			<!-- 3. Tamu & Kehadiran Card -->
			<div class="bg-white rounded-xl p-5 border border-[#ede6dd] shadow-2xs hover:shadow-xs transition-shadow">
				<div class="flex items-center justify-between pb-3 border-b border-[#f2ece4]">
					<span class="text-xs font-bold text-[#8a8175] uppercase tracking-wider">Tamu & RSVP</span>
					<span class="text-xl">💌</span>
				</div>
				<div class="mt-3 space-y-2">
					<div class="flex justify-between items-baseline">
						<span class="text-xs text-[#7a7267]">Total Diundang:</span>
						<span class="text-sm font-semibold text-[#2d2a26]">{kpi.guests.totalInvited} orang</span>
					</div>
					<div class="flex justify-between items-baseline">
						<span class="text-xs text-[#2e7d32] font-medium">Konfirmasi Hadir:</span>
						<span class="text-sm font-bold text-[#2e7d32]">{kpi.guests.attending} orang</span>
					</div>
					<div class="flex justify-between items-baseline">
						<span class="text-xs text-[#c62828]">Tidak Hadir:</span>
						<span class="text-sm font-medium text-[#c62828]">{kpi.guests.notAttending} orang</span>
					</div>
					<div class="flex justify-between items-baseline">
						<span class="text-xs text-[#8a8175]">Belum RSVP:</span>
						<span class="text-sm font-medium text-[#8a8175]">{kpi.guests.pending} orang</span>
					</div>

					<div class="pt-2">
						<div class="flex justify-between text-xs mb-1">
							<span class="text-[#7a7267]">Respon RSVP</span>
							<span class="font-bold text-[#2d2a26]">{kpi.guests.rsvpResponseRate}%</span>
						</div>
						<div class="w-full bg-[#f2ece4] rounded-full h-2 overflow-hidden">
							<div class="bg-[#2e7d32] h-2 rounded-full transition-all" style="width: {kpi.guests.rsvpResponseRate}%"></div>
						</div>
					</div>

					<div class="text-[11px] text-[#7a7267] bg-[#faf8f5] p-2 rounded-md flex justify-between">
						<span>Checked-in Hari H:</span>
						<strong class="text-[#2d2a26]">{kpi.guests.checkedIn} orang</strong>
					</div>
				</div>
			</div>
		</div>

		<!-- 2-Column: Task Timeline & Upcoming Payments -->
		<div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
			<!-- Upcoming Deadlines -->
			<div class="bg-white rounded-xl p-5 border border-[#ede6dd] shadow-2xs">
				<div class="flex items-center justify-between pb-3 border-b border-[#f2ece4]">
					<div class="flex items-center space-x-2">
						<span class="text-lg">🗓️</span>
						<h2 class="text-sm font-bold text-[#2d2a26]">Deadline Task Terdekat</h2>
					</div>
					<span class="text-xs bg-[#f4ece1] text-[#8a6820] font-semibold px-2 py-0.5 rounded-full">
						{kpi.tasks.total - kpi.tasks.done} Sisa
					</span>
				</div>

				{#if kpi.upcomingDeadlines.length === 0}
					<p class="text-xs text-[#8a8175] py-6 text-center">Tidak ada task yang mendekati deadline dalam 30 hari ke depan.</p>
				{:else}
					<ul class="divide-y divide-[#f5f0e9] mt-2">
						{#each kpi.upcomingDeadlines as task}
							<li class="py-2.5 flex justify-between items-center text-xs">
								<div>
									<div class="font-semibold text-[#2d2a26]">{task.title}</div>
									<div class="text-[#8a8175] text-[11px]">Due: {task.dueDate}</div>
								</div>
								<span class="font-medium px-2 py-0.5 rounded-sm {task.daysUntilDue <= 3 ? 'bg-[#fdf2f0] text-[#c62828]' : 'bg-[#faf8f5] text-[#7a7267]'}">
									{task.daysUntilDue === 0 ? 'Hari ini!' : `${task.daysUntilDue} hari lagi`}
								</span>
							</li>
						{/each}
					</ul>
				{/if}
			</div>

			<!-- Payment Reminders -->
			<div class="bg-white rounded-xl p-5 border border-[#ede6dd] shadow-2xs">
				<div class="flex items-center justify-between pb-3 border-b border-[#f2ece4]">
					<div class="flex items-center space-x-2">
						<span class="text-lg">💳</span>
						<h2 class="text-sm font-bold text-[#2d2a26]">Pengingat Pembayaran Vendor</h2>
					</div>
					<span class="text-xs bg-[#fdf2f0] text-[#c62828] font-semibold px-2 py-0.5 rounded-full">
						{kpi.paymentReminders.length} Jatuh Tempo
					</span>
				</div>

				{#if kpi.paymentReminders.length === 0}
					<p class="text-xs text-[#8a8175] py-6 text-center">Tidak ada pembayaran vendor yang jatuh tempo dalam 14 hari ke depan.</p>
				{:else}
					<ul class="divide-y divide-[#f5f0e9] mt-2">
						{#each kpi.paymentReminders as pay}
							<li class="py-2.5 flex justify-between items-center text-xs">
								<div>
									<div class="font-semibold text-[#2d2a26]">{pay.budgetItemName}</div>
									<div class="text-[#c29b38] font-bold">{formatRupiah(pay.remainingPayment)}</div>
								</div>
								<div class="text-right">
									<div class="text-[11px] font-medium text-[#c62828]">Jatuh tempo: {pay.dueDate}</div>
									<div class="text-[10px] text-[#8a8175]">{pay.daysUntilDue} hari lagi</div>
								</div>
							</li>
						{/each}
					</ul>
				{/if}
			</div>
		</div>
	{/if}
</div>
