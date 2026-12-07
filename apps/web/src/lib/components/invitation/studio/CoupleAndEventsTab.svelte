<script lang="ts">
  import type { InvitationEvent } from "@wedding/shared-types";
  import MediaUploaderField from "./MediaUploaderField.svelte";
  import Heart from "lucide-svelte/icons/heart";
  import Calendar from "lucide-svelte/icons/calendar";
  import Plus from "lucide-svelte/icons/plus";
  import Trash2 from "lucide-svelte/icons/trash-2";
  import Shirt from "lucide-svelte/icons/shirt";

  interface Props {
    weddingId: string;
    defaultDate: string;
    defaultCity: string;
    groomFullName: string;
    groomParents: string;
    groomPhotoUrl: string;
    groomInstagram: string;
    brideFullName: string;
    brideParents: string;
    bridePhotoUrl: string;
    brideInstagram: string;
    events: InvitationEvent[];
    dressCode: string;
    onUpdate: (patch: Record<string, any>) => void;
    onError: (msg: string) => void;
  }

  let {
    weddingId,
    defaultDate,
    defaultCity,
    groomFullName,
    groomParents,
    groomPhotoUrl,
    groomInstagram,
    brideFullName,
    brideParents,
    bridePhotoUrl,
    brideInstagram,
    events,
    dressCode,
    onUpdate,
    onError,
  }: Props = $props();

  function updateEvent(index: number, field: keyof InvitationEvent, value: string) {
    const next = events.map((ev, i) => (i === index ? { ...ev, [field]: value } : ev));
    onUpdate({ events: next });
  }

  function addEvent() {
    const next: InvitationEvent = {
      id: `ev-${Date.now()}`,
      title: events.length === 0 ? "Akad Nikah" : events.length === 1 ? "Resepsi Pernikahan" : "Ngunduh Mantu",
      date: defaultDate || new Date().toISOString().split("T")[0],
      startTime: "10:00",
      endTime: "13:00",
      timezone: "WIB",
      venueName: "",
      address: defaultCity || "",
      mapsUrl: "",
      note: "",
    };
    onUpdate({ events: [...events, next] });
  }

  function removeEvent(index: number) {
    onUpdate({ events: events.filter((_, i) => i !== index) });
  }
</script>

<div class="space-y-6">
  <!-- 1. Profil Mempelai -->
  <section class="bg-[#fefefe] rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-5">
    <div>
      <h2 class="text-base font-bold text-stone-900 flex items-center gap-2">
        <Heart class="w-4 h-4 text-[#735d33]" aria-hidden="true" />
        <span>Profil Mempelai Pria &amp; Wanita</span>
      </h2>
      <p class="text-sm text-stone-600 mt-0.5">
        Nama panggilan utama mengikuti Pengaturan Acara. Di sini Anda bisa melengkapi nama lengkap beserta gelar, nama orang tua, foto, dan Instagram.
      </p>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Mempelai Pria -->
      <div class="p-4 sm:p-5 rounded-2xl border border-stone-200 bg-[#faf6ed]/60 space-y-4">
        <h3 class="text-sm font-bold text-stone-900 border-b border-stone-200 pb-2">
          Mempelai Pria
        </h3>

        <div>
          <label for="groomFullName" class="block text-sm font-semibold text-stone-800 mb-1.5">
            Nama Lengkap &amp; Gelar
          </label>
          <input
            id="groomFullName"
            type="text"
            value={groomFullName}
            oninput={(e) => onUpdate({ groomFullName: (e.currentTarget as HTMLInputElement).value })}
            placeholder="Contoh: Ahmad Pratama, S.Kom."
            class="w-full min-h-[44px] px-3.5 py-2.5 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900"
          />
        </div>

        <div>
          <label for="groomParents" class="block text-sm font-semibold text-stone-800 mb-1.5">
            Keterangan Orang Tua
          </label>
          <input
            id="groomParents"
            type="text"
            value={groomParents}
            oninput={(e) => onUpdate({ groomParents: (e.currentTarget as HTMLInputElement).value })}
            placeholder="Putra pertama dari Bapak ... & Ibu ..."
            class="w-full min-h-[44px] px-3.5 py-2.5 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900"
          />
        </div>

        <div>
          <label for="groomInstagram" class="block text-sm font-semibold text-stone-800 mb-1.5">
            Instagram (Opsional)
          </label>
          <input
            id="groomInstagram"
            type="text"
            value={groomInstagram}
            oninput={(e) => onUpdate({ groomInstagram: (e.currentTarget as HTMLInputElement).value })}
            placeholder="username tanpa @"
            class="w-full min-h-[44px] px-3.5 py-2.5 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900"
          />
        </div>

        <MediaUploaderField
          id="groomPhotoUrl"
          label="Foto Mempelai Pria (Opsional)"
          {weddingId}
          kind="image"
          value={groomPhotoUrl}
          onChange={(url) => onUpdate({ groomPhotoUrl: url })}
          {onError}
        />
      </div>

      <!-- Mempelai Wanita -->
      <div class="p-4 sm:p-5 rounded-2xl border border-stone-200 bg-[#faf6ed]/60 space-y-4">
        <h3 class="text-sm font-bold text-stone-900 border-b border-stone-200 pb-2">
          Mempelai Wanita
        </h3>

        <div>
          <label for="brideFullName" class="block text-sm font-semibold text-stone-800 mb-1.5">
            Nama Lengkap &amp; Gelar
          </label>
          <input
            id="brideFullName"
            type="text"
            value={brideFullName}
            oninput={(e) => onUpdate({ brideFullName: (e.currentTarget as HTMLInputElement).value })}
            placeholder="Contoh: Nadia Kusuma, S.E."
            class="w-full min-h-[44px] px-3.5 py-2.5 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900"
          />
        </div>

        <div>
          <label for="brideParents" class="block text-sm font-semibold text-stone-800 mb-1.5">
            Keterangan Orang Tua
          </label>
          <input
            id="brideParents"
            type="text"
            value={brideParents}
            oninput={(e) => onUpdate({ brideParents: (e.currentTarget as HTMLInputElement).value })}
            placeholder="Putri kedua dari Bapak ... & Ibu ..."
            class="w-full min-h-[44px] px-3.5 py-2.5 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900"
          />
        </div>

        <div>
          <label for="brideInstagram" class="block text-sm font-semibold text-stone-800 mb-1.5">
            Instagram (Opsional)
          </label>
          <input
            id="brideInstagram"
            type="text"
            value={brideInstagram}
            oninput={(e) => onUpdate({ brideInstagram: (e.currentTarget as HTMLInputElement).value })}
            placeholder="username tanpa @"
            class="w-full min-h-[44px] px-3.5 py-2.5 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900"
          />
        </div>

        <MediaUploaderField
          id="bridePhotoUrl"
          label="Foto Mempelai Wanita (Opsional)"
          {weddingId}
          kind="image"
          value={bridePhotoUrl}
          onChange={(url) => onUpdate({ bridePhotoUrl: url })}
          {onError}
        />
      </div>
    </div>
  </section>

  <!-- 2. Rangkaian Acara -->
  <section class="bg-[#fefefe] rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-5">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h2 class="text-base font-bold text-stone-900 flex items-center gap-2">
          <Calendar class="w-4 h-4 text-[#735d33]" aria-hidden="true" />
          <span>Rangkaian Acara (Akad, Resepsi, dll.)</span>
        </h2>
        <p class="text-sm text-stone-600 mt-0.5">
          Acara pertama digunakan sebagai acuan hitung mundur Hari H di halaman undangan.
        </p>
      </div>

      <button
        type="button"
        onclick={addEvent}
        disabled={events.length >= 6}
        class="wp-tactile min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold disabled:opacity-50"
      >
        <Plus class="w-4 h-4" aria-hidden="true" />
        <span>Tambah Sesi Acara</span>
      </button>
    </div>

    {#if events.length === 0}
      <div class="p-6 rounded-xl border border-dashed border-stone-300 text-center text-sm text-stone-600">
        Belum ada jadwal acara. Tekan "Tambah Sesi Acara" untuk menambahkan Akad Nikah atau Resepsi.
      </div>
    {:else}
      <div class="space-y-4">
        {#each events as ev, idx (ev.id)}
          <div class="p-4 sm:p-5 rounded-2xl border border-stone-200 bg-stone-50/70 space-y-4">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-bold text-[#735d33]">Acara {idx + 1}</span>
              <button
                type="button"
                onclick={() => removeEvent(idx)}
                aria-label="Hapus acara {ev.title}"
                class="min-h-[38px] inline-flex items-center gap-1 px-2.5 rounded-lg text-xs font-semibold text-rose-700 hover:bg-rose-50"
              >
                <Trash2 class="w-3.5 h-3.5" aria-hidden="true" />
                <span>Hapus</span>
              </button>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label for="ev-title-{idx}" class="block text-xs font-semibold text-stone-700 mb-1">
                  Nama Acara
                </label>
                <input
                  id="ev-title-{idx}"
                  type="text"
                  value={ev.title}
                  oninput={(e) => updateEvent(idx, "title", (e.currentTarget as HTMLInputElement).value)}
                  placeholder="Akad Nikah / Resepsi"
                  class="w-full min-h-[44px] px-3.5 py-2 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900"
                />
              </div>

              <div>
                <label for="ev-date-{idx}" class="block text-xs font-semibold text-stone-700 mb-1">
                  Tanggal
                </label>
                <input
                  id="ev-date-{idx}"
                  type="date"
                  value={ev.date}
                  oninput={(e) => updateEvent(idx, "date", (e.currentTarget as HTMLInputElement).value)}
                  class="w-full min-h-[44px] px-3.5 py-2 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900"
                />
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label for="ev-start-{idx}" class="block text-xs font-semibold text-stone-700 mb-1">
                  Jam Mulai
                </label>
                <input
                  id="ev-start-{idx}"
                  type="time"
                  value={ev.startTime}
                  oninput={(e) => updateEvent(idx, "startTime", (e.currentTarget as HTMLInputElement).value)}
                  class="w-full min-h-[44px] px-3.5 py-2 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900"
                />
              </div>

              <div>
                <label for="ev-end-{idx}" class="block text-xs font-semibold text-stone-700 mb-1">
                  Jam Selesai (atau ketik "Selesai")
                </label>
                <input
                  id="ev-end-{idx}"
                  type="text"
                  value={ev.endTime || ""}
                  oninput={(e) => updateEvent(idx, "endTime", (e.currentTarget as HTMLInputElement).value)}
                  placeholder="14:00 atau Selesai"
                  class="w-full min-h-[44px] px-3.5 py-2 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900"
                />
              </div>

              <div>
                <label for="ev-tz-{idx}" class="block text-xs font-semibold text-stone-700 mb-1">
                  Zona Waktu
                </label>
                <select
                  id="ev-tz-{idx}"
                  value={ev.timezone}
                  onchange={(e) => updateEvent(idx, "timezone", (e.currentTarget as HTMLSelectElement).value)}
                  class="w-full min-h-[44px] px-3.5 py-2 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900"
                >
                  <option value="WIB">WIB</option>
                  <option value="WITA">WITA</option>
                  <option value="WIT">WIT</option>
                </select>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label for="ev-venue-{idx}" class="block text-xs font-semibold text-stone-700 mb-1">
                  Nama Gedung / Tempat
                </label>
                <input
                  id="ev-venue-{idx}"
                  type="text"
                  value={ev.venueName}
                  oninput={(e) => updateEvent(idx, "venueName", (e.currentTarget as HTMLInputElement).value)}
                  placeholder="Contoh: Masjid Agung / Hotel Majapahit"
                  class="w-full min-h-[44px] px-3.5 py-2 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900"
                />
              </div>

              <div>
                <label for="ev-maps-{idx}" class="block text-xs font-semibold text-stone-700 mb-1">
                  Tautan Google Maps (Opsional)
                </label>
                <input
                  id="ev-maps-{idx}"
                  type="url"
                  value={ev.mapsUrl || ""}
                  oninput={(e) => updateEvent(idx, "mapsUrl", (e.currentTarget as HTMLInputElement).value)}
                  placeholder="https://maps.app.goo.gl/..."
                  class="w-full min-h-[44px] px-3.5 py-2 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900"
                />
              </div>
            </div>

            <div>
              <label for="ev-address-{idx}" class="block text-xs font-semibold text-stone-700 mb-1">
                Alamat Lengkap
              </label>
              <textarea
                id="ev-address-{idx}"
                rows="2"
                value={ev.address}
                oninput={(e) => updateEvent(idx, "address", (e.currentTarget as HTMLTextAreaElement).value)}
                placeholder="Jl. Merdeka No. 10, Surabaya"
                class="w-full px-3.5 py-2 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900 resize-y"
              ></textarea>
            </div>

            <div>
              <label for="ev-note-{idx}" class="block text-xs font-semibold text-stone-700 mb-1">
                Catatan Tambahan (Opsional)
              </label>
              <input
                id="ev-note-{idx}"
                type="text"
                value={ev.note || ""}
                oninput={(e) => updateEvent(idx, "note", (e.currentTarget as HTMLInputElement).value)}
                placeholder="Contoh: Khidmat untuk keluarga inti dan kerabat dekat"
                class="w-full min-h-[44px] px-3.5 py-2 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900"
              />
            </div>
          </div>
        {/each}
      </div>
    {/if}

    <!-- Dress Code -->
    <div class="pt-3 border-t border-stone-100">
      <label for="dressCodeInput" class="block text-sm font-semibold text-stone-800 mb-1.5 flex items-center gap-1.5">
        <Shirt class="w-4 h-4 text-[#735d33]" aria-hidden="true" />
        <span>Nuansa Busana / Dress Code (Opsional)</span>
      </label>
      <input
        id="dressCodeInput"
        type="text"
        value={dressCode}
        oninput={(e) => onUpdate({ dressCode: (e.currentTarget as HTMLInputElement).value })}
        placeholder="Contoh: Batik rapi atau busana bernuansa gading, krem, dan hijau sage"
        class="w-full min-h-[44px] px-3.5 py-2.5 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900"
      />
    </div>
  </section>
</div>
