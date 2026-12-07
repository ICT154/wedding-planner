<script lang="ts">
  import { onMount } from "svelte";
  import { invalidateAll } from "$app/navigation";
  import PageHeader from "$lib/components/ui/PageHeader.svelte";
  import HelpHint from "$lib/components/ui/HelpHint.svelte";
  import ToastBanner from "$lib/components/ui/ToastBanner.svelte";
  import StateView from "$lib/components/ui/StateView.svelte";

  import QrCode from "lucide-svelte/icons/qr-code";
  import Search from "lucide-svelte/icons/search";
  import Wifi from "lucide-svelte/icons/wifi";
  import WifiOff from "lucide-svelte/icons/wifi-off";
  import RefreshCw from "lucide-svelte/icons/refresh-cw";
  import UserCheck from "lucide-svelte/icons/user-check";
  import AlertCircle from "lucide-svelte/icons/alert-circle";

  let { data } = $props();

  const REL_LABELS: Record<string, string> = {
    family_bride: "Keluarga Wanita",
    family_groom: "Keluarga Pria",
    friend_bride: "Teman Wanita",
    friend_groom: "Teman Pria",
    colleague: "Rekan Kerja",
    other: "Lainnya",
  };

  function formatRelation(rel: string | null | undefined): string {
    if (!rel) return "Tamu";
    return REL_LABELS[rel] || rel.replace(/_/g, " ");
  }

  let qrTokenInput = $state("");
  let manualSearch = $state("");
  let isProcessing = $state(false);
  let scanFeedback = $state<{
    tone: "success" | "error" | "info";
    message: string;
    detail?: string;
  } | null>(null);

  let showOverridePrompt = $state(false);
  let overrideReasonInput = $state("Anggota keluarga lain menyusul hadir");

  let isOnline = $state(true);
  let offlineQueue = $state<Array<{ token: string; scannedAt: string; deviceInfo: string }>>([]);

  onMount(() => {
    isOnline = navigator.onLine;
    const saved = localStorage.getItem("wedding_offline_checkins");
    if (saved) {
      try {
        offlineQueue = JSON.parse(saved);
      } catch {
        offlineQueue = [];
      }
    }

    const handleOnline = () => {
      isOnline = true;
    };
    const handleOffline = () => {
      isOnline = false;
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  });

  async function syncOfflineCheckins() {
    if (offlineQueue.length === 0 || !isOnline) return;
    isProcessing = true;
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
        const syncedCount = offlineQueue.length;
        offlineQueue = [];
        localStorage.removeItem("wedding_offline_checkins");
        scanFeedback = {
          tone: "success",
          message: `${syncedCount} data check-in offline berhasil dikirim ke server.`,
        };
        await invalidateAll();
      } else {
        scanFeedback = {
          tone: "error",
          message: "Gagal mengirim antrean data offline. Coba lagi sebentar.",
        };
      }
    } catch {
      scanFeedback = {
        tone: "error",
        message: "Gangguan koneksi saat mengirim data offline.",
      };
    } finally {
      isProcessing = false;
    }
  }

  async function processQrScan(override = false) {
    const token = qrTokenInput.trim();
    if (!token) return;
    isProcessing = true;
    scanFeedback = null;

    if (!isOnline) {
      const nextQueue = [
        ...offlineQueue,
        {
          token,
          scannedAt: new Date().toISOString(),
          deviceInfo: navigator.userAgent,
        },
      ];
      offlineQueue = nextQueue;
      localStorage.setItem("wedding_offline_checkins", JSON.stringify(nextQueue));
      qrTokenInput = "";
      showOverridePrompt = false;
      scanFeedback = {
        tone: "info",
        message: "Tersimpan di HP (mode offline).",
        detail: "Data akan masuk ke server saat tombol Kirim Data Offline ditekan setelah internet tersambung.",
      };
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
          overrideReason: override ? overrideReasonInput.trim() || "Kehadiran susulan" : null,
        }),
      });

      const json = await res.json().catch(() => null);
      if (res.ok && json?.data) {
        const d = json.data;
        if (d.status === "checked_in") {
          scanFeedback = {
            tone: "success",
            message: d.guestGroup
              ? `Selamat datang, ${d.guestGroup.name} (${d.guestGroup.attendeesCount} orang).`
              : d.message || "Check-in berhasil dicatat.",
          };
          qrTokenInput = "";
          showOverridePrompt = false;
          await invalidateAll();
        } else if (d.status === "already_checked_in") {
          scanFeedback = {
            tone: "info",
            message: d.message || "Tamu ini sudah melakukan check-in sebelumnya.",
            detail: "Jika ada anggota keluarga atau rombongan yang baru menyusul hadir, Anda dapat mencatat ulang di bawah ini.",
          };
          showOverridePrompt = true;
        } else {
          scanFeedback = {
            tone: "error",
            message: d.message || "Kode QR atau token tidak dikenali.",
          };
        }
      } else {
        scanFeedback = {
          tone: "error",
          message: json?.error?.message || "Gagal memproses check-in QR.",
        };
      }
    } catch {
      scanFeedback = {
        tone: "error",
        message: "Gangguan jaringan saat memverifikasi kode QR.",
      };
    } finally {
      isProcessing = false;
    }
  }

  async function handleManualCheckIn(group: any) {
    if (!group.invitation?.id) {
      scanFeedback = {
        tone: "error",
        message: "Tamu ini belum memiliki tautan undangan aktif untuk check-in manual.",
      };
      return;
    }

    isProcessing = true;
    scanFeedback = null;
    try {
      const attendeesCount = group.invitation?.rsvp?.attendeesCount || group.guests.length || 1;
      const res = await fetch("/api/check-in/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          weddingId: data.weddingId,
          invitationId: group.invitation.id,
          attendeesCount,
        }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok) {
        scanFeedback = {
          tone: "success",
          message: `${group.groupName} berhasil dicatat hadir (${json?.data?.attendeesCheckedIn || attendeesCount} orang).`,
        };
        await invalidateAll();
      } else {
        scanFeedback = {
          tone: "error",
          message: json?.error?.message || "Gagal mencatat check-in manual.",
        };
      }
    } catch {
      scanFeedback = {
        tone: "error",
        message: "Gangguan jaringan saat mencatat check-in manual.",
      };
    } finally {
      isProcessing = false;
    }
  }

  const searchFilteredGroups = $derived.by(() => {
    const q = manualSearch.toLowerCase().trim();
    if (!q) return [];
    return (data.groups || []).filter(
      (g: any) =>
        (g.groupName || "").toLowerCase().includes(q) ||
        (g.guests || []).some((m: any) => (m.name || "").toLowerCase().includes(q)),
    );
  });

  const stats = $derived(data.stats);
</script>

<svelte:head>
  <title>Check-in Hari H - Personal Wedding Planner</title>
</svelte:head>

<div class="space-y-6">
  <PageHeader
    title="Check-in Tamu Hari H"
    description="Catat kehadiran tamu di meja penerima tamu lewat kode QR atau pencarian nama. Tetap berjalan saat sinyal HP terputus."
  >
    {#snippet actions()}
      <div
        class="min-h-[44px] px-3.5 py-2 rounded-xl border text-sm font-semibold inline-flex items-center gap-2 {isOnline
          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
          : 'bg-rose-50 border-rose-200 text-rose-900'}"
      >
        {#if isOnline}
          <Wifi class="w-4 h-4 text-emerald-700" aria-hidden="true" />
          <span>Terhubung Internet</span>
        {:else}
          <WifiOff class="w-4 h-4 text-rose-700" aria-hidden="true" />
          <span>Mode Offline</span>
        {/if}
      </div>

      {#if offlineQueue.length > 0}
        <button
          type="button"
          onclick={syncOfflineCheckins}
          disabled={!isOnline || isProcessing}
          class="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#735d33] hover:bg-[#5c4a28] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50 transition-colors"
        >
          <RefreshCw class="w-4 h-4" aria-hidden="true" />
          <span>Kirim Data Offline ({offlineQueue.length})</span>
        </button>
      {/if}
    {/snippet}
  </PageHeader>

  <div class="-mt-3">
    <HelpHint
      label="Cara pakai di meja penerima tamu"
      text="Masukkan atau tempel kode dari kartu QR tamu, lalu tekan Catat Masuk. Jika tamu lupa membawa QR, ketik namanya pada kolom Cari Nama Tamu di bawah lalu tekan Hadir."
    />
  </div>

  <!-- 3 Kartu Statistik Utama -->
  <section aria-label="Ringkasan Kehadiran Hari H" class="grid grid-cols-1 sm:grid-cols-3 gap-4">
    <div class="bg-[#fefefe] p-5 rounded-2xl border border-stone-200 space-y-1">
      <p class="text-xs font-semibold uppercase tracking-wide text-[#5c5447]">Sudah Hadir</p>
      <p class="text-2xl font-bold text-emerald-900 tabular-nums">
        {stats?.totalCheckedIn ?? 0} <span class="text-base font-medium text-stone-600">Orang</span>
      </p>
      <p class="text-xs text-stone-600">Tercatat di meja penerima tamu</p>
    </div>

    <div class="bg-[#fefefe] p-5 rounded-2xl border border-stone-200 space-y-1">
      <p class="text-xs font-semibold uppercase tracking-wide text-[#5c5447]">Belum Datang</p>
      <p class="text-2xl font-bold text-[#735d33] tabular-nums">
        {stats?.remainingToArrive ?? 0} <span class="text-base font-medium text-stone-600">Orang</span>
      </p>
      <p class="text-xs text-stone-600">Dari konfirmasi hadir ({stats?.totalConfirmed ?? 0} orang)</p>
    </div>

    <div class="bg-[#fefefe] p-5 rounded-2xl border border-stone-200 space-y-1">
      <p class="text-xs font-semibold uppercase tracking-wide text-[#5c5447]">Total Diundang</p>
      <p class="text-2xl font-bold text-stone-900 tabular-nums">
        {stats?.totalInvited ?? 0} <span class="text-base font-medium text-stone-600">Orang</span>
      </p>
      <p class="text-xs text-stone-600">Seluruh daftar undangan aktif</p>
    </div>
  </section>

  <!-- Feedback Banner -->
  {#if scanFeedback}
    <div class="space-y-1">
      <ToastBanner
        message={scanFeedback.detail ? `${scanFeedback.message} ${scanFeedback.detail}` : scanFeedback.message}
        tone={scanFeedback.tone}
        ondismiss={() => (scanFeedback = null)}
      />
    </div>
  {/if}

  <!-- Panel Scan / Input Kode QR -->
  <section aria-label="Catat dengan Kode QR" class="bg-[#fefefe] rounded-2xl p-5 sm:p-6 border border-stone-200 space-y-4">
    <div class="flex items-center gap-2.5">
      <div class="w-10 h-10 rounded-xl bg-[#faf6ed] border border-stone-200 flex items-center justify-center shrink-0">
        <QrCode class="w-5 h-5 text-[#735d33]" aria-hidden="true" />
      </div>
      <div>
        <h2 class="text-base font-bold text-stone-900">Catat dengan Kode QR Undangan</h2>
        <p class="text-xs text-stone-600">Arahkan alat pemindai ke kotak ini atau ketik kode token undangan.</p>
      </div>
    </div>

    <form
      onsubmit={(e) => {
        e.preventDefault();
        processQrScan(false);
      }}
      class="flex flex-col sm:flex-row gap-2.5"
    >
      <input
        type="text"
        bind:value={qrTokenInput}
        aria-label="Kode QR atau token undangan"
        placeholder="Tempel atau ketik kode QR tamu di sini..."
        class="flex-1 min-h-[48px] px-4 py-3 bg-stone-50 border border-stone-300 rounded-xl text-base text-stone-900 font-mono"
      />
      <button
        type="submit"
        disabled={isProcessing || !qrTokenInput.trim()}
        class="min-h-[48px] px-6 py-3 rounded-xl bg-[#2c3834] hover:bg-[#15211b] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50 transition-colors shrink-0"
      >
        <UserCheck class="w-4 h-4" aria-hidden="true" />
        <span>{isProcessing ? "Memeriksa..." : "Catat Masuk"}</span>
      </button>
    </form>

    {#if showOverridePrompt}
      <div class="rounded-xl bg-[#faf6ed] border border-[#735d33]/40 p-4 space-y-3">
        <div class="flex items-start gap-2.5">
          <AlertCircle class="w-5 h-5 text-[#735d33] shrink-0 mt-0.5" aria-hidden="true" />
          <div class="space-y-1">
            <h3 class="text-sm font-bold text-stone-900">Tamu Sudah Check-in Sebelumnya</h3>
            <p class="text-xs text-stone-700 leading-relaxed">
              Isi alasan singkat jika tetap ingin mencatat kedatangan anggota rombongan tambahan.
            </p>
          </div>
        </div>

        <div class="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            bind:value={overrideReasonInput}
            aria-label="Alasan pencatatan ulang"
            placeholder="Contoh: Anggota keluarga lain menyusul hadir"
            class="flex-1 min-h-[44px] px-3.5 py-2 bg-white border border-stone-300 rounded-xl text-base sm:text-sm text-stone-900"
          />
          <button
            type="button"
            onclick={() => processQrScan(true)}
            disabled={isProcessing}
            class="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#735d33] hover:bg-[#5c4a28] text-white text-sm font-semibold disabled:opacity-50 transition-colors shrink-0"
          >
            Catat Ulang Kehadiran Tambahan
          </button>
        </div>
      </div>
    {/if}
  </section>

  <!-- Pencarian Tamu Manual -->
  <section aria-label="Pencarian Tamu Manual" class="bg-[#fefefe] rounded-2xl p-5 sm:p-6 border border-stone-200 space-y-4">
    <div class="flex items-center gap-2.5">
      <div class="w-10 h-10 rounded-xl bg-stone-100 border border-stone-200 flex items-center justify-center shrink-0">
        <Search class="w-5 h-5 text-stone-700" aria-hidden="true" />
      </div>
      <div>
        <h2 class="text-base font-bold text-stone-900">Cari Nama Tamu (Tanpa QR)</h2>
        <p class="text-xs text-stone-600">Ketik nama tamu atau keluarga untuk menandai hadir secara manual.</p>
      </div>
    </div>

    <input
      type="search"
      bind:value={manualSearch}
      aria-label="Ketik nama tamu atau nama keluarga"
      placeholder="Ketik minimal 1 huruf nama tamu atau keluarga..."
      class="w-full min-h-[48px] px-4 py-3 bg-stone-50 border border-stone-300 rounded-xl text-base text-stone-900"
    />

    {#if manualSearch.trim()}
      {#if searchFilteredGroups.length === 0}
        <StateView
          variant="empty"
          title="Nama tamu tidak ditemukan"
          description={`Tidak ada tamu yang cocok dengan kata kunci "${manualSearch.trim()}".`}
        />
      {:else}
        <div class="divide-y divide-stone-200 max-h-80 overflow-y-auto border border-stone-200 rounded-xl">
          {#each searchFilteredGroups as group}
            {@const isCheckedIn = group.invitation?.rsvp?.status === "checked_in"}
            <div class="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-stone-50">
              <div class="min-w-0 space-y-0.5">
                <div class="font-bold text-sm text-stone-900 break-words">{group.groupName}</div>
                <div class="text-xs text-stone-600 break-words">
                  {(group.guests || []).map((g: any) => g.name).join(", ") || "Tamu terdata"}
                  ({formatRelation(group.relationshipCategory)})
                </div>
              </div>

              <div class="shrink-0">
                {#if isCheckedIn}
                  <span class="min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 inline-flex items-center justify-center">
                    Sudah Hadir
                  </span>
                {:else}
                  <button
                    type="button"
                    onclick={() => handleManualCheckIn(group)}
                    disabled={isProcessing}
                    class="w-full sm:w-auto min-h-[48px] px-5 py-2.5 bg-[#2c3834] hover:bg-[#15211b] text-white font-semibold text-sm rounded-xl disabled:opacity-50 transition-colors"
                  >
                    Tandai Hadir
                  </button>
                {/if}
              </div>
            </div>
          {/each}
        </div>
      {/if}
    {/if}
  </section>

  <!-- Aktivitas Check-in Terbaru -->
  {#if stats?.recentCheckIns && stats.recentCheckIns.length > 0}
    <section aria-label="Tamu yang Baru Masuk" class="bg-[#fefefe] rounded-2xl p-5 sm:p-6 border border-stone-200 space-y-3">
      <h2 class="text-base font-bold text-stone-900">Tamu yang Baru Hadir</h2>
      <div class="divide-y divide-stone-200">
        {#each stats.recentCheckIns as ci}
          <div class="py-3 flex flex-wrap justify-between items-center gap-2 text-sm">
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-semibold text-stone-900">{ci.groupName}</span>
              <span class="text-xs text-stone-600">({ci.attendeesCheckedIn} orang)</span>
              {#if ci.isOverride}
                <span class="text-xs font-semibold px-2 py-0.5 bg-[#faf6ed] text-[#735d33] border border-stone-300 rounded-md">
                  Catat Ulang
                </span>
              {/if}
            </div>
            <span class="text-xs text-stone-600 tabular-nums">
              {new Date(ci.checkedInAt).toLocaleTimeString("id-ID", {
                hour: "2-digit",
                minute: "2-digit",
              })} WIB
            </span>
          </div>
        {/each}
      </div>
    </section>
  {/if}
</div>
