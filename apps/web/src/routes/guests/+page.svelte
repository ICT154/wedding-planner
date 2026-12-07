<script lang="ts">
  import { invalidateAll } from "$app/navigation";
  import QRCode from "qrcode";
  import { onMount, onDestroy } from "svelte";
  import PageHeader from "$lib/components/ui/PageHeader.svelte";
  import ToastBanner from "$lib/components/ui/ToastBanner.svelte";
  import ConfirmDialog from "$lib/components/ui/ConfirmDialog.svelte";
  import GuestList from "$lib/components/guests/GuestList.svelte";
  import GuestModals from "$lib/components/guests/GuestModals.svelte";
  import Clock from "lucide-svelte/icons/clock";
  import Plus from "lucide-svelte/icons/plus";
  import QrCode from "lucide-svelte/icons/qr-code";
  import Send from "lucide-svelte/icons/send";
  import Smartphone from "lucide-svelte/icons/smartphone";
  import RefreshCw from "lucide-svelte/icons/refresh-cw";
  import LogOut from "lucide-svelte/icons/log-out";
  import Search from "lucide-svelte/icons/search";
  import X from "lucide-svelte/icons/x";
  import MailOpen from "lucide-svelte/icons/mail-open";

  let { data } = $props();

  let showAddModal = $state(false);
  let showEditModal = $state(false);
  let showQrModal = $state(false);
  let selectedQrGroup = $state<any>(null);
  let qrDataUrl = $state("");

  // Add Group Form
  let groupName = $state("");
  let contactPhone = $state("");
  let relationshipCategory = $state("family_bride");
  let notes = $state("");
  let invitationType = $state<"digital" | "physical" | "both">("digital");
  let additionalGuests = $state<string[]>([]);
  let tempGuestName = $state("");

  // Edit Group Form
  let editingGroup = $state<any>(null);
  let editGroupName = $state("");
  let editContactPhone = $state("");
  let editRelationshipCategory = $state("family_bride");
  let editNotes = $state("");
  let editInvitationType = $state<"digital" | "physical" | "both">("digital");
  let editIsPhysicalDelivered = $state(false);
  let editRsvpStatus = $state<
    "pending" | "attending" | "not_attending" | "maybe" | "checked_in"
  >("pending");
  let editAttendeesCount = $state(1);
  let editAdditionalGuests = $state<string[]>([]);
  let editTempGuestName = $state("");
  let isSavingEdit = $state(false);
  let isDeleting = $state(false);

  const categoryLabels: Record<string, string> = {
    family_bride: "Keluarga Wanita",
    family_groom: "Keluarga Pria",
    vip: "Tamu VIP",
    friend_bride: "Teman Wanita",
    friend_groom: "Teman Pria",
    colleague: "Rekan Kerja",
    other: "Lainnya",
  };

  let searchQuery = $state("");
  let filterCategory = $state("all");
  let filterRsvpStatus = $state("all");

  const filteredGroups = $derived.by(() => {
    let list = (data.groups || []) as any[];
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter((g) => {
        const nameMatch = (g.groupName || "").toLowerCase().includes(q);
        const phoneMatch = (g.contactPhone || "").toLowerCase().includes(q);
        const guestsMatch = (g.guests || []).some((guest: any) =>
          (guest.name || "").toLowerCase().includes(q),
        );
        return nameMatch || phoneMatch || guestsMatch;
      });
    }
    if (filterCategory !== "all") {
      list = list.filter((g) => g.relationshipCategory === filterCategory);
    }
    if (filterRsvpStatus !== "all") {
      list = list.filter(
        (g) => (g.invitation?.rsvp?.status || "pending") === filterRsvpStatus,
      );
    }
    return list;
  });

  let selectedGroupIds = $state<Record<string, boolean>>({});
  const selectedCount = $derived(Object.values(selectedGroupIds).filter(Boolean).length);
  const selectedGroups = $derived((data.groups || []).filter((g: any) => selectedGroupIds[g.id]));
  const isAllSelected = $derived(
    filteredGroups.length > 0 && filteredGroups.every((g: any) => selectedGroupIds[g.id]),
  );

  function toggleSelectAll() {
    const newMap = { ...selectedGroupIds };
    if (isAllSelected) {
      for (const g of filteredGroups) delete newMap[g.id];
    } else {
      for (const g of filteredGroups) newMap[g.id] = true;
    }
    selectedGroupIds = newMap;
  }

  function toggleSelectGroup(id: string) {
    selectedGroupIds[id] = !selectedGroupIds[id];
  }

  const invitationStats = $derived.by(() => {
    const groups = data.groups || [];
    let digitalTotal = 0;
    let digitalSent = 0;
    let physicalTotal = 0;
    let physicalDelivered = 0;
    let totalGuestsCount = 0;
    let attendingCount = 0;

    for (const g of groups) {
      const type = g.invitation?.invitationType || "digital";
      const isSent =
        g.invitation?.deliveryStatus === "sent" ||
        g.invitation?.deliveryStatus === "delivered" ||
        g.invitation?.deliveryStatus === "read";
      const isDelivered = Boolean(g.invitation?.isPhysicalDelivered);
      const guestCount = (g.guests || []).length || 1;
      totalGuestsCount += guestCount;

      if (g.invitation?.rsvp?.status === "attending") {
        attendingCount += g.invitation?.rsvp?.attendeesCount || guestCount;
      }

      if (type === "digital" || type === "both") {
        digitalTotal++;
        if (isSent) digitalSent++;
      }
      if (type === "physical" || type === "both") {
        physicalTotal++;
        if (isDelivered) physicalDelivered++;
      }
    }

    return {
      totalGroups: groups.length,
      totalGuestsCount,
      attendingCount,
      digitalSent,
      digitalTotal,
      physicalDelivered,
      physicalTotal,
    };
  });

  // Feedback & Confirm Dialog
  let isSendingWa = $state(false);
  let sendFeedback = $state("");
  let feedbackTone: "success" | "error" | "info" = $state("success");

  let confirmState = $state<{
    open: boolean;
    title: string;
    message: string;
    tone: "danger" | "primary";
    confirmLabel: string;
    loading: boolean;
    action: (() => Promise<void>) | null;
  }>({
    open: false,
    title: "",
    message: "",
    tone: "primary",
    confirmLabel: "Ya, Lanjutkan",
    loading: false,
    action: null,
  });

  function askConfirm(
    title: string,
    message: string,
    tone: "danger" | "primary",
    confirmLabel: string,
    action: () => Promise<void>,
  ) {
    confirmState = { open: true, title, message, tone, confirmLabel, loading: false, action };
  }

  async function runConfirmedAction() {
    if (!confirmState.action) return;
    confirmState.loading = true;
    try {
      await confirmState.action();
    } finally {
      confirmState = { ...confirmState, open: false, loading: false, action: null };
    }
  }

  // WhatsApp Connection
  let waStatus = $state<
    "loading" | "connected" | "qr_ready" | "waiting_qr" | "disconnected" | "service_offline"
  >("loading");
  let waSessionName = $state("wedding");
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
          feedbackTone = "success";
          sendFeedback = "WhatsApp berhasil terhubung.";
          stopWaPolling();
        } else {
          waQrCodeDataUrl = json.data.qrDataUrl || "";
          waStatus = json.data.status;
        }
      } else {
        waFeedback = json.error?.message || "Gagal memuat QR Code WhatsApp.";
      }
    } catch (err: any) {
      waFeedback = err?.message || "Gagal memuat QR Code WhatsApp.";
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
            feedbackTone = "success";
            sendFeedback = "WhatsApp berhasil terhubung dan siap mengirim undangan.";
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

  function handleDisconnectWa() {
    askConfirm(
      "Putuskan sambungan WhatsApp?",
      `Sesi WhatsApp "${waSessionName}" akan diputuskan dari aplikasi.`,
      "danger",
      "Ya, Putuskan",
      async () => {
        const res = await fetch("/api/whatsapp/disconnect", { method: "POST" });
        if (res.ok) {
          waStatus = "disconnected";
          waQrCodeDataUrl = "";
          feedbackTone = "info";
          sendFeedback = "Sambungan WhatsApp berhasil diputuskan.";
        } else {
          feedbackTone = "error";
          sendFeedback = "Gagal memutuskan sambungan WhatsApp.";
        }
      },
    );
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
      ...additionalGuests.map((n) => ({ name: n, phone: "", isPrimaryContact: false })),
    ];
    const res = await fetch(`/api/weddings/${data.weddingId}/guest-groups`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        groupName,
        contactPhone: contactPhone || undefined,
        relationshipCategory,
        notes: notes || undefined,
        invitationType,
        guests: guestsPayload,
      }),
    });
    if (res.ok) {
      showAddModal = false;
      groupName = "";
      contactPhone = "";
      notes = "";
      invitationType = "digital";
      additionalGuests = [];
      feedbackTone = "success";
      sendFeedback = "Tamu baru berhasil ditambahkan.";
      await invalidateAll();
    } else {
      feedbackTone = "error";
      sendFeedback = "Gagal menambahkan tamu. Periksa kembali isian Anda.";
    }
  }

  function addGuestToList() {
    if (tempGuestName.trim()) {
      additionalGuests = [...additionalGuests, tempGuestName.trim()];
      tempGuestName = "";
    }
  }

  function ensureWaReady(): boolean {
    if (waStatus !== "connected") {
      feedbackTone = "error";
      sendFeedback = "Hubungkan WhatsApp terlebih dahulu sebelum mengirim undangan otomatis.";
      openWaConnectModal();
      return false;
    }
    return true;
  }

  function sendAllPendingInvitations() {
    if (!ensureWaReady()) return;
    askConfirm(
      "Kirim undangan ke semua tamu?",
      "Undangan WhatsApp akan dikirim ke seluruh tamu yang belum pernah dikirimi undangan.",
      "primary",
      "Ya, Kirim Sekarang",
      async () => {
        isSendingWa = true;
        try {
          const res = await fetch(`/api/weddings/${data.weddingId}/invitations/send`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({}),
          });
          const json = await res.json();
          if (res.ok) {
            feedbackTone = "success";
            sendFeedback = `Berhasil mengirim ${json.data.sentCount} undangan WhatsApp.`;
            await invalidateAll();
          } else {
            feedbackTone = "error";
            sendFeedback = json.error?.message || "Gagal mengirim undangan.";
          }
        } finally {
          isSendingWa = false;
        }
      },
    );
  }

  function sendSelectedWa() {
    if (selectedCount === 0 || !ensureWaReady()) return;
    const invitationIds = selectedGroups.map((g: any) => g.invitation?.id).filter(Boolean);
    if (invitationIds.length === 0) return;

    askConfirm(
      `Kirim undangan ke ${invitationIds.length} tamu terpilih?`,
      "Pesan undangan WhatsApp akan dikirimkan satu per satu ke tamu yang dipilih.",
      "primary",
      "Ya, Kirim",
      async () => {
        isSendingWa = true;
        try {
          const res = await fetch(`/api/weddings/${data.weddingId}/invitations/send`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ invitationIds }),
          });
          const json = await res.json();
          if (res.ok) {
            feedbackTone = "success";
            sendFeedback = `Berhasil mengirim ${json.data.sentCount} undangan WhatsApp.`;
            selectedGroupIds = {};
            await invalidateAll();
          } else {
            feedbackTone = "error";
            sendFeedback = json.error?.message || "Gagal mengirim undangan.";
          }
        } finally {
          isSendingWa = false;
        }
      },
    );
  }

  function sendSingleWa(group: any) {
    if (!group.invitation?.id || !ensureWaReady()) return;
    if (!group.contactPhone) {
      feedbackTone = "error";
      sendFeedback = `Tamu "${group.groupName}" belum memiliki nomor WhatsApp.`;
      return;
    }

    askConfirm(
      `Kirim undangan ke "${group.groupName}"?`,
      `Pesan WhatsApp akan dikirim ke nomor ${group.contactPhone}.`,
      "primary",
      "Kirim Sekarang",
      async () => {
        isSendingWa = true;
        try {
          const res = await fetch(`/api/weddings/${data.weddingId}/invitations/send`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ invitationIds: [group.invitation.id] }),
          });
          const json = await res.json();
          if (res.ok && json.data.sentCount > 0) {
            feedbackTone = "success";
            sendFeedback = `Undangan berhasil dikirim ke "${group.groupName}".`;
            await invalidateAll();
          } else {
            feedbackTone = "error";
            sendFeedback = json.error?.message || `Gagal mengirim undangan ke "${group.groupName}".`;
          }
        } finally {
          isSendingWa = false;
        }
      },
    );
  }

  function sendRsvpReminder() {
    if (!ensureWaReady()) return;
    askConfirm(
      "Kirim pengingat konfirmasi hadir?",
      "Pengingat WhatsApp akan dikirim ke tamu yang belum menjawab undangan.",
      "primary",
      "Kirim Pengingat",
      async () => {
        isSendingWa = true;
        try {
          const res = await fetch(`/api/weddings/${data.weddingId}/invitations/send-reminder`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({}),
          });
          const json = await res.json();
          if (res.ok) {
            feedbackTone = "success";
            sendFeedback = `Berhasil mengirim ${json.data.sentCount} pengingat kehadiran.`;
            await invalidateAll();
          } else {
            feedbackTone = "error";
            sendFeedback = json.error?.message || "Gagal mengirim pengingat.";
          }
        } finally {
          isSendingWa = false;
        }
      },
    );
  }

  async function togglePhysicalDelivered(group: any) {
    if (!group.invitation?.id) return;
    const res = await fetch(`/api/weddings/${data.weddingId}/invitations/${group.invitation.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPhysicalDelivered: !Boolean(group.invitation.isPhysicalDelivered) }),
    });
    if (res.ok) await invalidateAll();
  }

  async function openQrModal(group: any) {
    selectedQrGroup = group;
    const token = group.invitation?.qrToken;
    qrDataUrl = token ? await QRCode.toDataURL(token, { width: 280, margin: 2 }) : "";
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

  async function copyRsvpLink(group: any) {
    const code = group.invitation?.invitationCode;
    if (!code) return;
    const online = data.onlineInvitation;
    const url =
      online?.isPublished && online.slug
        ? `${window.location.origin}/undangan/${online.slug}?code=${encodeURIComponent(code)}`
        : `${window.location.origin}/rsvp/${code}`;
    await navigator.clipboard.writeText(url);
    feedbackTone = "success";
    sendFeedback = `Tautan undangan untuk "${group.groupName}" sudah disalin. Anda bisa menempelnya di WhatsApp manual.`;
  }

  function openEditModal(group: any) {
    editingGroup = group;
    editGroupName = group.groupName || "";
    editContactPhone = group.contactPhone || "";
    editRelationshipCategory = group.relationshipCategory || "family_bride";
    editNotes = group.notes || "";
    editInvitationType = group.invitation?.invitationType || "digital";
    editIsPhysicalDelivered = Boolean(group.invitation?.isPhysicalDelivered);
    editRsvpStatus = group.invitation?.rsvp?.status || "pending";
    editAttendeesCount = group.invitation?.rsvp?.attendeesCount ?? 1;
    const nonPrimary = (group.guests || []).filter((g: any) => !g.isPrimaryContact);
    editAdditionalGuests = nonPrimary.map((g: any) => g.name);
    editTempGuestName = "";
    showEditModal = true;
  }

  function addEditGuestToList() {
    if (editTempGuestName.trim()) {
      editAdditionalGuests = [...editAdditionalGuests, editTempGuestName.trim()];
      editTempGuestName = "";
    }
  }

  async function handleSaveEdit(e: SubmitEvent) {
    e.preventDefault();
    if (!editingGroup) return;
    isSavingEdit = true;
    try {
      const guestsPayload = [
        { name: editGroupName, phone: editContactPhone || null, isPrimaryContact: true },
        ...editAdditionalGuests.map((n) => ({ name: n, phone: null, isPrimaryContact: false })),
      ];
      const res = await fetch(`/api/weddings/${data.weddingId}/guest-groups/${editingGroup.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          groupName: editGroupName,
          contactPhone: editContactPhone || null,
          relationshipCategory: editRelationshipCategory,
          notes: editNotes || null,
          invitationType: editInvitationType,
          isPhysicalDelivered: editIsPhysicalDelivered,
          rsvpStatus: editRsvpStatus,
          attendeesCount: editRsvpStatus === "attending" ? editAttendeesCount : 1,
          guests: guestsPayload,
        }),
      });
      if (res.ok) {
        showEditModal = false;
        editingGroup = null;
        feedbackTone = "success";
        sendFeedback = `Data tamu "${editGroupName}" berhasil diperbarui.`;
        await invalidateAll();
      } else {
        feedbackTone = "error";
        sendFeedback = "Gagal memperbarui data tamu.";
      }
    } finally {
      isSavingEdit = false;
    }
  }

  function handleDeleteGroup(group: any) {
    askConfirm(
      `Hapus tamu "${group.groupName}"?`,
      "Data undangan, kode QR, dan konfirmasi kehadiran tamu ini akan dihapus permanen.",
      "danger",
      "Ya, Hapus",
      async () => {
        isDeleting = true;
        try {
          const res = await fetch(`/api/weddings/${data.weddingId}/guest-groups/${group.id}`, {
            method: "DELETE",
          });
          if (res.ok) {
            delete selectedGroupIds[group.id];
            feedbackTone = "success";
            sendFeedback = `Tamu "${group.groupName}" dihapus.`;
            await invalidateAll();
          } else {
            feedbackTone = "error";
            sendFeedback = "Gagal menghapus data tamu.";
          }
        } finally {
          isDeleting = false;
        }
      },
    );
  }

  function handleBulkDelete() {
    if (selectedCount === 0) return;
    askConfirm(
      `Hapus ${selectedCount} tamu terpilih?`,
      "Seluruh tamu yang dicentang beserta undangan dan data RSVP mereka akan dihapus permanen.",
      "danger",
      "Ya, Hapus Semua",
      async () => {
        isDeleting = true;
        try {
          const ids = Object.keys(selectedGroupIds).filter((id) => selectedGroupIds[id]);
          await Promise.all(
            ids.map((id) =>
              fetch(`/api/weddings/${data.weddingId}/guest-groups/${id}`, { method: "DELETE" }),
            ),
          );
          selectedGroupIds = {};
          feedbackTone = "success";
          sendFeedback = `${ids.length} data tamu berhasil dihapus.`;
          await invalidateAll();
        } finally {
          isDeleting = false;
        }
      },
    );
  }
</script>

<svelte:head>
  <title>Tamu & Undangan - Perencana Pernikahan</title>
</svelte:head>

<div class="space-y-6">
  <PageHeader
    title="Daftar Tamu & Undangan"
    description="Catat nama tamu undangan, kirim undangan WhatsApp atau salin link undangan, dan pantau siapa yang sudah konfirmasi hadir."
  >
    {#snippet actions()}
      <a
        href="/invitation"
        class="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-amber-50 border border-amber-300 text-stone-900 text-sm font-semibold rounded-xl hover:bg-amber-100"
      >
        <MailOpen class="w-4 h-4 text-[#735d33]" aria-hidden="true" />
        <span>Undangan Online</span>
      </a>

      <button
        type="button"
        onclick={sendRsvpReminder}
        disabled={isSendingWa}
        class="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-white border border-stone-300 text-stone-800 text-sm font-semibold rounded-xl hover:bg-stone-50"
      >
        <Clock class="w-4 h-4" aria-hidden="true" />
        <span>Ingatkan Tamu</span>
      </button>

      <button
        type="button"
        onclick={sendAllPendingInvitations}
        disabled={isSendingWa}
        class="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-emerald-800 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl disabled:opacity-50"
      >
        <Send class="w-4 h-4" aria-hidden="true" />
        <span>{isSendingWa ? "Mengirim..." : "Kirim Semua via WA"}</span>
      </button>

      <button
        type="button"
        onclick={() => (showAddModal = true)}
        class="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-stone-900 hover:bg-stone-800 text-sm font-semibold text-white rounded-xl"
      >
        <Plus class="w-4 h-4" aria-hidden="true" />
        <span>Tambah Tamu</span>
      </button>
    {/snippet}
  </PageHeader>

  <ToastBanner message={sendFeedback} tone={feedbackTone} ondismiss={() => (sendFeedback = "")} />

  <!-- Bar Status WhatsApp yang Sederhana -->
  <section class="p-4 rounded-2xl border bg-[#fefefe] flex flex-col sm:flex-row sm:items-center justify-between gap-3 {waStatus === 'connected' ? 'border-emerald-200' : 'border-stone-200'}">
    <div class="flex items-start sm:items-center gap-3">
      <div class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 {waStatus === 'connected' ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-100 text-stone-700'}">
        <Smartphone class="w-5 h-5" aria-hidden="true" />
      </div>
      <div>
        <div class="flex items-center gap-2 flex-wrap">
          <span class="text-sm font-bold text-stone-900">Pengirim Undangan WhatsApp</span>
          {#if waStatus === "connected"}
            <span class="px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-emerald-100 text-emerald-900">
              Terhubung
            </span>
          {:else if waStatus === "service_offline"}
            <span class="px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-stone-100 text-stone-700">
              Tidak Aktif
            </span>
          {:else}
            <span class="px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-amber-100 text-amber-900">
              Belum Tersambung
            </span>
          {/if}
        </div>
        <p class="text-xs text-stone-600 mt-0.5">
          {#if waStatus === "connected"}
            WhatsApp siap dipakai untuk mengirim undangan langsung ke nomor tamu.
          {:else if waStatus === "service_offline"}
            Pengiriman otomatis belum aktif. Anda tetap bisa menyalin link undangan per tamu lalu mengirimkannya manual lewat WhatsApp.
          {:else}
            Sambungkan WhatsApp Anda bila ingin mengirim undangan massal langsung dari aplikasi.
          {/if}
        </p>
      </div>
    </div>

    <div class="flex items-center gap-2 shrink-0">
      <button
        type="button"
        onclick={checkWaStatus}
        disabled={isCheckingWa}
        aria-label="Cek ulang status WhatsApp"
        class="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-stone-300 bg-white text-stone-700 hover:bg-stone-50"
      >
        <RefreshCw class="w-4 h-4 {isCheckingWa ? 'animate-spin' : ''}" aria-hidden="true" />
      </button>

      {#if waStatus === "connected"}
        <button
          type="button"
          onclick={handleDisconnectWa}
          class="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-stone-300 hover:bg-rose-50 text-rose-800 text-xs font-semibold rounded-xl"
        >
          <LogOut class="w-4 h-4" aria-hidden="true" />
          <span>Putuskan</span>
        </button>
      {:else}
        <button
          type="button"
          onclick={openWaConnectModal}
          class="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-xl"
        >
          <QrCode class="w-4 h-4" aria-hidden="true" />
          <span>Hubungkan WA</span>
        </button>
      {/if}
    </div>
  </section>

  <!-- Ringkasan 3 Angka Tamu -->
  <section class="grid grid-cols-1 md:grid-cols-3 gap-4">
    <div class="bg-[#fefefe] p-5 rounded-2xl border border-stone-200 space-y-1">
      <div class="text-sm font-medium text-stone-600">Total Tamu Terdaftar</div>
      <div class="text-2xl font-bold text-stone-900 tabular-nums">
        {invitationStats.totalGuestsCount} orang
      </div>
      <div class="text-xs text-stone-600">
        Dari {invitationStats.totalGroups} kelompok / keluarga
      </div>
    </div>

    <div class="bg-[#fefefe] p-5 rounded-2xl border border-stone-200 space-y-1">
      <div class="text-sm font-medium text-emerald-900">Konfirmasi Akan Hadir</div>
      <div class="text-2xl font-bold text-emerald-800 tabular-nums">
        {invitationStats.attendingCount} orang
      </div>
      <div class="text-xs text-stone-600">
        Bisa dipakai sebagai patokan porsi katering
      </div>
    </div>

    <div class="bg-[#fefefe] p-5 rounded-2xl border border-stone-200 space-y-1">
      <div class="text-sm font-medium text-stone-600">Undangan Sudah Tersebar</div>
      <div class="text-2xl font-bold text-stone-900 tabular-nums">
        {invitationStats.digitalSent} WA • {invitationStats.physicalDelivered} Cetak
      </div>
      <div class="text-xs text-stone-600">
        Target: {invitationStats.digitalTotal} digital, {invitationStats.physicalTotal} cetak
      </div>
    </div>
  </section>

  <!-- Pencarian & Filter Tamu -->
  <div class="bg-[#fefefe] p-4 rounded-2xl border border-stone-200 grid grid-cols-1 md:grid-cols-3 gap-3">
    <div class="relative">
      <Search class="w-4 h-4 text-stone-500 absolute left-3.5 top-3.5 pointer-events-none" aria-hidden="true" />
      <input
        type="text"
        bind:value={searchQuery}
        aria-label="Cari nama tamu atau nomor WhatsApp"
        placeholder="Cari nama tamu atau nomor WA..."
        class="w-full min-h-[44px] pl-10 pr-9 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
      />
      {#if searchQuery}
        <button
          type="button"
          onclick={() => (searchQuery = "")}
          aria-label="Hapus pencarian"
          class="min-h-[36px] min-w-[36px] absolute right-1.5 top-1 inline-flex items-center justify-center text-stone-600"
        >
          <X class="w-4 h-4" aria-hidden="true" />
        </button>
      {/if}
    </div>

    <select
      bind:value={filterCategory}
      aria-label="Filter hubungan tamu"
      class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
    >
      <option value="all">Semua Kelompok</option>
      {#each Object.entries(categoryLabels) as [key, label]}
        <option value={key}>{label}</option>
      {/each}
    </select>

    <select
      bind:value={filterRsvpStatus}
      aria-label="Filter konfirmasi kehadiran"
      class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
    >
      <option value="all">Semua Status Hadir</option>
      <option value="pending">Belum Menjawab</option>
      <option value="attending">Hadir</option>
      <option value="not_attending">Tidak Hadir</option>
      <option value="checked_in">Sudah Check-in Hari H</option>
    </select>
  </div>

  <GuestList
    groups={filteredGroups}
    {categoryLabels}
    {selectedGroupIds}
    {isAllSelected}
    {selectedCount}
    {isSendingWa}
    {isDeleting}
    onToggleSelectAll={toggleSelectAll}
    onToggleSelectGroup={toggleSelectGroup}
    onSendSelectedWa={sendSelectedWa}
    onBulkDelete={handleBulkDelete}
    onClearSelection={() => (selectedGroupIds = {})}
    onSendSingleWa={sendSingleWa}
    onOpenQr={openQrModal}
    onOpenEdit={openEditModal}
    onDeleteGroup={handleDeleteGroup}
    onTogglePhysical={togglePhysicalDelivered}
    onQuickRsvp={quickOverrideRsvp}
    onCopyRsvpLink={copyRsvpLink}
    onAddGuest={() => (showAddModal = true)}
  />
</div>

<GuestModals
  {showAddModal}
  bind:groupName
  bind:contactPhone
  bind:relationshipCategory
  bind:invitationType
  bind:additionalGuests
  bind:tempGuestName
  bind:notes
  onCloseAdd={() => (showAddModal = false)}
  onAddGroup={handleAddGroup}
  onAddGuestMember={addGuestToList}
  {showEditModal}
  {editingGroup}
  bind:editGroupName
  bind:editContactPhone
  bind:editRelationshipCategory
  bind:editInvitationType
  bind:editIsPhysicalDelivered
  bind:editRsvpStatus
  bind:editAttendeesCount
  bind:editAdditionalGuests
  bind:editTempGuestName
  bind:editNotes
  {isSavingEdit}
  onCloseEdit={() => (showEditModal = false)}
  onSaveEdit={handleSaveEdit}
  onAddEditGuestMember={addEditGuestToList}
  {showQrModal}
  {selectedQrGroup}
  {qrDataUrl}
  onCloseQr={() => (showQrModal = false)}
  {showWaModal}
  {waStatus}
  {waSessionName}
  {waQrCodeDataUrl}
  {isFetchingWaQr}
  {waFeedback}
  onCloseWa={closeWaConnectModal}
  onRefreshWaQr={fetchWaQr}
/>

<ConfirmDialog
  open={confirmState.open}
  title={confirmState.title}
  message={confirmState.message}
  tone={confirmState.tone}
  confirmLabel={confirmState.confirmLabel}
  loading={confirmState.loading}
  onconfirm={runConfirmedAction}
  oncancel={() => (confirmState = { ...confirmState, open: false })}
/>
