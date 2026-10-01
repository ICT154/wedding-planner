<script lang="ts">
  import { formatDateId } from "@wedding/shared-utils";
  import QRCode from "qrcode";
  import { onMount } from "svelte";
  	import Heart from 'lucide-svelte/icons/heart';
	import CheckCircle2 from 'lucide-svelte/icons/check-circle-2';
	import XCircle from 'lucide-svelte/icons/x-circle';
	import QrCode from 'lucide-svelte/icons/qr-code';
	import Calendar from 'lucide-svelte/icons/calendar';
	import MapPin from 'lucide-svelte/icons/map-pin';
	import Users from 'lucide-svelte/icons/users';
	import Loader2 from 'lucide-svelte/icons/loader-2';
	import Sparkles from 'lucide-svelte/icons/sparkles';

  let { data } = $props();
  const inv = $derived(data.invitationData);

  let selectedStatus: "attending" | "not_attending" = $state("attending");
  let attendeesCount = $state(1);
  let isSubmitting = $state(false);
  let feedbackMessage = $state("");
  let qrDataUrl = $state("");
  let currentRsvp = $state<any>(null);

  $effect(() => {
    if (inv) {
      currentRsvp = inv.rsvp;
      if (inv.rsvp) {
        selectedStatus =
          inv.rsvp.status === "not_attending" ? "not_attending" : "attending";
        attendeesCount = inv.rsvp.attendeesCount || 1;
      }
    }
  });

  onMount(async () => {
    if (inv?.qrToken) {
      qrDataUrl = await QRCode.toDataURL(inv.qrToken, {
        width: 280,
        margin: 2,
      });
    }
  });

  async function handleSubmitRsvp(e: SubmitEvent) {
    e.preventDefault();
    isSubmitting = true;
    feedbackMessage = "";

    try {
      const res = await fetch(`/api/invitations/${data.code}/rsvp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: selectedStatus,
          attendeesCount,
        }),
      });

      const json = await res.json();
      if (res.ok) {
        currentRsvp = { status: selectedStatus, attendeesCount };
        feedbackMessage =
          json.data?.message || "Konfirmasi kehadiran berhasil dicatat.";
        if (inv?.qrToken && selectedStatus === "attending") {
          qrDataUrl = await QRCode.toDataURL(inv.qrToken, {
            width: 280,
            margin: 2,
          });
        }
      } else {
        feedbackMessage = json.error?.message || "Gagal menyimpan konfirmasi.";
      }
    } finally {
      isSubmitting = false;
    }
  }
</script>

<svelte:head>
  <title
    >Undangan Pernikahan — {inv.wedding?.groomName || "Groom"} & {inv.wedding
      ?.brideName || "Bride"}</title
  >
</svelte:head>

<div
  class="min-h-screen bg-[#fcfbf9] py-12 px-4 flex flex-col items-center justify-center font-sans antialiased text-stone-900"
>
  <div
    class="max-w-md w-full bg-white rounded-2xl shadow-xs border border-stone-200/90 p-8 space-y-6"
  >
    <!-- Header Emblem & Names -->
    <div class="text-center space-y-2 border-b border-stone-100 pb-6">
      <div
        class="inline-flex items-center justify-center w-11 h-11 rounded-full bg-amber-50 text-amber-700 mb-2 border border-amber-200/60"
      >
        <Heart size={20} class="stroke-[1.75]" />
      </div>
      <div
        class="text-[10px] font-semibold tracking-widest uppercase text-stone-500"
      >
        Undangan Pernikahan
      </div>
      <h1 class="text-2xl font-serif font-bold text-stone-900 tracking-tight">
        {inv.wedding?.groomName || "Groom"} & {inv.wedding?.brideName ||
          "Bride"}
      </h1>
      <div
        class="flex items-center justify-center gap-3 text-xs text-stone-500 pt-1"
      >
        <span class="inline-flex items-center gap-1">
          <Calendar size={13} class="text-stone-400 stroke-[1.75]" />
          {formatDateId(inv.wedding?.weddingDate)}
        </span>
        {#if inv.wedding?.venueCity}
          <span class="text-stone-300">&bull;</span>
          <span class="inline-flex items-center gap-1">
            <MapPin size={13} class="text-stone-400 stroke-[1.75]" />
            {inv.wedding.venueCity}
          </span>
        {/if}
      </div>
    </div>

    <!-- Recipient Card -->
    <div
      class="bg-stone-50/70 p-4 rounded-xl border border-stone-200/60 space-y-1"
    >
      <div
        class="text-[10px] text-stone-500 uppercase font-semibold tracking-wider"
      >
        Kepada Yth.
      </div>
      <div class="text-base font-semibold text-stone-900">
        {inv.group?.name}
      </div>
      {#if inv.guests && inv.guests.length > 0}
        <div class="text-xs text-stone-600 flex items-center gap-1.5 pt-0.5">
          <Users size={12} class="text-stone-400 stroke-[1.75]" />
          <span>{inv.guests.map((g: any) => g.name).join(", ")}</span>
        </div>
      {/if}
    </div>

    <!-- Feedback alert -->
    {#if feedbackMessage}
      <div
        class="p-3.5 bg-emerald-50/80 border border-emerald-200/70 text-emerald-800 text-xs font-medium rounded-xl flex items-center gap-2"
      >
        <CheckCircle2
          size={16}
          class="text-emerald-600 shrink-0 stroke-[1.75]"
        />
        <span>{feedbackMessage}</span>
      </div>
    {/if}

    <!-- RSVP Form -->
    <form onsubmit={handleSubmitRsvp} class="space-y-4">
      <div class="block text-xs font-semibold text-stone-700">
        Konfirmasi Kehadiran
      </div>

      <div class="grid grid-cols-2 gap-3">
        <label
          class="p-4 rounded-xl border cursor-pointer transition-all text-left flex flex-col justify-between {selectedStatus ===
          'attending'
            ? 'border-emerald-600 bg-emerald-50/40 text-emerald-950 ring-1 ring-emerald-600/30'
            : 'border-stone-200 bg-white hover:bg-stone-50/60 text-stone-700'}"
        >
          <input
            type="radio"
            name="rsvpStatus"
            value="attending"
            bind:group={selectedStatus}
            class="sr-only"
          />
          <div class="flex items-center justify-between mb-2">
            <span class="text-xs font-semibold">Hadir</span>
            <CheckCircle2
              size={16}
              class="{selectedStatus === 'attending'
                ? 'text-emerald-600'
                : 'text-stone-400'} stroke-[1.75]"
            />
          </div>
          <span class="text-[11px] text-stone-500 leading-tight"
            >Saya / Kami dapat menghadiri acara</span
          >
        </label>

        <label
          class="p-4 rounded-xl border cursor-pointer transition-all text-left flex flex-col justify-between {selectedStatus ===
          'not_attending'
            ? 'border-rose-600 bg-rose-50/40 text-rose-950 ring-1 ring-rose-600/30'
            : 'border-stone-200 bg-white hover:bg-stone-50/60 text-stone-700'}"
        >
          <input
            type="radio"
            name="rsvpStatus"
            value="not_attending"
            bind:group={selectedStatus}
            class="sr-only"
          />
          <div class="flex items-center justify-between mb-2">
            <span class="text-xs font-semibold">Tidak Hadir</span>
            <XCircle
              size={16}
              class="{selectedStatus === 'not_attending'
                ? 'text-rose-600'
                : 'text-stone-400'} stroke-[1.75]"
            />
          </div>
          <span class="text-[11px] text-stone-500 leading-tight"
            >Maaf, belum dapat menghadiri acara</span
          >
        </label>
      </div>

      {#if selectedStatus === "attending"}
        <div class="pt-1">
          <label
            for="attCount"
            class="block text-xs font-medium text-stone-700 mb-1.5"
          >
            Jumlah Tamu yang Hadir
          </label>
          <div class="relative">
            <input
              id="attCount"
              type="number"
              bind:value={attendeesCount}
              min="1"
              max="10"
              required
              class="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 text-stone-900"
            />
            <span
              class="absolute right-3 top-2.5 text-xs text-stone-500 font-medium"
              >Orang</span
            >
          </div>
        </div>
      {/if}

      <button
        type="submit"
        disabled={isSubmitting}
        class="w-full py-2.5 px-4 bg-stone-900 hover:bg-stone-800 text-white font-medium text-xs rounded-xl shadow-xs transition-colors cursor-pointer mt-3 disabled:opacity-50 inline-flex items-center justify-center gap-2"
      >
        {#if isSubmitting}
          <Loader2 size={14} class="animate-spin" />
          <span>Menyimpan...</span>
        {:else}
          <CheckCircle2 size={14} class="stroke-[1.75]" />
          <span>Kirim Konfirmasi Kehadiran</span>
        {/if}
      </button>
    </form>

    <!-- QR Pass if Attending -->
    {#if currentRsvp?.status === "attending" && qrDataUrl}
      <div class="pt-5 border-t border-stone-200/80 space-y-3 text-center">
        <div
          class="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-800"
        >
          <QrCode size={14} class="stroke-[1.75] text-stone-600" />
          <span>Tiket Masuk Tamu (QR Code)</span>
        </div>
        <div
          class="bg-white p-4 border border-stone-200 rounded-xl inline-block shadow-2xs"
        >
          <img src={qrDataUrl} alt="QR Code Tamu" class="w-44 h-44 mx-auto" />
        </div>
        <p class="text-[11px] text-stone-500 max-w-xs mx-auto leading-relaxed">
          Tunjukkan QR Code ini kepada panitia resepsionis pada saat kedatangan
          di lokasi acara untuk proses check-in.
        </p>
      </div>
    {/if}
  </div>
</div>
