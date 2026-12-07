<script lang="ts">
  import { formatDateId } from "@wedding/shared-utils";
  import QRCode from "qrcode";
  import { onMount } from "svelte";
  import ToastBanner from "$lib/components/ui/ToastBanner.svelte";
  import Heart from "lucide-svelte/icons/heart";
  import CheckCircle2 from "lucide-svelte/icons/check-circle-2";
  import XCircle from "lucide-svelte/icons/x-circle";
  import QrCode from "lucide-svelte/icons/qr-code";
  import Calendar from "lucide-svelte/icons/calendar";
  import MapPin from "lucide-svelte/icons/map-pin";
  import Users from "lucide-svelte/icons/users";
  import Loader2 from "lucide-svelte/icons/loader-2";

  let { data } = $props();
  const inv = $derived(data.invitationData);

  let selectedStatus: "attending" | "not_attending" = $state("attending");
  let attendeesCount = $state(1);
  let isSubmitting = $state(false);
  let feedbackMessage = $state("");
  let feedbackTone: "success" | "error" = $state("success");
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
        feedbackTone = "success";
        feedbackMessage =
          json.data?.message || "Terima kasih, konfirmasi kehadiran Anda sudah tercatat.";
        if (inv?.qrToken && selectedStatus === "attending") {
          qrDataUrl = await QRCode.toDataURL(inv.qrToken, {
            width: 280,
            margin: 2,
          });
        }
      } else {
        feedbackTone = "error";
        feedbackMessage = json.error?.message || "Gagal menyimpan konfirmasi kehadiran.";
      }
    } finally {
      isSubmitting = false;
    }
  }
</script>

<svelte:head>
  <title>Undangan Pernikahan {inv.wedding?.groomName || "Mempelai Pria"} & {inv.wedding?.brideName || "Mempelai Wanita"}</title>
</svelte:head>

<div class="min-h-dvh bg-[#faf6ed] py-6 sm:py-12 px-3 sm:px-4 flex flex-col items-center justify-center text-stone-900">
  <div class="max-w-md w-full bg-[#fefefe] rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-6">
    <!-- Header Undangan -->
    <div class="text-center space-y-2 border-b border-stone-100 pb-6">
      <div class="inline-flex items-center justify-center w-11 h-11 rounded-full bg-amber-50 text-[#735d33] mb-1 border border-amber-200">
        <Heart class="w-5 h-5" aria-hidden="true" />
      </div>
      <p class="text-xs font-semibold text-stone-600">
        Undangan Pernikahan
      </p>
      <h1 class="text-2xl sm:text-3xl font-serif font-bold text-stone-900 tracking-tight">
        {inv.wedding?.groomName || "Mempelai Pria"} & {inv.wedding?.brideName || "Mempelai Wanita"}
      </h1>
      <div class="flex flex-wrap items-center justify-center gap-3 text-sm text-stone-700 pt-1">
        <span class="inline-flex items-center gap-1.5">
          <Calendar class="w-4 h-4 text-[#735d33]" aria-hidden="true" />
          {formatDateId(inv.wedding?.weddingDate)}
        </span>
        {#if inv.wedding?.venueCity}
          <span class="inline-flex items-center gap-1.5">
            <MapPin class="w-4 h-4 text-[#735d33]" aria-hidden="true" />
            {inv.wedding.venueCity}
          </span>
        {/if}
      </div>
    </div>

    <!-- Nama Tamu Penerima -->
    <div class="bg-stone-50 p-4 rounded-xl border border-stone-200 space-y-1">
      <div class="text-xs text-stone-600 font-semibold">
        Kepada Yth.
      </div>
      <div class="text-base font-bold text-stone-900">
        {inv.group?.name}
      </div>
      {#if inv.guests && inv.guests.length > 0}
        <div class="text-sm text-stone-700 flex items-center gap-1.5 pt-0.5">
          <Users class="w-4 h-4 text-stone-600 shrink-0" aria-hidden="true" />
          <span>{inv.guests.map((g: any) => g.name).join(", ")}</span>
        </div>
      {/if}
    </div>

    <ToastBanner message={feedbackMessage} tone={feedbackTone} ondismiss={() => (feedbackMessage = "")} />

    <!-- Form Konfirmasi Kehadiran -->
    <form onsubmit={handleSubmitRsvp} class="space-y-4">
      <fieldset class="space-y-2.5">
        <legend class="block text-sm font-bold text-stone-900">
          Apakah Anda bisa hadir?
        </legend>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label
            class="min-h-[64px] p-4 rounded-xl border transition-colors text-left flex flex-col justify-between gap-1.5 {selectedStatus === 'attending'
              ? 'border-emerald-700 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-700/30'
              : 'border-stone-300 bg-white hover:bg-stone-50 text-stone-800'}"
          >
            <input
              type="radio"
              name="rsvpStatus"
              value="attending"
              bind:group={selectedStatus}
              class="sr-only"
            />
            <div class="flex items-center justify-between">
              <span class="text-sm font-bold">Ya, Hadir</span>
              <CheckCircle2
                class="w-5 h-5 {selectedStatus === 'attending' ? 'text-emerald-700' : 'text-stone-400'}"
                aria-hidden="true"
              />
            </div>
            <span class="text-xs text-stone-700 leading-snug">
              Saya atau kami berencana hadir di acara
            </span>
          </label>

          <label
            class="min-h-[64px] p-4 rounded-xl border transition-colors text-left flex flex-col justify-between gap-1.5 {selectedStatus === 'not_attending'
              ? 'border-rose-700 bg-rose-50 text-rose-950 ring-1 ring-rose-700/30'
              : 'border-stone-300 bg-white hover:bg-stone-50 text-stone-800'}"
          >
            <input
              type="radio"
              name="rsvpStatus"
              value="not_attending"
              bind:group={selectedStatus}
              class="sr-only"
            />
            <div class="flex items-center justify-between">
              <span class="text-sm font-bold">Maaf, Tidak Hadir</span>
              <XCircle
                class="w-5 h-5 {selectedStatus === 'not_attending' ? 'text-rose-700' : 'text-stone-400'}"
                aria-hidden="true"
              />
            </div>
            <span class="text-xs text-stone-700 leading-snug">
              Belum bisa hadir di hari acara
            </span>
          </label>
        </div>
      </fieldset>

      {#if selectedStatus === "attending"}
        <div>
          <label for="attCount" class="block text-sm font-semibold text-stone-800 mb-1.5">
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
              class="w-full min-h-[44px] px-3.5 pr-16 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900/15 focus:border-stone-900"
            />
            <span class="absolute right-3.5 top-3 text-sm text-stone-600 font-medium">
              Orang
            </span>
          </div>
        </div>
      {/if}

      <button
        type="submit"
        disabled={isSubmitting}
        class="w-full min-h-[48px] py-3 px-4 bg-stone-900 hover:bg-stone-800 text-white font-semibold text-sm rounded-xl transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2"
      >
        {#if isSubmitting}
          <Loader2 class="w-4 h-4 animate-spin" aria-hidden="true" />
          <span>Menyimpan jawaban...</span>
        {:else}
          <CheckCircle2 class="w-4 h-4" aria-hidden="true" />
          <span>Kirim Konfirmasi Kehadiran</span>
        {/if}
      </button>
    </form>

    {#if currentRsvp?.status === "attending" && qrDataUrl}
      <div class="pt-5 border-t border-stone-200 space-y-3 text-center">
        <div class="inline-flex items-center gap-1.5 text-sm font-bold text-stone-900">
          <QrCode class="w-4 h-4 text-[#735d33]" aria-hidden="true" />
          <span>Kartu Masuk Tamu (QR Code)</span>
        </div>
        <div class="bg-white p-4 border border-stone-200 rounded-xl inline-block">
          <img
            src={qrDataUrl}
            alt="QR Code untuk check-in tamu"
            width="176"
            height="176"
            class="w-44 h-44 mx-auto"
          />
        </div>
        <p class="text-xs text-stone-600 max-w-xs mx-auto leading-relaxed">
          Simpan atau tangkap layar QR Code ini dan tunjukkan ke panitia di meja penerima tamu saat tiba di lokasi.
        </p>
      </div>
    {/if}
  </div>
</div>
