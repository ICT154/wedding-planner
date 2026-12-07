<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  import QRCode from "qrcode";
  import type {
    OnlineInvitationData,
    InvitationWishItem,
    InvitationEvent,
  } from "@wedding/shared-types";
  import {
    INVITATION_THEMES,
    getCoupleInitials,
    formatEventDateFullId,
    formatRelativeTimeId,
    buildGoogleCalendarUrl,
    downloadEventIcs,
  } from "./themes";
  import Ornaments from "./Ornaments.svelte";
  import ThemeBackdrop from "./ThemeBackdrop.svelte";
  import MailOpen from "lucide-svelte/icons/mail-open";
  import Calendar from "lucide-svelte/icons/calendar";
  import CalendarPlus from "lucide-svelte/icons/calendar-plus";
  import MapPin from "lucide-svelte/icons/map-pin";
  import Clock from "lucide-svelte/icons/clock";
  import Copy from "lucide-svelte/icons/copy";
  import Check from "lucide-svelte/icons/check";
  import Gift from "lucide-svelte/icons/gift";
  import Heart from "lucide-svelte/icons/heart";
  import QrCode from "lucide-svelte/icons/qr-code";
  import Download from "lucide-svelte/icons/download";
  import CheckCircle2 from "lucide-svelte/icons/check-circle-2";
  import XCircle from "lucide-svelte/icons/x-circle";
  import Send from "lucide-svelte/icons/send";
  import Loader2 from "lucide-svelte/icons/loader-2";
  import X from "lucide-svelte/icons/x";
  import ChevronLeft from "lucide-svelte/icons/chevron-left";
  import ChevronRight from "lucide-svelte/icons/chevron-right";
  import Users from "lucide-svelte/icons/users";
  import Minus from "lucide-svelte/icons/minus";
  import Plus from "lucide-svelte/icons/plus";
  import Sparkles from "lucide-svelte/icons/sparkles";

  export interface PersonalGuestContext {
    code: string;
    group: { name: string; notes?: string | null };
    guests: Array<{ id: string; name: string }>;
    rsvp: { status: string; attendeesCount: number };
    qrToken: string | null;
  }

  interface Props {
    wedding: {
      groomName?: string | null;
      brideName?: string | null;
      weddingDate?: string | null;
      venueCity?: string | null;
      rsvpDeadline?: string | null;
    };
    invitation: OnlineInvitationData;
    recipientName?: string | null;
    personal?: PersonalGuestContext | null;
    initialWishes?: InvitationWishItem[];
    totalWishes?: number;
    isPreview?: boolean;
  }

  let {
    wedding,
    invitation,
    recipientName = null,
    personal = null,
    initialWishes = [],
    totalWishes = 0,
    isPreview = false,
  }: Props = $props();

  const theme = $derived(
    INVITATION_THEMES[invitation.theme] ?? INVITATION_THEMES.botanical_ivory,
  );

  const groomCallName = $derived(
    wedding.groomName?.trim() ||
      invitation.groomFullName?.trim().split(" ")[0] ||
      "Mempelai Pria",
  );
  const brideCallName = $derived(
    wedding.brideName?.trim() ||
      invitation.brideFullName?.trim().split(" ")[0] ||
      "Mempelai Wanita",
  );
  const coupleDisplayName = $derived(`${groomCallName} & ${brideCallName}`);
  const initials = $derived(getCoupleInitials(groomCallName, brideCallName));

  const displayRecipient = $derived(
    personal?.group?.name || recipientName?.trim() || "Tamu Undangan",
  );

  const primaryEventDate = $derived(
    invitation.events?.[0]?.date || wedding.weddingDate || null,
  );
  const heroImage = $derived(invitation.heroPhotoUrl || invitation.coverPhotoUrl);

  // Cover & Audio State (Autoplay on "Buka Undangan", zero floating controls)
  let isOpened = $state(false);
  let audioEl = $state<HTMLAudioElement | null>(null);
  let wasPlayingBeforeHide = false;
  let fadeInterval: ReturnType<typeof setInterval> | null = null;

  function startBackgroundMusic() {
    if (!audioEl || !invitation.musicUrl) return;
    try {
      audioEl.volume = 0;
      const playPromise = audioEl.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(() => {
            let vol = 0;
            if (fadeInterval) clearInterval(fadeInterval);
            fadeInterval = setInterval(() => {
              vol = Math.min(0.55, vol + 0.04);
              if (audioEl) audioEl.volume = vol;
              if (vol >= 0.55 && fadeInterval) {
                clearInterval(fadeInterval);
                fadeInterval = null;
              }
            }, 90);
          })
          .catch(() => {
            // Browser blocked playback or audio unavailable — fail silently
          });
      }
    } catch {
      // Fail silently
    }
  }

  function handleOpenInvitation() {
    if (isOpened) return;
    isOpened = true;
    startBackgroundMusic();
  }

  // Countdown Timer
  let countdown = $state({ days: 0, hours: 0, minutes: 0, seconds: 0, isPast: false });
  let countdownTimer: ReturnType<typeof setInterval> | null = null;

  function computeCountdown() {
    if (!primaryEventDate) {
      countdown = { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: false };
      return;
    }
    const startTime = invitation.events?.[0]?.startTime || "08:00";
    const target = new Date(`${primaryEventDate}T${startTime}:00+07:00`).getTime();
    const diff = target - Date.now();
    if (Number.isNaN(target) || diff <= 0) {
      countdown = { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true };
      return;
    }
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const seconds = Math.floor((diff / 1000) % 60);
    countdown = { days, hours, minutes, seconds, isPast: false };
  }

  // Personal RSVP & QR Code state
  let rsvpStatus = $state<"attending" | "not_attending">("attending");
  let rsvpCount = $state(1);
  let currentRsvp = $state<{ status: string; attendeesCount: number } | null>(null);
  let isSubmittingRsvp = $state(false);
  let rsvpFeedback = $state("");
  let rsvpFeedbackError = $state(false);
  let qrDataUrl = $state("");

  $effect(() => {
    if (personal) {
      currentRsvp = personal.rsvp;
      rsvpStatus = personal.rsvp.status === "not_attending" ? "not_attending" : "attending";
      rsvpCount = Math.max(1, personal.rsvp.attendeesCount || 1);
    }
  });

  async function generateQrImage() {
    if (!personal?.qrToken) return;
    try {
      qrDataUrl = await QRCode.toDataURL(personal.qrToken, {
        width: 320,
        margin: 2,
        color: {
          dark: "#15211b",
          light: "#ffffff",
        },
      });
    } catch {
      qrDataUrl = "";
    }
  }

  async function handleSubmitPersonalRsvp(e: SubmitEvent) {
    e.preventDefault();
    if (!personal) return;
    isSubmittingRsvp = true;
    rsvpFeedback = "";
    rsvpFeedbackError = false;

    try {
      const res = await fetch(`/api/invitations/${personal.code}/rsvp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: rsvpStatus,
          attendeesCount: rsvpStatus === "attending" ? rsvpCount : 0,
        }),
      });
      const json = await res.json();
      if (res.ok) {
        currentRsvp = {
          status: rsvpStatus,
          attendeesCount: rsvpStatus === "attending" ? rsvpCount : 0,
        };
        rsvpFeedback =
          json.data?.message || "Terima kasih, konfirmasi kehadiran Anda telah tercatat.";
        if (rsvpStatus === "attending") {
          await generateQrImage();
        }
      } else {
        rsvpFeedbackError = true;
        rsvpFeedback = json.error?.message || "Gagal menyimpan konfirmasi kehadiran.";
      }
    } catch {
      rsvpFeedbackError = true;
      rsvpFeedback = "Koneksi terganggu. Silakan coba beberapa saat lagi.";
    } finally {
      isSubmittingRsvp = false;
    }
  }

  function downloadQrCode() {
    if (!qrDataUrl) return;
    const a = document.createElement("a");
    a.href = qrDataUrl;
    a.download = `qr-undangan-${displayRecipient.toLowerCase().replace(/\s+/g, "-")}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  // Wishes (Buku Tamu)
  let wishes = $state<InvitationWishItem[]>([]);
  let wishesTotal = $state(0);
  let wishName = $state("");
  let wishAttendance = $state<"attending" | "maybe" | "not_attending">("attending");
  let wishAttendees = $state(1);
  let wishMessage = $state("");
  let isSubmittingWish = $state(false);
  let wishFeedback = $state("");
  let wishError = $state(false);
  let isLoadingMoreWishes = $state(false);

  $effect(() => {
    wishes = initialWishes;
    wishesTotal = totalWishes || initialWishes.length;
    if (!wishName && displayRecipient !== "Tamu Undangan") {
      wishName = displayRecipient;
    }
  });

  async function handleSubmitWish(e: SubmitEvent) {
    e.preventDefault();
    if (!wishName.trim() || !wishMessage.trim()) return;
    isSubmittingWish = true;
    wishFeedback = "";
    wishError = false;

    try {
      const res = await fetch(`/api/public/invitations/${invitation.slug}/wishes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderName: wishName.trim(),
          attendance: personal ? rsvpStatus : wishAttendance,
          attendeesCount: personal ? rsvpCount : wishAttendees,
          message: wishMessage.trim(),
          invitationCode: personal?.code ?? null,
        }),
      });
      const json = await res.json();
      if (res.ok && json.data?.wish) {
        wishes = [json.data.wish, ...wishes];
        wishesTotal += 1;
        wishMessage = "";
        wishFeedback = "Terima kasih atas ucapan dan doa restu Anda.";
      } else {
        wishError = true;
        wishFeedback = json.error?.message || "Gagal mengirim ucapan.";
      }
    } catch {
      wishError = true;
      wishFeedback = "Gagal mengirim ucapan. Periksa koneksi internet Anda.";
    } finally {
      isSubmittingWish = false;
    }
  }

  async function loadMoreWishes() {
    isLoadingMoreWishes = true;
    try {
      const res = await fetch(
        `/api/public/invitations/${invitation.slug}/wishes?limit=20&offset=${wishes.length}`,
      );
      if (res.ok) {
        const json = await res.json();
        const extra = (json.data || []) as InvitationWishItem[];
        wishes = [...wishes, ...extra];
      }
    } finally {
      isLoadingMoreWishes = false;
    }
  }

  // Copy feedback for Gift accounts / address
  let copiedKey = $state<string | null>(null);
  let copyTimer: ReturnType<typeof setTimeout> | null = null;

  async function copyText(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      copiedKey = key;
      if (copyTimer) clearTimeout(copyTimer);
      copyTimer = setTimeout(() => {
        copiedKey = null;
      }, 2200);
    } catch {
      // Fallback ignored
    }
  }

  // Gallery Lightbox
  let lightboxIndex = $state<number | null>(null);
  const activeLightboxPhoto = $derived(
    lightboxIndex !== null && invitation.gallery?.[lightboxIndex]
      ? invitation.gallery[lightboxIndex]
      : null,
  );

  function openLightbox(index: number) {
    lightboxIndex = index;
  }

  function closeLightbox() {
    lightboxIndex = null;
  }

  function stepLightbox(delta: number) {
    if (lightboxIndex === null || !invitation.gallery?.length) return;
    const len = invitation.gallery.length;
    lightboxIndex = (lightboxIndex + delta + len) % len;
  }

  function handleWindowKeydown(e: KeyboardEvent) {
    if (lightboxIndex === null) return;
    if (e.key === "Escape") {
      e.preventDefault();
      closeLightbox();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      stepLightbox(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      stepLightbox(-1);
    }
  }

  function handleVisibilityChange() {
    if (!audioEl) return;
    if (document.hidden) {
      wasPlayingBeforeHide = !audioEl.paused;
      if (!audioEl.paused) audioEl.pause();
    } else if (wasPlayingBeforeHide && isOpened) {
      audioEl.play().catch(() => {});
    }
  }

  onMount(() => {
    computeCountdown();
    countdownTimer = setInterval(computeCountdown, 1000);
    generateQrImage();
    document.addEventListener("visibilitychange", handleVisibilityChange);
  });

  onDestroy(() => {
    if (countdownTimer) clearInterval(countdownTimer);
    if (fadeInterval) clearInterval(fadeInterval);
    if (copyTimer) clearTimeout(copyTimer);
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    }
    if (audioEl) {
      audioEl.pause();
    }
  });

  const hasGiftContent = $derived(
    invitation.showGiftSection &&
      ((invitation.giftAccounts && invitation.giftAccounts.length > 0) ||
        Boolean(invitation.giftAddress?.trim())),
  );

  function attendanceLabel(att: string) {
    if (att === "attending") return "Hadir";
    if (att === "not_attending") return "Tidak Hadir";
    return "Masih Ragu";
  }

  function attendanceClass(att: string) {
    if (att === "attending") return theme.badgeAttending;
    if (att === "not_attending") return theme.badgeAbsent;
    return theme.badgeMaybe;
  }

  function formatEventTime(ev: InvitationEvent) {
    const end = ev.endTime?.trim() ? ` - ${ev.endTime.trim()}` : "";
    return `${ev.startTime}${end} ${ev.timezone}`;
  }
</script>

<svelte:head>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
  <link
    href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Playfair+Display:ital,wght@0,400;0,500;0,600;1,400&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap"
    rel="stylesheet"
  />
</svelte:head>

<svelte:window onkeydown={handleWindowKeydown} />

{#if invitation.musicUrl}
  <!-- Hidden ambient music element: auto-plays on "Buka Undangan" without floating controls -->
  <audio bind:this={audioEl} src={invitation.musicUrl} loop preload="auto" class="hidden"></audio>
{/if}

<div
  class="inv-root min-h-dvh w-full relative overflow-x-clip {theme.pageBg}"
  class:h-dvh={!isOpened}
  class:overflow-hidden={!isOpened}
  style="--inv-display-font: {theme.displayFont}; --inv-ornament: {theme.ornamentColor};"
>
  <!-- ========================================================= -->
  <!-- SAMPUL PEMBUKA (ORCHESTRATED CURTAIN REVEAL)              -->
  <!-- ========================================================= -->
  <div
    class="inv-cover fixed inset-0 z-50 h-dvh w-full flex flex-col items-center justify-center overflow-hidden {theme.coverBg}"
    class:inv-cover-opened={isOpened}
    aria-hidden={isOpened}
  >
    {#if invitation.coverPhotoUrl}
      <img
        src={invitation.coverPhotoUrl}
        alt="Sampul pernikahan {coupleDisplayName}"
        class="absolute inset-0 w-full h-full object-cover object-center scale-[1.02]"
      />
      <div class="absolute inset-0 {theme.coverOverlay}"></div>
    {:else}
      <ThemeBackdrop theme={invitation.theme} variant="cover" uid="cover" />
    {/if}

    <!-- Inner Stationery Frame & Corner Ornaments -->
    <div
      class="absolute inset-3 sm:inset-6 rounded-2xl border pointer-events-none"
      style="border-color: {invitation.coverPhotoUrl ? '#f5eee040' : `${theme.ornamentColor}45`}"
    ></div>
    <Ornaments
      theme={invitation.theme}
      variant="corner-tl"
      color={invitation.coverPhotoUrl ? "#e5cb94" : theme.ornamentColor}
      class="absolute top-4 left-4 sm:top-7 sm:left-7 w-20 h-20 sm:w-28 sm:h-28"
    />
    <Ornaments
      theme={invitation.theme}
      variant="corner-br"
      color={invitation.coverPhotoUrl ? "#e5cb94" : theme.ornamentColor}
      class="absolute bottom-4 right-4 sm:bottom-7 sm:right-7 w-20 h-20 sm:w-28 sm:h-28"
    />

    <!-- Cover Content -->
    <div
      class="relative z-10 w-full max-w-lg mx-auto px-6 py-8 text-center flex flex-col items-center justify-between min-h-[78dvh] max-h-[680px]"
    >
      <div class="space-y-3">
        <Ornaments
          theme={invitation.theme}
          variant="emblem"
          color={invitation.coverPhotoUrl ? "#e5cb94" : theme.ornamentColor}
        />
        <p
          class="text-sm tracking-[0.18em] font-medium {invitation.coverPhotoUrl || theme.isDark || invitation.theme === 'javanese_heritage'
            ? 'text-[#ebe0ca]'
            : theme.inkMuted}"
        >
          Undangan Pernikahan
        </p>
      </div>

      <div class="space-y-4 my-auto py-4">
        <h1
          class="inv-serif text-4xl sm:text-6xl font-normal leading-[1.08] tracking-tight {invitation.coverPhotoUrl || theme.isDark || invitation.theme === 'javanese_heritage'
            ? 'text-[#faf5eb]'
            : theme.inkPrimary}"
        >
          {groomCallName}
          <span
            class="block sm:inline italic font-normal text-3xl sm:text-5xl mx-1.5"
            style="color: {invitation.coverPhotoUrl ? '#e5cb94' : theme.ornamentColor}"
          >
            &amp;
          </span>
          {brideCallName}
        </h1>

        {#if primaryEventDate}
          <p
            class="text-sm sm:text-base tracking-wide {invitation.coverPhotoUrl || theme.isDark || invitation.theme === 'javanese_heritage'
              ? 'text-[#e8decb]'
              : theme.inkSecondary}"
          >
            {formatEventDateFullId(primaryEventDate)}
          </p>
        {/if}
      </div>

      <!-- Recipient Plate & CTA -->
      <div class="w-full max-w-xs space-y-5">
        <div
          class="px-5 py-4 rounded-2xl border backdrop-blur-sm {invitation.coverPhotoUrl || theme.isDark || invitation.theme === 'javanese_heritage'
            ? 'bg-[#0f1c17]/45 border-[#e5cb94]/40 text-[#faf5eb]'
            : 'bg-[#fefdfb]/85 border-[#d9ccb5] text-[#1a2821]'}"
        >
          <p
            class="text-xs mb-1 {invitation.coverPhotoUrl || theme.isDark || invitation.theme === 'javanese_heritage'
              ? 'text-[#e3d7c0]'
              : theme.inkMuted}"
          >
            Kepada Yth. Bapak/Ibu/Saudara/i
          </p>
          <p class="inv-serif text-2xl font-medium leading-snug break-words">
            {displayRecipient}
          </p>
          {#if personal?.guests && personal.guests.length > 1}
            <p
              class="text-xs mt-1.5 opacity-85 leading-relaxed"
            >
              {personal.guests.map((g) => g.name).join(", ")}
            </p>
          {/if}
        </div>

        <button
          type="button"
          onclick={handleOpenInvitation}
          class="wp-tactile min-h-[50px] w-full sm:w-auto px-8 py-3 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2.5 shadow-lg {invitation.coverPhotoUrl || invitation.theme === 'javanese_heritage'
            ? 'bg-[#d4b370] hover:bg-[#e1c484] text-[#1a140d]'
            : theme.primaryBtn}"
        >
          <MailOpen class="w-4 h-4" aria-hidden="true" />
          <span>Buka Undangan</span>
        </button>
      </div>
    </div>
  </div>

  <!-- ========================================================= -->
  <!-- BANNER PRATINJAU (KHUSUS PEMILIK SAAT ?preview=1)         -->
  <!-- ========================================================= -->
  {#if isPreview}
    <div class="sticky top-0 z-30 bg-[#15211b] text-[#faf6ed] px-4 py-2.5 text-center text-xs sm:text-sm border-b border-[#8f7440]/40 flex flex-wrap items-center justify-center gap-3">
      <span class="inline-flex items-center gap-1.5">
        <Sparkles class="w-3.5 h-3.5 text-[#d4b370]" aria-hidden="true" />
        Mode Pratinjau — {invitation.isPublished ? "Undangan sudah aktif untuk publik" : "Status masih Draft (belum bisa dibuka tamu)"}
      </span>
      <a
        href="/invitation"
        class="underline underline-offset-2 text-[#e2c482] hover:text-white font-medium"
      >
        Kembali ke Studio Editor
      </a>
    </div>
  {/if}

  <!-- ========================================================= -->
  <!-- 1. HERO & HITUNG MUNDUR HARI H                            -->
  <!-- ========================================================= -->
  <section class="relative px-5 pt-16 pb-20 sm:pt-24 sm:pb-24 text-center overflow-hidden">
    <ThemeBackdrop theme={invitation.theme} variant="hero" uid="hero" />
    <Ornaments
      theme={invitation.theme}
      variant="corner-tl"
      color={theme.ornamentColor}
      class="absolute top-3 left-3 sm:top-6 sm:left-6 w-20 h-20 sm:w-28 sm:h-28 opacity-80"
    />
    <Ornaments
      theme={invitation.theme}
      variant="corner-br"
      color={theme.ornamentColor}
      class="absolute bottom-3 right-3 sm:bottom-6 sm:right-6 w-20 h-20 sm:w-28 sm:h-28 opacity-80"
    />

    <div class="relative z-10 max-w-2xl mx-auto space-y-8">
      <div class="space-y-2">
        <Ornaments theme={invitation.theme} variant="emblem" color={theme.ornamentColor} />
        <p class="text-sm tracking-[0.16em] {theme.inkMuted}">
          The Wedding of
        </p>
      </div>

      <!-- Arch Portrait or Bespoke Monogram -->
      <div class="flex justify-center">
        {#if heroImage}
          <div
            class="relative p-2.5 rounded-t-[999px] rounded-b-3xl border {theme.hairlineStrong} max-w-[280px] sm:max-w-[320px] w-full"
          >
            <div class="overflow-hidden rounded-t-[999px] rounded-b-2xl aspect-[3/4]">
              <img
                src={heroImage}
                alt="Foto pasangan {coupleDisplayName}"
                class="w-full h-full object-cover object-center"
              />
            </div>
          </div>
        {:else}
          <Ornaments
            theme={invitation.theme}
            variant="monogram"
            color={theme.ornamentColor}
            {initials}
            class="w-52 sm:w-60"
          />
        {/if}
      </div>

      <div class="space-y-3">
        <h2 class="inv-serif text-4xl sm:text-6xl font-normal tracking-tight leading-tight {theme.inkPrimary}">
          {groomCallName}
          <span class="italic font-normal mx-1.5 {theme.accent}">&amp;</span>
          {brideCallName}
        </h2>

        <div class="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-sm sm:text-base {theme.inkSecondary}">
          {#if primaryEventDate}
            <span class="inline-flex items-center gap-1.5">
              <Calendar class="w-4 h-4 {theme.accent}" aria-hidden="true" />
              {formatEventDateFullId(primaryEventDate)}
            </span>
          {/if}
          {#if wedding.venueCity}
            <span class="inline-flex items-center gap-1.5">
              <MapPin class="w-4 h-4 {theme.accent}" aria-hidden="true" />
              {wedding.venueCity}
            </span>
          {/if}
        </div>
      </div>

      <!-- Live Countdown -->
      {#if primaryEventDate}
        <div class="pt-2">
          {#if countdown.isPast}
            <p class="inv-serif italic text-xl {theme.accent}">
              Hari bahagia telah tiba. Terima kasih atas doa dan kehadiran Anda.
            </p>
          {:else}
            <div class="grid grid-cols-4 gap-2.5 sm:gap-4 max-w-md mx-auto">
              {#each [
                { label: "Hari", value: countdown.days },
                { label: "Jam", value: countdown.hours },
                { label: "Menit", value: countdown.minutes },
                { label: "Detik", value: countdown.seconds },
              ] as unit}
                <div class="rounded-2xl border py-3.5 px-2 {theme.surfaceBg}">
                  <div
                    class="inv-serif text-3xl sm:text-4xl font-medium tabular-nums leading-none {theme.inkPrimary}"
                    style="font-variant-numeric: lining-nums tabular-nums;"
                  >
                    {String(unit.value).padStart(2, "0")}
                  </div>
                  <div class="text-xs mt-1.5 {theme.inkMuted}">{unit.label}</div>
                </div>
              {/each}
            </div>
          {/if}
        </div>
      {/if}

      {#if invitation.events && invitation.events.length > 0}
        <div class="pt-1">
          <a
            href={buildGoogleCalendarUrl(invitation.events[0], coupleDisplayName)}
            target="_blank"
            rel="noopener noreferrer"
            class="wp-tactile min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full text-sm font-medium {theme.secondaryBtn}"
          >
            <CalendarPlus class="w-4 h-4" aria-hidden="true" />
            <span>Simpan Tanggal di Kalender</span>
          </a>
        </div>
      {/if}
    </div>
  </section>

  <!-- ========================================================= -->
  <!-- 2. SALAM & KUTIPAN PEMBUKA                                -->
  <!-- ========================================================= -->
  {#if invitation.openingGreeting || invitation.quoteText}
    <section class="relative px-5 py-16 sm:py-20 border-y {theme.hairline} {theme.bandBg} inv-band-{invitation.theme}">
      <div class="max-w-xl mx-auto text-center space-y-6">
        {#if invitation.openingGreeting}
          <p class="inv-serif italic text-2xl sm:text-3xl font-normal {theme.inkPrimary}">
            {invitation.openingGreeting}
          </p>
        {/if}

        <Ornaments theme={invitation.theme} variant="divider" color={theme.ornamentColor} />

        {#if invitation.quoteText}
          <blockquote class="inv-serif text-lg sm:text-xl leading-relaxed italic {theme.inkSecondary}">
            “{invitation.quoteText}”
          </blockquote>
        {/if}

        {#if invitation.quoteSource}
          <p class="text-xs sm:text-sm font-medium tracking-wide {theme.accent}">
            {invitation.quoteSource}
          </p>
        {/if}
      </div>
    </section>
  {/if}

  <!-- ========================================================= -->
  <!-- 3. PROFIL MEMPELAI                                        -->
  <!-- ========================================================= -->
  <section class="px-5 py-18 sm:py-24">
    <div class="max-w-3xl mx-auto space-y-12 text-center">
      <div class="space-y-3 max-w-lg mx-auto">
        <h2 class="inv-serif text-3xl sm:text-5xl font-normal {theme.inkPrimary}">
          Mempelai
        </h2>
        <p class="text-sm sm:text-base leading-relaxed {theme.inkMuted}">
          Dengan memohon rahmat dan ridho Tuhan Yang Maha Esa, kami bermaksud menyelenggarakan acara pernikahan putra-putri kami.
        </p>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-10 md:gap-6">
        <!-- Mempelai Pria -->
        <article class="flex flex-col items-center text-center space-y-4">
          {#if invitation.groomPhotoUrl}
            <div class="p-2 rounded-t-[999px] rounded-b-2xl border {theme.hairlineStrong} w-48 sm:w-52">
              <div class="overflow-hidden rounded-t-[999px] rounded-b-xl aspect-[3/4]">
                <img
                  src={invitation.groomPhotoUrl}
                  alt={invitation.groomFullName || groomCallName}
                  class="w-full h-full object-cover object-top"
                  loading="lazy"
                />
              </div>
            </div>
          {:else}
            <div
              class="w-32 h-40 rounded-t-[999px] rounded-b-2xl border flex items-center justify-center {theme.surfaceBg}"
              style="border-color: {theme.ornamentColor}80"
            >
              <span class="inv-serif text-5xl font-light {theme.accent}">{initials[0]}</span>
            </div>
          {/if}

          <div class="space-y-1.5">
            <h3 class="inv-serif text-3xl sm:text-4xl font-medium leading-tight {theme.inkPrimary}">
              {invitation.groomFullName || groomCallName}
            </h3>
            {#if invitation.groomParents}
              <p class="text-sm leading-relaxed max-w-xs mx-auto {theme.inkMuted}">
                {invitation.groomParents}
              </p>
            {/if}
          </div>

          {#if invitation.groomInstagram}
            <a
              href="https://instagram.com/{invitation.groomInstagram.replace(/^@+/, '')}"
              target="_blank"
              rel="noopener noreferrer"
              class="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-medium border {theme.hairline} {theme.inkSecondary} hover:opacity-80"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="w-3.5 h-3.5 {theme.accent}" aria-hidden="true">
                <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
                <circle cx="12" cy="12" r="4.2" />
                <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
              </svg>
              <span>@{invitation.groomInstagram.replace(/^@+/, "")}</span>
            </a>
          {/if}
        </article>

        <!-- Ampersand Separator -->
        <div class="flex items-center justify-center py-2" aria-hidden="true">
          <span class="inv-serif italic text-5xl sm:text-6xl font-light {theme.accent}">
            &amp;
          </span>
        </div>

        <!-- Mempelai Wanita -->
        <article class="flex flex-col items-center text-center space-y-4">
          {#if invitation.bridePhotoUrl}
            <div class="p-2 rounded-t-[999px] rounded-b-2xl border {theme.hairlineStrong} w-48 sm:w-52">
              <div class="overflow-hidden rounded-t-[999px] rounded-b-xl aspect-[3/4]">
                <img
                  src={invitation.bridePhotoUrl}
                  alt={invitation.brideFullName || brideCallName}
                  class="w-full h-full object-cover object-top"
                  loading="lazy"
                />
              </div>
            </div>
          {:else}
            <div
              class="w-32 h-40 rounded-t-[999px] rounded-b-2xl border flex items-center justify-center {theme.surfaceBg}"
              style="border-color: {theme.ornamentColor}80"
            >
              <span class="inv-serif text-5xl font-light {theme.accent}">{initials[1]}</span>
            </div>
          {/if}

          <div class="space-y-1.5">
            <h3 class="inv-serif text-3xl sm:text-4xl font-medium leading-tight {theme.inkPrimary}">
              {invitation.brideFullName || brideCallName}
            </h3>
            {#if invitation.brideParents}
              <p class="text-sm leading-relaxed max-w-xs mx-auto {theme.inkMuted}">
                {invitation.brideParents}
              </p>
            {/if}
          </div>

          {#if invitation.brideInstagram}
            <a
              href="https://instagram.com/{invitation.brideInstagram.replace(/^@+/, '')}"
              target="_blank"
              rel="noopener noreferrer"
              class="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-medium border {theme.hairline} {theme.inkSecondary} hover:opacity-80"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="w-3.5 h-3.5 {theme.accent}" aria-hidden="true">
                <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
                <circle cx="12" cy="12" r="4.2" />
                <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
              </svg>
              <span>@{invitation.brideInstagram.replace(/^@+/, "")}</span>
            </a>
          {/if}
        </article>
      </div>
    </div>
  </section>

  <!-- ========================================================= -->
  <!-- 4. RANGKAIAN ACARA (AKAD & RESEPSI)                       -->
  <!-- ========================================================= -->
  {#if invitation.events && invitation.events.length > 0}
    <section class="relative px-5 py-18 sm:py-24 border-y {theme.hairline} {theme.bandBg} inv-band-{invitation.theme}">
      <div class="max-w-3xl mx-auto space-y-10">
        <div class="text-center space-y-3">
          <h2 class="inv-serif text-3xl sm:text-5xl font-normal {theme.inkPrimary}">
            Rangkaian Acara
          </h2>
          <Ornaments theme={invitation.theme} variant="divider" color={theme.ornamentColor} />
        </div>

        <div
          class="grid grid-cols-1 gap-6 {invitation.events.length > 1 ? 'md:grid-cols-2' : 'max-w-lg mx-auto'}"
        >
          {#each invitation.events as ev (ev.id)}
            <article class="rounded-3xl border p-6 sm:p-8 flex flex-col justify-between space-y-6 text-center {theme.surfaceBg}">
              <div class="space-y-4">
                <h3 class="inv-serif text-3xl font-medium {theme.inkPrimary}">
                  {ev.title}
                </h3>

                <div class="space-y-2.5 text-sm {theme.inkSecondary}">
                  <div class="inline-flex items-center justify-center gap-2 font-medium">
                    <Calendar class="w-4 h-4 shrink-0 {theme.accent}" aria-hidden="true" />
                    <span>{formatEventDateFullId(ev.date)}</span>
                  </div>
                  <div class="flex items-center justify-center gap-2">
                    <Clock class="w-4 h-4 shrink-0 {theme.accent}" aria-hidden="true" />
                    <span class="tabular-nums">{formatEventTime(ev)}</span>
                  </div>
                </div>

                <div class="pt-3 border-t {theme.hairline} space-y-1.5">
                  <p class="font-semibold text-base {theme.inkPrimary}">
                    {ev.venueName}
                  </p>
                  {#if ev.address}
                    <p class="text-sm leading-relaxed {theme.inkMuted}">
                      {ev.address}
                    </p>
                  {/if}
                  {#if ev.note}
                    <p class="text-xs italic pt-1 {theme.accent}">
                      {ev.note}
                    </p>
                  {/if}
                </div>
              </div>

              <div class="flex flex-col sm:flex-row gap-2.5 pt-2">
                {#if ev.mapsUrl}
                  <a
                    href={ev.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    class="wp-tactile min-h-[44px] flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-xs sm:text-sm font-medium {theme.primaryBtn}"
                  >
                    <MapPin class="w-4 h-4" aria-hidden="true" />
                    <span>Google Maps</span>
                  </a>
                {/if}
                <button
                  type="button"
                  onclick={() => downloadEventIcs(ev, coupleDisplayName)}
                  class="wp-tactile min-h-[44px] flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-xs sm:text-sm font-medium {theme.secondaryBtn}"
                >
                  <CalendarPlus class="w-4 h-4" aria-hidden="true" />
                  <span>Simpan Jadwal</span>
                </button>
              </div>
            </article>
          {/each}
        </div>

        {#if invitation.dressCode}
          <div class="max-w-lg mx-auto rounded-2xl border px-5 py-4 text-center space-y-1 {theme.surfaceBg}">
            <p class="text-xs font-medium {theme.accent}">Nuansa Busana (Dress Code)</p>
            <p class="text-sm {theme.inkSecondary}">{invitation.dressCode}</p>
          </div>
        {/if}
      </div>
    </section>
  {/if}

  <!-- ========================================================= -->
  <!-- 5. KISAH CINTA (LOVE STORY TIMELINE)                      -->
  <!-- ========================================================= -->
  {#if invitation.loveStory && invitation.loveStory.length > 0}
    <section class="px-5 py-18 sm:py-24">
      <div class="max-w-2xl mx-auto space-y-12">
        <div class="text-center space-y-3">
          <h2 class="inv-serif text-3xl sm:text-5xl font-normal {theme.inkPrimary}">
            Kisah Kami
          </h2>
          <Ornaments theme={invitation.theme} variant="divider" color={theme.ornamentColor} />
        </div>

        <ol class="relative space-y-8 pl-7 sm:pl-9 border-l {theme.hairlineStrong}">
          {#each invitation.loveStory as story (story.id)}
            <li class="relative space-y-1.5">
              <span
                class="absolute -left-[33px] sm:-left-[41px] top-1.5 w-3 h-3 rotate-45 border"
                style="background-color: {theme.ornamentColor}; border-color: {theme.ornamentColor};"
                aria-hidden="true"
              ></span>
              <p class="text-xs font-semibold tracking-wider {theme.accent}">
                {story.year}
              </p>
              <h3 class="inv-serif text-2xl sm:text-3xl font-medium {theme.inkPrimary}">
                {story.title}
              </h3>
              <p class="text-sm sm:text-base leading-relaxed {theme.inkSecondary}">
                {story.description}
              </p>
            </li>
          {/each}
        </ol>
      </div>
    </section>
  {/if}

  <!-- ========================================================= -->
  <!-- 6. GALERI FOTO PREWEDDING                                 -->
  <!-- ========================================================= -->
  {#if invitation.gallery && invitation.gallery.length > 0}
    <section class="relative px-5 py-18 sm:py-24 border-t {theme.hairline} {theme.bandBg} inv-band-{invitation.theme}">
      <div class="max-w-3xl mx-auto space-y-10">
        <div class="text-center space-y-3">
          <h2 class="inv-serif text-3xl sm:text-5xl font-normal {theme.inkPrimary}">
            Momen Bahagia
          </h2>
          <Ornaments theme={invitation.theme} variant="divider" color={theme.ornamentColor} />
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
          {#each invitation.gallery as photo, idx (photo.id)}
            <button
              type="button"
              onclick={() => openLightbox(idx)}
              aria-label="Lihat foto {photo.caption || `galeri ${idx + 1}`}"
              class="group relative overflow-hidden rounded-2xl border {theme.hairline} focus-visible:ring-2 {idx === 0 && invitation.gallery.length >= 3
                ? 'col-span-2 aspect-[16/10]'
                : 'aspect-[4/5]'}"
            >
              <img
                src={photo.url}
                alt={photo.caption || `Foto prewedding ${coupleDisplayName}`}
                loading="lazy"
                class="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
              />
              {#if photo.caption}
                <span class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent px-3 py-2.5 text-left text-xs text-white/95 line-clamp-1">
                  {photo.caption}
                </span>
              {/if}
            </button>
          {/each}
        </div>
      </div>
    </section>
  {/if}

  <!-- ========================================================= -->
  <!-- 7. TANDA KASIH (AMPLOP DIGITAL & KIRIM KADO)              -->
  <!-- ========================================================= -->
  {#if hasGiftContent}
    <section class="px-5 py-18 sm:py-24 border-t {theme.hairline}">
      <div class="max-w-2xl mx-auto space-y-10 text-center">
        <div class="space-y-3 max-w-lg mx-auto">
          <div class="inline-flex items-center justify-center w-11 h-11 rounded-full border {theme.accentSoft}">
            <Gift class="w-5 h-5" aria-hidden="true" />
          </div>
          <h2 class="inv-serif text-3xl sm:text-5xl font-normal {theme.inkPrimary}">
            Tanda Kasih
          </h2>
          <p class="text-sm sm:text-base leading-relaxed {theme.inkMuted}">
            Doa restu Anda merupakan karunia terindah bagi kami. Namun jika berkenan memberikan tanda kasih, dapat disalurkan melalui berikut ini.
          </p>
        </div>

        {#if invitation.giftAccounts && invitation.giftAccounts.length > 0}
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
            {#each invitation.giftAccounts as acc (acc.id)}
              <div class="rounded-2xl border p-5 sm:p-6 space-y-4 {theme.surfaceBg}">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-xs font-semibold tracking-wide {theme.accent}">
                    {acc.bankName}
                  </span>
                </div>
                <div>
                  <p class="text-xl sm:text-2xl font-semibold tracking-wide tabular-nums break-all {theme.inkPrimary}">
                    {acc.accountNumber}
                  </p>
                  <p class="text-sm mt-1 {theme.inkMuted}">
                    a.n. {acc.accountHolder}
                  </p>
                </div>
                <button
                  type="button"
                  onclick={() => copyText(`acc-${acc.id}`, acc.accountNumber)}
                  class="wp-tactile min-h-[42px] w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full text-xs font-medium {theme.secondaryBtn}"
                >
                  {#if copiedKey === `acc-${acc.id}`}
                    <Check class="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Nomor Tersalin</span>
                  {:else}
                    <Copy class="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Salin Nomor Rekening</span>
                  {/if}
                </button>
              </div>
            {/each}
          </div>
        {/if}

        {#if invitation.giftAddress}
          <div class="rounded-2xl border p-5 sm:p-6 space-y-3 text-left {theme.surfaceBg}">
            <p class="text-xs font-semibold {theme.accent}">Alamat Pengiriman Kado</p>
            {#if invitation.giftRecipient}
              <p class="font-semibold text-sm {theme.inkPrimary}">
                Penerima: {invitation.giftRecipient}
              </p>
            {/if}
            <p class="text-sm leading-relaxed {theme.inkSecondary}">
              {invitation.giftAddress}
            </p>
            <button
              type="button"
              onclick={() =>
                copyText(
                  "gift-address",
                  [invitation.giftRecipient, invitation.giftAddress].filter(Boolean).join(" - "),
                )}
              class="wp-tactile min-h-[42px] inline-flex items-center justify-center gap-2 px-5 py-2 rounded-full text-xs font-medium {theme.secondaryBtn}"
            >
              {#if copiedKey === "gift-address"}
                <Check class="w-3.5 h-3.5" aria-hidden="true" />
                <span>Alamat Tersalin</span>
              {:else}
                <Copy class="w-3.5 h-3.5" aria-hidden="true" />
                <span>Salin Alamat</span>
              {/if}
            </button>
          </div>
        {/if}
      </div>
    </section>
  {/if}

  <!-- ========================================================= -->
  <!-- 8. RSVP KEHADIRAN, QR CHECK-IN & BUKU TAMU                -->
  <!-- ========================================================= -->
  <section class="relative px-5 py-18 sm:py-24 border-t {theme.hairline} {theme.bandBg} inv-band-{invitation.theme}">
    <div class="max-w-2xl mx-auto space-y-12">
      <div class="text-center space-y-3">
        <h2 class="inv-serif text-3xl sm:text-5xl font-normal {theme.inkPrimary}">
          {personal ? "Konfirmasi Kehadiran & Ucapan" : "Ucapan & Doa Restu"}
        </h2>
        <Ornaments theme={invitation.theme} variant="divider" color={theme.ornamentColor} />
      </div>

      <!-- A. Personal Guest RSVP + QR Check-in (when opened via /rsvp/[code] or ?code=...) -->
      {#if personal}
        <div class="rounded-3xl border p-6 sm:p-8 space-y-6 {theme.surfaceBg}">
          <div class="space-y-1.5 border-b pb-4 {theme.hairline}">
            <p class="text-xs font-medium {theme.accent}">Undangan Personal</p>
            <h3 class="inv-serif text-2xl sm:text-3xl font-medium {theme.inkPrimary}">
              {personal.group.name}
            </h3>
            {#if personal.guests.length > 0}
              <p class="text-xs sm:text-sm flex items-center gap-1.5 {theme.inkMuted}">
                <Users class="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{personal.guests.map((g) => g.name).join(", ")}</span>
              </p>
            {/if}
          </div>

          {#if rsvpFeedback}
            <div
              role="status"
              class="rounded-xl px-4 py-3 text-sm border {rsvpFeedbackError
                ? theme.badgeAbsent
                : theme.badgeAttending}"
            >
              {rsvpFeedback}
            </div>
          {/if}

          <form onsubmit={handleSubmitPersonalRsvp} class="space-y-5">
            <fieldset class="space-y-3">
              <legend class="text-sm font-semibold {theme.inkPrimary}">
                Apakah Anda berkenan hadir?
              </legend>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label
                  class="min-h-[60px] p-4 rounded-2xl border cursor-pointer flex items-center justify-between gap-3 transition-colors {rsvpStatus === 'attending'
                    ? `${theme.accentSoft} ring-1`
                    : `${theme.hairline}`}"
                >
                  <input
                    type="radio"
                    name="personalRsvp"
                    value="attending"
                    bind:group={rsvpStatus}
                    class="sr-only"
                  />
                  <div>
                    <div class="text-sm font-semibold">Ya, Saya Hadir</div>
                    <div class="text-xs opacity-80">InsyaAllah hadir di hari acara</div>
                  </div>
                  <CheckCircle2 class="w-5 h-5 shrink-0" aria-hidden="true" />
                </label>

                <label
                  class="min-h-[60px] p-4 rounded-2xl border cursor-pointer flex items-center justify-between gap-3 transition-colors {rsvpStatus === 'not_attending'
                    ? `${theme.badgeAbsent} ring-1`
                    : `${theme.hairline}`}"
                >
                  <input
                    type="radio"
                    name="personalRsvp"
                    value="not_attending"
                    bind:group={rsvpStatus}
                    class="sr-only"
                  />
                  <div>
                    <div class="text-sm font-semibold">Maaf, Tidak Hadir</div>
                    <div class="text-xs opacity-80">Berhalangan hadir di lokasi</div>
                  </div>
                  <XCircle class="w-5 h-5 shrink-0" aria-hidden="true" />
                </label>
              </div>
            </fieldset>

            {#if rsvpStatus === "attending"}
              <div class="flex items-center justify-between gap-4 rounded-2xl border px-4 py-3 {theme.hairline}">
                <div>
                  <div class="text-sm font-semibold {theme.inkPrimary}">Jumlah Tamu</div>
                  <div class="text-xs {theme.inkMuted}">Termasuk Anda dan pendamping</div>
                </div>
                <div class="inline-flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Kurangi jumlah tamu"
                    onclick={() => (rsvpCount = Math.max(1, rsvpCount - 1))}
                    class="min-h-[44px] min-w-[44px] rounded-xl border inline-flex items-center justify-center {theme.hairline} {theme.inkPrimary}"
                  >
                    <Minus class="w-4 h-4" aria-hidden="true" />
                  </button>
                  <span class="w-9 text-center text-base font-semibold tabular-nums {theme.inkPrimary}">
                    {rsvpCount}
                  </span>
                  <button
                    type="button"
                    aria-label="Tambah jumlah tamu"
                    onclick={() => (rsvpCount = Math.min(15, rsvpCount + 1))}
                    class="min-h-[44px] min-w-[44px] rounded-xl border inline-flex items-center justify-center {theme.hairline} {theme.inkPrimary}"
                  >
                    <Plus class="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            {/if}

            <button
              type="submit"
              disabled={isSubmittingRsvp}
              class="wp-tactile min-h-[48px] w-full rounded-full px-6 py-3 text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50 {theme.primaryBtn}"
            >
              {#if isSubmittingRsvp}
                <Loader2 class="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Menyimpan konfirmasi...</span>
              {:else}
                <CheckCircle2 class="w-4 h-4" aria-hidden="true" />
                <span>Kirim Konfirmasi Kehadiran</span>
              {/if}
            </button>
          </form>

          <!-- QR Check-in Pass -->
          {#if (currentRsvp?.status === "attending" || currentRsvp?.status === "checked_in") && qrDataUrl}
            <div class="pt-6 border-t {theme.hairline} text-center space-y-4">
              <div class="inline-flex items-center gap-2 text-sm font-semibold {theme.inkPrimary}">
                <QrCode class="w-4 h-4 {theme.accent}" aria-hidden="true" />
                <span>Kartu Masuk Tamu (QR Check-in)</span>
              </div>
              <div class="bg-white p-4 rounded-2xl inline-block shadow-sm border border-stone-200">
                <img
                  src={qrDataUrl}
                  alt="QR Code check-in untuk {personal.group.name}"
                  width="184"
                  height="184"
                  class="w-44 h-44 sm:w-48 sm:h-48 mx-auto"
                />
              </div>
              <p class="text-xs max-w-xs mx-auto leading-relaxed {theme.inkMuted}">
                Tunjukkan QR Code ini di meja penerima tamu saat tiba di lokasi acara.
              </p>
              <button
                type="button"
                onclick={downloadQrCode}
                class="wp-tactile min-h-[42px] inline-flex items-center justify-center gap-2 px-5 py-2 rounded-full text-xs font-medium {theme.secondaryBtn}"
              >
                <Download class="w-3.5 h-3.5" aria-hidden="true" />
                <span>Simpan Gambar QR</span>
              </button>
            </div>
          {/if}
        </div>
      {/if}

      <!-- B. Form Ucapan & Doa (Buku Tamu) -->
      <div class="rounded-3xl border p-6 sm:p-8 space-y-5 {theme.surfaceBg}">
        <div class="space-y-1">
          <h3 class="inv-serif text-2xl sm:text-3xl font-medium {theme.inkPrimary}">
            Kirim Ucapan &amp; Doa
          </h3>
          <p class="text-sm {theme.inkMuted}">
            Tuliskan doa terbaik Anda untuk langkah baru {coupleDisplayName}.
          </p>
        </div>

        {#if wishFeedback}
          <div
            role="status"
            class="rounded-xl px-4 py-3 text-sm border {wishError
              ? theme.badgeAbsent
              : theme.badgeAttending}"
          >
            {wishFeedback}
          </div>
        {/if}

        <form onsubmit={handleSubmitWish} class="space-y-4">
          <div>
            <label for="wishSenderName" class="block text-sm font-medium mb-1.5 {theme.inkPrimary}">
              Nama Anda
            </label>
            <input
              id="wishSenderName"
              type="text"
              bind:value={wishName}
              required
              maxlength="120"
              placeholder="Contoh: Budi Santoso & Keluarga"
              class="w-full min-h-[44px] px-4 py-2.5 rounded-xl border text-base sm:text-sm focus:outline-none focus:ring-2 {theme.inputClass}"
            />
          </div>

          {#if !personal}
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label for="wishAttendance" class="block text-sm font-medium mb-1.5 {theme.inkPrimary}">
                  Konfirmasi Kehadiran
                </label>
                <select
                  id="wishAttendance"
                  bind:value={wishAttendance}
                  class="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border text-base sm:text-sm focus:outline-none focus:ring-2 {theme.inputClass}"
                >
                  <option value="attending">InsyaAllah Hadir</option>
                  <option value="maybe">Masih Ragu</option>
                  <option value="not_attending">Maaf, Tidak Hadir</option>
                </select>
              </div>

              {#if wishAttendance !== "not_attending"}
                <div>
                  <label for="wishAttendees" class="block text-sm font-medium mb-1.5 {theme.inkPrimary}">
                    Perkiraan Jumlah Hadir
                  </label>
                  <select
                    id="wishAttendees"
                    bind:value={wishAttendees}
                    class="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border text-base sm:text-sm focus:outline-none focus:ring-2 {theme.inputClass}"
                  >
                    {#each [1, 2, 3, 4, 5, 6] as n}
                      <option value={n}>{n} orang</option>
                    {/each}
                  </select>
                </div>
              {/if}
            </div>
          {/if}

          <div>
            <label for="wishMessage" class="block text-sm font-medium mb-1.5 {theme.inkPrimary}">
              Ucapan &amp; Doa
            </label>
            <textarea
              id="wishMessage"
              rows="3"
              bind:value={wishMessage}
              required
              maxlength="600"
              placeholder="Selamat menempuh hidup baru, semoga selalu sakinah, mawaddah, warahmah..."
              class="w-full px-4 py-3 rounded-xl border text-base sm:text-sm focus:outline-none focus:ring-2 resize-y {theme.inputClass}"
            ></textarea>
          </div>

          <button
            type="submit"
            disabled={isSubmittingWish}
            class="wp-tactile min-h-[48px] w-full rounded-full px-6 py-3 text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50 {theme.primaryBtn}"
          >
            {#if isSubmittingWish}
              <Loader2 class="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Mengirim ucapan...</span>
            {:else}
              <Send class="w-4 h-4" aria-hidden="true" />
              <span>Kirim Ucapan</span>
            {/if}
          </button>
        </form>
      </div>

      <!-- C. Daftar Ucapan & Doa Masuk -->
      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="inv-serif text-2xl font-medium {theme.inkPrimary}">
            Doa dari Sahabat &amp; Keluarga
          </h3>
          <span class="text-xs font-medium {theme.inkMuted} tabular-nums">
            {wishesTotal} ucapan
          </span>
        </div>

        {#if wishes.length === 0}
          <div class="rounded-2xl border p-8 text-center text-sm {theme.surfaceBg} {theme.inkMuted}">
            Jadilah yang pertama menuliskan ucapan dan doa terbaik untuk {coupleDisplayName}.
          </div>
        {:else}
          <div class="space-y-3">
            {#each wishes as item (item.id)}
              <article class="rounded-2xl border p-4 sm:p-5 space-y-2 {theme.surfaceBg}">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex items-center gap-2 min-w-0">
                    <span class="font-semibold text-sm truncate {theme.inkPrimary}">
                      {item.senderName}
                    </span>
                    <span class="px-2 py-0.5 rounded-full text-[11px] font-medium border {attendanceClass(item.attendance)}">
                      {attendanceLabel(item.attendance)}
                    </span>
                  </div>
                  <span class="text-xs {theme.inkMuted}">
                    {formatRelativeTimeId(item.createdAt)}
                  </span>
                </div>
                <p class="text-sm leading-relaxed whitespace-pre-line {theme.inkSecondary}">
                  {item.message}
                </p>
              </article>
            {/each}
          </div>

          {#if wishes.length < wishesTotal}
            <div class="text-center pt-2">
              <button
                type="button"
                onclick={loadMoreWishes}
                disabled={isLoadingMoreWishes}
                class="wp-tactile min-h-[44px] px-6 py-2.5 rounded-full text-xs font-medium {theme.secondaryBtn}"
              >
                {isLoadingMoreWishes ? "Memuat..." : "Lihat Ucapan Lainnya"}
              </button>
            </div>
          {/if}
        {/if}
      </div>
    </div>
  </section>

  <!-- ========================================================= -->
  <!-- 9. PENUTUP                                                -->
  <!-- ========================================================= -->
  <footer class="px-5 py-20 sm:py-24 text-center relative overflow-hidden">
    <ThemeBackdrop theme={invitation.theme} variant="closing" uid="closing" />
    <div class="relative z-10 max-w-lg mx-auto space-y-6">
      <Heart class="w-5 h-5 mx-auto {theme.accent}" aria-hidden="true" />
      <p class="text-sm sm:text-base leading-relaxed {theme.inkSecondary}">
        {invitation.closingNote ||
          "Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu bagi pernikahan kami."}
      </p>
      <Ornaments theme={invitation.theme} variant="divider" color={theme.ornamentColor} />
      <div class="space-y-1">
        <p class="text-xs {theme.inkMuted}">Kami yang berbahagia,</p>
        <p class="inv-serif italic text-3xl sm:text-4xl font-normal {theme.inkPrimary}">
          {coupleDisplayName}
        </p>
      </div>
    </div>
  </footer>

  <!-- ========================================================= -->
  <!-- LIGHTBOX GALERI                                           -->
  <!-- ========================================================= -->
  {#if activeLightboxPhoto && lightboxIndex !== null}
    <div
      role="presentation"
      class="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
      onclick={(e) => {
        if (e.target === e.currentTarget) closeLightbox();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Pratinjau foto galeri"
        tabindex="-1"
        class="max-w-4xl w-full flex flex-col items-center gap-3 outline-none"
      >
        <button
          type="button"
          onclick={closeLightbox}
          aria-label="Tutup galeri"
          class="fixed top-4 right-4 min-h-[44px] min-w-[44px] rounded-full bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center"
        >
          <X class="w-5 h-5" aria-hidden="true" />
        </button>

        {#if invitation.gallery.length > 1}
          <button
            type="button"
            onclick={() => stepLightbox(-1)}
            aria-label="Foto sebelumnya"
            class="fixed left-3 sm:left-6 min-h-[44px] min-w-[44px] rounded-full bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center"
          >
            <ChevronLeft class="w-5 h-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onclick={() => stepLightbox(1)}
            aria-label="Foto berikutnya"
            class="fixed right-3 sm:right-6 min-h-[44px] min-w-[44px] rounded-full bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center"
          >
            <ChevronRight class="w-5 h-5" aria-hidden="true" />
          </button>
        {/if}

        <img
          src={activeLightboxPhoto.url}
          alt={activeLightboxPhoto.caption || `Foto ${lightboxIndex + 1}`}
          class="max-h-[82dvh] max-w-full rounded-xl object-contain"
        />
        {#if activeLightboxPhoto.caption}
          <p class="text-sm text-white/90 text-center max-w-xl">
            {activeLightboxPhoto.caption}
          </p>
        {/if}
      </div>
    </div>
  {/if}
</div>

<style>
  .inv-root {
    font-family: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  }

  .inv-serif {
    font-family: var(--inv-display-font, "Cormorant Garamond", Georgia, serif);
  }

  .inv-cover {
    transition:
      transform 820ms cubic-bezier(0.32, 0.72, 0, 1),
      opacity 640ms cubic-bezier(0.23, 1, 0.32, 1),
      visibility 820ms;
    will-change: transform, opacity;
  }

  .inv-cover-opened {
    transform: translate3d(0, -100%, 0);
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
  }

  .inv-band-botanical_ivory {
    background-image:
      radial-gradient(ellipse 60% 50% at 15% 20%, rgba(169, 186, 166, 0.16) 0%, transparent 65%),
      radial-gradient(ellipse 60% 50% at 85% 80%, rgba(214, 187, 134, 0.16) 0%, transparent 65%),
      radial-gradient(circle, rgba(164, 138, 86, 0.18) 1px, transparent 1px);
    background-size: 100% 100%, 100% 100%, 34px 34px;
  }

  .inv-band-royal_emerald {
    background-image:
      radial-gradient(ellipse 70% 55% at 50% 0%, rgba(214, 184, 123, 0.10) 0%, transparent 65%),
      radial-gradient(ellipse 60% 50% at 50% 100%, rgba(35, 86, 68, 0.35) 0%, transparent 70%),
      radial-gradient(circle, rgba(214, 184, 123, 0.18) 1px, transparent 1px);
    background-size: 100% 100%, 100% 100%, 36px 36px;
  }

  .inv-band-javanese_heritage {
    background-image:
      radial-gradient(ellipse 60% 50% at 12% 18%, rgba(186, 142, 76, 0.15) 0%, transparent 65%),
      radial-gradient(ellipse 60% 50% at 88% 82%, rgba(186, 142, 76, 0.15) 0%, transparent 65%),
      radial-gradient(circle, rgba(139, 101, 43, 0.17) 1px, transparent 1px);
    background-size: 100% 100%, 100% 100%, 30px 30px;
  }

  @media (prefers-reduced-motion: reduce) {
    .inv-cover {
      transition: opacity 220ms ease, visibility 220ms;
    }
    .inv-cover-opened {
      transform: none;
      opacity: 0;
    }
  }
</style>
