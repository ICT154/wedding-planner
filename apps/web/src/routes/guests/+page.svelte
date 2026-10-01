<script lang="ts">
  import { invalidateAll } from "$app/navigation";
  import QRCode from "qrcode";
  	import MessageSquare from 'lucide-svelte/icons/message-square';
	import Clock from 'lucide-svelte/icons/clock';
	import Plus from 'lucide-svelte/icons/plus';
	import QrCode from 'lucide-svelte/icons/qr-code';
	import CheckCircle2 from 'lucide-svelte/icons/check-circle-2';
	import X from 'lucide-svelte/icons/x';
	import Send from 'lucide-svelte/icons/send';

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
              {@const inv = group.invitation}
              {@const rsvp = inv?.rsvp}
              <tr class="hover:bg-stone-50/70 transition-colors">
                <td class="px-5 py-3.5">
                  <div class="font-semibold text-stone-900 text-xs">
                    {group.groupName}
                  </div>
                  <div class="text-[10px] text-stone-400 capitalize mt-0.5">
                    {group.relationshipCategory.replace("_", " ")}
                  </div>
                </td>

                <td class="px-4 py-3.5 text-stone-600">
                  <div class="font-medium text-xs tabular-nums">
                    {group.guests.length} Tamu
                  </div>
                  <div class="text-[10px] text-stone-400 truncate max-w-xs">
                    {group.guests.map((g: any) => g.name).join(", ")}
                  </div>
                </td>

                <td class="px-4 py-3.5">
                  {#if group.contactPhone}
                    <span class="text-stone-800 font-mono text-[11px]"
                      >{group.contactPhone}</span
                    >
                  {:else}
                    <span class="text-stone-400">-</span>
                  {/if}
                </td>

                <td class="px-4 py-3.5">
                  <span
                    class="px-2 py-0.5 rounded text-[10px] font-medium uppercase tracking-wider {inv?.deliveryStatus ===
                    'sent'
                      ? 'bg-blue-50 text-blue-700 border border-blue-200'
                      : inv?.deliveryStatus === 'delivered'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-stone-100 text-stone-600 border border-stone-200'}"
                  >
                    {inv?.deliveryStatus || "pending"}
                  </span>
                </td>

                <td class="px-4 py-3.5">
                  <span
                    class="px-2.5 py-0.5 rounded text-[11px] font-medium uppercase tracking-wider {rsvp?.status ===
                    'attending'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold'
                      : rsvp?.status === 'not_attending'
                        ? 'bg-rose-50 text-rose-700 border border-rose-200'
                        : rsvp?.status === 'checked_in'
                          ? 'bg-teal-50 text-teal-800 border border-teal-200 font-semibold'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'}"
                  >
                    {rsvp?.status === "attending"
                      ? `Hadir (${rsvp.attendeesCount})`
                      : rsvp?.status || "Pending"}
                  </span>
                </td>

                <td class="px-4 py-3.5 text-right space-x-1.5">
                  <button
                    onclick={() => openQrModal(group)}
                    class="inline-flex items-center gap-1 px-2.5 py-1 bg-stone-100 text-stone-800 hover:bg-stone-200 font-medium rounded text-[11px] cursor-pointer transition-colors"
                    title="Lihat QR Code Tiket Masuk"
                  >
                    <QrCode class="w-3 h-3 text-stone-500" />
                    <span>QR Pass</span>
                  </button>

                  <!-- Quick manual override button -->
                  {#if inv?.id}
                    <button
                      onclick={() =>
                        quickOverrideRsvp(
                          inv.id,
                          rsvp?.status === "attending"
                            ? "not_attending"
                            : "attending",
                        )}
                      class="px-2 py-1 bg-white border border-stone-200 text-stone-600 hover:text-stone-900 font-medium rounded text-[11px] cursor-pointer transition-colors"
                    >
                      {rsvp?.status === "attending" ? "Set Batal" : "Set Hadir"}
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
  <div
    class="fixed inset-0 bg-stone-900/40 flex items-center justify-center p-4 z-50"
  >
    <div
      class="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl border border-stone-200"
    >
      <h3 class="font-bold text-sm text-stone-900">Tambah Tamu / Rombongan</h3>
      <form onsubmit={handleAddGroup} class="space-y-3">
        <div>
          <label
            for="gName"
            class="block text-xs font-medium text-stone-700 mb-1"
            >Nama Utama / Rombongan</label
          >
          <input
            id="gName"
            type="text"
            bind:value={groupName}
            required
            placeholder="cth. Bpk. Hendra & Keluarga"
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          />
        </div>
        <div>
          <label
            for="gPhone"
            class="block text-xs font-medium text-stone-700 mb-1"
            >Nomor WhatsApp</label
          >
          <input
            id="gPhone"
            type="text"
            bind:value={contactPhone}
            placeholder="0812xxxx"
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          />
        </div>
        <div>
          <label
            for="gRel"
            class="block text-xs font-medium text-stone-700 mb-1"
            >Kategori Hubungan</label
          >
          <select
            id="gRel"
            bind:value={relationshipCategory}
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          >
            <option value="family_bride">Keluarga Mempelai Wanita</option>
            <option value="family_groom">Keluarga Mempelai Pria</option>
            <option value="friend_bride">Teman Mempelai Wanita</option>
            <option value="friend_groom">Teman Mempelai Pria</option>
            <option value="colleague">Rekan Kerja / Relasi Kantor</option>
            <option value="other">Lainnya</option>
          </select>
        </div>

        <div>
          <label
            for="addG"
            class="block text-xs font-medium text-stone-700 mb-1"
            >Anggota Keluarga / Plus-one</label
          >
          <div class="flex gap-2">
            <input
              id="addG"
              type="text"
              bind:value={tempGuestName}
              placeholder="Nama anggota tambahan"
              class="flex-1 px-3 py-1.5 text-xs rounded-lg border border-stone-300"
            />
            <button
              type="button"
              onclick={addGuestToList}
              class="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold rounded-lg"
              >+ Tambah</button
            >
          </div>
          {#if additionalGuests.length > 0}
            <div class="flex flex-wrap gap-1 mt-2">
              {#each additionalGuests as gName, idx}
                <span
                  class="px-2 py-0.5 bg-stone-50 text-xs rounded border border-stone-200 text-stone-700 flex items-center gap-1.5"
                >
                  <span>{gName}</span>
                  <button
                    type="button"
                    onclick={() =>
                      (additionalGuests = additionalGuests.filter(
                        (_, i) => i !== idx,
                      ))}
                    class="text-stone-400 hover:text-rose-600 font-bold"
                    >&times;</button
                  >
                </span>
              {/each}
            </div>
          {/if}
        </div>

        <div class="flex justify-end space-x-2 pt-2">
          <button
            type="button"
            onclick={() => (showAddModal = false)}
            class="px-3 py-1.5 text-xs text-stone-600 rounded-lg border border-stone-200"
            >Batal</button
          >
          <button
            type="submit"
            class="px-4 py-1.5 text-xs font-semibold text-white bg-stone-900 hover:bg-stone-800 rounded-lg"
            >Simpan Tamu</button
          >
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
