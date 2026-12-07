<script lang="ts">
  import { formatEventDateFullId } from "../themes";
  import Share2 from "lucide-svelte/icons/share-2";
  import Copy from "lucide-svelte/icons/copy";
  import Check from "lucide-svelte/icons/check";
  import ExternalLink from "lucide-svelte/icons/external-link";
  import Send from "lucide-svelte/icons/send";
  import Users from "lucide-svelte/icons/users";

  interface Props {
    origin: string;
    slug: string;
    isPublished: boolean;
    coupleName: string;
    weddingDate: string | null;
    venueCity: string | null;
    guestGroups: any[];
    onNotify: (msg: string) => void;
  }

  let {
    origin,
    slug,
    isPublished,
    coupleName,
    weddingDate,
    venueCity,
    guestGroups,
    onNotify,
  }: Props = $props();

  let customNamesInput = $state("");
  let copiedId = $state<string | null>(null);
  let searchGuest = $state("");

  const customNames = $derived(
    customNamesInput
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean),
  );

  const filteredGuestGroups = $derived.by(() => {
    const q = searchGuest.trim().toLowerCase();
    if (!q) return guestGroups;
    return guestGroups.filter((g) => (g.groupName || "").toLowerCase().includes(q));
  });

  function buildCustomLink(name: string): string {
    return `${origin}/undangan/${slug}?to=${encodeURIComponent(name)}`;
  }

  function buildPersonalGroupLink(code: string): string {
    return `${origin}/undangan/${slug}?code=${encodeURIComponent(code)}`;
  }

  function buildWhatsAppMessage(recipientName: string, linkUrl: string): string {
    const dateLine = weddingDate ? `Tanggal: ${formatEventDateFullId(weddingDate)}\n` : "";
    const cityLine = venueCity ? `Lokasi: ${venueCity}\n` : "";
    return (
      `Kepada Yth.\n*${recipientName}*\n\n` +
      `Dengan memohon rahmat dan ridho Tuhan Yang Maha Esa, kami bermaksud mengundang Bapak/Ibu/Saudara/i untuk menghadiri acara pernikahan kami:\n\n` +
      `*${coupleName}*\n` +
      dateLine +
      cityLine +
      `\nBuka undangan lengkap melalui tautan berikut:\n${linkUrl}\n\n` +
      `Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu. Terima kasih.`
    );
  }

  function buildWaMeUrl(phone: string | null | undefined, text: string): string {
    const digits = (phone || "").replace(/\D/g, "");
    const normalized = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
    return normalized
      ? `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
  }

  async function copyContent(id: string, text: string, label: string) {
    await navigator.clipboard.writeText(text);
    copiedId = id;
    onNotify(label);
    setTimeout(() => {
      if (copiedId === id) copiedId = null;
    }, 2000);
  }
</script>

<div class="space-y-6">
  {#if !isPublished}
    <div class="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
      Status undangan saat ini masih <strong>Draft</strong>. Aktifkan status <strong>Dipublikasikan</strong> di bagian atas halaman dan simpan perubahan agar tamu dapat membuka tautan di bawah ini.
    </div>
  {/if}

  <!-- 1. Generator Link Nama Tamu Cepat -->
  <section class="bg-[#fefefe] rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-4">
    <div>
      <h2 class="text-base font-bold text-stone-900 flex items-center gap-2">
        <Share2 class="w-4 h-4 text-[#735d33]" aria-hidden="true" />
        <span>Buat Link Undangan untuk Tamu Bebas</span>
      </h2>
      <p class="text-sm text-stone-600 mt-0.5">
        Ketik satu atau beberapa nama tamu (pisahkan dengan baris baru) untuk langsung membuat link personal dan teks pengantar WhatsApp siap kirim.
      </p>
    </div>

    <div>
      <label for="customGuestNames" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Daftar Nama Tamu (1 nama per baris)
      </label>
      <textarea
        id="customGuestNames"
        rows="4"
        bind:value={customNamesInput}
        placeholder={"Budi Santoso & Keluarga\nSiti Rahmawati\nRekan Tim Produk"}
        class="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900 resize-y"
      ></textarea>
    </div>

    {#if customNames.length > 0}
      <div class="space-y-2.5 pt-2">
        {#each customNames as name, i}
          {@const url = buildCustomLink(name)}
          {@const waText = buildWhatsAppMessage(name, url)}
          <div class="p-3.5 rounded-xl border border-stone-200 bg-stone-50/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div class="min-w-0">
              <div class="text-sm font-bold text-stone-900 truncate">{name}</div>
              <div class="text-xs text-stone-600 truncate">{url}</div>
            </div>
            <div class="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onclick={() => copyContent(`c-url-${i}`, url, `Link untuk "${name}" disalin.`)}
                class="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-xs font-semibold text-stone-800"
              >
                {#if copiedId === `c-url-${i}`}
                  <Check class="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  <span>Tersalin</span>
                {:else}
                  <Copy class="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Salin Link</span>
                {/if}
              </button>

              <button
                type="button"
                onclick={() => copyContent(`c-wa-${i}`, waText, `Teks pengantar WA untuk "${name}" disalin.`)}
                class="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-xs font-semibold text-stone-800"
              >
                {#if copiedId === `c-wa-${i}`}
                  <Check class="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  <span>Teks Tersalin</span>
                {:else}
                  <Copy class="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Salin Pesan WA</span>
                {/if}
              </button>

              <a
                href={buildWaMeUrl(null, waText)}
                target="_blank"
                rel="noopener noreferrer"
                class="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                <Send class="w-3.5 h-3.5" aria-hidden="true" />
                <span>Kirim WA</span>
              </a>
            </div>
          </div>
        {/each}
      </div>
    {/if}
  </section>

  <!-- 2. Link Personal Terhubung Daftar Tamu (RSVP + QR Check-in) -->
  <section class="bg-[#fefefe] rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-4">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h2 class="text-base font-bold text-stone-900 flex items-center gap-2">
          <Users class="w-4 h-4 text-[#735d33]" aria-hidden="true" />
          <span>Link Personal dari Daftar Tamu ({guestGroups.length})</span>
        </h2>
        <p class="text-sm text-stone-600 mt-0.5">
          Link di bawah ini terhubung langsung ke konfirmasi kehadiran (RSVP) dan Kartu Masuk QR Code tiap tamu.
        </p>
      </div>

      <a
        href="/guests"
        class="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-xs font-semibold text-stone-800 shrink-0"
      >
        <span>Kelola Daftar Tamu</span>
        <ExternalLink class="w-3.5 h-3.5" aria-hidden="true" />
      </a>
    </div>

    {#if guestGroups.length > 0}
      <input
        type="search"
        bind:value={searchGuest}
        placeholder="Cari nama tamu terdaftar..."
        class="w-full sm:max-w-sm min-h-[44px] px-3.5 py-2 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900"
      />
    {/if}

    {#if filteredGuestGroups.length === 0}
      <div class="p-6 rounded-xl border border-dashed border-stone-300 text-center text-sm text-stone-600">
        {guestGroups.length === 0
          ? "Belum ada tamu di Daftar Tamu. Anda bisa menambahkannya di menu Tamu & Undangan."
          : "Tidak ada tamu yang cocok dengan pencarian Anda."}
      </div>
    {:else}
      <div class="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
        {#each filteredGuestGroups as group (group.id)}
          {@const code = group.invitation?.invitationCode}
          {#if code}
            {@const url = buildPersonalGroupLink(code)}
            {@const waText = buildWhatsAppMessage(group.groupName, url)}
            <div class="p-3.5 rounded-xl border border-stone-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div class="min-w-0">
                <div class="text-sm font-bold text-stone-900 truncate">{group.groupName}</div>
                <div class="text-xs text-stone-600 truncate">
                  Kode {code}{group.contactPhone ? ` • ${group.contactPhone}` : ""}
                </div>
              </div>
              <div class="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onclick={() => copyContent(`g-url-${group.id}`, url, `Link personal untuk "${group.groupName}" disalin.`)}
                  class="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-xs font-semibold text-stone-800"
                >
                  {#if copiedId === `g-url-${group.id}`}
                    <Check class="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                    <span>Tersalin</span>
                  {:else}
                    <Copy class="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Salin Link</span>
                  {/if}
                </button>
                <a
                  href={buildWaMeUrl(group.contactPhone, waText)}
                  target="_blank"
                  rel="noopener noreferrer"
                  class="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-semibold"
                >
                  <Send class="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Kirim WA</span>
                </a>
              </div>
            </div>
          {/if}
        {/each}
      </div>
    {/if}
  </section>
</div>
