<script lang="ts">
  import type { GiftAccountItem, InvitationWishItem } from "@wedding/shared-types";
  import { formatRelativeTimeId } from "../themes";
  import Gift from "lucide-svelte/icons/gift";
  import Plus from "lucide-svelte/icons/plus";
  import Trash2 from "lucide-svelte/icons/trash-2";
  import Eye from "lucide-svelte/icons/eye";
  import EyeOff from "lucide-svelte/icons/eye-off";
  import MessageSquareHeart from "lucide-svelte/icons/message-square-heart";

  interface Props {
    showGiftSection: boolean;
    giftAccounts: GiftAccountItem[];
    giftRecipient: string;
    giftAddress: string;
    closingNote: string;
    wishes: InvitationWishItem[];
    onUpdate: (patch: Record<string, any>) => void;
    onToggleWishHidden: (wish: InvitationWishItem) => void;
    onDeleteWish: (wish: InvitationWishItem) => void;
  }

  let {
    showGiftSection,
    giftAccounts,
    giftRecipient,
    giftAddress,
    closingNote,
    wishes,
    onUpdate,
    onToggleWishHidden,
    onDeleteWish,
  }: Props = $props();

  function addAccount() {
    const next: GiftAccountItem = {
      id: `acc-${Date.now()}`,
      bankName: "BCA",
      accountNumber: "",
      accountHolder: "",
    };
    onUpdate({ giftAccounts: [...giftAccounts, next] });
  }

  function updateAccount(index: number, field: keyof GiftAccountItem, value: string) {
    const next = giftAccounts.map((a, i) => (i === index ? { ...a, [field]: value } : a));
    onUpdate({ giftAccounts: next });
  }

  function removeAccount(index: number) {
    onUpdate({ giftAccounts: giftAccounts.filter((_, i) => i !== index) });
  }

  function attendanceBadge(att: string) {
    if (att === "attending") return { label: "Hadir", cls: "bg-emerald-50 text-emerald-900 border-emerald-200" };
    if (att === "not_attending") return { label: "Tidak Hadir", cls: "bg-rose-50 text-rose-900 border-rose-200" };
    return { label: "Masih Ragu", cls: "bg-amber-50 text-amber-900 border-amber-200" };
  }
</script>

<div class="space-y-6">
  <!-- 1. Tanda Kasih / Amplop Digital -->
  <section class="bg-[#fefefe] rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-5">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h2 class="text-base font-bold text-stone-900 flex items-center gap-2">
          <Gift class="w-4 h-4 text-[#735d33]" aria-hidden="true" />
          <span>Tanda Kasih &amp; Amplop Digital</span>
        </h2>
        <p class="text-sm text-stone-600 mt-0.5">
          Tampilkan nomor rekening atau alamat kirim kado bagi tamu yang berhalangan hadir langsung.
        </p>
      </div>

      <label class="inline-flex items-center gap-2.5 min-h-[44px] px-3.5 rounded-xl border border-stone-200 bg-stone-50 cursor-pointer">
        <input
          type="checkbox"
          checked={showGiftSection}
          onchange={(e) => onUpdate({ showGiftSection: (e.currentTarget as HTMLInputElement).checked })}
          class="w-4 h-4 rounded border-stone-300"
        />
        <span class="text-xs font-semibold text-stone-800">Tampilkan di Undangan</span>
      </label>
    </div>

    {#if showGiftSection}
      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-bold text-stone-900">Daftar Rekening / Dompet Digital</h3>
          <button
            type="button"
            onclick={addAccount}
            disabled={giftAccounts.length >= 8}
            class="wp-tactile min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold disabled:opacity-50"
          >
            <Plus class="w-3.5 h-3.5" aria-hidden="true" />
            <span>Tambah Rekening</span>
          </button>
        </div>

        {#if giftAccounts.length === 0}
          <div class="p-4 rounded-xl border border-dashed border-stone-300 text-center text-xs text-stone-600">
            Belum ada rekening terdaftar. Tekan "Tambah Rekening" untuk menambahkan BCA, Mandiri, BSI, GoPay, atau lainnya.
          </div>
        {:else}
          <div class="space-y-3">
            {#each giftAccounts as acc, idx (acc.id)}
              <div class="p-4 rounded-xl border border-stone-200 bg-stone-50/70 grid grid-cols-1 sm:grid-cols-[140px_1fr_1fr_auto] gap-3 items-end">
                <div>
                  <label for="acc-bank-{idx}" class="block text-xs font-semibold text-stone-700 mb-1">
                    Bank / E-Wallet
                  </label>
                  <input
                    id="acc-bank-{idx}"
                    type="text"
                    value={acc.bankName}
                    oninput={(e) => updateAccount(idx, "bankName", (e.currentTarget as HTMLInputElement).value)}
                    placeholder="BCA / Mandiri"
                    class="w-full min-h-[44px] px-3 py-2 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900"
                  />
                </div>
                <div>
                  <label for="acc-num-{idx}" class="block text-xs font-semibold text-stone-700 mb-1">
                    Nomor Rekening
                  </label>
                  <input
                    id="acc-num-{idx}"
                    type="text"
                    value={acc.accountNumber}
                    oninput={(e) => updateAccount(idx, "accountNumber", (e.currentTarget as HTMLInputElement).value)}
                    placeholder="1234567890"
                    class="w-full min-h-[44px] px-3 py-2 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900 tabular-nums"
                  />
                </div>
                <div>
                  <label for="acc-holder-{idx}" class="block text-xs font-semibold text-stone-700 mb-1">
                    Atas Nama
                  </label>
                  <input
                    id="acc-holder-{idx}"
                    type="text"
                    value={acc.accountHolder}
                    oninput={(e) => updateAccount(idx, "accountHolder", (e.currentTarget as HTMLInputElement).value)}
                    placeholder="Nama pemilik rekening"
                    class="w-full min-h-[44px] px-3 py-2 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900"
                  />
                </div>
                <button
                  type="button"
                  onclick={() => removeAccount(idx)}
                  aria-label="Hapus rekening"
                  class="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-stone-200 bg-white text-rose-700 hover:bg-rose-50"
                >
                  <Trash2 class="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            {/each}
          </div>
        {/if}

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-stone-100">
          <div>
            <label for="giftRecipientInput" class="block text-sm font-semibold text-stone-800 mb-1.5">
              Nama Penerima Kado Fisik (Opsional)
            </label>
            <input
              id="giftRecipientInput"
              type="text"
              value={giftRecipient}
              oninput={(e) => onUpdate({ giftRecipient: (e.currentTarget as HTMLInputElement).value })}
              placeholder="Contoh: Ahmad & Nadia"
              class="w-full min-h-[44px] px-3.5 py-2.5 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900"
            />
          </div>

          <div>
            <label for="giftAddressInput" class="block text-sm font-semibold text-stone-800 mb-1.5">
              Alamat Pengiriman Kado (Opsional)
            </label>
            <textarea
              id="giftAddressInput"
              rows="2"
              value={giftAddress}
              oninput={(e) => onUpdate({ giftAddress: (e.currentTarget as HTMLTextAreaElement).value })}
              placeholder="Alamat lengkap rumah untuk pengiriman kado..."
              class="w-full px-3.5 py-2 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900 resize-y"
            ></textarea>
          </div>
        </div>
      </div>
    {/if}

    <div class="pt-4 border-t border-stone-100">
      <label for="closingNoteInput" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Kalimat Penutup Undangan
      </label>
      <textarea
        id="closingNoteInput"
        rows="3"
        value={closingNote}
        oninput={(e) => onUpdate({ closingNote: (e.currentTarget as HTMLTextAreaElement).value })}
        placeholder="Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir..."
        class="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900 resize-y"
      ></textarea>
    </div>
  </section>

  <!-- 2. Moderasi Buku Tamu (Ucapan & Doa) -->
  <section class="bg-[#fefefe] rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-4">
    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-base font-bold text-stone-900 flex items-center gap-2">
          <MessageSquareHeart class="w-4 h-4 text-[#735d33]" aria-hidden="true" />
          <span>Buku Tamu: Ucapan &amp; Doa ({wishes.length})</span>
        </h2>
        <p class="text-sm text-stone-600 mt-0.5">
          Anda dapat menyembunyikan atau menghapus ucapan yang kurang sesuai.
        </p>
      </div>
    </div>

    {#if wishes.length === 0}
      <div class="p-6 rounded-xl border border-dashed border-stone-300 text-center text-sm text-stone-600">
        Belum ada ucapan masuk. Ucapan dari tamu yang membuka link undangan akan langsung muncul di sini.
      </div>
    {:else}
      <div class="space-y-3">
        {#each wishes as w (w.id)}
          {@const badge = attendanceBadge(w.attendance)}
          <article class="p-4 rounded-xl border {w.isHidden ? 'border-stone-200 bg-stone-100/70 opacity-75' : 'border-stone-200 bg-white'} flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div class="space-y-1 min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <span class="font-bold text-sm text-stone-900">{w.senderName}</span>
                <span class="px-2 py-0.5 rounded-lg text-[11px] font-semibold border {badge.cls}">
                  {badge.label}
                </span>
                {#if w.isHidden}
                  <span class="px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-stone-200 text-stone-700">
                    Disembunyikan
                  </span>
                {/if}
                <span class="text-xs text-stone-500">{formatRelativeTimeId(w.createdAt)}</span>
              </div>
              <p class="text-sm text-stone-700 leading-relaxed whitespace-pre-line">
                {w.message}
              </p>
            </div>

            <div class="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onclick={() => onToggleWishHidden(w)}
                class="min-h-[40px] px-3 py-1.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-semibold text-stone-700 inline-flex items-center gap-1.5"
              >
                {#if w.isHidden}
                  <Eye class="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Tampilkan</span>
                {:else}
                  <EyeOff class="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sembunyikan</span>
                {/if}
              </button>
              <button
                type="button"
                onclick={() => onDeleteWish(w)}
                aria-label="Hapus ucapan dari {w.senderName}"
                class="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-stone-200 bg-white hover:bg-rose-50 text-rose-700"
              >
                <Trash2 class="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </article>
        {/each}
      </div>
    {/if}
  </section>
</div>
