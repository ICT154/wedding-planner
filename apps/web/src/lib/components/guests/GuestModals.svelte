<script lang="ts">
  import ModalSheet from "$lib/components/ui/ModalSheet.svelte";
  import ToastBanner from "$lib/components/ui/ToastBanner.svelte";
  import Loader2 from "lucide-svelte/icons/loader-2";
  import CheckCircle2 from "lucide-svelte/icons/check-circle-2";
  import AlertCircle from "lucide-svelte/icons/alert-circle";

  interface Props {
    // Add modal
    showAddModal: boolean;
    groupName: string;
    contactPhone: string;
    relationshipCategory: string;
    invitationType: "digital" | "physical" | "both";
    additionalGuests: string[];
    tempGuestName: string;
    notes: string;
    onCloseAdd: () => void;
    onAddGroup: (e: SubmitEvent) => void;
    onAddGuestMember: () => void;
    // Edit modal
    showEditModal: boolean;
    editingGroup: any;
    editGroupName: string;
    editContactPhone: string;
    editRelationshipCategory: string;
    editInvitationType: "digital" | "physical" | "both";
    editIsPhysicalDelivered: boolean;
    editRsvpStatus: "pending" | "attending" | "not_attending" | "maybe" | "checked_in";
    editAttendeesCount: number;
    editAdditionalGuests: string[];
    editTempGuestName: string;
    editNotes: string;
    isSavingEdit: boolean;
    onCloseEdit: () => void;
    onSaveEdit: (e: SubmitEvent) => void;
    onAddEditGuestMember: () => void;
    // QR modal
    showQrModal: boolean;
    selectedQrGroup: any;
    qrDataUrl: string;
    onCloseQr: () => void;
    // WhatsApp modal
    showWaModal: boolean;
    waStatus: string;
    waSessionName: string;
    waQrCodeDataUrl: string;
    isFetchingWaQr: boolean;
    waFeedback: string;
    onCloseWa: () => void;
    onRefreshWaQr: () => void;
  }

  let {
    showAddModal,
    groupName = $bindable(),
    contactPhone = $bindable(),
    relationshipCategory = $bindable(),
    invitationType = $bindable(),
    additionalGuests = $bindable(),
    tempGuestName = $bindable(),
    notes = $bindable(),
    onCloseAdd,
    onAddGroup,
    onAddGuestMember,
    showEditModal,
    editingGroup,
    editGroupName = $bindable(),
    editContactPhone = $bindable(),
    editRelationshipCategory = $bindable(),
    editInvitationType = $bindable(),
    editIsPhysicalDelivered = $bindable(),
    editRsvpStatus = $bindable(),
    editAttendeesCount = $bindable(),
    editAdditionalGuests = $bindable(),
    editTempGuestName = $bindable(),
    editNotes = $bindable(),
    isSavingEdit,
    onCloseEdit,
    onSaveEdit,
    onAddEditGuestMember,
    showQrModal,
    selectedQrGroup,
    qrDataUrl,
    onCloseQr,
    showWaModal,
    waStatus,
    waSessionName,
    waQrCodeDataUrl,
    isFetchingWaQr,
    waFeedback,
    onCloseWa,
    onRefreshWaQr,
  }: Props = $props();
</script>

<!-- Modal Tambah Tamu -->
<ModalSheet
  open={showAddModal}
  title="Tambah Tamu / Keluarga"
  subtitle="Masukkan nama tamu utama, nomor WhatsApp, dan anggota yang ikut."
  maxWidth="max-w-md"
  onclose={onCloseAdd}
>
  <form onsubmit={onAddGroup} class="space-y-4">
    <div>
      <label for="groupName" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Nama Tamu / Keluarga <span class="text-rose-700">*</span>
      </label>
      <input
        id="groupName"
        type="text"
        bind:value={groupName}
        required
        placeholder="Contoh: Keluarga Bpk. Bambang"
        class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm border border-stone-300 rounded-xl bg-white text-stone-900"
      />
    </div>

    <div>
      <label for="contactPhone" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Nomor WhatsApp
      </label>
      <input
        id="contactPhone"
        type="tel"
        bind:value={contactPhone}
        placeholder="081234567890"
        class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm border border-stone-300 rounded-xl bg-white text-stone-900"
      />
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label for="relationshipCategory" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Hubungan
        </label>
        <select
          id="relationshipCategory"
          bind:value={relationshipCategory}
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm border border-stone-300 rounded-xl bg-white text-stone-900"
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
        <label for="invitationType" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Bentuk Undangan
        </label>
        <select
          id="invitationType"
          bind:value={invitationType}
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm border border-stone-300 rounded-xl bg-white text-stone-900"
        >
          <option value="digital">Undangan Digital (WA)</option>
          <option value="physical">Kartu Cetak (Fisik)</option>
          <option value="both">Keduanya (Digital & Fisik)</option>
        </select>
      </div>
    </div>

    <div>
      <label for="tempGuestName" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Anggota Keluarga / Pendamping (Opsional)
      </label>
      <div class="flex gap-2">
        <input
          id="tempGuestName"
          type="text"
          bind:value={tempGuestName}
          placeholder="Ketik nama anggota..."
          class="flex-1 min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm border border-stone-300 rounded-xl bg-white text-stone-900"
        />
        <button
          type="button"
          onclick={onAddGuestMember}
          class="min-h-[44px] px-4 py-2 bg-stone-100 hover:bg-stone-200 border border-stone-300 text-stone-900 rounded-xl text-sm font-semibold"
        >
          Tambah
        </button>
      </div>

      {#if additionalGuests.length > 0}
        <div class="flex flex-wrap gap-2 mt-2.5">
          {#each additionalGuests as ag, idx}
            <span class="px-3 py-1 bg-stone-100 border border-stone-200 text-stone-900 rounded-lg text-xs font-medium inline-flex items-center gap-1.5">
              {ag}
              <button
                type="button"
                aria-label="Hapus {ag}"
                onclick={() => (additionalGuests = additionalGuests.filter((_, i) => i !== idx))}
                class="text-stone-600 hover:text-rose-700 font-bold"
              >
                &times;
              </button>
            </span>
          {/each}
        </div>
      {/if}
    </div>

    <div>
      <label for="notes" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Catatan (Opsional)
      </label>
      <textarea
        id="notes"
        bind:value={notes}
        rows="2"
        placeholder="Misal: Meja VIP 1 atau bawa pasangan..."
        class="w-full px-3.5 py-2.5 text-base sm:text-sm border border-stone-300 rounded-xl bg-white text-stone-900"
      ></textarea>
    </div>

    <div class="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
      <button
        type="button"
        onclick={onCloseAdd}
        class="min-h-[44px] px-4 py-2 border border-stone-300 text-stone-700 text-sm font-semibold rounded-xl hover:bg-stone-50"
      >
        Batal
      </button>
      <button
        type="submit"
        class="min-h-[44px] px-5 py-2 bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold rounded-xl"
      >
        Simpan Tamu
      </button>
    </div>
  </form>
</ModalSheet>

<!-- Modal Edit Tamu -->
<ModalSheet
  open={showEditModal && Boolean(editingGroup)}
  title="Ubah Data Tamu"
  maxWidth="max-w-lg"
  onclose={onCloseEdit}
>
  <form onsubmit={onSaveEdit} class="space-y-4">
    <div>
      <label for="editGroupName" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Nama Tamu / Keluarga <span class="text-rose-700">*</span>
      </label>
      <input
        id="editGroupName"
        type="text"
        bind:value={editGroupName}
        required
        class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm border border-stone-300 rounded-xl bg-white text-stone-900"
      />
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label for="editContactPhone" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Nomor WhatsApp
        </label>
        <input
          id="editContactPhone"
          type="tel"
          bind:value={editContactPhone}
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm border border-stone-300 rounded-xl bg-white text-stone-900"
        />
      </div>

      <div>
        <label for="editRelCat" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Hubungan
        </label>
        <select
          id="editRelCat"
          bind:value={editRelationshipCategory}
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm border border-stone-300 rounded-xl bg-white text-stone-900"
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
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label for="editInvType" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Bentuk Undangan
        </label>
        <select
          id="editInvType"
          bind:value={editInvitationType}
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm border border-stone-300 rounded-xl bg-white text-stone-900"
        >
          <option value="digital">Undangan Digital (WA)</option>
          <option value="physical">Kartu Cetak (Fisik)</option>
          <option value="both">Keduanya (Digital & Fisik)</option>
        </select>
      </div>

      <div>
        <label for="editRsvpStat" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Konfirmasi Kehadiran
        </label>
        <select
          id="editRsvpStat"
          bind:value={editRsvpStatus}
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm border border-stone-300 rounded-xl bg-white text-stone-900"
        >
          <option value="pending">Belum Menjawab</option>
          <option value="attending">Hadir</option>
          <option value="not_attending">Tidak Hadir</option>
          <option value="maybe">Ragu-ragu</option>
          <option value="checked_in">Sudah Check-in Hari H</option>
        </select>
      </div>
    </div>

    {#if editRsvpStatus === "attending"}
      <div>
        <label for="editAttCount" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Jumlah Orang yang Hadir
        </label>
        <input
          id="editAttCount"
          type="number"
          min="1"
          max="20"
          bind:value={editAttendeesCount}
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm border border-stone-300 rounded-xl bg-white text-stone-900"
        />
      </div>
    {/if}

    {#if editInvitationType === "physical" || editInvitationType === "both"}
      <label class="flex items-center gap-2.5 p-3 rounded-xl bg-stone-50 border border-stone-200 text-sm text-stone-800 cursor-pointer">
        <input type="checkbox" bind:checked={editIsPhysicalDelivered} class="w-4 h-4" />
        <span>Kartu undangan cetak sudah diantarkan</span>
      </label>
    {/if}

    <div>
      <label for="editTempGuest" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Anggota Tambahan
      </label>
      <div class="flex gap-2">
        <input
          id="editTempGuest"
          type="text"
          bind:value={editTempGuestName}
          placeholder="Nama anggota lain..."
          class="flex-1 min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm border border-stone-300 rounded-xl bg-white text-stone-900"
        />
        <button
          type="button"
          onclick={onAddEditGuestMember}
          class="min-h-[44px] px-4 py-2 bg-stone-100 hover:bg-stone-200 border border-stone-300 text-stone-900 rounded-xl text-sm font-semibold"
        >
          Tambah
        </button>
      </div>

      {#if editAdditionalGuests.length > 0}
        <div class="flex flex-wrap gap-2 mt-2.5">
          {#each editAdditionalGuests as ag, idx}
            <span class="px-3 py-1 bg-stone-100 border border-stone-200 text-stone-900 rounded-lg text-xs font-medium inline-flex items-center gap-1.5">
              {ag}
              <button
                type="button"
                aria-label="Hapus {ag}"
                onclick={() => (editAdditionalGuests = editAdditionalGuests.filter((_, i) => i !== idx))}
                class="text-stone-600 hover:text-rose-700 font-bold"
              >
                &times;
              </button>
            </span>
          {/each}
        </div>
      {/if}
    </div>

    <div>
      <label for="editNotes" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Catatan
      </label>
      <textarea
        id="editNotes"
        bind:value={editNotes}
        rows="2"
        class="w-full px-3.5 py-2.5 text-base sm:text-sm border border-stone-300 rounded-xl bg-white text-stone-900"
      ></textarea>
    </div>

    <div class="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
      <button
        type="button"
        onclick={onCloseEdit}
        class="min-h-[44px] px-4 py-2 border border-stone-300 text-stone-700 text-sm font-semibold rounded-xl hover:bg-stone-50"
      >
        Batal
      </button>
      <button
        type="submit"
        disabled={isSavingEdit}
        class="min-h-[44px] px-5 py-2 bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold rounded-xl disabled:opacity-50"
      >
        {isSavingEdit ? "Menyimpan..." : "Simpan Perubahan"}
      </button>
    </div>
  </form>
</ModalSheet>

<!-- Modal QR Pass -->
<ModalSheet
  open={showQrModal && Boolean(selectedQrGroup)}
  title={selectedQrGroup?.groupName || "Kartu Masuk Tamu"}
  subtitle={selectedQrGroup?.invitation?.invitationCode
    ? `Kode Undangan: ${selectedQrGroup.invitation.invitationCode}`
    : ""}
  maxWidth="max-w-xs"
  onclose={onCloseQr}
>
  <div class="text-center space-y-4">
    <div class="bg-white p-3 border border-stone-200 rounded-xl inline-flex justify-center">
      {#if qrDataUrl}
        <img
          src={qrDataUrl}
          alt="QR Code untuk check-in {selectedQrGroup?.groupName}"
          width="192"
          height="192"
          class="w-48 h-48"
        />
      {:else}
        <div class="w-48 h-48 flex items-center justify-center text-xs text-stone-600">
          QR Code belum tersedia
        </div>
      {/if}
    </div>
    <p class="text-xs text-stone-600 leading-relaxed">
      Tamu cukup menunjukkan QR Code ini di meja penerima tamu saat tiba di lokasi acara.
    </p>
  </div>
</ModalSheet>

<!-- Modal Hubungkan WhatsApp -->
<ModalSheet
  open={showWaModal}
  title="Hubungkan WhatsApp"
  subtitle="Sesi: {waSessionName}"
  maxWidth="max-w-sm"
  onclose={onCloseWa}
>
  <div class="text-center space-y-4">
    {#if isFetchingWaQr}
      <div class="py-10 flex flex-col items-center justify-center gap-3">
        <Loader2 class="w-8 h-8 animate-spin text-stone-700" aria-hidden="true" />
        <p class="text-sm text-stone-700">Menyiapkan kode QR WhatsApp...</p>
      </div>
    {:else if waStatus === "connected"}
      <div class="py-6 flex flex-col items-center justify-center gap-3">
        <div class="w-12 h-12 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center">
          <CheckCircle2 class="w-6 h-6" aria-hidden="true" />
        </div>
        <p class="text-base font-bold text-emerald-900">WhatsApp Sudah Terhubung</p>
        <p class="text-sm text-stone-600">
          Anda sudah bisa langsung mengirim undangan dan pengingat ke tamu.
        </p>
      </div>
    {:else if waQrCodeDataUrl}
      <div class="bg-white p-3 border border-stone-200 rounded-xl inline-block">
        <img
          src={waQrCodeDataUrl}
          alt="Scan QR untuk menghubungkan WhatsApp"
          width="208"
          height="208"
          class="w-52 h-52 mx-auto"
        />
      </div>

      <div class="bg-stone-50 p-4 rounded-xl border border-stone-200 text-left space-y-1.5 text-xs text-stone-700">
        <div class="font-bold text-stone-900">Cara memindai kode QR:</div>
        <ol class="list-decimal list-inside space-y-1 leading-relaxed">
          <li>Buka aplikasi WhatsApp di ponsel Anda</li>
          <li>Masuk ke menu <strong>Perangkat Tertaut</strong></li>
          <li>Ketuk <strong>Tautkan Perangkat</strong> lalu arahkan kamera ke QR di atas</li>
        </ol>
      </div>

      <ToastBanner message={waFeedback} tone="error" />

      <div class="flex gap-2.5">
        <button
          type="button"
          onclick={onRefreshWaQr}
          class="flex-1 min-h-[44px] bg-stone-100 hover:bg-stone-200 text-stone-800 text-sm font-semibold rounded-xl"
        >
          Muat Ulang QR
        </button>
        <button
          type="button"
          onclick={onCloseWa}
          class="flex-1 min-h-[44px] bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold rounded-xl"
        >
          Tutup
        </button>
      </div>
    {:else}
      <div class="py-6 space-y-3 text-sm text-stone-700">
        <AlertCircle class="w-8 h-8 text-[#735d33] mx-auto" aria-hidden="true" />
        <p>{waFeedback || "Kode QR belum tersedia saat ini."}</p>
        <button
          type="button"
          onclick={onRefreshWaQr}
          class="min-h-[44px] px-5 py-2 bg-stone-900 text-white text-sm font-semibold rounded-xl"
        >
          Coba Lagi
        </button>
      </div>
    {/if}
  </div>
</ModalSheet>
