<script lang="ts">
  import StateView from "$lib/components/ui/StateView.svelte";
  import Send from "lucide-svelte/icons/send";
  import QrCode from "lucide-svelte/icons/qr-code";
  import Gift from "lucide-svelte/icons/gift";
  import Pencil from "lucide-svelte/icons/pencil";
  import Trash2 from "lucide-svelte/icons/trash-2";
  import Check from "lucide-svelte/icons/check";
  import Link from "lucide-svelte/icons/link";

  interface Props {
    groups: any[];
    categoryLabels: Record<string, string>;
    selectedGroupIds: Record<string, boolean>;
    isAllSelected: boolean;
    selectedCount: number;
    isSendingWa: boolean;
    isDeleting: boolean;
    onToggleSelectAll: () => void;
    onToggleSelectGroup: (id: string) => void;
    onSendSelectedWa: () => void;
    onBulkDelete: () => void;
    onClearSelection: () => void;
    onSendSingleWa: (group: any) => void;
    onOpenQr: (group: any) => void;
    onOpenEdit: (group: any) => void;
    onDeleteGroup: (group: any) => void;
    onTogglePhysical: (group: any) => void;
    onQuickRsvp: (invitationId: string, status: string) => void;
    onCopyRsvpLink: (group: any) => void;
    onAddGuest: () => void;
  }

  let {
    groups,
    categoryLabels,
    selectedGroupIds,
    isAllSelected,
    selectedCount,
    isSendingWa,
    isDeleting,
    onToggleSelectAll,
    onToggleSelectGroup,
    onSendSelectedWa,
    onBulkDelete,
    onClearSelection,
    onSendSingleWa,
    onOpenQr,
    onOpenEdit,
    onDeleteGroup,
    onTogglePhysical,
    onQuickRsvp,
    onCopyRsvpLink,
    onAddGuest,
  }: Props = $props();

  function rsvpLabel(status: string | undefined, count: number | undefined) {
    if (status === "attending") return `Hadir (${count || 1} org)`;
    if (status === "not_attending") return "Tidak Hadir";
    if (status === "checked_in") return "Sudah Hadir di Lokasi";
    if (status === "maybe") return "Ragu-ragu";
    return "Belum Menjawab";
  }

  function rsvpBadgeClass(status: string | undefined) {
    if (status === "attending" || status === "checked_in") {
      return "bg-emerald-50 text-emerald-900 border-emerald-200";
    }
    if (status === "not_attending") {
      return "bg-rose-50 text-rose-900 border-rose-200";
    }
    return "bg-amber-50 text-amber-900 border-amber-200";
  }
</script>

<!-- Bulk Selection Bar -->
{#if selectedCount > 0}
  <div class="bg-stone-900 text-white p-3.5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
    <span class="text-sm font-semibold">{selectedCount} tamu dipilih</span>
    <div class="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onclick={onSendSelectedWa}
        disabled={isSendingWa}
        class="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold rounded-xl"
      >
        <Send class="w-3.5 h-3.5" aria-hidden="true" />
        <span>Kirim Undangan WA</span>
      </button>
      <button
        type="button"
        onclick={onBulkDelete}
        disabled={isDeleting}
        class="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-rose-700 hover:bg-rose-600 text-white text-xs font-semibold rounded-xl"
      >
        <Trash2 class="w-3.5 h-3.5" aria-hidden="true" />
        <span>Hapus Terpilih</span>
      </button>
      <button
        type="button"
        onclick={onClearSelection}
        class="min-h-[40px] px-3 py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-semibold rounded-xl"
      >
        Batal Pilih
      </button>
    </div>
  </div>
{/if}

{#if groups.length === 0}
  <StateView
    variant="empty"
    title="Belum ada tamu yang cocok"
    description="Tambahkan nama keluarga atau teman yang ingin diundang, atau ubah filter pencarian Anda."
    actionLabel="Tambah Tamu Pertama"
    onaction={onAddGuest}
  />
{:else}
  <!-- Mobile Card List (< md) -->
  <div class="md:hidden space-y-3">
    {#each groups as group}
      {@const isChecked = Boolean(selectedGroupIds[group.id])}
      {@const invType = group.invitation?.invitationType || "digital"}
      {@const isPhysicalDeliv = Boolean(group.invitation?.isPhysicalDelivered)}
      {@const rsvpStatus = group.invitation?.rsvp?.status}

      <article class="bg-[#fefefe] rounded-2xl border p-4 space-y-3 {isChecked ? 'border-[#8f7440] bg-amber-50/20' : 'border-stone-200'}">
        <div class="flex items-start justify-between gap-2">
          <label class="flex items-start gap-2.5 min-w-0 cursor-pointer">
            <input
              type="checkbox"
              checked={isChecked}
              onchange={() => onToggleSelectGroup(group.id)}
              aria-label="Pilih {group.groupName}"
              class="mt-1 w-5 h-5 rounded border-stone-300"
            />
            <div class="min-w-0">
              <h3 class="text-base font-bold text-stone-900 leading-snug">{group.groupName}</h3>
              <div class="text-xs text-stone-600">
                {categoryLabels[group.relationshipCategory] || group.relationshipCategory}
                {group.contactPhone ? ` • ${group.contactPhone}` : ""}
              </div>
            </div>
          </label>

          <span class="px-2.5 py-1 rounded-lg text-xs font-semibold border shrink-0 {rsvpBadgeClass(rsvpStatus)}">
            {rsvpLabel(rsvpStatus, group.invitation?.rsvp?.attendeesCount)}
          </span>
        </div>

        {#if group.guests && group.guests.length > 1}
          <div class="text-xs text-stone-700 bg-stone-50 p-2.5 rounded-xl border border-stone-200">
            Anggota: {group.guests.map((g: any) => g.name).join(", ")}
          </div>
        {/if}

        <div class="flex flex-wrap items-center gap-2 text-xs">
          <span class="px-2.5 py-1 rounded-lg bg-stone-100 border border-stone-200 font-medium text-stone-800">
            {invType === "digital" ? "Undangan Digital" : invType === "physical" ? "Kartu Cetak" : "Digital & Cetak"}
          </span>

          {#if group.invitation?.deliveryStatus === "sent"}
            <span class="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-900 border border-emerald-200 font-semibold">
              WA Terkirim
            </span>
          {:else if group.invitation?.deliveryStatus === "failed"}
            <span class="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-900 border border-rose-200 font-semibold">
              WA Gagal
            </span>
          {/if}

          {#if invType === "physical" || invType === "both"}
            <button
              type="button"
              onclick={() => onTogglePhysical(group)}
              class="min-h-[34px] px-2.5 py-1 rounded-lg border font-semibold inline-flex items-center gap-1 {isPhysicalDeliv
                ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                : 'bg-white text-stone-700 border-stone-300'}"
            >
              <Check class="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isPhysicalDeliv ? "Kartu Diantar" : "Tandai Kartu Diantar"}</span>
            </button>
          {/if}
        </div>

        <!-- Quick RSVP Update -->
        {#if group.invitation}
          <div class="grid grid-cols-2 gap-2">
            <button
              type="button"
              onclick={() => onQuickRsvp(group.invitation.id, "attending")}
              class="min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-semibold {rsvpStatus === 'attending'
                ? 'bg-emerald-800 text-white border-emerald-800'
                : 'bg-white text-stone-800 border-stone-300'}"
            >
              Tandai Hadir
            </button>
            <button
              type="button"
              onclick={() => onQuickRsvp(group.invitation.id, "not_attending")}
              class="min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-semibold {rsvpStatus === 'not_attending'
                ? 'bg-rose-700 text-white border-rose-700'
                : 'bg-white text-stone-800 border-stone-300'}"
            >
              Tidak Hadir
            </button>
          </div>
        {/if}

        <!-- Actions -->
        <div class="flex flex-wrap items-center gap-1.5 pt-2 border-t border-stone-100">
          <button
            type="button"
            onclick={() => onSendSingleWa(group)}
            disabled={isSendingWa}
            class="min-h-[44px] flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl disabled:opacity-50"
          >
            <Send class="w-3.5 h-3.5" aria-hidden="true" />
            <span>Kirim WA</span>
          </button>

          <button
            type="button"
            onclick={() => onCopyRsvpLink(group)}
            aria-label="Salin link undangan {group.groupName}"
            class="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-stone-300 bg-white text-stone-700"
          >
            <Link class="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onclick={() => onOpenQr(group)}
            aria-label="QR Tamu {group.groupName}"
            class="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-stone-300 bg-white text-stone-700"
          >
            <QrCode class="w-4 h-4" aria-hidden="true" />
          </button>

          <a
            href="/gifts?groupId={group.id}&name={encodeURIComponent(group.groupName)}"
            aria-label="Catat amplop dari {group.groupName}"
            class="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-stone-300 bg-white text-[#735d33]"
          >
            <Gift class="w-4 h-4" aria-hidden="true" />
          </a>

          <button
            type="button"
            onclick={() => onOpenEdit(group)}
            aria-label="Ubah {group.groupName}"
            class="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-stone-300 bg-white text-stone-700"
          >
            <Pencil class="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onclick={() => onDeleteGroup(group)}
            disabled={isDeleting}
            aria-label="Hapus {group.groupName}"
            class="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-stone-300 bg-white text-rose-700"
          >
            <Trash2 class="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </article>
    {/each}
  </div>

  <!-- Desktop Table View (md+) -->
  <div class="hidden md:block bg-[#fefefe] rounded-2xl border border-stone-200 overflow-x-auto">
    <table class="w-full text-left text-sm border-collapse">
      <thead class="bg-stone-100 text-stone-700 border-b border-stone-200 text-xs font-semibold">
        <tr>
          <th class="w-10 px-3 py-3 text-center">
            <input
              type="checkbox"
              checked={isAllSelected}
              onchange={onToggleSelectAll}
              aria-label="Pilih semua tamu"
              class="w-4 h-4 rounded border-stone-300"
            />
          </th>
          <th class="px-4 py-3">Nama Tamu</th>
          <th class="px-4 py-3">Anggota</th>
          <th class="px-4 py-3">No. WhatsApp</th>
          <th class="px-4 py-3">Undangan</th>
          <th class="px-4 py-3">Status WA</th>
          <th class="px-4 py-3">Kehadiran (RSVP)</th>
          <th class="px-4 py-3 text-right">Aksi</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-stone-100 text-xs">
        {#each groups as group}
          {@const isChecked = Boolean(selectedGroupIds[group.id])}
          {@const invType = group.invitation?.invitationType || "digital"}
          {@const isPhysicalDeliv = Boolean(group.invitation?.isPhysicalDelivered)}
          {@const rsvpStatus = group.invitation?.rsvp?.status}

          <tr class="hover:bg-stone-50 {isChecked ? 'bg-amber-50/30' : ''}">
            <td class="px-3 py-3 text-center">
              <input
                type="checkbox"
                checked={isChecked}
                onchange={() => onToggleSelectGroup(group.id)}
                aria-label="Pilih {group.groupName}"
                class="w-4 h-4 rounded border-stone-300"
              />
            </td>

            <td class="px-4 py-3">
              <div class="font-bold text-stone-900 text-sm">{group.groupName}</div>
              <div class="text-stone-600">
                {categoryLabels[group.relationshipCategory] || group.relationshipCategory}
              </div>
            </td>

            <td class="px-4 py-3 text-stone-700">
              {#each group.guests as guest}
                <div>{guest.name}</div>
              {/each}
            </td>

            <td class="px-4 py-3 text-stone-700 tabular-nums">{group.contactPhone || "-"}</td>

            <td class="px-4 py-3 space-y-1">
              <div class="font-semibold text-stone-800">
                {invType === "digital" ? "Digital" : invType === "physical" ? "Cetak" : "Digital + Cetak"}
              </div>
              {#if invType === "physical" || invType === "both"}
                <button
                  type="button"
                  onclick={() => onTogglePhysical(group)}
                  class="px-2 py-0.5 rounded border text-[11px] font-medium {isPhysicalDeliv
                    ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                    : 'bg-stone-100 text-stone-700 border-stone-200'}"
                >
                  {isPhysicalDeliv ? "Sudah Diantar" : "Belum Diantar"}
                </button>
              {/if}
            </td>

            <td class="px-4 py-3">
              {#if group.invitation?.deliveryStatus === "sent"}
                <span class="px-2 py-0.5 rounded bg-emerald-50 text-emerald-900 border border-emerald-200 font-semibold">
                  Terkirim
                </span>
              {:else if group.invitation?.deliveryStatus === "failed"}
                <span class="px-2 py-0.5 rounded bg-rose-50 text-rose-900 border border-rose-200 font-semibold">
                  Gagal
                </span>
              {:else}
                <span class="px-2 py-0.5 rounded bg-stone-100 text-stone-700 border border-stone-200 font-medium">
                  Belum Dikirim
                </span>
              {/if}
            </td>

            <td class="px-4 py-3 space-y-1.5">
              <div>
                <span class="px-2 py-0.5 rounded border font-semibold {rsvpBadgeClass(rsvpStatus)}">
                  {rsvpLabel(rsvpStatus, group.invitation?.rsvp?.attendeesCount)}
                </span>
              </div>
              {#if group.invitation}
                <div class="flex gap-1">
                  <button
                    type="button"
                    onclick={() => onQuickRsvp(group.invitation.id, "attending")}
                    class="px-2 py-0.5 rounded border text-[11px] font-semibold {rsvpStatus === 'attending'
                      ? 'bg-emerald-800 text-white border-emerald-800'
                      : 'bg-white text-stone-700 border-stone-300'}"
                  >
                    Hadir
                  </button>
                  <button
                    type="button"
                    onclick={() => onQuickRsvp(group.invitation.id, "not_attending")}
                    class="px-2 py-0.5 rounded border text-[11px] font-semibold {rsvpStatus === 'not_attending'
                      ? 'bg-rose-700 text-white border-rose-700'
                      : 'bg-white text-stone-700 border-stone-300'}"
                  >
                    Tidak
                  </button>
                </div>
              {/if}
            </td>

            <td class="px-4 py-3 text-right whitespace-nowrap">
              <div class="inline-flex items-center gap-1">
                <button
                  type="button"
                  onclick={() => onSendSingleWa(group)}
                  disabled={isSendingWa}
                  aria-label="Kirim WhatsApp ke {group.groupName}"
                  class="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-stone-200 bg-white text-emerald-800 hover:bg-emerald-50"
                >
                  <Send class="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onclick={() => onCopyRsvpLink(group)}
                  aria-label="Salin link undangan {group.groupName}"
                  class="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
                >
                  <Link class="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onclick={() => onOpenQr(group)}
                  aria-label="Lihat QR Code {group.groupName}"
                  class="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
                >
                  <QrCode class="w-4 h-4" aria-hidden="true" />
                </button>
                <a
                  href="/gifts?groupId={group.id}&name={encodeURIComponent(group.groupName)}"
                  aria-label="Catat tanda kasih {group.groupName}"
                  class="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-stone-200 bg-white text-[#735d33] hover:bg-amber-50"
                >
                  <Gift class="w-4 h-4" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onclick={() => onOpenEdit(group)}
                  aria-label="Ubah {group.groupName}"
                  class="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
                >
                  <Pencil class="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onclick={() => onDeleteGroup(group)}
                  disabled={isDeleting}
                  aria-label="Hapus {group.groupName}"
                  class="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-stone-200 bg-white text-rose-700 hover:bg-rose-50"
                >
                  <Trash2 class="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{/if}
