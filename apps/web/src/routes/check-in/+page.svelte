<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { onMount } from 'svelte';

	let { data } = $props();
	const stats = $derived(data.stats);

	let scanToken = $state('');
	let manualSearch = $state('');
	let checkInResult = $state<any>(null);
	let isProcessing = $state(false);

	// Duplicate override state
	let showOverrideConfirm = $state(false);
	let overrideReason = $state('');

	// Offline queue
	let offlineQueue = $state<Array<{ token: string; timestamp: string }>>([]);
	let isOnline = $state(true);

	onMount(() => {
		isOnline = navigator.onLine;
		window.addEventListener('online', handleOnline);
		window.addEventListener('offline', () => (isOnline = false));

		const saved = localStorage.getItem('wedding_offline_checkins');
		if (saved) {
			try {
				offlineQueue = JSON.parse(saved);
			} catch {}
		}
	});

	async function handleOnline() {
		isOnline = true;
		if (offlineQueue.length > 0) {
			await syncOfflineQueue();
		}
	}

	async function syncOfflineQueue() {
		if (offlineQueue.length === 0) return;
		try {
			const res = await fetch('/api/check-in/sync-offline', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					weddingId: data.weddingId,
					items: offlineQueue,
				}),
			});
			if (res.ok) {
				offlineQueue = [];
				localStorage.removeItem('wedding_offline_checkins');
				await invalidateAll();
			}
		} catch {}
	}

	async function handleQrCheckIn(override = false) {
		const token = scanToken.trim();
		if (!token) return;
		isProcessing = true;
		checkInResult = null;

		// Offline degradation mode
		if (!navigator.onLine) {
			const record = { token, timestamp: new Date().toISOString() };
			offlineQueue = [...offlineQueue, record];
			localStorage.setItem('wedding_offline_checkins', JSON.stringify(offlineQueue));
			checkInResult = {
				status: 'checked_in',
				message: 'Tersimpan di antrian offline! Akan disinkronkan saat online kembali.',
				guestGroup: { name: 'Tamu (Offline)', attendeesCount: 1 },
			};
			scanToken = '';
			isProcessing = false;
			return;
		}

		try {
			const res = await fetch('/api/check-in', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					token,
					weddingId: data.weddingId,
					deviceInfo: navigator.userAgent,
					override,
					overrideReason: override ? overrideReason || 'Override oleh resepsionis' : undefined,
				}),
			});

			const json = await res.json();
			checkInResult = json.data;

			if (checkInResult?.status === 'already_checked_in') {
				showOverrideConfirm = true;
			} else {
				showOverrideConfirm = false;
				scanToken = '';
				await invalidateAll();
			}
		} catch (err) {
			checkInResult = {
				status: 'invalid',
				message: 'Gagal menghubungi server. Periksa koneksi internet.',
			};
		} finally {
			isProcessing = false;
		}
	}

	async function handleManualCheckIn(group: any) {
		const invitationId = group.invitation?.id;
		if (!invitationId) return;

		isProcessing = true;
		try {
			const res = await fetch('/api/check-in/manual', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					weddingId: data.weddingId,
					invitationId,
					attendeesCount: group.invitation?.rsvp?.attendeesCount || group.guests.length || 1,
				}),
			});

			const json = await res.json();
			if (res.ok) {
				checkInResult = {
					status: 'checked_in',
					message: `Check-in manual berhasil untuk ${group.groupName}!`,
					guestGroup: { name: group.groupName, attendeesCount: json.data.attendeesCheckedIn },
				};
				await invalidateAll();
			}
		} finally {
			isProcessing = false;
		}
	}

	const searchFilteredGroups = $derived(
		manualSearch.trim()
			? data.groups.filter(
					(g: any) =>
						g.groupName.toLowerCase().includes(manualSearch.toLowerCase()) ||
						g.guests.some((guest: any) => guest.name.toLowerCase().includes(manualSearch.toLowerCase()))
			  )
			: []
	);
</script>

<div class="space-y-6 max-w-4xl mx-auto">
	<!-- Network status banner if offline -->
	{#if !isOnline}
		<div class="p-3 bg-amber-500 text-white font-bold text-xs rounded-xl shadow-xs text-center flex justify-between items-center">
			<span>⚠️ Mode Offline aktif: Check-in disimpan secara lokal di perangkat ini.</span>
			<span class="text-[11px] bg-amber-600 px-2 py-0.5 rounded">{offlineQueue.length} antrian</span>
		</div>
	{/if}

	<!-- Header Stats for Hari H -->
	<div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
		<div class="bg-white p-3.5 rounded-xl border border-[#ede6dd] shadow-2xs">
			<div class="text-[11px] text-[#7a7267]">Total Diundang</div>
			<div class="text-xl font-black text-[#2d2a26] mt-0.5">{stats?.totalInvited || 0}</div>
		</div>
		<div class="bg-white p-3.5 rounded-xl border border-[#ede6dd] shadow-2xs">
			<div class="text-[11px] text-[#2e7d32]">Konfirmasi Hadir</div>
			<div class="text-xl font-black text-[#2e7d32] mt-0.5">{stats?.totalConfirmed || 0}</div>
		</div>
		<div class="bg-white p-3.5 rounded-xl border border-[#ede6dd] shadow-2xs">
			<div class="text-[11px] text-[#c29b38]">Telah Hadir (Checked-in)</div>
			<div class="text-xl font-black text-[#c29b38] mt-0.5">{stats?.totalCheckedIn || 0}</div>
		</div>
		<div class="bg-white p-3.5 rounded-xl border border-[#ede6dd] shadow-2xs">
			<div class="text-[11px] text-[#8a8175]">Belum Tiba</div>
			<div class="text-xl font-black text-[#8a8175] mt-0.5">{stats?.remainingToArrive || 0}</div>
		</div>
	</div>

	<!-- QR Scanner & Token Input Area -->
	<div class="bg-white rounded-2xl p-6 sm:p-8 border border-[#ede6dd] shadow-xs space-y-4">
		<div class="text-center space-y-1">
			<span class="text-3xl">📱</span>
			<h2 class="text-lg font-bold text-[#2d2a26]">Scan / Masukkan QR Token Tamu</h2>
			<p class="text-xs text-[#7a7267]">
				Arahkan scanner hardware atau ketik/paste token QR tamu untuk konfirmasi kedatangan instan
			</p>
		</div>

		<form onsubmit={(e) => { e.preventDefault(); handleQrCheckIn(false); }} class="flex gap-2 max-w-md mx-auto">
			<input
				type="text"
				bind:value={scanToken}
				placeholder="Tempel / Scan Token QR di sini..."
				class="flex-1 px-4 py-3 text-sm rounded-xl border border-[#d6cec3] focus:ring-2 focus:ring-[#c29b38] bg-[#faf8f5]"
			/>
			<button
				type="submit"
				disabled={isProcessing || !scanToken.trim()}
				class="px-5 py-3 bg-[#c29b38] hover:bg-[#a88229] text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer disabled:opacity-50"
			>
				{isProcessing ? 'Verifikasi...' : 'Check-in ⚡'}
			</button>
		</form>

		<!-- Result Alert Card -->
		{#if checkInResult}
			<div class="p-5 rounded-2xl text-center space-y-2 {checkInResult.status === 'checked_in'
				? 'bg-[#e8f5e9] border border-[#a5d6a7] text-[#1b5e20]'
				: checkInResult.status === 'already_checked_in'
				? 'bg-[#fff8e1] border border-[#ffe082] text-[#f57f17]'
				: 'bg-[#fdf2f0] border border-[#f5c6cb] text-[#b71c1c]'}">
				<div class="text-2xl">
					{checkInResult.status === 'checked_in' ? '🎉' : checkInResult.status === 'already_checked_in' ? '⚠️' : '❌'}
				</div>
				<h3 class="font-extrabold text-base">{checkInResult.message}</h3>

				{#if checkInResult.guestGroup}
					<p class="text-xs font-semibold">
						{checkInResult.guestGroup.name} &bull; {checkInResult.guestGroup.attendeesCount} Orang
					</p>
				{/if}

				<!-- Override option if duplicate -->
				{#if showOverrideConfirm}
					<div class="mt-4 pt-3 border-t border-[#ffe082] space-y-2 max-w-sm mx-auto">
						<p class="text-xs text-[#5d4037]">
							Tamu ini sudah tercatat masuk. Apakah Anda ingin mengizinkan check-in kedua (override)?
						</p>
						<input
							type="text"
							bind:value={overrideReason}
							placeholder="Alasan override (cth. Anggota keluarga menyusul)"
							class="w-full px-3 py-1.5 text-xs bg-white rounded border border-[#d7ccc8]"
						/>
						<button
							onclick={() => handleQrCheckIn(true)}
							class="w-full py-2 bg-[#f57f17] hover:bg-[#e65100] text-white font-bold text-xs rounded-lg"
						>
							Konfirmasi Override Check-in
						</button>
					</div>
				{/if}
			</div>
		{/if}
	</div>

	<!-- Manual Search & Fallback Area -->
	<div class="bg-white rounded-2xl p-6 border border-[#ede6dd] shadow-2xs space-y-4">
		<div class="flex items-center space-x-2">
			<span class="text-lg">🔍</span>
			<h3 class="text-sm font-bold text-[#2d2a26]">Pencarian Manual Tamu (Tanpa QR Code)</h3>
		</div>

		<input
			type="text"
			bind:value={manualSearch}
			placeholder="Ketik nama tamu / keluarga untuk mencari..."
			class="w-full px-4 py-2.5 text-xs rounded-lg border border-[#d6cec3] bg-[#faf8f5]"
		/>

		{#if searchFilteredGroups.length > 0}
			<div class="divide-y divide-[#f2ece4] max-h-60 overflow-y-auto border border-[#ede6dd] rounded-xl">
				{#each searchFilteredGroups as group}
					{@const isCheckedIn = group.invitation?.rsvp?.status === 'checked_in'}
					<div class="p-3 flex justify-between items-center text-xs hover:bg-[#faf8f5]">
						<div>
							<div class="font-bold text-[#2d2a26]">{group.groupName}</div>
							<div class="text-[10px] text-[#8a8175]">
								{group.guests.map((g: any) => g.name).join(', ')} ({group.relationshipCategory})
							</div>
						</div>

						<div>
							{#if isCheckedIn}
								<span class="text-[11px] font-bold text-[#00796b] bg-[#e0f2f1] px-2 py-1 rounded">
									Sudah Masuk &check;
								</span>
							{:else}
								<button
									onclick={() => handleManualCheckIn(group)}
									disabled={isProcessing}
									class="px-3 py-1.5 bg-[#2e7d32] hover:bg-[#1b5e20] text-white font-bold text-xs rounded-lg cursor-pointer"
								>
									Check-in Manual
								</button>
							{/if}
						</div>
					</div>
				{/each}
			</div>
		{/if}
	</div>

	<!-- Recent Check-ins Stream -->
	{#if stats?.recentCheckIns && stats.recentCheckIns.length > 0}
		<div class="bg-white rounded-2xl p-6 border border-[#ede6dd] shadow-2xs space-y-3">
			<h3 class="text-xs font-bold text-[#8a8175] uppercase tracking-wider">Aktivitas Check-in Terbaru</h3>
			<div class="divide-y divide-[#f5f0e9]">
				{#each stats.recentCheckIns as ci}
					<div class="py-2.5 flex justify-between items-center text-xs">
						<div>
							<span class="font-bold text-[#2d2a26]">{ci.groupName}</span>
							<span class="text-[#8a8175] text-[11px] ml-1.5">({ci.attendeesCheckedIn} orang)</span>
							{#if ci.isOverride}
								<span class="text-[9px] font-bold px-1.5 py-0.5 bg-[#fff8e1] text-[#f57f17] rounded ml-1">OVERRIDE</span>
							{/if}
						</div>
						<span class="text-[11px] text-[#8a8175]">
							{new Date(ci.checkedInAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
						</span>
					</div>
				{/each}
			</div>
		</div>
	{/if}
</div>
