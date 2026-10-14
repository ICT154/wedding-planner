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
  import Mail from "lucide-svelte/icons/mail";
  import Users from "lucide-svelte/icons/users";
  import CheckSquare from "lucide-svelte/icons/check-square";
  import Square from "lucide-svelte/icons/square";
  import FileText from "lucide-svelte/icons/file-text";
  import Check from "lucide-svelte/icons/check";
  import Pencil from "lucide-svelte/icons/pencil";
  import Trash2 from "lucide-svelte/icons/trash-2";
  import Search from "lucide-svelte/icons/search";
  import ArrowUpDown from "lucide-svelte/icons/arrow-up-down";
  import ArrowUp from "lucide-svelte/icons/arrow-up";
  import ArrowDown from "lucide-svelte/icons/arrow-down";
  import Filter from "lucide-svelte/icons/filter";
  import RotateCcw from "lucide-svelte/icons/rotate-ccw";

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
  let editRsvpStatus = $state<"pending" | "attending" | "not_attending" | "maybe" | "checked_in">("pending");
  let editAttendeesCount = $state(1);
  let editAdditionalGuests = $state<string[]>([]);
  let editTempGuestName = $state("");
  let isSavingEdit = $state(false);
  let isDeleting = $state(false);

  // Category mapping
  const categoryLabels: Record<string, string> = {
    family_bride: "Keluarga Wanita",
    family_groom: "Keluarga Pria",
    friend_bride: "Teman Wanita",
    friend_groom: "Teman Pria",
    colleague: "Rekan Kerja",
    other: "Lainnya",
  };

  // Search & Filters State
  let searchQuery = $state("");
  let filterCategory = $state("all");
  let filterInvitationType = $state("all");
  let filterRsvpStatus = $state("all");
  let filterDeliveryStatus = $state("all");

  function resetFilters() {
    searchQuery = "";
    filterCategory = "all";
    filterInvitationType = "all";
    filterRsvpStatus = "all";
    filterDeliveryStatus = "all";
  }

  // Sorting State
  type GuestSortKey =
    | "no"
    | "name"
    | "guestsCount"
    | "phone"
    | "invitationType"
    | "deliveryStatus"
    | "rsvpStatus";

  let guestSortKey = $state<GuestSortKey>("no");
  let guestSortDirection = $state<"asc" | "desc">("asc");

  function toggleGuestSort(key: GuestSortKey) {
    if (guestSortKey === key) {
      guestSortDirection = guestSortDirection === "asc" ? "desc" : "asc";
    } else {
      guestSortKey = key;
      guestSortDirection = "asc";
    }
  }

  // Derived: Filtered & Sorted Groups
  const filteredAndSortedGroups = $derived.by(() => {
    let list = (data.groups || []) as any[];

    // 1. Text Search Filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter((g) => {
        const nameMatch = (g.groupName || "").toLowerCase().includes(q);
        const phoneMatch = (g.contactPhone || "").toLowerCase().includes(q);
        const notesMatch = (g.notes || "").toLowerCase().includes(q);
        const catMatch = (
          categoryLabels[g.relationshipCategory] ||
          g.relationshipCategory ||
          ""
        )
          .toLowerCase()
          .includes(q);
        const guestsMatch = (g.guests || []).some((guest: any) =>
          (guest.name || "").toLowerCase().includes(q)
        );
        return nameMatch || phoneMatch || notesMatch || catMatch || guestsMatch;
      });
    }

    // 2. Filter Category
    if (filterCategory !== "all") {
      list = list.filter((g) => g.relationshipCategory === filterCategory);
    }

    // 3. Filter Format Undangan
    if (filterInvitationType !== "all") {
      list = list.filter(
        (g) => (g.invitation?.invitationType || "digital") === filterInvitationType
      );
    }

    // 4. Filter Status RSVP
    if (filterRsvpStatus !== "all") {
      list = list.filter((g) => {
        const status = g.invitation?.rsvp?.status || "pending";
        return status === filterRsvpStatus;
      });
    }

    // 5. Filter Status Pengiriman WA
    if (filterDeliveryStatus !== "all") {
      list = list.filter((g) => {
        const status = g.invitation?.deliveryStatus || "pending";
        return status === filterDeliveryStatus;
      });
    }

    // 6. Sorting
    const sorted = [...list];
    sorted.sort((a, b) => {
      let cmp = 0;
      if (guestSortKey === "no") {
        const rawList = data.groups || [];
        cmp = rawList.indexOf(a) - rawList.indexOf(b);
      } else if (guestSortKey === "name") {
        cmp = (a.groupName || "").localeCompare(b.groupName || "", "id");
      } else if (guestSortKey === "guestsCount") {
        const countA = (a.guests || []).length || 1;
        const countB = (b.guests || []).length || 1;
        cmp = countA - countB;
      } else if (guestSortKey === "phone") {
        cmp = (a.contactPhone || "").localeCompare(b.contactPhone || "");
      } else if (guestSortKey === "invitationType") {
        const typeA = a.invitation?.invitationType || "digital";
        const typeB = b.invitation?.invitationType || "digital";
        cmp = typeA.localeCompare(typeB);
      } else if (guestSortKey === "deliveryStatus") {
        const delA = a.invitation?.deliveryStatus || "pending";
        const delB = b.invitation?.deliveryStatus || "pending";
        cmp = delA.localeCompare(delB);
      } else if (guestSortKey === "rsvpStatus") {
        const rsvpA = a.invitation?.rsvp?.status || "pending";
        const rsvpB = b.invitation?.rsvp?.status || "pending";
        cmp = rsvpA.localeCompare(rsvpB);
      }
      return guestSortDirection === "asc" ? cmp : -cmp;
    });

    return sorted;
  });

  // Multi-select / Checklist State
  let selectedGroupIds = $state<Record<string, boolean>>({});

  const selectedCount = $derived(
    Object.values(selectedGroupIds).filter(Boolean).length
  );

  const selectedGroups = $derived(
    (data.groups || []).filter((g: any) => selectedGroupIds[g.id])
  );

  const isAllSelected = $derived(
    filteredAndSortedGroups.length > 0 &&
      filteredAndSortedGroups.every((g: any) => selectedGroupIds[g.id])
  );

  function toggleSelectAll() {
    if (isAllSelected) {
      const newMap = { ...selectedGroupIds };
      for (const g of filteredAndSortedGroups) {
        delete newMap[g.id];
      }
      selectedGroupIds = newMap;
    } else {
      const newMap = { ...selectedGroupIds };
      for (const g of filteredAndSortedGroups) {
        newMap[g.id] = true;
      }
      selectedGroupIds = newMap;
    }
  }

  function toggleSelectGroup(id: string) {
    selectedGroupIds[id] = !selectedGroupIds[id];
  }

  // Derived: Rekapitulasi Undangan yang sudah tersebar (Digital & Fisik)
  const invitationStats = $derived.by(() => {
    const groups = data.groups || [];
    let digitalTotal = 0;
    let digitalSent = 0;
    let physicalTotal = 0;
    let physicalDelivered = 0;
    let bothCount = 0;
    let totalGuestsCount = 0;

    for (const g of groups) {
      const type = g.invitation?.invitationType || "digital";
      const isSent =
        g.invitation?.deliveryStatus === "sent" ||
        g.invitation?.deliveryStatus === "delivered" ||
        g.invitation?.deliveryStatus === "read";
      const isDelivered = Boolean(g.invitation?.isPhysicalDelivered);
      const guestCount = (g.guests || []).length || 1;
      totalGuestsCount += guestCount;

      if (type === "digital" || type === "both") {
        digitalTotal++;
        if (isSent) digitalSent++;
      }
      if (type === "physical" || type === "both") {
        physicalTotal++;
        if (isDelivered) physicalDelivered++;
      }
      if (type === "both") {
        bothCount++;
      }
    }

    const digitalRemaining = Math.max(0, digitalTotal - digitalSent);
    const physicalRemaining = Math.max(0, physicalTotal - physicalDelivered);
    const totalDelivered = digitalSent + physicalDelivered;
    const totalTarget = digitalTotal + physicalTotal;
    const overallPercent =
      totalTarget > 0 ? Math.round((totalDelivered / totalTarget) * 100) : 0;

    return {
      totalGroups: groups.length,
      totalGuestsCount,
      digitalTotal,
      digitalSent,
      digitalRemaining,
      digitalPercent:
        digitalTotal > 0 ? Math.round((digitalSent / digitalTotal) * 100) : 0,
      physicalTotal,
      physicalDelivered,
      physicalRemaining,
      physicalPercent:
        physicalTotal > 0
          ? Math.round((physicalDelivered / physicalTotal) * 100)
          : 0,
      totalDelivered,
      totalTarget,
      overallPercent,
      bothCount,
    };
  });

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

  async function sendSelectedWa() {
    if (selectedCount === 0) return;
    if (waStatus !== "connected") {
      alert("WhatsApp belum terhubung. Silakan hubungkan WhatsApp terlebih dahulu sebelum mengirim undangan.");
      openWaConnectModal();
      return;
    }

    const invitationIds = selectedGroups
      .map((g: any) => g.invitation?.id)
      .filter(Boolean);

    if (invitationIds.length === 0) {
      alert("Tidak ada undangan valid yang dipilih.");
      return;
    }

    if (!confirm(`Kirim undangan WhatsApp ke ${invitationIds.length} tamu terpilih?`)) {
      return;
    }

    isSendingWa = true;
    sendFeedback = "";

    try {
      const res = await fetch(
        `/api/weddings/${data.weddingId}/invitations/send`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ invitationIds }),
        },
      );

      const json = await res.json();
      if (res.ok) {
        sendFeedback = `Berhasil mengirim ${json.data.sentCount} undangan WhatsApp ke tamu terpilih.`;
        selectedGroupIds = {};
        await invalidateAll();
      } else {
        sendFeedback = json.error?.message || "Gagal mengirim pesan";
      }
    } finally {
      isSendingWa = false;
    }
  }

  async function sendSingleWa(group: any) {
    if (!group.invitation?.id) return;
    if (waStatus !== "connected") {
      alert("WhatsApp belum terhubung. Silakan hubungkan WhatsApp terlebih dahulu.");
      openWaConnectModal();
      return;
    }
    if (!group.contactPhone) {
      alert(`Tamu "${group.groupName}" belum memiliki nomor telepon WhatsApp.`);
      return;
    }

    if (!confirm(`Kirim undangan WhatsApp ke "${group.groupName}" (${group.contactPhone})?`)) {
      return;
    }

    isSendingWa = true;
    sendFeedback = "";

    try {
      const res = await fetch(
        `/api/weddings/${data.weddingId}/invitations/send`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ invitationIds: [group.invitation.id] }),
        },
      );

      const json = await res.json();
      if (res.ok && json.data.sentCount > 0) {
        sendFeedback = `Berhasil mengirim undangan ke "${group.groupName}".`;
        await invalidateAll();
      } else {
        sendFeedback = json.error?.message || `Gagal mengirim undangan ke "${group.groupName}".`;
      }
    } finally {
      isSendingWa = false;
    }
  }

  async function togglePhysicalDelivered(group: any) {
    if (!group.invitation?.id) return;
    const current = Boolean(group.invitation.isPhysicalDelivered);
    try {
      const res = await fetch(
        `/api/weddings/${data.weddingId}/invitations/${group.invitation.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isPhysicalDelivered: !current }),
        },
      );
      if (res.ok) {
        await invalidateAll();
      }
    } catch (e) {
      console.error(e);
    }
  }

  async function updateInvitationType(group: any, newType: 'digital' | 'physical' | 'both') {
    if (!group.invitation?.id) return;
    try {
      const res = await fetch(
        `/api/weddings/${data.weddingId}/invitations/${group.invitation.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ invitationType: newType }),
        },
      );
      if (res.ok) {
        await invalidateAll();
      }
    } catch (e) {
      console.error(e);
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

    // Additional members: non-primary guests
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
        ...editAdditionalGuests.map((n) => ({
          name: n,
          phone: null,
          isPrimaryContact: false,
        })),
      ];

      const res = await fetch(
        `/api/weddings/${data.weddingId}/guest-groups/${editingGroup.id}`,
        {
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
        }
      );

      const json = await res.json();
      if (res.ok) {
        showEditModal = false;
        editingGroup = null;
        sendFeedback = `Data tamu "${editGroupName}" berhasil diperbarui.`;
        await invalidateAll();
      } else {
        alert(json.error?.message || "Gagal memperbarui data tamu");
      }
    } catch (err: any) {
      alert(err?.message || "Terjadi kesalahan saat menyimpan perubahan");
    } finally {
      isSavingEdit = false;
    }
  }

  async function handleDeleteGroup(group: any) {
    if (
      !confirm(
        `Hapus data tamu "${group.groupName}"? Seluruh data undangan, QR pass, dan riwayat RSVP terkait akan dihapus secara permanen.`
      )
    ) {
      return;
    }

    isDeleting = true;
    try {
      const res = await fetch(
        `/api/weddings/${data.weddingId}/guest-groups/${group.id}`,
        {
          method: "DELETE",
        }
      );
      const json = await res.json();
      if (res.ok) {
        if (selectedGroupIds[group.id]) {
          delete selectedGroupIds[group.id];
        }
        sendFeedback = `Tamu "${group.groupName}" berhasil dihapus.`;
        await invalidateAll();
      } else {
        alert(json.error?.message || "Gagal menghapus data tamu");
      }
    } catch (err: any) {
      alert(err?.message || "Terjadi kesalahan saat menghapus");
    } finally {
      isDeleting = false;
    }
  }

  async function handleBulkDelete() {
    if (selectedCount === 0) return;
    const count = selectedCount;
    if (
      !confirm(
        `Hapus ${count} kelompok tamu terpilih beserta seluruh data undangan & RSVP terkait? Tindakan ini tidak dapat dibatalkan.`
      )
    ) {
      return;
    }

    isDeleting = true;
    try {
      const ids = Object.keys(selectedGroupIds).filter(
        (id) => selectedGroupIds[id]
      );
      const results = await Promise.all(
        ids.map((id) =>
          fetch(`/api/weddings/${data.weddingId}/guest-groups/${id}`, {
            method: "DELETE",
          })
        )
      );
      const allOk = results.every((r) => r.ok);
      selectedGroupIds = {};
      if (allOk) {
        sendFeedback = `Berhasil menghapus ${ids.length} kelompok tamu terpilih.`;
      } else {
        sendFeedback = `Sebagian kelompok tamu berhasil dihapus.`;
      }
      await invalidateAll();
    } catch (err: any) {
      alert(err?.message || "Terjadi kesalahan saat menghapus data terpilih");
    } finally {
      isDeleting = false;
    }
  }
</script>

<svelte:head>
  <title>Tamu & RSVP - Personal Wedding Planner</title>
</svelte:head>

<div class="space-y-6">
  <!-- Header -->
  <div
    class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 rounded-xl border border-stone-200 shadow-2xs"
  >
    <div>
      <div
        class="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-700 text-[11px] font-medium mb-1.5"
      >
        <Users class="w-3.5 h-3.5 text-stone-600" />
        <span>Daftar Undangan & Konfirmasi Kehadiran</span>
      </div>
      <h1 class="text-xl sm:text-2xl font-bold tracking-tight text-stone-900">
        Tamu & RSVP Undangan
      </h1>
      <p class="text-xs text-stone-500 mt-1">
        Kelola kelompok keluarga/tamu, distribusi undangan WhatsApp terstruktur,
        dan pemantauan status RSVP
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

  <!-- Rekapitulasi Undangan Tersebar & Tamu -->
  <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
    <!-- Card 1: Undangan Digital -->
    <div class="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs space-y-2">
      <div class="flex items-center justify-between text-stone-500">
        <span class="text-[11px] font-semibold uppercase tracking-wider text-blue-700">Undangan Digital (WA)</span>
        <Smartphone class="w-4 h-4 text-blue-600" />
      </div>
      <div class="flex items-baseline justify-between">
        <span class="text-xl font-bold text-stone-900 tabular-nums">
          {invitationStats.digitalSent} <span class="text-xs font-normal text-stone-500">tersebar</span>
        </span>
        <span class="text-xs font-semibold text-stone-500 tabular-nums">
          Sisa: <strong class="text-amber-700">{invitationStats.digitalRemaining}</strong>
        </span>
      </div>
      <div class="space-y-1">
        <div class="w-full h-1.5 bg-stone-100 rounded-full overflow-hidden">
          <div
            class="h-full bg-blue-600 rounded-full transition-all duration-300"
            style="width: {invitationStats.digitalPercent}%"
          ></div>
        </div>
        <div class="flex justify-between text-[10px] text-stone-400">
          <span>{invitationStats.digitalPercent}% terkirim</span>
          <span>Target: {invitationStats.digitalTotal}</span>
        </div>
      </div>
    </div>

    <!-- Card 2: Undangan Fisik -->
    <div class="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs space-y-2">
      <div class="flex items-center justify-between text-stone-500">
        <span class="text-[11px] font-semibold uppercase tracking-wider text-amber-700">Undangan Fisik (Cetak)</span>
        <FileText class="w-4 h-4 text-amber-600" />
      </div>
      <div class="flex items-baseline justify-between">
        <span class="text-xl font-bold text-stone-900 tabular-nums">
          {invitationStats.physicalDelivered} <span class="text-xs font-normal text-stone-500">tersebar</span>
        </span>
        <span class="text-xs font-semibold text-stone-500 tabular-nums">
          Sisa: <strong class="text-amber-700">{invitationStats.physicalRemaining}</strong>
        </span>
      </div>
      <div class="space-y-1">
        <div class="w-full h-1.5 bg-stone-100 rounded-full overflow-hidden">
          <div
            class="h-full bg-amber-600 rounded-full transition-all duration-300"
            style="width: {invitationStats.physicalPercent}%"
          ></div>
        </div>
        <div class="flex justify-between text-[10px] text-stone-400">
          <span>{invitationStats.physicalPercent}% dibagikan</span>
          <span>Target: {invitationStats.physicalTotal}</span>
        </div>
      </div>
    </div>

    <!-- Card 3: Total Tersebar Keseluruhan -->
    <div class="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs space-y-2">
      <div class="flex items-center justify-between text-stone-500">
        <span class="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">Total Undangan Tersebar</span>
        <CheckCircle2 class="w-4 h-4 text-emerald-600" />
      </div>
      <div class="flex items-baseline justify-between">
        <span class="text-xl font-bold text-emerald-900 tabular-nums">
          {invitationStats.totalDelivered} <span class="text-xs font-normal text-stone-500">/ {invitationStats.totalTarget}</span>
        </span>
        <span class="text-xs font-bold text-emerald-700 tabular-nums">
          {invitationStats.overallPercent}%
        </span>
      </div>
      <div class="space-y-1">
        <div class="w-full h-1.5 bg-stone-100 rounded-full overflow-hidden">
          <div
            class="h-full bg-emerald-600 rounded-full transition-all duration-300"
            style="width: {invitationStats.overallPercent}%"
          ></div>
        </div>
        <div class="flex justify-between text-[10px] text-stone-400">
          <span>Kombinasi Fisik & Digital</span>
          <span>{invitationStats.bothCount} Keduanya</span>
        </div>
      </div>
    </div>

    <!-- Card 4: Total Tamu & Kelompok -->
    <div class="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs space-y-2">
      <div class="flex items-center justify-between text-stone-500">
        <span class="text-[11px] font-semibold uppercase tracking-wider text-stone-600">Total Tamu / Pax</span>
        <Users class="w-4 h-4 text-stone-600" />
      </div>
      <div class="flex items-baseline justify-between">
        <span class="text-xl font-bold text-stone-900 tabular-nums">
          {invitationStats.totalGuestsCount} <span class="text-xs font-normal text-stone-500">Orang</span>
        </span>
        <span class="text-xs font-semibold text-stone-600 tabular-nums">
          {invitationStats.totalGroups} Kelompok
        </span>
      </div>
      <p class="text-[10px] text-stone-400 pt-1">
        Berdasarkan total kontak utama & anggota keluarga terdata
      </p>
    </div>
  </div>

  <!-- Selection Action Banner (Checklist multi-select) -->
  {#if selectedCount > 0}
    <div class="bg-stone-900 text-white px-4 py-3 rounded-xl flex flex-wrap items-center justify-between gap-3 shadow-md">
      <div class="flex items-center gap-2.5">
        <div class="w-6 h-6 rounded-md bg-stone-800 text-amber-400 flex items-center justify-center text-xs font-bold">
          {selectedCount}
        </div>
        <div>
          <span class="text-xs font-bold text-white">
            {selectedCount} Kelompok Tamu Dipilih
          </span>
          <span class="text-[11px] text-stone-400 ml-1.5 hidden sm:inline">
            Siap untuk pengiriman WhatsApp massal terpilih
          </span>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <button
          onclick={sendSelectedWa}
          disabled={isSendingWa || isDeleting}
          class="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
        >
          <Send class="w-3.5 h-3.5" />
          <span>{isSendingWa ? "Mengirim..." : `Kirim WA ke Tamu Terpilih (${selectedCount})`}</span>
        </button>
        <button
          onclick={handleBulkDelete}
          disabled={isSendingWa || isDeleting}
          class="px-3.5 py-1.5 bg-rose-700 hover:bg-rose-600 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
        >
          <Trash2 class="w-3.5 h-3.5" />
          <span>{isDeleting ? "Menghapus..." : `Hapus Terpilih (${selectedCount})`}</span>
        </button>
        <button
          onclick={() => (selectedGroupIds = {})}
          class="px-3 py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-300 text-xs font-medium rounded-lg transition-colors cursor-pointer"
        >
          Batal Pilih
        </button>
      </div>
    </div>
  {/if}

  <!-- Guest List Table -->
  <div
    class="bg-white rounded-xl border border-stone-200 shadow-2xs overflow-hidden"
  >
    <!-- Header Title & Search Toolbar -->
    <div
      class="bg-stone-50 px-5 py-3.5 border-b border-stone-200 flex flex-col md:flex-row justify-between md:items-center gap-3"
    >
      <div>
        <h2 class="font-bold text-xs tracking-tight text-stone-900 uppercase">
          Daftar Undangan ({data.groups.length} Kelompok)
        </h2>
        <span class="text-xs text-stone-500">
          Menampilkan <strong class="text-stone-800">{filteredAndSortedGroups.length}</strong> dari {data.groups.length} kelompok ({invitationStats.totalGuestsCount} orang tamu)
        </span>
      </div>

      <!-- Search Input -->
      <div class="relative w-full sm:w-72">
        <Search class="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          bind:value={searchQuery}
          placeholder="Cari nama, anggota, telepon..."
          class="w-full pl-8 pr-7 py-1.5 text-xs bg-white border border-stone-300 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#8f7440] focus:border-[#8f7440] text-stone-800 placeholder-stone-400"
        />
        {#if searchQuery}
          <button
            type="button"
            onclick={() => (searchQuery = "")}
            class="absolute right-2 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 cursor-pointer"
            title="Hapus pencarian"
          >
            <X class="w-3.5 h-3.5" />
          </button>
        {/if}
      </div>
    </div>

    <!-- Filter Bar -->
    <div
      class="bg-stone-50/60 px-5 py-2.5 border-b border-stone-200 flex flex-wrap items-center gap-2 text-xs"
    >
      <div class="inline-flex items-center gap-1.5 text-stone-500 text-[11px] font-medium mr-1">
        <Filter class="w-3 h-3 text-stone-400" />
        <span>Filter:</span>
      </div>

      <!-- Filter Kategori -->
      <select
        bind:value={filterCategory}
        class="px-2.5 py-1 text-xs border border-stone-300 rounded-lg bg-white text-stone-700 cursor-pointer"
      >
        <option value="all">Semua Kategori</option>
        <option value="family_bride">Keluarga Wanita</option>
        <option value="family_groom">Keluarga Pria</option>
        <option value="friend_bride">Teman Wanita</option>
        <option value="friend_groom">Teman Pria</option>
        <option value="colleague">Rekan Kerja</option>
        <option value="other">Lainnya</option>
      </select>

      <!-- Filter Format Undangan -->
      <select
        bind:value={filterInvitationType}
        class="px-2.5 py-1 text-xs border border-stone-300 rounded-lg bg-white text-stone-700 cursor-pointer"
      >
        <option value="all">Semua Format Undangan</option>
        <option value="digital">Undangan Digital</option>
        <option value="physical">Undangan Fisik</option>
        <option value="both">Digital + Fisik</option>
      </select>

      <!-- Filter Status RSVP -->
      <select
        bind:value={filterRsvpStatus}
        class="px-2.5 py-1 text-xs border border-stone-300 rounded-lg bg-white text-stone-700 cursor-pointer"
      >
        <option value="all">Semua Status RSVP</option>
        <option value="attending">Hadir</option>
        <option value="not_attending">Tidak Hadir</option>
        <option value="pending">Belum Konfirmasi</option>
      </select>

      <!-- Filter Status Pengiriman WA -->
      <select
        bind:value={filterDeliveryStatus}
        class="px-2.5 py-1 text-xs border border-stone-300 rounded-lg bg-white text-stone-700 cursor-pointer"
      >
        <option value="all">Semua Status WA</option>
        <option value="sent">Terkirim</option>
        <option value="pending">Pending</option>
        <option value="failed">Gagal Kirim</option>
      </select>

      <!-- Reset Filter Button -->
      {#if searchQuery || filterCategory !== "all" || filterInvitationType !== "all" || filterRsvpStatus !== "all" || filterDeliveryStatus !== "all"}
        <button
          type="button"
          onclick={resetFilters}
          class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs text-stone-600 bg-stone-200/80 hover:bg-stone-300 hover:text-stone-900 transition-colors cursor-pointer ml-auto"
          title="Reset semua filter dan pencarian"
        >
          <RotateCcw class="w-3 h-3" />
          <span>Reset Filter</span>
        </button>
      {/if}
    </div>

    {#if data.groups.length === 0}
      <div class="p-10 text-center text-xs text-stone-400">
        Belum ada data tamu. Klik "Tambah Tamu" untuk mulai menyusun daftar
        undangan.
      </div>
    {:else if filteredAndSortedGroups.length === 0}
      <div class="p-10 text-center text-xs text-stone-500 space-y-2">
        <p class="font-medium text-stone-700">
          Tidak ada data tamu yang cocok dengan kriteria pencarian atau filter yang dipilih.
        </p>
        <button
          type="button"
          onclick={resetFilters}
          class="inline-flex items-center gap-1 px-3 py-1 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
        >
          <RotateCcw class="w-3.5 h-3.5" />
          <span>Reset Pencarian & Filter</span>
        </button>
      </div>
    {:else}
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead
            class="bg-stone-50/70 text-stone-500 border-b border-stone-100 uppercase text-[10px]"
          >
            <tr>
              <!-- Checkbox -->
              <th class="w-10 px-3 py-3 text-center">
                <input
                  type="checkbox"
                  checked={isAllSelected}
                  onchange={toggleSelectAll}
                  title={isAllSelected ? "Hapus semua centang" : "Centang semua tamu yang tampil"}
                  class="rounded border-stone-300 text-[#8f7440] focus:ring-[#8f7440] cursor-pointer"
                />
              </th>

              <!-- No -->
              <th
                onclick={() => toggleGuestSort("no")}
                class="w-12 px-3 py-3 text-center font-semibold cursor-pointer hover:bg-stone-100/80 transition-colors select-none"
                title="Urutkan berdasarkan Nomor"
              >
                <div class="inline-flex items-center justify-center gap-1 w-full">
                  <span>No</span>
                  {#if guestSortKey === "no"}
                    {#if guestSortDirection === "asc"}
                      <ArrowUp class="w-3 h-3 text-[#8f7440]" />
                    {:else}
                      <ArrowDown class="w-3 h-3 text-[#8f7440]" />
                    {/if}
                  {:else}
                    <ArrowUpDown class="w-2.5 h-2.5 text-stone-400 opacity-60" />
                  {/if}
                </div>
              </th>

              <!-- Nama Tamu / Kelompok -->
              <th
                onclick={() => toggleGuestSort("name")}
                class="px-4 py-3 font-semibold cursor-pointer hover:bg-stone-100/80 transition-colors select-none"
                title="Urutkan berdasarkan Nama Tamu"
              >
                <div class="inline-flex items-center gap-1.5">
                  <span>Nama Tamu / Kelompok</span>
                  {#if guestSortKey === "name"}
                    {#if guestSortDirection === "asc"}
                      <ArrowUp class="w-3 h-3 text-[#8f7440]" />
                    {:else}
                      <ArrowDown class="w-3 h-3 text-[#8f7440]" />
                    {/if}
                  {:else}
                    <ArrowUpDown class="w-2.5 h-2.5 text-stone-400 opacity-60" />
                  {/if}
                </div>
              </th>

              <!-- Anggota -->
              <th
                onclick={() => toggleGuestSort("guestsCount")}
                class="px-4 py-3 font-semibold cursor-pointer hover:bg-stone-100/80 transition-colors select-none"
                title="Urutkan berdasarkan Jumlah Anggota"
              >
                <div class="inline-flex items-center gap-1.5">
                  <span>Anggota</span>
                  {#if guestSortKey === "guestsCount"}
                    {#if guestSortDirection === "asc"}
                      <ArrowUp class="w-3 h-3 text-[#8f7440]" />
                    {:else}
                      <ArrowDown class="w-3 h-3 text-[#8f7440]" />
                    {/if}
                  {:else}
                    <ArrowUpDown class="w-2.5 h-2.5 text-stone-400 opacity-60" />
                  {/if}
                </div>
              </th>

              <!-- Kontak WhatsApp -->
              <th
                onclick={() => toggleGuestSort("phone")}
                class="px-4 py-3 font-semibold cursor-pointer hover:bg-stone-100/80 transition-colors select-none"
                title="Urutkan berdasarkan Kontak WhatsApp"
              >
                <div class="inline-flex items-center gap-1.5">
                  <span>Kontak WhatsApp</span>
                  {#if guestSortKey === "phone"}
                    {#if guestSortDirection === "asc"}
                      <ArrowUp class="w-3 h-3 text-[#8f7440]" />
                    {:else}
                      <ArrowDown class="w-3 h-3 text-[#8f7440]" />
                    {/if}
                  {:else}
                    <ArrowUpDown class="w-2.5 h-2.5 text-stone-400 opacity-60" />
                  {/if}
                </div>
              </th>

              <!-- Format Undangan -->
              <th
                onclick={() => toggleGuestSort("invitationType")}
                class="px-4 py-3 font-semibold cursor-pointer hover:bg-stone-100/80 transition-colors select-none"
                title="Urutkan berdasarkan Format Undangan"
              >
                <div class="inline-flex items-center gap-1.5">
                  <span>Format Undangan</span>
                  {#if guestSortKey === "invitationType"}
                    {#if guestSortDirection === "asc"}
                      <ArrowUp class="w-3 h-3 text-[#8f7440]" />
                    {:else}
                      <ArrowDown class="w-3 h-3 text-[#8f7440]" />
                    {/if}
                  {:else}
                    <ArrowUpDown class="w-2.5 h-2.5 text-stone-400 opacity-60" />
                  {/if}
                </div>
              </th>

              <!-- Status Pengiriman WA -->
              <th
                onclick={() => toggleGuestSort("deliveryStatus")}
                class="px-4 py-3 font-semibold cursor-pointer hover:bg-stone-100/80 transition-colors select-none"
                title="Urutkan berdasarkan Status Pengiriman WA"
              >
                <div class="inline-flex items-center gap-1.5">
                  <span>Status WA</span>
                  {#if guestSortKey === "deliveryStatus"}
                    {#if guestSortDirection === "asc"}
                      <ArrowUp class="w-3 h-3 text-[#8f7440]" />
                    {:else}
                      <ArrowDown class="w-3 h-3 text-[#8f7440]" />
                    {/if}
                  {:else}
                    <ArrowUpDown class="w-2.5 h-2.5 text-stone-400 opacity-60" />
                  {/if}
                </div>
              </th>

              <!-- Status RSVP -->
              <th
                onclick={() => toggleGuestSort("rsvpStatus")}
                class="px-4 py-3 font-semibold cursor-pointer hover:bg-stone-100/80 transition-colors select-none"
                title="Urutkan berdasarkan Status RSVP"
              >
                <div class="inline-flex items-center gap-1.5">
                  <span>Status RSVP</span>
                  {#if guestSortKey === "rsvpStatus"}
                    {#if guestSortDirection === "asc"}
                      <ArrowUp class="w-3 h-3 text-[#8f7440]" />
                    {:else}
                      <ArrowDown class="w-3 h-3 text-[#8f7440]" />
                    {/if}
                  {:else}
                    <ArrowUpDown class="w-2.5 h-2.5 text-stone-400 opacity-60" />
                  {/if}
                </div>
              </th>

              <!-- Aksi -->
              <th class="px-4 py-3 text-center font-semibold">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-stone-100">
            {#each filteredAndSortedGroups as group, idx}
              {@const isChecked = Boolean(selectedGroupIds[group.id])}
              {@const invType = group.invitation?.invitationType || "digital"}
              {@const isPhysicalDeliv = Boolean(group.invitation?.isPhysicalDelivered)}
              <tr class="hover:bg-stone-50/60 transition-colors {isChecked ? 'bg-amber-50/30' : ''}">
                <!-- Checkbox -->
                <td class="w-10 px-3 py-3.5 text-center">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onchange={() => toggleSelectGroup(group.id)}
                    class="rounded border-stone-300 text-[#8f7440] focus:ring-[#8f7440] cursor-pointer"
                  />
                </td>

                <!-- No -->
                <td class="w-12 px-3 py-3.5 text-center text-stone-500 font-mono text-[11px]">
                  {idx + 1}
                </td>

                <!-- Nama Tamu / Kelompok -->
                <td class="px-4 py-3.5">
                  <span class="font-semibold text-stone-900 block">{group.groupName}</span>
                  <span class="text-[10px] text-stone-400 capitalize inline-block">
                    {categoryLabels[group.relationshipCategory] || group.relationshipCategory.replace("_", " ")}
                  </span>
                </td>

                <!-- Anggota -->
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

                <!-- Kontak WhatsApp -->
                <td class="px-4 py-3.5 text-stone-600 font-mono">
                  {group.contactPhone || "-"}
                </td>

                <!-- Format Undangan -->
                <td class="px-4 py-3.5">
                  <div class="space-y-1">
                    {#if invType === "digital"}
                      <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                        <Smartphone class="w-3 h-3 text-blue-600" />
                        Digital
                      </span>
                    {:else if invType === "physical"}
                      <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                        <FileText class="w-3 h-3 text-amber-700" />
                        Fisik
                      </span>
                    {:else}
                      <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                        <CheckSquare class="w-3 h-3 text-purple-600" />
                        Digital + Fisik
                      </span>
                    {/if}

                    {#if invType === "physical" || invType === "both"}
                      <div>
                        <button
                          type="button"
                          onclick={() => togglePhysicalDelivered(group)}
                          title="Klik untuk mengubah status distribusi kartu fisik"
                          class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-medium border transition-colors cursor-pointer {isPhysicalDeliv
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                            : 'bg-stone-100 text-stone-600 border-stone-200 hover:bg-stone-200'}"
                        >
                          <Check class="w-2.5 h-2.5 {isPhysicalDeliv ? 'text-emerald-600' : 'text-stone-400'}" />
                          <span>{isPhysicalDeliv ? "Fisik Tersebar" : "Fisik Belum Tersebar"}</span>
                        </button>
                      </div>
                    {/if}
                  </div>
                </td>

                <!-- Status Pengiriman WA -->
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

                <!-- Status RSVP & Quick Override -->
                <td class="px-4 py-3.5">
                  <div class="space-y-1.5">
                    <div>
                      {#if group.invitation?.rsvp?.status === "attending"}
                        <span
                          class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200"
                        >
                          <CheckCircle2 class="w-3 h-3 text-emerald-600" />
                          Hadir ({group.invitation.rsvp.attendeesCount} org)
                        </span>
                      {:else if group.invitation?.rsvp?.status === "not_attending"}
                        <span
                          class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-50 text-rose-800 border border-rose-200"
                        >
                          <X class="w-3 h-3 text-rose-600" />
                          Tidak Hadir
                        </span>
                      {:else}
                        <span
                          class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200"
                        >
                          <Clock class="w-3 h-3 text-amber-600" />
                          Belum Konfirmasi
                        </span>
                      {/if}
                    </div>

                    <!-- Quick Override RSVP Buttons -->
                    {#if group.invitation}
                      <div class="inline-flex items-center bg-stone-100 rounded-md p-0.5 border border-stone-200 gap-0.5">
                        <button
                          type="button"
                          onclick={() => quickOverrideRsvp(group.invitation.id, "attending")}
                          title="Tandai Hadir"
                          class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-medium transition-colors cursor-pointer {group.invitation?.rsvp?.status === 'attending'
                            ? 'bg-emerald-600 text-white shadow-2xs font-bold'
                            : 'text-stone-600 hover:bg-emerald-50 hover:text-emerald-700'}"
                        >
                          <Check class="w-2.5 h-2.5" />
                          <span>Hadir</span>
                        </button>
                        <button
                          type="button"
                          onclick={() => quickOverrideRsvp(group.invitation.id, "not_attending")}
                          title="Tandai Tidak Hadir"
                          class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-medium transition-colors cursor-pointer {group.invitation?.rsvp?.status === 'not_attending'
                            ? 'bg-rose-600 text-white shadow-2xs font-bold'
                            : 'text-stone-600 hover:bg-rose-50 hover:text-rose-700'}"
                        >
                          <X class="w-2.5 h-2.5" />
                          <span>Batal</span>
                        </button>
                      </div>
                    {/if}
                  </div>
                </td>

                <!-- Aksi: Kolom Bersih, Tertata Rapi dengan Tooltips -->
                <td class="px-4 py-3.5 text-center whitespace-nowrap">
                  <div class="inline-flex items-center gap-1 bg-stone-50/90 p-1 rounded-lg border border-stone-200 shadow-2xs">
                    <!-- Kirim WA Individual -->
                    <button
                      onclick={() => sendSingleWa(group)}
                      disabled={isSendingWa}
                      title="Kirim Undangan WhatsApp ke Tamu Ini"
                      class="p-1.5 bg-white hover:bg-emerald-50 text-emerald-700 hover:text-emerald-800 rounded-md border border-stone-200 hover:border-emerald-200 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Send class="w-3.5 h-3.5" />
                    </button>

                    <!-- QR Code Tamu -->
                    <button
                      onclick={() => openQrModal(group)}
                      title="Lihat QR Code Tamu"
                      class="p-1.5 bg-white hover:bg-stone-100 text-stone-700 rounded-md border border-stone-200 hover:border-stone-300 transition-colors cursor-pointer"
                    >
                      <QrCode class="w-3.5 h-3.5" />
                    </button>

                    <!-- Catat Tanda Kasih / Amplop -->
                    <a
                      href={`/gifts?groupId=${group.id}&name=${encodeURIComponent(group.groupName)}`}
                      title="Catat Tanda Kasih / Amplop Tamu"
                      class="p-1.5 bg-white hover:bg-amber-50 text-amber-700 hover:text-amber-800 rounded-md border border-stone-200 hover:border-amber-200 transition-colors inline-block"
                    >
                      <Gift class="w-3.5 h-3.5" />
                    </a>

                    <!-- Edit Tamu -->
                    <button
                      onclick={() => openEditModal(group)}
                      title="Ubah / Edit Data Tamu"
                      class="p-1.5 bg-white hover:bg-stone-100 text-stone-700 hover:text-stone-900 rounded-md border border-stone-200 hover:border-stone-300 transition-colors cursor-pointer"
                    >
                      <Pencil class="w-3.5 h-3.5" />
                    </button>

                    <!-- Hapus Tamu -->
                    <button
                      onclick={() => handleDeleteGroup(group)}
                      disabled={isDeleting}
                      title="Hapus Data Tamu"
                      class="p-1.5 bg-white hover:bg-rose-50 text-rose-600 hover:text-rose-700 rounded-md border border-stone-200 hover:border-rose-200 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 class="w-3.5 h-3.5" />
                    </button>
                  </div>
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
            for="invitationType"
            class="block font-medium text-stone-700 mb-1"
          >
            Pilihan Format Undangan
          </label>
          <select
            id="invitationType"
            bind:value={invitationType}
            class="w-full px-3 py-2 border border-stone-300 rounded-lg bg-stone-50/50"
          >
            <option value="digital">Undangan Digital (WhatsApp)</option>
            <option value="physical">Undangan Fisik (Cetak)</option>
            <option value="both">Keduanya (Digital & Fisik)</option>
          </select>
          <p class="text-[10px] text-stone-400 mt-1">
            Menentukan apakah tamu menerima blast tautan undangan digital, kartu fisik, atau keduanya.
          </p>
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

<!-- Modal Edit Kelompok Tamu -->
{#if showEditModal && editingGroup}
  <div
    class="fixed inset-0 bg-stone-900/50 flex items-center justify-center p-4 z-50 overflow-y-auto"
  >
    <div
      class="bg-[#fefefe] rounded-xl max-w-lg w-full p-6 space-y-4 shadow-xl border border-stone-200 my-8"
    >
      <div
        class="flex justify-between items-center pb-3 border-b border-stone-100"
      >
        <div class="flex items-center gap-2">
          <div
            class="w-7 h-7 rounded-lg bg-stone-100 flex items-center justify-center text-stone-700"
          >
            <Pencil class="w-3.5 h-3.5 text-[#8f7440]" />
          </div>
          <div>
            <h3 class="font-bold text-sm text-stone-900">
              Edit Data Tamu / Undangan
            </h3>
            <p class="text-[11px] text-stone-500">
              ID Kelompok: <span class="font-mono">{editingGroup.id}</span>
            </p>
          </div>
        </div>
        <button
          onclick={() => (showEditModal = false)}
          class="text-stone-400 hover:text-stone-600 cursor-pointer p-1"
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      <form onsubmit={handleSaveEdit} class="space-y-3.5 text-xs">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              for="editGroupName"
              class="block font-medium text-stone-700 mb-1"
            >
              Nama Tamu / Keluarga Utama <span class="text-rose-500">*</span>
            </label>
            <input
              id="editGroupName"
              type="text"
              bind:value={editGroupName}
              required
              placeholder="Contoh: Keluarga Bpk. Bambang"
              class="w-full px-3 py-2 border border-stone-300 rounded-lg bg-stone-50/50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-stone-900"
            />
          </div>

          <div>
            <label
              for="editContactPhone"
              class="block font-medium text-stone-700 mb-1"
            >
              Nomor WhatsApp
            </label>
            <input
              id="editContactPhone"
              type="tel"
              bind:value={editContactPhone}
              placeholder="081234567890"
              class="w-full px-3 py-2 border border-stone-300 rounded-lg bg-stone-50/50 font-mono focus:bg-white focus:outline-none focus:ring-1 focus:ring-stone-900"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              for="editRelationshipCategory"
              class="block font-medium text-stone-700 mb-1"
            >
              Kategori Relasi
            </label>
            <select
              id="editRelationshipCategory"
              bind:value={editRelationshipCategory}
              class="w-full px-3 py-2 border border-stone-300 rounded-lg bg-stone-50/50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-stone-900"
            >
              <option value="family_bride">Keluarga Mempelai Wanita</option>
              <option value="family_groom">Keluarga Mempelai Pria</option>
              <option value="friend_bride">Teman Mempelai Wanita</option>
              <option value="friend_groom">Teman Mempelai Pria</option>
              <option value="colleague">Rekan Kerja</option>
              <option value="other">Lainnya</option>
            </select>
          </div>

          <div>
            <label
              for="editInvitationType"
              class="block font-medium text-stone-700 mb-1"
            >
              Pilihan Format Undangan
            </label>
            <select
              id="editInvitationType"
              bind:value={editInvitationType}
              class="w-full px-3 py-2 border border-stone-300 rounded-lg bg-stone-50/50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-stone-900"
            >
              <option value="digital">Undangan Digital (WhatsApp)</option>
              <option value="physical">Undangan Fisik (Cetak)</option>
              <option value="both">Keduanya (Digital & Fisik)</option>
            </select>
          </div>
        </div>

        {#if editInvitationType === "physical" || editInvitationType === "both"}
          <div class="p-3 bg-stone-50 rounded-lg border border-stone-200">
            <label class="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                bind:checked={editIsPhysicalDelivered}
                class="rounded border-stone-300 text-stone-900 focus:ring-stone-900 cursor-pointer"
              />
              <span class="text-stone-800 font-medium">
                Undangan fisik sudah diserahkan / terdistribusi
              </span>
            </label>
          </div>
        {/if}

        <!-- Status RSVP & Pax -->
        <div
          class="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-stone-50/80 rounded-xl border border-stone-200/80"
        >
          <div>
            <label
              for="editRsvpStatus"
              class="block font-medium text-stone-700 mb-1"
            >
              Status Konfirmasi RSVP
            </label>
            <select
              id="editRsvpStatus"
              bind:value={editRsvpStatus}
              class="w-full px-3 py-2 border border-stone-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-stone-900"
            >
              <option value="pending">Belum Konfirmasi (Pending)</option>
              <option value="attending">Hadir (Attending)</option>
              <option value="not_attending">Tidak Hadir (Declined)</option>
              <option value="maybe">Mungkin Hadir (Maybe)</option>
              <option value="checked_in">Sudah Check-In di Lokasi</option>
            </select>
          </div>

          <div>
            <label
              for="editAttendeesCount"
              class="block font-medium text-stone-700 mb-1"
            >
              Jumlah Pax Tamu Hadir
            </label>
            <input
              id="editAttendeesCount"
              type="number"
              min="0"
              max="50"
              bind:value={editAttendeesCount}
              disabled={editRsvpStatus !== "attending" &&
                editRsvpStatus !== "checked_in"}
              class="w-full px-3 py-2 border border-stone-300 rounded-lg bg-white disabled:bg-stone-100 disabled:text-stone-400 focus:outline-none focus:ring-1 focus:ring-stone-900 font-mono"
            />
          </div>
        </div>

        <!-- Anggota Tambahan -->
        <div>
          <label
            for="editTempGuestName"
            class="block font-medium text-stone-700 mb-1"
          >
            Anggota Keluarga Tambahan
          </label>
          <div class="flex gap-2">
            <input
              id="editTempGuestName"
              type="text"
              bind:value={editTempGuestName}
              placeholder="Nama anggota lain..."
              onkeydown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addEditGuestToList();
                }
              }}
              class="flex-1 px-3 py-2 border border-stone-300 rounded-lg bg-stone-50/50 focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              onclick={addEditGuestToList}
              class="px-3.5 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-lg font-medium cursor-pointer transition-colors"
            >
              Tambah
            </button>
          </div>

          {#if editAdditionalGuests.length > 0}
            <div class="flex flex-wrap gap-1.5 mt-2">
              {#each editAdditionalGuests as ag, idx}
                <span
                  class="px-2.5 py-1 bg-stone-100 border border-stone-200 text-stone-800 rounded-md text-[11px] flex items-center gap-1.5"
                >
                  <span>{ag}</span>
                  <button
                    type="button"
                    onclick={() =>
                      (editAdditionalGuests = editAdditionalGuests.filter(
                        (_, i) => i !== idx,
                      ))}
                    class="text-stone-400 hover:text-rose-600 font-bold ml-0.5 cursor-pointer"
                    title="Hapus anggota"
                  >
                    &times;
                  </button>
                </span>
              {/each}
            </div>
          {/if}
        </div>

        <div>
          <label for="editNotes" class="block font-medium text-stone-700 mb-1">
            Catatan Tambahan
          </label>
          <textarea
            id="editNotes"
            bind:value={editNotes}
            rows="2"
            placeholder="Catatan meja, nomor tempat duduk, plus-one, dll..."
            class="w-full px-3 py-2 border border-stone-300 rounded-lg bg-stone-50/50 focus:bg-white focus:outline-none"
          ></textarea>
        </div>

        <div
          class="flex items-center justify-between pt-3 border-t border-stone-100"
        >
          <button
            type="button"
            onclick={() => handleDeleteGroup(editingGroup)}
            class="px-3 py-2 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1.5"
          >
            <Trash2 class="w-3.5 h-3.5" />
            <span>Hapus Tamu</span>
          </button>

          <div class="flex items-center gap-2">
            <button
              type="button"
              onclick={() => (showEditModal = false)}
              class="px-3 py-2 border border-stone-300 text-stone-600 rounded-lg hover:bg-stone-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSavingEdit}
              class="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white font-semibold rounded-lg shadow-2xs cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              {#if isSavingEdit}
                <Loader2 class="w-3.5 h-3.5 animate-spin" />
                <span>Menyimpan...</span>
              {:else}
                <span>Simpan Perubahan</span>
              {/if}
            </button>
          </div>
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
