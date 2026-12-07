<script lang="ts">
  import type { InvitationTheme } from "@wedding/shared-types";
  import { THEME_LIST } from "../themes";
  import MediaUploaderField from "./MediaUploaderField.svelte";
  import Check from "lucide-svelte/icons/check";
  import Palette from "lucide-svelte/icons/palette";
  import Music from "lucide-svelte/icons/music";
  import BookOpen from "lucide-svelte/icons/book-open";

  interface Props {
    weddingId: string;
    theme: InvitationTheme;
    coverPhotoUrl: string;
    heroPhotoUrl: string;
    musicUrl: string;
    musicTitle: string;
    openingGreeting: string;
    quoteText: string;
    quoteSource: string;
    onUpdate: (patch: Record<string, any>) => void;
    onError: (msg: string) => void;
  }

  let {
    weddingId,
    theme,
    coverPhotoUrl,
    heroPhotoUrl,
    musicUrl,
    musicTitle,
    openingGreeting,
    quoteText,
    quoteSource,
    onUpdate,
    onError,
  }: Props = $props();

  const quotePresets = [
    {
      label: "QS. Ar-Rum: 21",
      source: "QS. Ar-Rum: 21",
      text: "Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan hidup dari jenismu sendiri, supaya kamu merasa tenteram kepadanya, dan dijadikan-Nya di antaramu rasa kasih dan sayang.",
    },
    {
      label: "Kutipan Umum Romantis",
      source: "Doa Restu Keluarga",
      text: "Dua hati yang dipertemukan dalam waktu yang tepat, berjanji untuk saling menjaga, bertumbuh, dan menua bersama dalam kasih sayang.",
    },
    {
      label: "1 Korintus 13:4-7",
      source: "1 Korintus 13:4-7",
      text: "Kasih itu sabar, kasih itu murah hati. Ia menutupi segala sesuatu, percaya segala sesuatu, mengharapkan segala sesuatu, sabar menanggung segala sesuatu.",
    },
  ];
</script>

<div class="space-y-6">
  <!-- 1. Pilihan 3 Tema Kurasi -->
  <section class="bg-[#fefefe] rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-4">
    <div>
      <h2 class="text-base font-bold text-stone-900 flex items-center gap-2">
        <Palette class="w-4 h-4 text-[#735d33]" aria-hidden="true" />
        <span>Pilih Tema Visual Undangan</span>
      </h2>
      <p class="text-sm text-stone-600 mt-0.5">
        Ketiga tema dirancang khusus agar tetap memukau baik dengan foto prewedding maupun dengan monogram inisial pasangan.
      </p>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      {#each THEME_LIST as item (item.id)}
        {@const selected = theme === item.id}
        <button
          type="button"
          onclick={() => onUpdate({ theme: item.id })}
          class="wp-tactile text-left rounded-2xl border p-4 space-y-3 transition-colors {selected
            ? 'border-stone-900 bg-amber-50/40 ring-2 ring-stone-900/15'
            : 'border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50/50'}"
        >
          <!-- Mini Stationery Preview Strip -->
          <div
            class="h-24 rounded-xl border p-3 flex flex-col justify-between relative overflow-hidden"
            style="background-color: {item.id === 'javanese_heritage' ? '#261810' : item.swatches[0]}; border-color: {item.swatches[3]}55; background-image: {item.id === 'botanical_ivory'
              ? 'radial-gradient(circle at 12% 18%, rgba(169,186,166,0.35), transparent 60%), radial-gradient(circle at 88% 82%, rgba(214,187,134,0.32), transparent 60%)'
              : item.id === 'royal_emerald'
                ? 'radial-gradient(circle at 50% 30%, rgba(35,86,68,0.65), transparent 65%), radial-gradient(circle at 85% 20%, rgba(214,184,123,0.22), transparent 55%)'
                : 'radial-gradient(circle at 50% 40%, rgba(186,142,76,0.32), transparent 65%)'};"
          >
            <div class="flex items-center justify-between relative z-10">
              <div class="flex items-center gap-1">
                {#each item.swatches as hex}
                  <span
                    class="w-3.5 h-3.5 rounded-full border border-black/15"
                    style="background-color: {hex};"
                  ></span>
                {/each}
              </div>
              {#if selected}
                <span class="w-6 h-6 rounded-full bg-stone-900 text-white inline-flex items-center justify-center">
                  <Check class="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              {/if}
            </div>
            <div
              class="text-lg leading-tight relative z-10"
              style="font-family: {item.displayFont}; color: {item.isDark || item.id === 'javanese_heritage' ? '#f5eee0' : item.swatches[2]};"
            >
              Ahmad &amp; Nadia
            </div>
          </div>

          <div class="space-y-1">
            <div class="text-sm font-bold text-stone-900">{item.name}</div>
            <div class="text-xs font-medium text-[#735d33]">{item.tagline}</div>
            <p class="text-xs text-stone-600 leading-relaxed">{item.description}</p>
          </div>
        </button>
      {/each}
    </div>
  </section>

  <!-- 2. Foto Sampul & Foto Utama -->
  <section class="bg-[#fefefe] rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-5">
    <div>
      <h2 class="text-base font-bold text-stone-900">Foto Sampul &amp; Foto Utama</h2>
      <p class="text-sm text-stone-600 mt-0.5">
        Opsional. Jika dikosongkan, undangan otomatis menampilkan bingkai monogram inisial pasangan yang serasi dengan tema.
      </p>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <MediaUploaderField
        id="coverPhotoInput"
        label="Foto Sampul Pembuka (Cover)"
        helperText="Disarankan foto potret (vertikal) resolusi tajam. Format JPG, PNG, atau WebP."
        {weddingId}
        kind="image"
        value={coverPhotoUrl}
        onChange={(url) => onUpdate({ coverPhotoUrl: url })}
        {onError}
      />

      <MediaUploaderField
        id="heroPhotoInput"
        label="Foto Utama Bagian Atas (Hero)"
        helperText="Tampil di dalam bingkai lengkung setelah tamu menekan Buka Undangan."
        {weddingId}
        kind="image"
        value={heroPhotoUrl}
        onChange={(url) => onUpdate({ heroPhotoUrl: url })}
        {onError}
      />
    </div>
  </section>

  <!-- 3. Musik Latar -->
  <section class="bg-[#fefefe] rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-4">
    <div>
      <h2 class="text-base font-bold text-stone-900 flex items-center gap-2">
        <Music class="w-4 h-4 text-[#735d33]" aria-hidden="true" />
        <span>Musik Latar (Backsound)</span>
      </h2>
      <p class="text-sm text-stone-600 mt-0.5">
        Musik akan otomatis berputar lembut saat tamu menekan tombol Buka Undangan, tanpa tombol melayang yang mengganggu layar.
      </p>
    </div>

    <MediaUploaderField
      id="musicUrlInput"
      label="File atau Tautan Audio Musik"
      helperText="Unggah MP3, M4A, OGG, atau WAV (maks 12 MB), atau tempel tautan file audio langsung."
      {weddingId}
      kind="audio"
      value={musicUrl}
      placeholder="https://.../lagu-pernikahan.mp3 atau unggah file audio"
      onChange={(url, fileName) =>
        onUpdate({
          musicUrl: url,
          ...(fileName && !musicTitle
            ? { musicTitle: fileName.replace(/\.[^.]+$/, "") }
            : {}),
        })}
      {onError}
    />

    <div>
      <label for="musicTitleInput" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Judul Lagu (Catatan Internal)
      </label>
      <input
        id="musicTitleInput"
        type="text"
        value={musicTitle}
        oninput={(e) => onUpdate({ musicTitle: (e.currentTarget as HTMLInputElement).value })}
        placeholder="Contoh: Payung Teduh - Akad (Instrumental)"
        class="w-full sm:max-w-md min-h-[44px] px-3.5 py-2.5 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900"
      />
    </div>
  </section>

  <!-- 4. Salam & Kutipan Pembuka -->
  <section class="bg-[#fefefe] rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-4">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
      <div>
        <h2 class="text-base font-bold text-stone-900 flex items-center gap-2">
          <BookOpen class="w-4 h-4 text-[#735d33]" aria-hidden="true" />
          <span>Salam &amp; Ayat / Kutipan Pembuka</span>
        </h2>
        <p class="text-sm text-stone-600 mt-0.5">
          Pilih contoh kutipan siap pakai atau tuliskan kalimat pembuka pilihan Anda sendiri.
        </p>
      </div>
    </div>

    <div class="flex flex-wrap gap-2">
      {#each quotePresets as preset}
        <button
          type="button"
          onclick={() => onUpdate({ quoteText: preset.text, quoteSource: preset.source })}
          class="min-h-[38px] px-3 py-1.5 rounded-xl border border-stone-200 bg-stone-50 hover:bg-amber-50 hover:border-amber-300 text-xs font-semibold text-stone-800"
        >
          Pakai: {preset.label}
        </button>
      {/each}
    </div>

    <div>
      <label for="openingGreetingInput" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Salam Pembuka
      </label>
      <input
        id="openingGreetingInput"
        type="text"
        value={openingGreeting}
        oninput={(e) => onUpdate({ openingGreeting: (e.currentTarget as HTMLInputElement).value })}
        placeholder="Contoh: Assalamu'alaikum Warahmatullahi Wabarakatuh"
        class="w-full min-h-[44px] px-3.5 py-2.5 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900"
      />
    </div>

    <div>
      <label for="quoteTextInput" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Isi Ayat atau Kutipan
      </label>
      <textarea
        id="quoteTextInput"
        rows="3"
        value={quoteText}
        oninput={(e) => onUpdate({ quoteText: (e.currentTarget as HTMLTextAreaElement).value })}
        placeholder="Tuliskan ayat suci atau kutipan doa..."
        class="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900 resize-y"
      ></textarea>
    </div>

    <div>
      <label for="quoteSourceInput" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Sumber Kutipan
      </label>
      <input
        id="quoteSourceInput"
        type="text"
        value={quoteSource}
        oninput={(e) => onUpdate({ quoteSource: (e.currentTarget as HTMLInputElement).value })}
        placeholder="Contoh: QS. Ar-Rum: 21"
        class="w-full sm:max-w-md min-h-[44px] px-3.5 py-2.5 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900"
      />
    </div>
  </section>
</div>
