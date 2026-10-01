<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import QRCode from 'qrcode';

	let { data } = $props();

	let showAddModal = $state(false);
	let showQrModal = $state(false);
	let selectedQrGroup = $state<any>(null);
	let qrDataUrl = $state('');

	// Add Group Form
	let groupName = $state('');
	let contactPhone = $state('');
	let relationshipCategory = $state('family_bride');
	let notes = $state('');
	let additionalGuests = $state<string[]>([]);
	let tempGuestName = $state('');

	// Sending state
	let isSendingWa = $state(false);
	let sendFeedback = $state('');

	async function handleAddGroup(e: SubmitEvent) {
		e.preventDefault();
		const guestsPayload = [
			{ name: groupName, phone: contactPhone, isPrimaryContact: true },
			...additionalGuests.map((n) => ({ name: n, phone: '', isPrimaryContact: false })),
		];

		const res = await fetch(`/api/weddings/${data.weddingId}/guest-groups`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				groupName,
				contactPhone: contactPhone || undefined,
				relationshipCategory,
				notes: notes || undefined,
				guests: guestsPayload,
			}),
		});

		if (res.ok) {
			showAddModal = false;
			groupName = '';
			contactPhone = '';
			additionalGuests = [];
			await invalidateAll();
		}
	}

	function addGuestToList() {
		if (tempGuestName.trim()) {
			additionalGuests = [...additionalGuests, tempGuestName.trim()];
			tempGuestName = '';
		}
	}

	async function sendAllPendingInvitations() {
		if (!confirm('Kirim undangan WhatsApp ke semua tamu yang belum terkirim?')) return;
		isSendingWa = true;
		sendFeedback = '';

		try {
			const res = await fetch(`/api/weddings/${data.weddingId}/invitations/send`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({}),
			});

			const json = await res.json();
			if (res.ok) {
				sendFeedback = `Berhasil mengirim ${json.data.sentCount} pesan undangan WhatsApp!`;
				await invalidateAll();
			} else {
				sendFeedback = json.error?.message || 'Gagal mengirim pesan';
			}
		} finally {
			isSendingWa = false;
		}
	}

	async function sendRsvpReminder() {
		if (!confirm('Kirim reminder RSVP ke tamu yang belum konfirmasi (Pending)?')) return;
		isSendingWa = true;
		sendFeedback = '';

		try {
			const res = await fetch(`/api/weddings/${data.weddingId}/invitations/send-reminder`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({}),
			});

			const json = await res.json();
			if (res.ok) {
				sendFeedback = `Berhasil mengirim ${json.data.sentCount} reminder RSVP via WhatsApp!`;
				await invalidateAll();
			} else {
				sendFeedback = json.error?.message || 'Gagal mengirim reminder';
			}
		} finally {
			isSendingWa = false;
		}
	}

	async function openQrModal(group: any) {
		selectedQrGroup = group;
		const token = group.invitation?.qrToken;
		if (token) {
			qrDataUrl = await QRCode.toDataURL(token, { width: 280, margin: 2 });
		} else {
			qrDataUrl = '';
		}
		showQrModal = true;
	}

	async function quickOverrideRsvp(invitationId: string, newStatus: string) {
		await fetch(`/api/weddings/${data.weddingId}/rsvp/${invitationId}`, {
			method: 'PATCH',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ status: newStatus }),
		});
		await invalidateAll();
	}
</script>

<div class="space-y-6">
	<!-- Header -->
	<div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
		<div>
			<h1 class="text-2xl font-bold text-[#2d2a26]">Daftar Tamu & RSVP</h1>
			<p class="text-xs text-[#7a7267] mt-1">
				Kelola kelompok keluarga/tamu, kirim undangan WhatsApp otomatis, dan pantau kehadiran
			</p>
		</div>

		<div class="flex flex-wrap gap-2">
			<button
				onclick={sendAllPendingInvitations}
				disabled={isSendingWa}
				class="px-3 py-2 bg-[#25d366] hover:bg-[#1faa4b] text-white text-xs font-semibold rounded-lg shadow-2xs transition-colors cursor-pointer flex items-center space-x-1.5 disabled:opacity-50"
			>
				<span>💬</span>
				<span>{isSendingWa ? 'Mengirim...' : 'Kirim Undangan WA (Bulk)'}</span>
			</button>

			<button
				onclick={sendRsvpReminder}
				disabled={isSendingWa}
				class="px-3 py-2 bg-white border border-[#d6cec3] text-[#2d2a26] text-xs font-semibold rounded-lg shadow-2xs hover:bg-[#f5f0e9] transition-colors cursor-pointer"
			>
				⏰ Reminder RSVP
			</button>

			<button
				onclick={() => (showAddModal = true)}
				class="px-4 py-2 bg-[#c29b38] hover:bg-[#a88229] text-xs font-semibold text-white rounded-lg shadow-2xs transition-colors cursor-pointer"
			>
				+ Tambah Tamu / Keluarga
			</button>
		</div>
	</div>

	{#if sendFeedback}
		<div class="p-3 bg-[#e8f5e9] border border-[#a5d6a7] text-[#2e7d32] text-xs rounded-lg flex justify-between items-center">
			<span>✅ {sendFeedback}</span>
			<button onclick={() => (sendFeedback = '')} class="text-[#2e7d32] font-bold text-sm cursor-pointer">&times;</button>
		</div>
	{/if}

	<!-- Guest List Table -->
	<div class="bg-white rounded-2xl border border-[#ede6dd] shadow-2xs overflow-hidden">
		<div class="bg-[#faf8f5] px-5 py-3 border-b border-[#ede6dd] flex justify-between items-center">
			<span class="font-bold text-sm text-[#2d2a26]">Daftar Undangan ({data.groups.length} Kelompok)</span>
			<span class="text-xs text-[#8a8175]">
				Total Tamu: {data.groups.reduce((sum: number, g: any) => sum + g.guests.length, 0)} Orang
			</span>
		</div>

		{#if data.groups.length === 0}
			<div class="p-10 text-center text-xs text-[#8a8175]">
				Belum ada tamu. Klik "+ Tambah Tamu / Keluarga" untuk mulai memasukkan daftar undangan.
			</div>
		{:else}
			<div class="overflow-x-auto">
				<table class="w-full text-left text-xs">
					<thead class="bg-[#fcfbf9] text-[#7a7267] border-b border-[#f2ece4] uppercase text-[10px]">
						<tr>
							<th class="px-5 py-3">Nama Tamu / Keluarga</th>
							<th class="px-4 py-3">Anggota</th>
							<th class="px-4 py-3">Kontak WA</th>
							<th class="px-4 py-3">Status Undangan</th>
							<th class="px-4 py-3">Status RSVP</th>
							<th class="px-4 py-3 text-right">Aksi</th>
						</tr>
					</thead>
					<tbody class="divide-y divide-[#f5f0e9]">
						{#each data.groups as group}
							{@const inv = group.invitation}
							{@const rsvp = inv?.rsvp}
							<tr class="hover:bg-[#faf8f5] transition-colors">
								<td class="px-5 py-3.5">
									<div class="font-bold text-[#2d2a26] text-sm">{group.groupName}</div>
									<div class="text-[10px] text-[#8a8175] capitalize mt-0.5">
										{group.relationshipCategory.replace('_', ' ')}
									</div>
								</td>

								<td class="px-4 py-3.5 text-[#6b645c]">
									<div class="font-medium">{group.guests.length} Tamu</div>
									<div class="text-[10px] text-[#8a8175]">
										{group.guests.map((g: any) => g.name).join(', ')}
									</div>
								</td>

								<td class="px-4 py-3.5">
									{#if group.contactPhone}
										<span class="text-[#2e7d32] font-semibold">{group.contactPhone}</span>
									{:else}
										<span class="text-[#8a8175]">-</span>
									{/if}
								</td>

								<td class="px-4 py-3.5">
									<span class="px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize {inv?.deliveryStatus === 'sent'
										? 'bg-blue-50 text-blue-700'
										: inv?.deliveryStatus === 'delivered'
										? 'bg-emerald-50 text-emerald-700'
										: 'bg-stone-100 text-stone-600'}">
										{inv?.deliveryStatus || 'pending'}
									</span>
								</td>

								<td class="px-4 py-3.5">
									<span class="px-2.5 py-1 rounded-full text-[11px] font-bold capitalize {rsvp?.status === 'attending'
										? 'bg-[#e8f5e9] text-[#2e7d32]'
										: rsvp?.status === 'not_attending'
										? 'bg-[#fdf2f0] text-[#c62828]'
										: rsvp?.status === 'checked_in'
										? 'bg-[#e0f2f1] text-[#00796b]'
										: 'bg-[#fff8e1] text-[#f57f17]'}">
										{rsvp?.status === 'attending'
											? `Hadir (${rsvp.attendeesCount})`
											: rsvp?.status || 'Pending'}
									</span>
								</td>

								<td class="px-4 py-3.5 text-right space-x-1">
									<button
										onclick={() => openQrModal(group)}
										class="px-2 py-1 bg-[#f4ece1] text-[#8a6820] hover:bg-[#eadecc] font-semibold rounded text-[11px] cursor-pointer"
										title="Lihat QR Code Tiket Masuk"
									>
										QR Pass
									</button>

									<!-- Quick manual override button -->
									{#if inv?.id}
										<button
											onclick={() => quickOverrideRsvp(inv.id, rsvp?.status === 'attending' ? 'not_attending' : 'attending')}
											class="px-2 py-1 bg-stone-100 text-stone-700 hover:bg-stone-200 font-semibold rounded text-[11px] cursor-pointer"
										>
											{rsvp?.status === 'attending' ? 'Set Batal' : 'Set Hadir'}
										</button>
									{/if}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	</div>
</div>

<!-- Modal Add Group -->
{#if showAddModal}
	<div class="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
		<div class="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl">
			<h3 class="font-bold text-base text-[#2d2a26]">Tambah Tamu / Keluarga</h3>
			<form onsubmit={handleAddGroup} class="space-y-3">
				<div>
					<label for="gName" class="block text-xs font-semibold text-[#4a453f] mb-1">Nama Utama / Keluarga</label>
					<input id="gName" type="text" bind:value={groupName} required placeholder="cth. Bpk. Hendra & Keluarga" class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]" />
				</div>
				<div>
					<label for="gPhone" class="block text-xs font-semibold text-[#4a453f] mb-1">Nomor WhatsApp</label>
					<input id="gPhone" type="text" bind:value={contactPhone} placeholder="0812xxxx" class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]" />
				</div>
				<div>
					<label for="gRel" class="block text-xs font-semibold text-[#4a453f] mb-1">Kategori Relasi</label>
					<select id="gRel" bind:value={relationshipCategory} class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]">
						<option value="family_bride">Keluarga Mempelai Wanita</option>
						<option value="family_groom">Keluarga Mempelai Pria</option>
						<option value="friend_bride">Teman Mempelai Wanita</option>
						<option value="friend_groom">Teman Mempelai Pria</option>
						<option value="colleague">Rekan Kerja / Kantor</option>
						<option value="other">Lainnya</option>
					</select>
				</div>

				<div>
					<label for="addG" class="block text-xs font-semibold text-[#4a453f] mb-1">Anggota Keluarga Lainnya</label>
					<div class="flex gap-2">
						<input id="addG" type="text" bind:value={tempGuestName} placeholder="Nama anggota keluarga" class="flex-1 px-3 py-1.5 text-xs rounded-lg border border-[#d6cec3]" />
						<button type="button" onclick={addGuestToList} class="px-3 py-1.5 bg-[#f4ece1] text-[#8a6820] text-xs font-bold rounded-lg">+ Tambah</button>
					</div>
					{#if additionalGuests.length > 0}
						<div class="flex flex-wrap gap-1 mt-2">
							{#each additionalGuests as gName, idx}
								<span class="px-2 py-0.5 bg-[#faf8f5] text-xs rounded-full border border-[#ede6dd] flex items-center gap-1">
									{gName}
									<button type="button" onclick={() => (additionalGuests = additionalGuests.filter((_, i) => i !== idx))} class="text-[#c62828] font-bold">&times;</button>
								</span>
							{/each}
						</div>
					{/if}
				</div>

				<div class="flex justify-end space-x-2 pt-2">
					<button type="button" onclick={() => (showAddModal = false)} class="px-3 py-1.5 text-xs text-[#7a7267] rounded-lg border border-[#d6cec3]">Batal</button>
					<button type="submit" class="px-4 py-1.5 text-xs font-semibold text-white bg-[#c29b38] rounded-lg">Simpan Tamu</button>
				</div>
			</form>
		</div>
	</div>
{/if}

<!-- Modal QR Pass -->
{#if showQrModal && selectedQrGroup}
	<div class="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
		<div class="bg-white rounded-2xl max-w-xs w-full p-6 text-center space-y-4 shadow-2xl">
			<div>
				<span class="text-xs font-extrabold uppercase tracking-widest text-[#c29b38]">Digital Guest Pass</span>
				<h3 class="font-bold text-lg text-[#2d2a26] mt-0.5">{selectedQrGroup.groupName}</h3>
				<p class="text-xs text-[#7a7267]">Kode: {selectedQrGroup.invitation?.invitationCode}</p>
			</div>

			<div class="bg-white p-3 border border-[#ede6dd] rounded-xl flex justify-center">
				{#if qrDataUrl}
					<img src={qrDataUrl} alt="QR Code Tamu" class="w-48 h-48" />
				{:else}
					<div class="w-48 h-48 flex items-center justify-center text-xs text-[#8a8175]">QR Token Belum Dibuat</div>
				{/if}
			</div>

			<p class="text-[11px] text-[#8a8175]">
				Tunjukkan QR code ini kepada resepsionis saat tiba di lokasi untuk proses check-in cepat.
			</p>

			<button
				onclick={() => (showQrModal = false)}
				class="w-full py-2 bg-[#2d2a26] text-white text-xs font-bold rounded-lg cursor-pointer"
			>
				Tutup
			</button>
		</div>
	</div>
{/if}
