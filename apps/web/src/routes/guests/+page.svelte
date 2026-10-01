<script lang="ts">
  import { invalidateAll } from "$app/navigation";
  import QRCode from "qrcode";
  import { onMount, onDestroy } from "svelte";
  import MessageSquare from "lucide-svelte/icons/message-square";
  import Clock from "lucide-svelte/icons/clock";
  import Plus from "lucide-svelte/icons/plus";
  import QrCode from "lucide-svelte/icons/qr-code";
  import CheckCircle2 from "lucide-svelte/icons/check-circle-2";
  import X from "lucide-svelte/icons/x";
  import Send from "lucide-svelte/icons/send";
  import Smartphone from "lucide-svelte/icons/smartphone";
  import RefreshCw from "lucide-svelte/icons/refresh-cw";
  import LogOut from "lucide-svelte/icons/log-out";
  import AlertCircle from "lucide-svelte/icons/alert-circle";
  import Loader2 from "lucide-svelte/icons/loader-2";
  import Gift from "lucide-svelte/icons/gift";

  let { data } = $props();

  let showAddModal = $state(false);
  let showQrModal = $state(false);
  let selectedQrGroup = $state<any>(null);
  let qrDataUrl = $state("");

  // Add Group Form
  let groupName = $state("");
  let contactPhone = $state("");
  let relationshipCategory = $state("family_bride");
  let notes = $state("");
  let additionalGuests = $state<string[]>([]);
  let tempGuestName = $state("");

  // Sending state
  let isSendingWa = $state(false);
  let sendFeedback = $state("");

  // WhatsApp Connection State
  let waStatus = $state<
    "loading" | "connected" | "qr_ready" | "waiting_qr" | "disconnected" | "service_offline"
  >("loading");
  let waSessionName = $state("gozal");
  let isCheckingWa = $state(false);
  let showWaModal = $state(false);
  let waQrCodeDataUrl = $state("");
  let isFetchingWaQr = $state(false);
  let waPollTimer: any = null;
  let waFeedback = $state("");

  async function checkWaStatus() {
    isCheckingWa = true;
    try {
      const res = await fetch("/api/whatsapp/status");
      const json = await res.json();
      if (res.ok && json.data) {
        waStatus = json.data.status;
        waSessionName = json.data.sessionName || waSessionName;
      } else {
        waStatus = "service_offline";
      }
    } catch {
      waStatus = "service_offline";
    } finally {
      isCheckingWa = false;
    }
  }

  async function fetchWaQr() {
    isFetchingWaQr = true;
    waFeedback = "";
    try {
      const res = await fetch("/api/whatsapp/qr");
      const json = await res.json();
      if (res.ok && json.data) {
        if (json.data.status === "connected") {
          waStatus = "connected";
          showWaModal = false;
          sendFeedback = "WhatsApp bot telah terhubung!";
          stopWaPolling();
        } else {
          waQrCodeDataUrl = json.data.qrDataUrl || "";
          waStatus = json.data.status;
        }
      } else {
        waFeedback = json.error?.message || "Gagal memuat QR Code WhatsApp";
      }
    } catch (err: any) {
      waFeedback = err?.message || "Gagal memuat QR Code WhatsApp";
    } finally {
      isFetchingWaQr = false;
    }
  }

  function startWaPolling() {
    stopWaPolling();
    waPollTimer = setInterval(async () => {
      try {
        const res = await fetch("/api/whatsapp/status");
        const json = await res.json();
        if (res.ok && json.data) {
          waStatus = json.data.status;
          if (json.data.status === "connected") {
            stopWaPolling();
            showWaModal = false;
            sendFeedback = "WhatsApp berhasil terhubung dan siap digunakan!";
          } else if (json.data.status === "qr_ready" && !waQrCodeDataUrl) {
            await fetchWaQr();
          }
        }
      } catch {}
    }, 2500);
  }

  function stopWaPolling() {
    if (waPollTimer) {
      clearInterval(waPollTimer);
      waPollTimer = null;
    }
  }

  async function openWaConnectModal() {
    showWaModal = true;
    waFeedback = "";
    waQrCodeDataUrl = "";
    await fetchWaQr();
    startWaPolling();
  }

  function closeWaConnectModal() {
    showWaModal = false;
    stopWaPolling();
  }

  async function handleDisconnectWa() {
    if (!confirm(`Putuskan koneksi WhatsApp untuk sesi "${waSessionName}"?`)) return;
    try {
      const res = await fetch("/api/whatsapp/disconnect", { method: "POST" });
      const json = await res.json();
      if (res.ok) {
        waStatus = "disconnected";
        waQrCodeDataUrl = "";
        sendFeedback = "Sesi WhatsApp berhasil diputuskan.";
      } else {
        sendFeedback = json.error?.message || "Gagal memutuskan sesi";
      }
    } catch (err: any) {
      sendFeedback = err?.message || "Gagal memutuskan sesi";
    }
  }

  onMount(() => {
    checkWaStatus();
  });

  onDestroy(() => {
    stopWaPolling();
  });

  async function handleAddGroup(e: SubmitEvent) {
    e.preventDefault();
    const guestsPayload = [
      { name: groupName, phone: contactPhone, isPrimaryContact: true },
      ...additionalGuests.map((n) => ({
        name: n,
        phone: "",
        isPrimaryContact: false,
      })),
    ];

    const res = await fetch(`/api/weddings/${data.weddingId}/guest-groups`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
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
      groupName = "";
      contactPhone = "";
      additionalGuests = [];
      await invalidateAll();
    }
  }

  function addGuestToList() {
    if (tempGuestName.trim()) {
      additionalGuests = [...additionalGuests, tempGuestName.trim()];
      tempGuestName = "";
    }
  }

  async function sendAllPendingInvitations() {
    if (waStatus !== "connected") {
      alert("WhatsApp belum terhubung. Silakan hubungkan WhatsApp terlebih dahulu sebelum mengirim undangan.");
      openWaConnectModal();
      return;
    }

    if (!confirm("Kirim undangan WhatsApp ke semua tamu yang belum terkirim?"))
      return;
    isSendingWa = true;
    sendFeedback = "";

    try {
      const res = await fetch(
        `/api/weddings/${data.weddingId}/invitations/send`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        },
      );

      const json = await res.json();
      if (res.ok) {
        sendFeedback = `Berhasil mengirim ${json.data.sentCount} pesan undangan WhatsApp.`;
        await invalidateAll();
      } else {
        sendFeedback = json.error?.message || "Gagal mengirim pesan";
      }
    } finally {
      isSendingWa = false;
    }
  }

  async function sendRsvpReminder() {
    if (waStatus !== "connected") {
      alert("WhatsApp belum terhubung. Silakan hubungkan WhatsApp terlebih dahulu sebelum mengirim reminder.");
      openWaConnectModal();
      return;
    }

    if (
      !confirm("Kirim reminder RSVP ke tamu yang belum konfirmasi (Pending)?")
    )
      return;
    isSendingWa = true;
    sendFeedback = "";

    try {
      const res = await fetch(
        `/api/weddings/${data.weddingId}/invitations/send-reminder`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        },
      );

      const json = await res.json();
      if (res.ok) {
        sendFeedback = `Berhasil mengirim ${json.data.sentCount} reminder RSVP via WhatsApp.`;
        await invalidateAll();
      } else {
        sendFeedback = json.error?.message || "Gagal mengirim reminder";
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
      qrDataUrl = "";
    }
    showQrModal = true;
  }

  async function quickOverrideRsvp(invitationId: string, newStatus: string) {
    await fetch(`/api/weddings/${data.weddingId}/rsvp/${invitationId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    await invalidateAll();
  }
</script>

<div class="space-y-6">
  <!-- Header -->
  <div
    class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
  >
    <div>
      <h1 class="text-2xl font-bold tracking-tight text-stone-900">
        Manajemen Tamu & Undangan
      </h1>
      <p class="text-xs text-stone-500 mt-1">
        Kelola kelompok keluarga/tamu, distribusi undangan WhatsApp terstruktur,
        dan pemantauan RSVP
      </p>
    </div>

    <div class="flex flex-wrap gap-2">
      <button
        onclick={sendAllPendingInvitations}
        disabled={isSendingWa}
        class="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
      >
        <Send class="w-3.5 h-3.5" />
        <span>{isSendingWa ? "Mengirim..." : "Kirim Undangan WA (Bulk)"}</span>
      </button>

      <button
        onclick={sendRsvpReminder}
        disabled={isSendingWa}
        class="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-stone-200 text-stone-700 text-xs font-semibold rounded-lg shadow-2xs hover:bg-stone-50 transition-colors cursor-pointer"
      >
        <Clock class="w-3.5 h-3.5 text-stone-500" />
        <span>Reminder RSVP</span>
      </button>

      <button
        onclick={() => (showAddModal = true)}
        class="inline-flex items-center gap-1.5 px-4 py-2 bg-stone-900 hover:bg-stone-800 text-xs font-semibold text-white rounded-lg shadow-2xs transition-colors cursor-pointer"
      >
        <Plus class="w-3.5 h-3.5" />
        <span>Tambah Tamu</span>
      </button>
    </div>
  </div>

  <!-- WhatsApp Status Indicator & Connection Bar -->
  <div
    class="p-4 rounded-xl border bg-white shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 {waStatus ===
    'connected'
      ? 'border-emerald-200/80 bg-emerald-50/20'
      : waStatus === 'service_offline'
        ? 'border-rose-200/80 bg-rose-50/20'
        : 'border-amber-200/80 bg-amber-50/20'}"
  >
    <div class="flex items-center gap-3">
      <div
        class="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 {waStatus ===
        'connected'
          ? 'bg-emerald-100 text-emerald-800'
          : waStatus === 'service_offline'
            ? 'bg-rose-100 text-rose-800'
            : 'bg-amber-100 text-amber-800'}"
      >
        <Smartphone class="w-4 h-4" />
      </div>
      <div>
        <div class="flex items-center gap-2">
          <span class="text-xs font-semibold text-stone-900">
            WhatsApp Bot API
          </span>
          {#if waStatus === "loading"}
            <span
              class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-stone-100 text-stone-600"
            >
              <Loader2 class="w-3 h-3 animate-spin" />
              Memeriksa...
            </span>
          {:else if waStatus === "connected"}
            <span
              class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200"
            >
              <span class="relative flex h-2 w-2">
                <span
                  class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"
                ></span>
                <span
                  class="relative inline-flex rounded-full h-2 w-2 bg-emerald-600"
                ></span>
              </span>
              Terhubung ({waSessionName})
            </span>
          {:else if waStatus === "service_offline"}
            <span
              class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-rose-100 text-rose-800 border border-rose-200"
            >
              Service Offline (Port 3000)
            </span>
          {:else}
            <span
              class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800 border border-amber-200"
            >
              Belum Terhubung
            </span>
          {/if}
        </div>
        <p class="text-[11px] text-stone-500 mt-0.5">
          {#if waStatus === "connected"}
            Akun WhatsApp aktif dan siap digunakan untuk blast undangan, pengingat RSVP, dan balasan webhook otomatis.
          {:else if waStatus === "service_offline"}
            Service WhatsApp Bot di port 3000 tidak merespon. Pastikan server bot lokal berjalan.
          {:else}
            WhatsApp belum ditautkan. Hubungkan WhatsApp untuk dapat mengirimkan undangan langsung ke nomor tamu.
          {/if}
        </p>
      </div>
    </div>

    <div class="flex items-center gap-2 self-end sm:self-center shrink-0">
      <button
        onclick={checkWaStatus}
        disabled={isCheckingWa}
        title="Periksa ulang status koneksi"
        class="p-2 text-stone-600 hover:text-stone-900 bg-stone-100 hover:bg-stone-200 rounded-lg text-xs transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center justify-center"
      >
        <RefreshCw class="w-3.5 h-3.5 {isCheckingWa ? 'animate-spin' : ''}" />
      </button>

      {#if waStatus === "connected"}
        <button
          onclick={handleDisconnectWa}
          class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-stone-300 hover:bg-rose-50 hover:border-rose-300 hover:text-rose-700 text-stone-700 text-xs font-medium rounded-lg transition-colors cursor-pointer"
        >
          <LogOut class="w-3.5 h-3.5" />
          <span>Putuskan Sesi</span>
        </button>
      {:else}
        <button
          onclick={openWaConnectModal}
          class="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-lg shadow-2xs transition-colors cursor-pointer"
        >
          <QrCode class="w-3.5 h-3.5" />
          <span>Hubungkan WhatsApp</span>
        </button>
      {/if}
    </div>
  </div>

  {#if sendFeedback}
    <div
      class="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-lg flex justify-between items-center"
    >
      <div class="flex items-center gap-2">
        <CheckCircle2 class="w-4 h-4 text-emerald-600" />
        <span>{sendFeedback}</span>
      </div>
      <button
        onclick={() => (sendFeedback = "")}
        class="text-emerald-700 hover:text-emerald-900 font-bold text-sm cursor-pointer"
        >&times;</button
      >
    </div>
  {/if}

  <!-- Guest List Table -->
  <div
    class="bg-white rounded-xl border border-stone-200 shadow-2xs overflow-hidden"
  >
    <div
      class="bg-stone-50 px-5 py-3 border-b border-stone-200 flex justify-between items-center"
    >
      <span class="font-semibold text-xs text-stone-900"
        >Daftar Undangan ({data.groups.length} Kelompok)</span
      >
      <span class="text-xs text-stone-500">
        Total Tamu: <strong class="text-stone-800 tabular-nums"
          >{data.groups.reduce(
            (sum: number, g: any) => sum + g.guests.length,
            0,
          )}</strong
        > Orang
      </span>
    </div>

    {#if data.groups.length === 0}
      <div class="p-10 text-center text-xs text-stone-400">
        Belum ada data tamu. Klik "Tambah Tamu" untuk mulai menyusun daftar
        undangan.
      </div>
    {:else}
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead
            class="bg-stone-50/50 text-stone-500 border-b border-stone-100 uppercase text-[10px]"
          >
            <tr>
              <th class="px-5 py-3 font-medium">Nama Tamu / Keluarga</th>
              <th class="px-4 py-3 font-medium">Anggota</th>
              <th class="px-4 py-3 font-medium">Kontak WhatsApp</th>
              <th class="px-4 py-3 font-medium">Status Pengiriman</th>
              <th class="px-4 py-3 font-medium">Status RSVP</th>
              <th class="px-4 py-3 text-right font-medium">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-stone-100">
            {#each data.groups as group}
              <tr class="hover:bg-stone-50/50 transition-colors">
                <td class="px-5 py-3.5">
                  <span class="font-semibold text-stone-900 block"
                    >{group.groupName}</span
                  >
                  <span
                    class="text-[10px] text-stone-400 capitalize inline-block"
                  >
                    {group.relationshipCategory.replace("_", " ")}
                  </span>
                </td>

                <td class="px-4 py-3.5 text-stone-600">
                  <div class="space-y-0.5">
                    {#each group.guests as guest}
                      <span class="block">
                        {guest.name}
                        {#if guest.isPrimaryContact}
                          <span
                            class="text-[9px] px-1 py-0.2 bg-stone-100 text-stone-600 rounded font-medium ml-1"
                            >Utama</span
                          >
                        {/if}
                      </span>
                    {/each}
                  </div>
                </td>

                <td class="px-4 py-3.5 text-stone-600 font-mono">
                  {group.contactPhone || "-"}
                </td>

                <td class="px-4 py-3.5">
                  {#if group.invitation?.deliveryStatus === "sent"}
                    <span
                      class="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200"
                    >
                      Terkirim
                    </span>
                  {:else if group.invitation?.deliveryStatus === "failed"}
                    <span
                      class="px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-50 text-rose-800 border border-rose-200"
                    >
                      Gagal Kirim
                    </span>
                  {:else}
                    <span
                      class="px-2 py-0.5 rounded text-[10px] font-semibold bg-stone-100 text-stone-600 border border-stone-200"
                    >
                      Pending
                    </span>
                  {/if}
                </td>

                <td class="px-4 py-3.5">
                  {#if group.invitation?.rsvp?.status === "attending"}
                    <span
                      class="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200"
                    >
                      Hadir ({group.invitation.rsvp.attendeesCount} org)
                    </span>
                  {:else if group.invitation?.rsvp?.status === "not_attending"}
                    <span
                      class="px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-50 text-rose-800 border border-rose-200"
                    >
                      Tidak Hadir
                    </span>
                  {:else}
                    <span
                      class="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200"
                    >
                      Belum Konfirmasi
                    </span>
                  {/if}
                </td>

                <td class="px-4 py-3.5 text-right space-x-1.5 whitespace-nowrap">
                  <a
                    href={`/gifts?groupId=${group.id}&name=${encodeURIComponent(group.groupName)}`}
                    title="Catat Tanda Kasih / Amplop Tamu"
                    class="p-1.5 bg-stone-100 hover:bg-amber-100 hover:text-amber-800 text-stone-700 rounded-md transition-colors inline-block"
                  >
                    <Gift class="w-3.5 h-3.5" />
                  </a>

                  <button
                    onclick={() => openQrModal(group)}
                    title="Lihat QR Code Tamu"
                    class="p-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-md cursor-pointer transition-colors inline-block"
                  >
                    <QrCode class="w-3.5 h-3.5" />
                  </button>

                  {#if group.invitation}
                    <button
                      onclick={() =>
                        quickOverrideRsvp(group.invitation.id, "attending")}
                      title="Set Hadir Manual"
                      class="px-2 py-1 bg-stone-100 hover:bg-emerald-50 hover:text-emerald-700 text-stone-700 rounded-md font-medium text-[10px] cursor-pointer transition-colors"
                    >
                      Set Hadir
                    </button>
                    <button
                      onclick={() =>
                        quickOverrideRsvp(group.invitation.id, "not_attending")}
                      title="Set Tidak Hadir"
                      class="px-2 py-1 bg-stone-100 hover:bg-rose-50 hover:text-rose-700 text-stone-700 rounded-md font-medium text-[10px] cursor-pointer transition-colors"
                    >
                      Set Batal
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

<!-- Modal Tambah Kelompok Tamu -->
{#if showAddModal}
  <div
    class="fixed inset-0 bg-stone-900/50 flex items-center justify-center p-4 z-50"
  >
    <div
      class="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl border border-stone-200"
    >
      <div
        class="flex justify-between items-center pb-3 border-b border-stone-100"
      >
        <h3 class="font-bold text-sm text-stone-900">
          Tambah Kelompok Tamu / Keluarga
        </h3>
        <button
          onclick={() => (showAddModal = false)}
          class="text-stone-400 hover:text-stone-600 cursor-pointer"
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      <form onsubmit={handleAddGroup} class="space-y-3 text-xs">
        <div>
          <label
            for="groupName"
            class="block font-medium text-stone-700 mb-1"
            >Nama Kelompok / Keluarga Utama</label
          >
          <input
            id="groupName"
            type="text"
            bind:value={groupName}
            required
            placeholder="Contoh: Keluarga Bpk. Bambang"
            class="w-full px-3 py-2 border border-stone-300 rounded-lg bg-stone-50/50"
          />
        </div>

        <div>
          <label
            for="contactPhone"
            class="block font-medium text-stone-700 mb-1"
            >Nomor WhatsApp Kontak Utama</label
          >
          <input
            id="contactPhone"
            type="tel"
            bind:value={contactPhone}
            placeholder="081234567890"
            class="w-full px-3 py-2 border border-stone-300 rounded-lg bg-stone-50/50 font-mono"
          />
        </div>

        <div>
          <label
            for="relationshipCategory"
            class="block font-medium text-stone-700 mb-1">Kategori Relasi</label
          >
          <select
            id="relationshipCategory"
            bind:value={relationshipCategory}
            class="w-full px-3 py-2 border border-stone-300 rounded-lg bg-stone-50/50"
          >
            <option value="family_bride">Keluarga Mempelai Wanita</option>
            <option value="family_groom">Keluarga Mempelai Pria</option>
            <option value="vip">Tamu VIP</option>
            <option value="friend_bride">Teman Mempelai Wanita</option>
            <option value="friend_groom">Teman Mempelai Pria</option>
            <option value="colleague">Rekan Kerja</option>
            <option value="other">Lainnya</option>
          </select>
        </div>

        <div>
          <label
            for="tempGuestName"
            class="block font-medium text-stone-700 mb-1"
            >Anggota Keluarga Tambahan</label
          >
          <div class="flex gap-2">
            <input
              id="tempGuestName"
              type="text"
              bind:value={tempGuestName}
              placeholder="Nama anggota lain..."
              class="flex-1 px-3 py-2 border border-stone-300 rounded-lg bg-stone-50/50"
            />
            <button
              type="button"
              onclick={addGuestToList}
              class="px-3 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-lg font-medium cursor-pointer"
            >
              Tambah
            </button>
          </div>

          {#if additionalGuests.length > 0}
            <div class="flex flex-wrap gap-1.5 mt-2">
              {#each additionalGuests as ag, idx}
                <span
                  class="px-2 py-0.5 bg-stone-100 border border-stone-200 text-stone-700 rounded-md text-[11px] flex items-center gap-1"
                >
                  {ag}
                  <button
                    type="button"
                    onclick={() =>
                      (additionalGuests = additionalGuests.filter(
                        (_, i) => i !== idx,
                      ))}
                    class="text-stone-400 hover:text-rose-600 font-bold ml-1 cursor-pointer"
                    >&times;</button
                  >
                </span>
              {/each}
            </div>
          {/if}
        </div>

        <div>
          <label for="notes" class="block font-medium text-stone-700 mb-1"
            >Catatan Tambahan</label
          >
          <textarea
            id="notes"
            bind:value={notes}
            rows="2"
            placeholder="Catatan meja, plus-one, dll..."
            class="w-full px-3 py-2 border border-stone-300 rounded-lg bg-stone-50/50"
          ></textarea>
        </div>

        <div class="flex justify-end gap-2 pt-3 border-t border-stone-100">
          <button
            type="button"
            onclick={() => (showAddModal = false)}
            class="px-3 py-2 border border-stone-300 text-stone-600 rounded-lg hover:bg-stone-50 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            class="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white font-semibold rounded-lg shadow-2xs cursor-pointer"
          >
            Simpan Tamu
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}

<!-- Modal QR Pass -->
{#if showQrModal && selectedQrGroup}
  <div
    class="fixed inset-0 bg-stone-900/50 flex items-center justify-center p-4 z-50"
  >
    <div
      class="bg-white rounded-xl max-w-xs w-full p-6 text-center space-y-4 shadow-xl border border-stone-200"
    >
      <div>
        <span
          class="text-[10px] font-semibold uppercase tracking-wider text-stone-400"
          >Digital Guest Pass</span
        >
        <h3 class="font-bold text-sm text-stone-900 mt-0.5">
          {selectedQrGroup.groupName}
        </h3>
        <p class="text-xs text-stone-500 font-mono mt-0.5">
          Kode: {selectedQrGroup.invitation?.invitationCode}
        </p>
      </div>

      <div
        class="bg-white p-3 border border-stone-200 rounded-xl flex justify-center shadow-2xs"
      >
        {#if qrDataUrl}
          <img src={qrDataUrl} alt="QR Code Tamu" class="w-48 h-48" />
        {:else}
          <div
            class="w-48 h-48 flex items-center justify-center text-xs text-stone-400"
          >
            Token QR Belum Dibuat
          </div>
        {/if}
      </div>

      <p class="text-[11px] text-stone-500">
        Tunjukkan kode ini kepada resepsionis di lokasi pernikahan untuk
        verifikasi check-in instan.
      </p>

      <button
        onclick={() => (showQrModal = false)}
        class="w-full py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
      >
        Tutup
      </button>
    </div>
  </div>
{/if}

<!-- Modal Koneksi WhatsApp -->
{#if showWaModal}
  <div
    class="fixed inset-0 bg-stone-900/50 flex items-center justify-center p-4 z-50"
  >
    <div
      class="bg-white rounded-2xl max-w-sm w-full p-6 text-center space-y-4 shadow-xl border border-stone-200"
    >
      <div
        class="flex items-center justify-between pb-3 border-b border-stone-100"
      >
        <div class="text-left">
          <h3 class="font-bold text-sm text-stone-900">
            Hubungkan WhatsApp Bot
          </h3>
          <p class="text-[11px] text-stone-500">
            Sesi: <span class="font-mono font-medium">{waSessionName}</span>
          </p>
        </div>
        <button
          onclick={closeWaConnectModal}
          class="text-stone-400 hover:text-stone-700 cursor-pointer"
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      {#if isFetchingWaQr}
        <div class="py-12 flex flex-col items-center justify-center space-y-3">
          <Loader2 class="w-8 h-8 animate-spin text-stone-600" />
          <p class="text-xs text-stone-600">
            Menghubungkan ke WhatsApp Bot & memuat QR...
          </p>
        </div>
      {:else if waStatus === "connected"}
        <div class="py-8 flex flex-col items-center justify-center space-y-3">
          <div
            class="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center"
          >
            <CheckCircle2 class="w-6 h-6" />
          </div>
          <p class="text-sm font-semibold text-emerald-800">
            WhatsApp Berhasil Terhubung!
          </p>
          <p class="text-xs text-stone-500">
            Sesi siap digunakan untuk mengirim undangan & pengingat RSVP.
          </p>
          <button
            onclick={closeWaConnectModal}
            class="mt-2 px-4 py-2 bg-stone-900 text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            Selesai
          </button>
        </div>
      {:else if waQrCodeDataUrl}
        <div class="space-y-3">
          <div
            class="bg-white p-3 border border-stone-200 rounded-xl inline-block shadow-2xs"
          >
            <img
              src={waQrCodeDataUrl}
              alt="Scan QR WhatsApp"
              class="w-52 h-52 mx-auto"
            />
          </div>
          <div
            class="flex items-center justify-center gap-2 text-xs font-medium text-emerald-800 bg-emerald-50 py-1.5 px-3 rounded-lg border border-emerald-200/60"
          >
            <span class="w-2 h-2 rounded-full bg-emerald-600 animate-ping"
            ></span>
            <span>Menunggu scan dari aplikasi WhatsApp Anda...</span>
          </div>
        </div>

        <div
          class="bg-stone-50 p-3.5 rounded-xl border border-stone-200 text-left space-y-1.5 text-xs text-stone-600"
        >
          <div
            class="font-semibold text-stone-900 text-[11px] uppercase tracking-wider"
          >
            Langkah Menghubungkan:
          </div>
          <ol
            class="list-decimal list-inside space-y-1 text-[11px] leading-relaxed"
          >
            <li>Buka WhatsApp di ponsel Anda</li>
            <li>Buka <b>Pengaturan</b> (iOS) atau menu <b>⋮</b> (Android)</li>
            <li>Pilih <b>Perangkat Tertaut</b> (Linked Devices)</li>
            <li>
              Ketuk <b>Tautkan Perangkat</b> lalu arahkan kamera ke QR Code di atas
            </li>
          </ol>
        </div>

        {#if waFeedback}
          <div
            class="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg"
          >
            {waFeedback}
          </div>
        {/if}

        <div class="flex items-center gap-2 pt-2">
          <button
            onclick={fetchWaQr}
            class="flex-1 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-semibold rounded-lg cursor-pointer"
          >
            Segarkan QR
          </button>
          <button
            onclick={closeWaConnectModal}
            class="flex-1 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            Tutup
          </button>
        </div>
      {:else}
        <div class="py-8 space-y-3 text-stone-600 text-xs">
          <AlertCircle class="w-8 h-8 text-amber-500 mx-auto" />
          <p>
            {waFeedback ||
              "QR Code belum siap atau sesi sedang diinisialisasi oleh WhatsApp API."}
          </p>
          <button
            onclick={fetchWaQr}
            class="px-4 py-2 bg-stone-900 text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            Coba Lagi
          </button>
        </div>
      {/if}
    </div>
  </div>
{/if}
