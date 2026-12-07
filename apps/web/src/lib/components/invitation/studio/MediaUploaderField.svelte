<script lang="ts">
  import Upload from "lucide-svelte/icons/upload";
  import Trash2 from "lucide-svelte/icons/trash-2";
  import Loader2 from "lucide-svelte/icons/loader-2";
  import Music from "lucide-svelte/icons/music";
  import ImageIcon from "lucide-svelte/icons/image";

  interface Props {
    id: string;
    label: string;
    helperText?: string;
    weddingId: string;
    kind?: "image" | "audio";
    value: string;
    placeholder?: string;
    onChange: (nextUrl: string, originalFileName?: string) => void;
    onError?: (msg: string) => void;
  }

  let {
    id,
    label,
    helperText = "",
    weddingId,
    kind = "image",
    value,
    placeholder = "https://... atau unggah dari perangkat",
    onChange,
    onError,
  }: Props = $props();

  let isUploading = $state(false);
  let fileInputEl = $state<HTMLInputElement | null>(null);

  const acceptAttr = $derived(
    kind === "audio"
      ? "audio/mpeg,audio/mp4,audio/ogg,audio/wav,.mp3,.m4a,.ogg,.wav"
      : "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp",
  );

  async function handleFileSelect(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    isUploading = true;
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("kind", kind);

      const res = await fetch(`/api/weddings/${weddingId}/invitation/upload`, {
        method: "POST",
        body: formData,
      });
      const json = await res.json();

      if (res.ok && json.data?.url) {
        onChange(json.data.url, file.name);
      } else {
        onError?.(json.error?.message || "Gagal mengunggah file.");
      }
    } catch {
      onError?.("Terjadi kesalahan saat mengunggah file.");
    } finally {
      isUploading = false;
      if (fileInputEl) fileInputEl.value = "";
    }
  }
</script>

<div class="space-y-2">
  <label for={id} class="block text-sm font-semibold text-stone-800">
    {label}
  </label>

  <div class="flex flex-col sm:flex-row gap-2">
    <input
      {id}
      type="text"
      {value}
      oninput={(e) => onChange((e.currentTarget as HTMLInputElement).value)}
      {placeholder}
      class="flex-1 min-h-[44px] px-3.5 py-2.5 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900/15 focus:border-stone-900"
    />

    <div class="flex items-center gap-2 shrink-0">
      <input
        bind:this={fileInputEl}
        type="file"
        accept={acceptAttr}
        onchange={handleFileSelect}
        class="sr-only"
        id="{id}-file"
      />
      <label
        for="{id}-file"
        class="wp-tactile min-h-[44px] px-4 py-2 rounded-xl border border-stone-300 bg-stone-50 hover:bg-stone-100 text-stone-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer {isUploading
          ? 'opacity-60 pointer-events-none'
          : ''}"
      >
        {#if isUploading}
          <Loader2 class="w-4 h-4 animate-spin" aria-hidden="true" />
          <span>Mengunggah...</span>
        {:else}
          <Upload class="w-4 h-4 text-[#735d33]" aria-hidden="true" />
          <span>{kind === "audio" ? "Unggah Audio" : "Unggah Foto"}</span>
        {/if}
      </label>

      {#if value}
        <button
          type="button"
          onclick={() => onChange("")}
          aria-label="Hapus {label}"
          class="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-stone-200 bg-white hover:bg-rose-50 text-rose-700"
        >
          <Trash2 class="w-4 h-4" aria-hidden="true" />
        </button>
      {/if}
    </div>
  </div>

  {#if helperText}
    <p class="text-xs text-stone-600">{helperText}</p>
  {/if}

  {#if value}
    {#if kind === "image"}
      <div class="mt-2 inline-flex items-center gap-3 p-2 rounded-xl border border-stone-200 bg-stone-50">
        <img
          src={value}
          alt="Pratinjau {label}"
          class="w-16 h-16 rounded-lg object-cover border border-stone-200 bg-white"
        />
        <div class="text-xs text-stone-700 pr-2">
          <div class="font-semibold flex items-center gap-1 text-stone-900">
            <ImageIcon class="w-3.5 h-3.5 text-[#735d33]" aria-hidden="true" />
            <span>Foto terpasang</span>
          </div>
          <p class="text-stone-600 truncate max-w-[180px] sm:max-w-[260px]">{value}</p>
        </div>
      </div>
    {:else}
      <div class="mt-2 p-3 rounded-xl border border-stone-200 bg-stone-50 space-y-2">
        <div class="text-xs font-semibold text-stone-800 flex items-center gap-1.5">
          <Music class="w-3.5 h-3.5 text-[#735d33]" aria-hidden="true" />
          <span>Coba dengar musik latar (hanya tampil di editor)</span>
        </div>
        <audio controls src={value} class="w-full h-10"></audio>
      </div>
    {/if}
  {/if}
</div>
