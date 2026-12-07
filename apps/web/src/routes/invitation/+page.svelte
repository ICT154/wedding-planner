<script lang="ts">
  import { invalidateAll } from "$app/navigation";
  import type {
    InvitationTheme,
    InvitationEvent,
    LoveStoryItem,
    GalleryPhotoItem,
    GiftAccountItem,
    InvitationWishItem,
  } from "@wedding/shared-types";
  import PageHeader from "$lib/components/ui/PageHeader.svelte";
  import ToastBanner from "$lib/components/ui/ToastBanner.svelte";
  import ConfirmDialog from "$lib/components/ui/ConfirmDialog.svelte";
  import ThemeAndMediaTab from "$lib/components/invitation/studio/ThemeAndMediaTab.svelte";
  import CoupleAndEventsTab from "$lib/components/invitation/studio/CoupleAndEventsTab.svelte";
  import StoryAndGalleryTab from "$lib/components/invitation/studio/StoryAndGalleryTab.svelte";
  import GiftAndWishesTab from "$lib/components/invitation/studio/GiftAndWishesTab.svelte";
  import LinkGeneratorTab from "$lib/components/invitation/studio/LinkGeneratorTab.svelte";
  import Save from "lucide-svelte/icons/save";
  import ExternalLink from "lucide-svelte/icons/external-link";
  import Copy from "lucide-svelte/icons/copy";
  import Check from "lucide-svelte/icons/check";
  import Globe from "lucide-svelte/icons/globe";
  import Eye from "lucide-svelte/icons/eye";
  import MessageSquareHeart from "lucide-svelte/icons/message-square-heart";
  import Loader2 from "lucide-svelte/icons/loader-2";
  import Palette from "lucide-svelte/icons/palette";
  import Heart from "lucide-svelte/icons/heart";
  import ImageIcon from "lucide-svelte/icons/image";
  import Gift from "lucide-svelte/icons/gift";
  import Share2 from "lucide-svelte/icons/share-2";

  let { data } = $props();

  type TabId = "theme" | "couple" | "story" | "gift" | "share";
  let activeTab = $state<TabId>("theme");

  // Form State
  let slug = $state("");
  let isPublished = $state(false);
  let theme = $state<InvitationTheme>("botanical_ivory");
  let coverPhotoUrl = $state("");
  let heroPhotoUrl = $state("");
  let musicUrl = $state("");
  let musicTitle = $state("");
  let openingGreeting = $state("");
  let quoteText = $state("");
  let quoteSource = $state("");
  let groomFullName = $state("");
  let groomParents = $state("");
  let groomPhotoUrl = $state("");
  let groomInstagram = $state("");
  let brideFullName = $state("");
  let brideParents = $state("");
  let bridePhotoUrl = $state("");
  let brideInstagram = $state("");
  let events = $state<InvitationEvent[]>([]);
  let loveStory = $state<LoveStoryItem[]>([]);
  let gallery = $state<GalleryPhotoItem[]>([]);
  let showGiftSection = $state(true);
  let giftAccounts = $state<GiftAccountItem[]>([]);
  let giftRecipient = $state("");
  let giftAddress = $state("");
  let dressCode = $state("");
  let closingNote = $state("");
  let wishes = $state<InvitationWishItem[]>([]);
  let hydratedId = $state("");

  $effect(() => {
    const inv = data.invitation;
    if (inv && inv.id !== hydratedId) {
      hydratedId = inv.id;
      slug = inv.slug || "";
      isPublished = Boolean(inv.isPublished);
      theme = inv.theme || "botanical_ivory";
      coverPhotoUrl = inv.coverPhotoUrl || "";
      heroPhotoUrl = inv.heroPhotoUrl || "";
      musicUrl = inv.musicUrl || "";
      musicTitle = inv.musicTitle || "";
      openingGreeting = inv.openingGreeting || "";
      quoteText = inv.quoteText || "";
      quoteSource = inv.quoteSource || "";
      groomFullName = inv.groomFullName || "";
      groomParents = inv.groomParents || "";
      groomPhotoUrl = inv.groomPhotoUrl || "";
      groomInstagram = inv.groomInstagram || "";
      brideFullName = inv.brideFullName || "";
      brideParents = inv.brideParents || "";
      bridePhotoUrl = inv.bridePhotoUrl || "";
      brideInstagram = inv.brideInstagram || "";
      events = Array.isArray(inv.events) ? structuredClone(inv.events) : [];
      loveStory = Array.isArray(inv.loveStory) ? structuredClone(inv.loveStory) : [];
      gallery = Array.isArray(inv.gallery) ? structuredClone(inv.gallery) : [];
      showGiftSection = Boolean(inv.showGiftSection);
      giftAccounts = Array.isArray(inv.giftAccounts) ? structuredClone(inv.giftAccounts) : [];
      giftRecipient = inv.giftRecipient || "";
      giftAddress = inv.giftAddress || "";
      dressCode = inv.dressCode || "";
      closingNote = inv.closingNote || "";
    }
    wishes = data.wishes || [];
  });

  let isSaving = $state(false);
  let toastMessage = $state("");
  let toastTone = $state<"success" | "error" | "info">("success");
  let copiedMainLink = $state(false);
  let hasUnsavedChanges = $state(false);

  const isOwner = $derived(data.role === "bride" || data.role === "groom");
  const publicUrl = $derived(`${data.origin}/undangan/${slug}`);
  const previewUrl = $derived(`/undangan/${data.invitation?.slug || slug}?preview=1`);
  const coupleName = $derived(
    `${data.wedding?.groomName || "Mempelai Pria"} & ${data.wedding?.brideName || "Mempelai Wanita"}`,
  );

  let deleteWishTarget = $state<InvitationWishItem | null>(null);
  let isDeletingWish = $state(false);

  function showToast(msg: string, tone: "success" | "error" | "info" = "success") {
    toastMessage = msg;
    toastTone = tone;
  }

  function applyPatch(patch: Record<string, any>) {
    hasUnsavedChanges = true;
    if ("theme" in patch) theme = patch.theme;
    if ("coverPhotoUrl" in patch) coverPhotoUrl = patch.coverPhotoUrl;
    if ("heroPhotoUrl" in patch) heroPhotoUrl = patch.heroPhotoUrl;
    if ("musicUrl" in patch) musicUrl = patch.musicUrl;
    if ("musicTitle" in patch) musicTitle = patch.musicTitle;
    if ("openingGreeting" in patch) openingGreeting = patch.openingGreeting;
    if ("quoteText" in patch) quoteText = patch.quoteText;
    if ("quoteSource" in patch) quoteSource = patch.quoteSource;
    if ("groomFullName" in patch) groomFullName = patch.groomFullName;
    if ("groomParents" in patch) groomParents = patch.groomParents;
    if ("groomPhotoUrl" in patch) groomPhotoUrl = patch.groomPhotoUrl;
    if ("groomInstagram" in patch) groomInstagram = patch.groomInstagram;
    if ("brideFullName" in patch) brideFullName = patch.brideFullName;
    if ("brideParents" in patch) brideParents = patch.brideParents;
    if ("bridePhotoUrl" in patch) bridePhotoUrl = patch.bridePhotoUrl;
    if ("brideInstagram" in patch) brideInstagram = patch.brideInstagram;
    if ("events" in patch) events = patch.events;
    if ("loveStory" in patch) loveStory = patch.loveStory;
    if ("gallery" in patch) gallery = patch.gallery;
    if ("showGiftSection" in patch) showGiftSection = patch.showGiftSection;
    if ("giftAccounts" in patch) giftAccounts = patch.giftAccounts;
    if ("giftRecipient" in patch) giftRecipient = patch.giftRecipient;
    if ("giftAddress" in patch) giftAddress = patch.giftAddress;
    if ("dressCode" in patch) dressCode = patch.dressCode;
    if ("closingNote" in patch) closingNote = patch.closingNote;
  }

  function normalizeSlugInput(raw: string) {
    slug = raw
      .toLowerCase()
      .replace(/[^a-z0-9-\s]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");
    hasUnsavedChanges = true;
  }

  async function handleSave(overridePublished?: boolean) {
    if (!isOwner) {
      showToast("Hanya mempelai yang dapat mengubah pengaturan undangan.", "error");
      return;
    }

    const nextPublished = overridePublished !== undefined ? overridePublished : isPublished;
    isSaving = true;

    // Bersihkan item kosong sebelum kirim
    const cleanEvents = events.filter((ev) => ev.title.trim() && ev.venueName.trim());
    const cleanStories = loveStory.filter(
      (s) => s.year.trim() && s.title.trim() && s.description.trim(),
    );
    const cleanAccounts = giftAccounts.filter(
      (a) => a.bankName.trim() && a.accountNumber.trim() && a.accountHolder.trim(),
    );

    try {
      const res = await fetch(`/api/weddings/${data.weddingId}/invitation`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: slug.replace(/^-+|-+$/g, ""),
          isPublished: nextPublished,
          theme,
          coverPhotoUrl: coverPhotoUrl.trim() || null,
          heroPhotoUrl: heroPhotoUrl.trim() || null,
          musicUrl: musicUrl.trim() || null,
          musicTitle: musicTitle.trim() || null,
          openingGreeting: openingGreeting.trim() || null,
          quoteText: quoteText.trim() || null,
          quoteSource: quoteSource.trim() || null,
          groomFullName: groomFullName.trim() || null,
          groomParents: groomParents.trim() || null,
          groomPhotoUrl: groomPhotoUrl.trim() || null,
          groomInstagram: groomInstagram.trim() || null,
          brideFullName: brideFullName.trim() || null,
          brideParents: brideParents.trim() || null,
          bridePhotoUrl: bridePhotoUrl.trim() || null,
          brideInstagram: brideInstagram.trim() || null,
          events: cleanEvents,
          loveStory: cleanStories,
          gallery,
          showGiftSection,
          giftAccounts: cleanAccounts,
          giftRecipient: giftRecipient.trim() || null,
          giftAddress: giftAddress.trim() || null,
          dressCode: dressCode.trim() || null,
          closingNote: closingNote.trim() || null,
        }),
      });

      const json = await res.json();
      if (res.ok && json.data) {
        isPublished = Boolean(json.data.isPublished);
        slug = json.data.slug;
        hasUnsavedChanges = false;
        showToast(
          overridePublished !== undefined
            ? isPublished
              ? "Undangan online berhasil dipublikasikan dan siap dibagikan."
              : "Undangan dikembalikan ke status Draft."
            : "Perubahan undangan online berhasil disimpan.",
          "success",
        );
        await invalidateAll();
      } else {
        const detail = json.error?.details?.[0]?.message;
        showToast(detail || json.error?.message || "Gagal menyimpan undangan.", "error");
      }
    } catch {
      showToast("Terjadi kesalahan koneksi saat menyimpan.", "error");
    } finally {
      isSaving = false;
    }
  }

  async function copyMainPublicLink() {
    await navigator.clipboard.writeText(publicUrl);
    copiedMainLink = true;
    showToast("Link undangan umum berhasil disalin.", "success");
    setTimeout(() => (copiedMainLink = false), 2000);
  }

  async function handleToggleWishHidden(wish: InvitationWishItem) {
    const res = await fetch(`/api/weddings/${data.weddingId}/invitation/wishes/${wish.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isHidden: !wish.isHidden }),
    });
    if (res.ok) {
      wishes = wishes.map((w) => (w.id === wish.id ? { ...w, isHidden: !w.isHidden } : w));
      showToast(
        wish.isHidden ? "Ucapan ditampilkan kembali di undangan." : "Ucapan disembunyikan dari publik.",
        "info",
      );
    }
  }

  async function confirmDeleteWish() {
    if (!deleteWishTarget) return;
    isDeletingWish = true;
    try {
      const res = await fetch(
        `/api/weddings/${data.weddingId}/invitation/wishes/${deleteWishTarget.id}`,
        { method: "DELETE" },
      );
      if (res.ok) {
        wishes = wishes.filter((w) => w.id !== deleteWishTarget!.id);
        showToast("Ucapan berhasil dihapus.", "success");
      } else {
        showToast("Gagal menghapus ucapan.", "error");
      }
    } finally {
      isDeletingWish = false;
      deleteWishTarget = null;
    }
  }

  const tabs: Array<{ id: TabId; label: string; icon: any }> = [
    { id: "theme", label: "Tema & Sampul", icon: Palette },
    { id: "couple", label: "Mempelai & Acara", icon: Heart },
    { id: "story", label: "Kisah & Galeri", icon: ImageIcon },
    { id: "gift", label: "Tanda Kasih & Ucapan", icon: Gift },
    { id: "share", label: "Link & Bagikan", icon: Share2 },
  ];
</script>

<svelte:head>
  <title>Undangan Online - Perencana Pernikahan</title>
</svelte:head>

<div class="space-y-6">
  <PageHeader
    title="Studio Undangan Online"
    description="Rancang halaman undangan pernikahan digital yang memukau, pilih tema, atur galeri dan musik, lalu bagikan link personal ke tamu Anda."
  >
    {#snippet actions()}
      <a
        href={previewUrl}
        target="_blank"
        rel="noopener noreferrer"
        class="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-800 text-sm font-semibold"
      >
        <ExternalLink class="w-4 h-4 text-[#735d33]" aria-hidden="true" />
        <span>Lihat Pratinjau</span>
      </a>

      {#if isOwner}
        <button
          type="button"
          onclick={() => handleSave()}
          disabled={isSaving}
          class="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold disabled:opacity-50"
        >
          {#if isSaving}
            <Loader2 class="w-4 h-4 animate-spin" aria-hidden="true" />
            <span>Menyimpan...</span>
          {:else}
            <Save class="w-4 h-4" aria-hidden="true" />
            <span>Simpan Perubahan</span>
          {/if}
        </button>
      {/if}
    {/snippet}
  </PageHeader>

  <ToastBanner message={toastMessage} tone={toastTone} ondismiss={() => (toastMessage = "")} />

  <!-- Bar Publikasi, Alamat Link & Statistik Ringkas -->
  <section class="bg-[#fefefe] rounded-2xl border border-stone-200 p-4 sm:p-5 space-y-4">
    <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <!-- Slug & Link -->
      <div class="flex-1 space-y-1.5 min-w-0">
        <div class="flex flex-wrap items-center gap-2">
          <label for="slugInput" class="text-xs font-semibold text-stone-700">
            Alamat Link Undangan Anda
          </label>
          {#if isPublished}
            <span class="px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-emerald-100 text-emerald-900">
              Aktif / Publik
            </span>
          {:else}
            <span class="px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-amber-100 text-amber-900">
              Masih Draft
            </span>
          {/if}
          {#if hasUnsavedChanges}
            <span class="text-xs font-medium text-[#735d33]">Ada perubahan belum disimpan</span>
          {/if}
        </div>

        <div class="flex flex-col sm:flex-row gap-2">
          <div class="flex items-center flex-1 min-w-0 rounded-xl border border-stone-300 bg-white overflow-hidden focus-within:ring-2 focus-within:ring-stone-900/15 focus-within:border-stone-900">
            <span class="px-3 py-2.5 bg-stone-100 text-stone-600 text-xs sm:text-sm border-r border-stone-200 shrink-0 select-none">
              /undangan/
            </span>
            <input
              id="slugInput"
              type="text"
              value={slug}
              oninput={(e) => normalizeSlugInput((e.currentTarget as HTMLInputElement).value)}
              disabled={!isOwner}
              placeholder="nama-pasangan"
              class="flex-1 min-w-0 min-h-[44px] px-3 py-2 text-base sm:text-sm text-stone-900 focus:outline-none disabled:bg-stone-50"
            />
          </div>

          <button
            type="button"
            onclick={copyMainPublicLink}
            class="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-xs sm:text-sm font-semibold text-stone-800 shrink-0"
          >
            {#if copiedMainLink}
              <Check class="w-4 h-4 text-emerald-700" aria-hidden="true" />
              <span>Link Disalin</span>
            {:else}
              <Copy class="w-4 h-4" aria-hidden="true" />
              <span>Salin Link</span>
            {/if}
          </button>

          {#if isOwner}
            <button
              type="button"
              onclick={() => handleSave(!isPublished)}
              disabled={isSaving}
              class="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold shrink-0 disabled:opacity-50 {isPublished
                ? 'border border-stone-300 bg-white hover:bg-stone-50 text-stone-800'
                : 'bg-[#735d33] hover:bg-[#5c4a29] text-white'}"
            >
              <Globe class="w-4 h-4" aria-hidden="true" />
              <span>{isPublished ? "Jadikan Draft" : "Publikasikan Sekarang"}</span>
            </button>
          {/if}
        </div>
      </div>

      <!-- Statistik Ringkas -->
      <div class="grid grid-cols-2 gap-3 lg:w-64 shrink-0">
        <div class="rounded-xl bg-[#faf6ed] border border-stone-200 px-3.5 py-2.5">
          <div class="text-[11px] font-medium text-stone-600 flex items-center gap-1">
            <Eye class="w-3.5 h-3.5 text-[#735d33]" aria-hidden="true" />
            <span>Kunjungan</span>
          </div>
          <div class="text-lg font-bold text-stone-900 tabular-nums">
            {data.invitation?.viewCount ?? 0}
          </div>
        </div>
        <div class="rounded-xl bg-[#faf6ed] border border-stone-200 px-3.5 py-2.5">
          <div class="text-[11px] font-medium text-stone-600 flex items-center gap-1">
            <MessageSquareHeart class="w-3.5 h-3.5 text-[#735d33]" aria-hidden="true" />
            <span>Ucapan</span>
          </div>
          <div class="text-lg font-bold text-stone-900 tabular-nums">
            {wishes.length}
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- Navigasi Tab Studio -->
  <div
    role="tablist"
    aria-label="Bagian editor undangan online"
    class="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1"
  >
    {#each tabs as tab}
      {@const Icon = tab.icon}
      {@const active = activeTab === tab.id}
      <button
        type="button"
        role="tab"
        aria-selected={active}
        onclick={() => (activeTab = tab.id)}
        class="wp-tactile min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap border transition-colors {active
          ? 'bg-stone-900 text-white border-stone-900'
          : 'bg-[#fefefe] text-stone-700 border-stone-200 hover:bg-stone-50'}"
      >
        <Icon class="w-4 h-4 {active ? 'text-[#bca061]' : 'text-[#735d33]'}" aria-hidden="true" />
        <span>{tab.label}</span>
      </button>
    {/each}
  </div>

  <!-- Isi Tab Aktif -->
  {#if activeTab === "theme"}
    <ThemeAndMediaTab
      weddingId={data.weddingId}
      {theme}
      {coverPhotoUrl}
      {heroPhotoUrl}
      {musicUrl}
      {musicTitle}
      {openingGreeting}
      {quoteText}
      {quoteSource}
      onUpdate={applyPatch}
      onError={(m) => showToast(m, "error")}
    />
  {:else if activeTab === "couple"}
    <CoupleAndEventsTab
      weddingId={data.weddingId}
      defaultDate={data.wedding?.weddingDate || ""}
      defaultCity={data.wedding?.venueCity || ""}
      {groomFullName}
      {groomParents}
      {groomPhotoUrl}
      {groomInstagram}
      {brideFullName}
      {brideParents}
      {bridePhotoUrl}
      {brideInstagram}
      {events}
      {dressCode}
      onUpdate={applyPatch}
      onError={(m) => showToast(m, "error")}
    />
  {:else if activeTab === "story"}
    <StoryAndGalleryTab
      weddingId={data.weddingId}
      {loveStory}
      {gallery}
      onUpdate={applyPatch}
      onError={(m) => showToast(m, "error")}
    />
  {:else if activeTab === "gift"}
    <GiftAndWishesTab
      {showGiftSection}
      {giftAccounts}
      {giftRecipient}
      {giftAddress}
      {closingNote}
      {wishes}
      onUpdate={applyPatch}
      onToggleWishHidden={handleToggleWishHidden}
      onDeleteWish={(w) => (deleteWishTarget = w)}
    />
  {:else if activeTab === "share"}
    <LinkGeneratorTab
      origin={data.origin}
      {slug}
      {isPublished}
      {coupleName}
      weddingDate={data.wedding?.weddingDate ?? null}
      venueCity={data.wedding?.venueCity ?? null}
      guestGroups={data.guestGroups}
      onNotify={(msg) => showToast(msg, "success")}
    />
  {/if}

  <!-- Bar Simpan Bawah untuk Kenyamanan di Mobile -->
  {#if isOwner && activeTab !== "share"}
    <div class="flex justify-end pt-2">
      <button
        type="button"
        onclick={() => handleSave()}
        disabled={isSaving}
        class="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold disabled:opacity-50"
      >
        {#if isSaving}
          <Loader2 class="w-4 h-4 animate-spin" aria-hidden="true" />
          <span>Menyimpan...</span>
        {:else}
          <Save class="w-4 h-4" aria-hidden="true" />
          <span>Simpan Semua Perubahan</span>
        {/if}
      </button>
    </div>
  {/if}
</div>

<ConfirmDialog
  open={Boolean(deleteWishTarget)}
  title="Hapus ucapan tamu?"
  message={deleteWishTarget
    ? `Ucapan dari "${deleteWishTarget.senderName}" akan dihapus permanen dari buku tamu undangan.`
    : ""}
  tone="danger"
  confirmLabel="Ya, Hapus"
  loading={isDeletingWish}
  onconfirm={confirmDeleteWish}
  oncancel={() => (deleteWishTarget = null)}
/>
