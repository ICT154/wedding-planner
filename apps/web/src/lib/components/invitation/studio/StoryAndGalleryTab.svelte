<script lang="ts">
  import type { LoveStoryItem, GalleryPhotoItem } from "@wedding/shared-types";
  import Sparkles from "lucide-svelte/icons/sparkles";
  import ImageIcon from "lucide-svelte/icons/image";
  import Plus from "lucide-svelte/icons/plus";
  import Trash2 from "lucide-svelte/icons/trash-2";
  import Upload from "lucide-svelte/icons/upload";
  import Loader2 from "lucide-svelte/icons/loader-2";
  import ArrowUp from "lucide-svelte/icons/arrow-up";
  import ArrowDown from "lucide-svelte/icons/arrow-down";

  interface Props {
    weddingId: string;
    loveStory: LoveStoryItem[];
    gallery: GalleryPhotoItem[];
    onUpdate: (patch: Record<string, any>) => void;
    onError: (msg: string) => void;
  }

  let { weddingId, loveStory, gallery, onUpdate, onError }: Props = $props();

  let newPhotoUrl = $state("");
  let newPhotoCaption = $state("");
  let isUploadingGallery = $state(false);
  let galleryFileEl = $state<HTMLInputElement | null>(null);

  function addStory() {
    const next: LoveStoryItem = {
      id: `story-${Date.now()}`,
      year: String(new Date().getFullYear()),
      title: "",
      description: "",
    };
    onUpdate({ loveStory: [...loveStory, next] });
  }

  function updateStory(index: number, field: keyof LoveStoryItem, value: string) {
    const next = loveStory.map((s, i) => (i === index ? { ...s, [field]: value } : s));
    onUpdate({ loveStory: next });
  }

  function moveStory(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= loveStory.length) return;
    const copy = [...loveStory];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onUpdate({ loveStory: copy });
  }

  function removeStory(index: number) {
    onUpdate({ loveStory: loveStory.filter((_, i) => i !== index) });
  }

  async function handleUploadGalleryFiles(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const files = Array.from(input.files || []);
    if (files.length === 0) return;

    const remainingSlots = Math.max(0, 20 - gallery.length);
    const toUpload = files.slice(0, remainingSlots);
    if (toUpload.length === 0) {
      onError("Maksimal 20 foto pada galeri undangan.");
      return;
    }

    isUploadingGallery = true;
    const uploadedItems: GalleryPhotoItem[] = [];

    try {
      for (const file of toUpload) {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("kind", "image");

        const res = await fetch(`/api/weddings/${weddingId}/invitation/upload`, {
          method: "POST",
          body: formData,
        });
        const json = await res.json();
        if (res.ok && json.data?.url) {
          uploadedItems.push({
            id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            url: json.data.url,
            caption: "",
          });
        } else {
          onError(json.error?.message || `Gagal mengunggah ${file.name}.`);
        }
      }

      if (uploadedItems.length > 0) {
        onUpdate({ gallery: [...gallery, ...uploadedItems] });
      }
    } catch {
      onError("Gagal mengunggah foto galeri.");
    } finally {
      isUploadingGallery = false;
      if (galleryFileEl) galleryFileEl.value = "";
    }
  }

  function addGalleryByUrl() {
    const url = newPhotoUrl.trim();
    if (!url) return;
    if (gallery.length >= 20) {
      onError("Maksimal 20 foto pada galeri undangan.");
      return;
    }
    onUpdate({
      gallery: [
        ...gallery,
        {
          id: `img-${Date.now()}`,
          url,
          caption: newPhotoCaption.trim(),
        },
      ],
    });
    newPhotoUrl = "";
    newPhotoCaption = "";
  }

  function updatePhotoCaption(index: number, caption: string) {
    const next = gallery.map((p, i) => (i === index ? { ...p, caption } : p));
    onUpdate({ gallery: next });
  }

  function removePhoto(index: number) {
    onUpdate({ gallery: gallery.filter((_, i) => i !== index) });
  }
</script>

<div class="space-y-6">
  <!-- 1. Kisah Cinta -->
  <section class="bg-[#fefefe] rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-5">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h2 class="text-base font-bold text-stone-900 flex items-center gap-2">
          <Sparkles class="w-4 h-4 text-[#735d33]" aria-hidden="true" />
          <span>Kisah Cinta (Opsional)</span>
        </h2>
        <p class="text-sm text-stone-600 mt-0.5">
          Bagikan perjalanan singkat kalian dari awal bertemu hingga lamaran. Jika dikosongkan, bagian ini otomatis disembunyikan.
        </p>
      </div>

      <button
        type="button"
        onclick={addStory}
        disabled={loveStory.length >= 10}
        class="wp-tactile min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold disabled:opacity-50"
      >
        <Plus class="w-4 h-4" aria-hidden="true" />
        <span>Tambah Momen</span>
      </button>
    </div>

    {#if loveStory.length === 0}
      <div class="p-6 rounded-xl border border-dashed border-stone-300 text-center text-sm text-stone-600">
        Belum ada momen kisah cinta. Anda bisa menambahkannya kapan saja atau membiarkannya kosong.
      </div>
    {:else}
      <div class="space-y-4">
        {#each loveStory as item, idx (item.id)}
          <div class="p-4 rounded-2xl border border-stone-200 bg-stone-50/70 space-y-3">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-bold text-[#735d33]">Momen {idx + 1}</span>
              <div class="flex items-center gap-1">
                <button
                  type="button"
                  onclick={() => moveStory(idx, -1)}
                  disabled={idx === 0}
                  aria-label="Naikkan urutan"
                  class="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 disabled:opacity-40"
                >
                  <ArrowUp class="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onclick={() => moveStory(idx, 1)}
                  disabled={idx === loveStory.length - 1}
                  aria-label="Turunkan urutan"
                  class="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 disabled:opacity-40"
                >
                  <ArrowDown class="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onclick={() => removeStory(idx)}
                  aria-label="Hapus momen"
                  class="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-stone-200 bg-white text-rose-700 hover:bg-rose-50"
                >
                  <Trash2 class="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label for="story-year-{idx}" class="block text-xs font-semibold text-stone-700 mb-1">
                  Tahun / Waktu
                </label>
                <input
                  id="story-year-{idx}"
                  type="text"
                  value={item.year}
                  oninput={(e) => updateStory(idx, "year", (e.currentTarget as HTMLInputElement).value)}
                  placeholder="Contoh: 2022 atau Mei 2025"
                  class="w-full min-h-[44px] px-3.5 py-2 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900"
                />
              </div>

              <div class="sm:col-span-2">
                <label for="story-title-{idx}" class="block text-xs font-semibold text-stone-700 mb-1">
                  Judul Momen
                </label>
                <input
                  id="story-title-{idx}"
                  type="text"
                  value={item.title}
                  oninput={(e) => updateStory(idx, "title", (e.currentTarget as HTMLInputElement).value)}
                  placeholder="Contoh: Pertama Kali Bertemu"
                  class="w-full min-h-[44px] px-3.5 py-2 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900"
                />
              </div>
            </div>

            <div>
              <label for="story-desc-{idx}" class="block text-xs font-semibold text-stone-700 mb-1">
                Cerita Singkat
              </label>
              <textarea
                id="story-desc-{idx}"
                rows="2"
                value={item.description}
                oninput={(e) => updateStory(idx, "description", (e.currentTarget as HTMLTextAreaElement).value)}
                placeholder="Ceritakan secara singkat dan hangat..."
                class="w-full px-3.5 py-2 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900 resize-y"
              ></textarea>
            </div>
          </div>
        {/each}
      </div>
    {/if}
  </section>

  <!-- 2. Galeri Foto Prewedding -->
  <section class="bg-[#fefefe] rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-5">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h2 class="text-base font-bold text-stone-900 flex items-center gap-2">
          <ImageIcon class="w-4 h-4 text-[#735d33]" aria-hidden="true" />
          <span>Galeri Foto Prewedding ({gallery.length}/20)</span>
        </h2>
        <p class="text-sm text-stone-600 mt-0.5">
          Unggah beberapa foto sekaligus dari perangkat Anda atau tempel tautan foto publik.
        </p>
      </div>

      <div>
        <input
          bind:this={galleryFileEl}
          id="gallery-multi-upload"
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          onchange={handleUploadGalleryFiles}
          class="sr-only"
        />
        <label
          for="gallery-multi-upload"
          class="wp-tactile min-h-[44px] px-4 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer {isUploadingGallery || gallery.length >= 20
            ? 'opacity-50 pointer-events-none'
            : ''}"
        >
          {#if isUploadingGallery}
            <Loader2 class="w-4 h-4 animate-spin" aria-hidden="true" />
            <span>Mengunggah...</span>
          {:else}
            <Upload class="w-4 h-4" aria-hidden="true" />
            <span>Unggah Foto Galeri</span>
          {/if}
        </label>
      </div>
    </div>

    <!-- Tambah via URL -->
    <div class="p-4 rounded-xl bg-stone-50 border border-stone-200 grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2.5 items-end">
      <div>
        <label for="newGalleryUrl" class="block text-xs font-semibold text-stone-700 mb-1">
          Atau Tambah lewat URL Foto
        </label>
        <input
          id="newGalleryUrl"
          type="url"
          bind:value={newPhotoUrl}
          placeholder="https://.../foto.jpg"
          class="w-full min-h-[44px] px-3.5 py-2 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900"
        />
      </div>
      <div>
        <label for="newGalleryCaption" class="block text-xs font-semibold text-stone-700 mb-1">
          Keterangan Foto (Opsional)
        </label>
        <input
          id="newGalleryCaption"
          type="text"
          bind:value={newPhotoCaption}
          placeholder="Contoh: Sesi prewedding di Bromo"
          class="w-full min-h-[44px] px-3.5 py-2 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900"
        />
      </div>
      <button
        type="button"
        onclick={addGalleryByUrl}
        disabled={!newPhotoUrl.trim() || gallery.length >= 20}
        class="min-h-[44px] px-4 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 text-stone-800 text-xs font-semibold disabled:opacity-50"
      >
        Tambah URL
      </button>
    </div>

    {#if gallery.length === 0}
      <div class="p-6 rounded-xl border border-dashed border-stone-300 text-center text-sm text-stone-600">
        Belum ada foto galeri. Bagian galeri akan otomatis disembunyikan hingga Anda menambahkan foto.
      </div>
    {:else}
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {#each gallery as photo, idx (photo.id)}
          <div class="rounded-2xl border border-stone-200 bg-white overflow-hidden flex flex-col">
            <div class="aspect-[4/3] bg-stone-100 relative overflow-hidden">
              <img
                src={photo.url}
                alt={photo.caption || `Galeri ${idx + 1}`}
                class="w-full h-full object-cover"
              />
              <button
                type="button"
                onclick={() => removePhoto(idx)}
                aria-label="Hapus foto {idx + 1}"
                class="absolute top-2 right-2 min-h-[36px] min-w-[36px] rounded-xl bg-white/90 hover:bg-rose-50 text-rose-700 border border-stone-200 inline-flex items-center justify-center shadow-sm"
              >
                <Trash2 class="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div class="p-3">
              <input
                type="text"
                value={photo.caption || ""}
                oninput={(e) => updatePhotoCaption(idx, (e.currentTarget as HTMLInputElement).value)}
                placeholder="Tambahkan keterangan foto..."
                class="w-full min-h-[38px] px-2.5 py-1.5 rounded-lg border border-stone-200 bg-stone-50 text-xs text-stone-900"
              />
            </div>
          </div>
        {/each}
      </div>
    {/if}
  </section>
</div>
