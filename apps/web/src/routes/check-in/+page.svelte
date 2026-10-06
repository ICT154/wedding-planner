<script lang="ts">
  import { invalidateAll } from "$app/navigation";
  import { onMount } from "svelte";
  	import QrCode from 'lucide-svelte/icons/qr-code';
	import Search from 'lucide-svelte/icons/search';
	import CheckCircle2 from 'lucide-svelte/icons/check-circle-2';
	import AlertTriangle from 'lucide-svelte/icons/alert-triangle';
	import XCircle from 'lucide-svelte/icons/x-circle';
	import WifiOff from 'lucide-svelte/icons/wifi-off';
	import UserCheck from 'lucide-svelte/icons/user-check';
	import ShieldAlert from 'lucide-svelte/icons/shield-alert';

  let { data } = $props();
  const stats = $derived(data.stats);

  let scanToken = $state("");
  let manualSearch = $state("");
  let checkInResult = $state<any>(null);
  let isProcessing = $state(false);

  // Duplicate override state
  let showOverrideConfirm = $state(false);
  let overrideReason = $state("");

  // Offline queue
  let offlineQueue = $state<Array<{ token: string; timestamp: string }>>([]);
  let isOnline = $state(true);

  onMount(() => {
    isOnline = navigator.onLine;
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", () => (isOnline = false));

    const saved = localStorage.getItem("wedding_offline_checkins");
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
      const res = await fetch("/api/check-in/sync-offline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          weddingId: data.weddingId,
          items: offlineQueue,
        }),
      });
      if (res.ok) {
        offlineQueue = [];
        localStorage.removeItem("wedding_offline_checkins");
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
      localStorage.setItem(
        "wedding_offline_checkins",
        JSON.stringify(offlineQueue),
      );
      checkInResult = {
        status: "checked_in",
        message:
          "Tersimpan dalam antrian offline. Sinkronisasi otomatis saat online kembali.",
        guestGroup: { name: "Tamu (Mode Offline)", attendeesCount: 1 },
      };
      scanToken = "";
      isProcessing = false;
      return;
    }

    try {
      const res = await fetch("/api/check-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          weddingId: data.weddingId,
          deviceInfo: navigator.userAgent,
          override,
          overrideReason: override
            ? overrideReason || "Override oleh resepsionis"
            : undefined,
        }),
      });

      const json = await res.json();
      checkInResult = json.data;

      if (checkInResult?.status === "already_checked_in") {
        showOverrideConfirm = true;
      } else {
        showOverrideConfirm = false;
        scanToken = "";
        await invalidateAll();
      }
    } catch (err) {
      checkInResult = {
        status: "invalid",
        message: "Gagal menghubungi server. Periksa status jaringan.",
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
      const res = await fetch("/api/check-in/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          weddingId: data.weddingId,
          invitationId,
          attendeesCount:
            group.invitation?.rsvp?.attendeesCount || group.guests.length || 1,
        }),
      });

      const json = await res.json();
      if (res.ok) {
        checkInResult = {
          status: "checked_in",
          message: `Check-in manual berhasil untuk ${group.groupName}.`,
          guestGroup: {
            name: group.groupName,
            attendeesCount: json.data.attendeesCheckedIn,
          },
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
            g.guests.some((guest: any) =>
              guest.name.toLowerCase().includes(manualSearch.toLowerCase()),
            ),
        )
      : [],
  );
</script>

<svelte:head>
  <title>Check-in Hari H - Personal Wedding Planner</title>
</svelte:head>

<div class="space-y-6 max-w-4xl mx-auto">
  <!-- Header Title -->
  <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 rounded-xl border border-stone-200 shadow-2xs">
    <div>
      <div class="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-700 text-[11px] font-medium mb-1.5">
        <QrCode class="w-3.5 h-3.5 text-stone-600" />
        <span>Buku Tamu Digital & Presensi</span>
      </div>
      <h1 class="text-xl sm:text-2xl font-bold tracking-tight text-stone-900">
        Check-in Hari H
      </h1>
      <p class="text-xs text-stone-500 mt-1">
        Pindai QR code undangan atau cari nama tamu untuk mencatat kehadiran tamu secara real-time di hari H
      </p>
    </div>
  </div>
  <!-- Network status banner if offline -->
  {#if !isOnline}
    <div
      class="p-3 bg-amber-600 text-white font-medium text-xs rounded-xl shadow-xs text-center flex justify-between items-center"
    >
      <div class="flex items-center gap-2">
        <WifiOff class="w-4 h-4" />
        <span
          >Mode Offline Aktif: Data check-in disimpan lokal di perangkat ini.</span
        >
      </div>
      <span class="text-[11px] bg-amber-700 px-2 py-0.5 rounded"
        >{offlineQueue.length} antrian</span
      >
    </div>
  {/if}

  <!-- Header Stats for Hari H -->
  <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
    <div class="bg-white p-3.5 rounded-xl border border-stone-200 shadow-2xs">
      <div class="text-[11px] text-stone-500">Total Diundang</div>
      <div class="text-xl font-bold text-stone-900 mt-0.5 tabular-nums">
        {stats?.totalInvited || 0}
      </div>
    </div>
    <div class="bg-white p-3.5 rounded-xl border border-stone-200 shadow-2xs">
      <div class="text-[11px] text-emerald-700 font-medium">
        Konfirmasi Hadir
      </div>
      <div class="text-xl font-bold text-emerald-700 mt-0.5 tabular-nums">
        {stats?.totalConfirmed || 0}
      </div>
    </div>
    <div class="bg-white p-3.5 rounded-xl border border-stone-200 shadow-2xs">
      <div class="text-[11px] text-stone-900 font-medium">
        Telah Hadir (Check-in)
      </div>
      <div class="text-xl font-bold text-stone-900 mt-0.5 tabular-nums">
        {stats?.totalCheckedIn || 0}
      </div>
    </div>
    <div class="bg-white p-3.5 rounded-xl border border-stone-200 shadow-2xs">
      <div class="text-[11px] text-stone-500">Belum Tiba</div>
      <div class="text-xl font-bold text-stone-500 mt-0.5 tabular-nums">
        {stats?.remainingToArrive || 0}
      </div>
    </div>
  </div>

  <!-- QR Scanner & Token Input Area -->
  <div
    class="bg-white rounded-xl p-6 sm:p-8 border border-stone-200 shadow-xs space-y-4"
  >
    <div class="text-center space-y-1">
      <div
        class="w-10 h-10 rounded-xl bg-stone-100 flex items-center justify-center text-stone-700 mx-auto mb-2"
      >
        <QrCode class="w-5 h-5 text-stone-800" />
      </div>
      <h2 class="text-base font-bold text-stone-900">
        Verifikasi Check-in Resepsionis
      </h2>
      <p class="text-xs text-stone-500">
        Scan QR code tiket tamu atau ketik/paste token untuk mencatat kehadiran
        seketika
      </p>
    </div>

    <form
      onsubmit={(e) => {
        e.preventDefault();
        handleQrCheckIn(false);
      }}
      class="flex gap-2 max-w-md mx-auto"
    >
      <input
        type="text"
        bind:value={scanToken}
        placeholder="Tempel / Scan Token QR di sini..."
        class="flex-1 px-4 py-2.5 text-xs rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900 bg-stone-50/50"
      />
      <button
        type="submit"
        disabled={isProcessing || !scanToken.trim()}
        class="px-5 py-2.5 bg-stone-900 hover:bg-stone-800 text-white font-semibold text-xs rounded-lg shadow-xs cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
      >
        <UserCheck class="w-3.5 h-3.5" />
        <span>{isProcessing ? "Verifikasi..." : "Check-in"}</span>
      </button>
    </form>

    <!-- Result Alert Card -->
    {#if checkInResult}
      <div
        class="p-5 rounded-xl text-center space-y-2 {checkInResult.status ===
        'checked_in'
          ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
          : checkInResult.status === 'already_checked_in'
            ? 'bg-amber-50 border border-amber-200 text-amber-900'
            : 'bg-rose-50 border border-rose-200 text-rose-900'}"
      >
        <div class="flex justify-center mb-1">
          {#if checkInResult.status === "checked_in"}
            <CheckCircle2 class="w-6 h-6 text-emerald-600" />
          {:else if checkInResult.status === "already_checked_in"}
            <AlertTriangle class="w-6 h-6 text-amber-600" />
          {:else}
            <XCircle class="w-6 h-6 text-rose-600" />
          {/if}
        </div>
        <h3 class="font-bold text-sm">{checkInResult.message}</h3>

        {#if checkInResult.guestGroup}
          <p class="text-xs font-medium text-stone-700">
            {checkInResult.guestGroup.name} &bull; {checkInResult.guestGroup
              .attendeesCount} Tamu Hadir
          </p>
        {/if}

        <!-- Override option if duplicate -->
        {#if showOverrideConfirm}
          <div
            class="mt-4 pt-3 border-t border-amber-200 space-y-2 max-w-sm mx-auto"
          >
            <p class="text-xs text-amber-900">
              Tamu ini telah tercatat masuk sebelumnya. Konfirmasi override jika
              ini adalah rombongan susulan yang sah.
            </p>
            <input
              type="text"
              bind:value={overrideReason}
              placeholder="Alasan override (cth. Anggota keluarga menyusul)"
              class="w-full px-3 py-1.5 text-xs bg-white rounded border border-amber-300"
            />
            <button
              onclick={() => handleQrCheckIn(true)}
              class="w-full py-2 bg-amber-700 hover:bg-amber-800 text-white font-semibold text-xs rounded-lg inline-flex items-center justify-center gap-1.5"
            >
              <ShieldAlert class="w-3.5 h-3.5" />
              <span>Konfirmasi Override Check-in</span>
            </button>
          </div>
        {/if}
      </div>
    {/if}
  </div>

  <!-- Manual Search & Fallback Area -->
  <div
    class="bg-white rounded-xl p-6 border border-stone-200 shadow-2xs space-y-4"
  >
    <div class="flex items-center space-x-2">
      <Search class="w-4 h-4 text-stone-700" />
      <h3 class="text-xs font-bold text-stone-900 tracking-tight uppercase">
        Pencarian Tamu Manual (Tanpa QR Pass)
      </h3>
    </div>

    <input
      type="text"
      bind:value={manualSearch}
      placeholder="Ketik nama tamu atau nama keluarga..."
      class="w-full px-3.5 py-2 text-xs rounded-lg border border-stone-300 bg-stone-50/50"
    />

    {#if searchFilteredGroups.length > 0}
      <div
        class="divide-y divide-stone-100 max-h-60 overflow-y-auto border border-stone-200 rounded-lg"
      >
        {#each searchFilteredGroups as group}
          {@const isCheckedIn = group.invitation?.rsvp?.status === "checked_in"}
          <div
            class="p-3 flex justify-between items-center text-xs hover:bg-stone-50"
          >
            <div>
              <div class="font-medium text-stone-900">{group.groupName}</div>
              <div class="text-[10px] text-stone-500">
                {group.guests.map((g: any) => g.name).join(", ")} ({group.relationshipCategory})
              </div>
            </div>

            <div>
              {#if isCheckedIn}
                <span
                  class="text-[11px] font-medium text-teal-800 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded"
                >
                  Telah Check-in
                </span>
              {:else}
                <button
                  onclick={() => handleManualCheckIn(group)}
                  disabled={isProcessing}
                  class="px-3 py-1 bg-stone-900 hover:bg-stone-800 text-white font-medium text-xs rounded cursor-pointer"
                >
                  Check-in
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
    <div
      class="bg-white rounded-xl p-6 border border-stone-200 shadow-2xs space-y-3"
    >
      <h3 class="text-xs font-semibold text-stone-500 uppercase tracking-wider">
        Aktivitas Check-in Terbaru
      </h3>
      <div class="divide-y divide-stone-100">
        {#each stats.recentCheckIns as ci}
          <div class="py-2.5 flex justify-between items-center text-xs">
            <div>
              <span class="font-medium text-stone-900">{ci.groupName}</span>
              <span class="text-stone-400 text-[11px] ml-1.5"
                >({ci.attendeesCheckedIn} orang)</span
              >
              {#if ci.isOverride}
                <span
                  class="text-[9px] font-bold px-1.5 py-0.5 bg-amber-50 text-amber-800 border border-amber-200 rounded ml-1"
                  >OVERRIDE</span
                >
              {/if}
            </div>
            <span class="text-[11px] text-stone-400 tabular-nums">
              {new Date(ci.checkedInAt).toLocaleTimeString("id-ID", {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
              })}
            </span>
          </div>
        {/each}
      </div>
    </div>
  {/if}
</div>
