<script lang="ts">
	import { formatDateId } from '@wedding/shared-utils';
	import QRCode from 'qrcode';
	import { onMount } from 'svelte';

	let { data } = $props();
	const inv = $derived(data.invitationData);

	let selectedStatus: 'attending' | 'not_attending' = $state('attending');
	let attendeesCount = $state(1);
	let isSubmitting = $state(false);
	let feedbackMessage = $state('');
	let qrDataUrl = $state('');
	let currentRsvp = $state<any>(null);

	$effect(() => {
		if (inv) {
			currentRsvp = inv.rsvp;
			if (inv.rsvp) {
				selectedStatus = inv.rsvp.status === 'not_attending' ? 'not_attending' : 'attending';
				attendeesCount = inv.rsvp.attendeesCount || 1;
			}
		}
	});

	onMount(async () => {
		if (inv?.qrToken) {
			qrDataUrl = await QRCode.toDataURL(inv.qrToken, { width: 280, margin: 2 });
		}
	});

	async function handleSubmitRsvp(e: SubmitEvent) {
		e.preventDefault();
		isSubmitting = true;
		feedbackMessage = '';

		try {
			const res = await fetch(`/api/invitations/${data.code}/rsvp`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					status: selectedStatus,
					attendeesCount,
				}),
			});

			const json = await res.json();
			if (res.ok) {
				currentRsvp = { status: selectedStatus, attendeesCount };
				feedbackMessage = json.data?.message || 'Konfirmasi kehadiran berhasil dicatat!';
				if (inv?.qrToken && selectedStatus === 'attending') {
					qrDataUrl = await QRCode.toDataURL(inv.qrToken, { width: 280, margin: 2 });
				}
			} else {
				feedbackMessage = json.error?.message || 'Gagal menyimpan konfirmasi.';
			}
		} finally {
			isSubmitting = false;
		}
	}
</script>

<div class="min-h-screen py-8 px-4 flex flex-col items-center justify-center">
	<div class="max-w-md w-full bg-white rounded-3xl shadow-md border border-[#ede6dd] p-8 text-center space-y-6">
		<!-- Header Ceremony Icon & Names -->
		<div class="space-y-2">
			<span class="text-5xl block animate-bounce">💍</span>
			<span class="text-[11px] font-bold tracking-widest uppercase text-[#c29b38]">Undangan Pernikahan</span>
			<h1 class="text-2xl font-black text-[#2d2a26]">
				{inv.wedding?.groomName || 'Groom'} & {inv.wedding?.brideName || 'Bride'}
			</h1>
			<p class="text-xs text-[#7a7267]">
				{formatDateId(inv.wedding?.weddingDate)}
				{#if inv.wedding?.venueCity} &bull; {inv.wedding.venueCity}{/if}
			</p>
		</div>

		<!-- Addressed to Card -->
		<div class="bg-[#faf8f5] p-4 rounded-2xl border border-[#ede6dd] space-y-1">
			<span class="text-[10px] text-[#8a8175] uppercase font-bold tracking-wider">Kepada Yth.</span>
			<h2 class="text-base font-extrabold text-[#2d2a26]">{inv.group?.name}</h2>
			{#if inv.guests && inv.guests.length > 0}
				<p class="text-xs text-[#7a7267]">
					{inv.guests.map((g: any) => g.name).join(', ')}
				</p>
			{/if}
		</div>

		<!-- Feedback alert -->
		{#if feedbackMessage}
			<div class="p-3 bg-[#e8f5e9] border border-[#a5d6a7] text-[#1b5e20] text-xs font-semibold rounded-xl">
				{feedbackMessage}
			</div>
		{/if}

		<!-- RSVP Form -->
		<form onsubmit={handleSubmitRsvp} class="space-y-4 text-left">
			<span class="block text-xs font-bold text-[#2d2a26] text-center">Konfirmasi Kehadiran Anda</span>

			<div class="grid grid-cols-2 gap-3">
				<label
					class="p-3.5 border-2 rounded-xl text-center cursor-pointer transition-colors {selectedStatus === 'attending'
						? 'border-[#2e7d32] bg-[#f1f8f3] text-[#1b5e20] font-bold'
						: 'border-[#ede6dd] text-[#7a7267]'}"
				>
					<input type="radio" name="rsvpStatus" value="attending" bind:group={selectedStatus} class="sr-only" />
					<span class="block text-xl mb-1">🎉</span>
					<span class="text-xs">Saya / Kami Hadir</span>
				</label>

				<label
					class="p-3.5 border-2 rounded-xl text-center cursor-pointer transition-colors {selectedStatus === 'not_attending'
						? 'border-[#c62828] bg-[#fdf2f0] text-[#c62828] font-bold'
						: 'border-[#ede6dd] text-[#7a7267]'}"
				>
					<input type="radio" name="rsvpStatus" value="not_attending" bind:group={selectedStatus} class="sr-only" />
					<span class="block text-xl mb-1">🙏</span>
					<span class="text-xs">Maaf, Tidak Bisa</span>
				</label>
			</div>

			{#if selectedStatus === 'attending'}
				<div>
					<label for="attCount" class="block text-xs font-semibold text-[#4a453f] mb-1">
						Jumlah Orang yang Hadir
					</label>
					<input
						id="attCount"
						type="number"
						bind:value={attendeesCount}
						min="1"
						max="10"
						required
						class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3] bg-[#faf8f5]"
					/>
				</div>
			{/if}

			<button
				type="submit"
				disabled={isSubmitting}
				class="w-full py-3 bg-[#c29b38] hover:bg-[#a88229] text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer mt-2 disabled:opacity-50"
			>
				{isSubmitting ? 'Menyimpan...' : 'Kirim Konfirmasi Kehadiran ✨'}
			</button>
		</form>

		<!-- QR Pass if Attending -->
		{#if currentRsvp?.status === 'attending' && qrDataUrl}
			<div class="pt-4 border-t border-[#ede6dd] space-y-2">
				<span class="text-xs font-bold text-[#2d2a26]">Tiket QR Code Masuk Anda</span>
				<div class="bg-white p-3 border border-[#ede6dd] rounded-2xl flex justify-center">
					<img src={qrDataUrl} alt="QR Pass Masuk" class="w-44 h-44" />
				</div>
				<p class="text-[11px] text-[#8a8175]">
					Simpan atau screenshot QR Code ini untuk ditunjukkan kepada resepsionis saat check-in di lokasi pernikahan.
				</p>
			</div>
		{/if}
	</div>
</div>
