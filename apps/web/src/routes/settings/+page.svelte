<script lang="ts">
  import { invalidateAll } from "$app/navigation";
  import { formatDateId, formatRupiah } from "@wedding/shared-utils";
  import PageHeader from "$lib/components/ui/PageHeader.svelte";
  import ToastBanner from "$lib/components/ui/ToastBanner.svelte";
  import HelpHint from "$lib/components/ui/HelpHint.svelte";
  import CurrencyInput from "$lib/components/CurrencyInput.svelte";
  import Heart from "lucide-svelte/icons/heart";
  import Calendar from "lucide-svelte/icons/calendar";
  import MapPin from "lucide-svelte/icons/map-pin";
  import User from "lucide-svelte/icons/user";
  import Lock from "lucide-svelte/icons/lock";
  import Loader2 from "lucide-svelte/icons/loader-2";
  import Save from "lucide-svelte/icons/save";

  let { data } = $props();

  let groomName = $state("");
  let brideName = $state("");
  let weddingDate = $state("");
  let venueCity = $state("");
  let totalPlannedBudget = $state(0);
  let contingencyPercentage = $state(10);
  let rsvpDeadline = $state<string | null>(null);

  let isSavingWedding = $state(false);
  let weddingSuccessMsg = $state("");
  let weddingErrorMsg = $state("");

  let userName = $state("");
  let userPhone = $state("");
  let currentPassword = $state("");
  let newPassword = $state("");
  let confirmNewPassword = $state("");

  $effect(() => {
    groomName = data.wedding.groomName;
    brideName = data.wedding.brideName;
    weddingDate = data.wedding.weddingDate;
    venueCity = data.wedding.venueCity;
    totalPlannedBudget = data.wedding.totalPlannedBudget;
    contingencyPercentage = data.wedding.contingencyPercentage;
    rsvpDeadline = data.wedding.rsvpDeadline;
    userName = data.user.name;
    userPhone = data.user.phone || "";
  });

  let isSavingUser = $state(false);
  let userSuccessMsg = $state("");
  let userErrorMsg = $state("");

  async function handleUpdateWedding(e: SubmitEvent) {
    e.preventDefault();
    isSavingWedding = true;
    weddingSuccessMsg = "";
    weddingErrorMsg = "";

    try {
      const res = await fetch(`/api/weddings/${data.weddingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          groomName: groomName.trim(),
          brideName: brideName.trim(),
          weddingDate: weddingDate || undefined,
          venueCity: venueCity.trim() || undefined,
          totalPlannedBudget: Number(totalPlannedBudget),
          contingencyPercentage: Number(contingencyPercentage),
          rsvpDeadline: rsvpDeadline || null,
        }),
      });

      const json = await res.json();
      if (res.ok && !json.error) {
        weddingSuccessMsg = "Data acara pernikahan berhasil disimpan.";
        await invalidateAll();
      } else {
        weddingErrorMsg =
          json.error?.message ||
          (json.error?.details && json.error.details[0]?.message) ||
          json.error ||
          "Gagal memperbarui data pernikahan.";
      }
    } catch (err: any) {
      weddingErrorMsg = err?.message || "Terjadi kesalahan saat menyimpan.";
    } finally {
      isSavingWedding = false;
    }
  }

  async function handleUpdateUser(e: SubmitEvent) {
    e.preventDefault();
    isSavingUser = true;
    userSuccessMsg = "";
    userErrorMsg = "";

    if (newPassword && newPassword !== confirmNewPassword) {
      userErrorMsg = "Konfirmasi kata sandi baru belum cocok.";
      isSavingUser = false;
      return;
    }

    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: userName.trim(),
          phone: userPhone.trim() || null,
          currentPassword: currentPassword || undefined,
          newPassword: newPassword || undefined,
        }),
      });

      const json = await res.json();
      if (res.ok) {
        userSuccessMsg = "Profil akun Anda berhasil diperbarui.";
        currentPassword = "";
        newPassword = "";
        confirmNewPassword = "";
        await invalidateAll();
      } else {
        userErrorMsg =
          json.error?.message ||
          (json.error?.details && json.error.details[0]?.message) ||
          "Gagal memperbarui profil akun.";
      }
    } catch (err: any) {
      userErrorMsg = err?.message || "Terjadi kesalahan saat menyimpan akun.";
    } finally {
      isSavingUser = false;
    }
  }
</script>

<svelte:head>
  <title>Pengaturan - Perencana Pernikahan</title>
</svelte:head>

<div class="space-y-6 max-w-5xl mx-auto">
  <PageHeader
    title="Pengaturan Pernikahan & Akun"
    description="Atur nama pasangan, tanggal Hari H, lokasi acara, target biaya, dan informasi akun Anda."
  />

  <!-- Pratinjau Nama & Tanggal -->
  <section class="bg-[#fefefe] rounded-2xl p-5 border border-stone-200 space-y-3">
    <p class="text-xs font-semibold text-stone-600">
      Tampilan pada aplikasi dan undangan tamu
    </p>
    <div class="bg-[#faf6ed] p-4 sm:p-5 rounded-xl border border-stone-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
      <div class="space-y-1">
        <div class="inline-flex items-center gap-1.5 text-xs font-semibold text-[#735d33]">
          <Heart class="w-4 h-4" aria-hidden="true" />
          <span>Pasangan Calon Pengantin</span>
        </div>
        <h2 class="text-xl sm:text-2xl font-serif font-bold text-stone-900">
          {groomName || "Mempelai Pria"} & {brideName || "Mempelai Wanita"}
        </h2>
        <div class="flex flex-wrap items-center gap-3 text-sm text-stone-700 pt-0.5">
          <span class="inline-flex items-center gap-1.5">
            <Calendar class="w-4 h-4 text-stone-600" aria-hidden="true" />
            {weddingDate ? formatDateId(new Date(weddingDate)) : "Tanggal belum ditentukan"}
          </span>
          {#if venueCity}
            <span class="inline-flex items-center gap-1.5">
              <MapPin class="w-4 h-4 text-stone-600" aria-hidden="true" />
              {venueCity}
            </span>
          {/if}
        </div>
      </div>

      <div class="bg-white px-4 py-3 rounded-xl border border-stone-200 w-full sm:w-auto sm:text-right min-w-[180px]">
        <div class="text-xs text-stone-600 font-medium">Rencana Total Biaya</div>
        <div class="text-lg font-bold text-stone-900 tabular-nums">
          {formatRupiah(totalPlannedBudget)}
        </div>
        <div class="text-xs text-stone-600">
          Dana cadangan: {contingencyPercentage}%
        </div>
      </div>
    </div>
  </section>

  <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <!-- Form 1: Data Pernikahan -->
    <section class="lg:col-span-2 bg-[#fefefe] rounded-2xl p-5 sm:p-6 border border-stone-200 space-y-5">
      <div class="pb-3 border-b border-stone-100">
        <h2 class="text-base font-bold text-stone-900 flex items-center gap-2">
          <Heart class="w-4 h-4 text-[#735d33]" aria-hidden="true" />
          <span>Informasi Acara Pernikahan</span>
        </h2>
        <p class="text-sm text-stone-600 mt-0.5">
          Mengubah tanggal acara akan otomatis memperbarui hitung mundur dan jadwal persiapan.
        </p>
      </div>

      <ToastBanner message={weddingSuccessMsg} tone="success" ondismiss={() => (weddingSuccessMsg = "")} />
      <ToastBanner message={weddingErrorMsg} tone="error" ondismiss={() => (weddingErrorMsg = "")} />

      <form onsubmit={handleUpdateWedding} class="space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label for="groomInput" class="block text-sm font-semibold text-stone-800 mb-1.5">
              Nama Mempelai Pria <span class="text-rose-700">*</span>
            </label>
            <input
              id="groomInput"
              type="text"
              bind:value={groomName}
              required
              placeholder="Nama mempelai pria"
              class="w-full min-h-[44px] px-3.5 py-2.5 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900/15 focus:border-stone-900"
            />
          </div>

          <div>
            <label for="brideInput" class="block text-sm font-semibold text-stone-800 mb-1.5">
              Nama Mempelai Wanita <span class="text-rose-700">*</span>
            </label>
            <input
              id="brideInput"
              type="text"
              bind:value={brideName}
              required
              placeholder="Nama mempelai wanita"
              class="w-full min-h-[44px] px-3.5 py-2.5 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900/15 focus:border-stone-900"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label for="weddingDateInput" class="block text-sm font-semibold text-stone-800 mb-1.5">
              Tanggal Acara (Hari H) <span class="text-rose-700">*</span>
            </label>
            <input
              id="weddingDateInput"
              type="date"
              bind:value={weddingDate}
              required
              class="w-full min-h-[44px] px-3.5 py-2.5 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900/15 focus:border-stone-900"
            />
          </div>

          <div>
            <label for="venueCityInput" class="block text-sm font-semibold text-stone-800 mb-1.5">
              Kota Lokasi Acara
            </label>
            <input
              id="venueCityInput"
              type="text"
              bind:value={venueCity}
              placeholder="Contoh: Surabaya, Jawa Timur"
              class="w-full min-h-[44px] px-3.5 py-2.5 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900/15 focus:border-stone-900"
            />
            <span class="text-xs text-stone-600 mt-1 block">
              Ditampilkan pada undangan tamu.
            </span>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-stone-100">
          <div>
            <label for="budgetInput" class="block text-sm font-semibold text-stone-800 mb-1.5">
              Total Rencana Anggaran
            </label>
            <CurrencyInput id="budgetInput" bind:value={totalPlannedBudget} />
            <span class="text-xs text-stone-600 mt-1 block tabular-nums">
              Terbaca: {formatRupiah(totalPlannedBudget)}
            </span>
          </div>

          <div>
            <label for="contingencyInput" class="block text-sm font-semibold text-stone-800 mb-1.5">
              Dana Cadangan (%)
            </label>
            <div class="relative">
              <input
                id="contingencyInput"
                type="number"
                bind:value={contingencyPercentage}
                min="0"
                max="50"
                class="w-full min-h-[44px] px-3.5 pr-9 py-2.5 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-stone-900/15 focus:border-stone-900"
              />
              <span class="absolute right-3.5 top-3 text-stone-600 text-sm font-semibold">%</span>
            </div>
            <span class="text-xs text-stone-600 mt-1 block tabular-nums">
              Cadangan tak terduga: {formatRupiah(Math.round((totalPlannedBudget * contingencyPercentage) / 100))}
            </span>
          </div>
        </div>

        <HelpHint
          label="Apa fungsi Dana Cadangan?"
          text="Dana cadangan adalah uang jaga-jaga (biasanya 10% dari total rencana biaya) untuk menutupi biaya mendadak saat mendekati Hari H, misalnya tambahan porsi katering atau sewa perlengkapan tambahan."
        />

        <div class="pt-2 border-t border-stone-100">
          <label for="rsvpDeadlineInput" class="block text-sm font-semibold text-stone-800 mb-1.5">
            Batas Akhir Konfirmasi Kehadiran Tamu (Opsional)
          </label>
          <input
            id="rsvpDeadlineInput"
            type="date"
            bind:value={rsvpDeadline}
            class="w-full sm:w-1/2 min-h-[44px] px-3.5 py-2.5 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900/15 focus:border-stone-900"
          />
          <span class="text-xs text-stone-600 mt-1 block">
            Setelah tanggal ini, halaman konfirmasi kehadiran tamu akan ditutup otomatis.
          </span>
        </div>

        <div class="pt-4 border-t border-stone-100 flex justify-end">
          <button
            type="submit"
            disabled={isSavingWedding}
            class="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold rounded-xl transition-colors disabled:opacity-50"
          >
            {#if isSavingWedding}
              <Loader2 class="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Menyimpan...</span>
            {:else}
              <Save class="w-4 h-4" aria-hidden="true" />
              <span>Simpan Pengaturan Acara</span>
            {/if}
          </button>
        </div>
      </form>
    </section>

    <!-- Form 2: Profil Akun -->
    <section class="bg-[#fefefe] rounded-2xl p-5 sm:p-6 border border-stone-200 space-y-5">
      <div class="pb-3 border-b border-stone-100">
        <h2 class="text-base font-bold text-stone-900 flex items-center gap-2">
          <User class="w-4 h-4 text-stone-700" aria-hidden="true" />
          <span>Profil Akun Anda</span>
        </h2>
        <p class="text-sm text-stone-600 mt-0.5">
          Data diri dan kata sandi untuk masuk ke aplikasi.
        </p>
      </div>

      <ToastBanner message={userSuccessMsg} tone="success" ondismiss={() => (userSuccessMsg = "")} />
      <ToastBanner message={userErrorMsg} tone="error" ondismiss={() => (userErrorMsg = "")} />

      <form onsubmit={handleUpdateUser} class="space-y-4">
        <div>
          <label for="userNameInput" class="block text-sm font-semibold text-stone-800 mb-1.5">
            Nama Lengkap
          </label>
          <input
            id="userNameInput"
            type="text"
            bind:value={userName}
            required
            class="w-full min-h-[44px] px-3.5 py-2.5 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900"
          />
        </div>

        <div>
          <label for="userEmailInput" class="block text-sm font-semibold text-stone-800 mb-1.5">
            Email Terdaftar
          </label>
          <input
            id="userEmailInput"
            type="email"
            value={data.user.email}
            disabled
            class="w-full min-h-[44px] px-3.5 py-2.5 border border-stone-200 rounded-xl bg-stone-100 text-stone-600 text-base sm:text-sm"
          />
        </div>

        <div>
          <label for="userPhoneInput" class="block text-sm font-semibold text-stone-800 mb-1.5">
            Nomor WhatsApp / Telepon
          </label>
          <input
            id="userPhoneInput"
            type="tel"
            bind:value={userPhone}
            placeholder="08123456789"
            class="w-full min-h-[44px] px-3.5 py-2.5 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900"
          />
        </div>

        <div class="pt-3 border-t border-stone-100 space-y-3">
          <div class="text-sm font-bold text-stone-900 flex items-center gap-1.5">
            <Lock class="w-4 h-4 text-stone-600" aria-hidden="true" />
            <span>Ganti Kata Sandi (Opsional)</span>
          </div>

          <div>
            <label for="currPassInput" class="block text-sm font-medium text-stone-800 mb-1">
              Kata Sandi Saat Ini
            </label>
            <input
              id="currPassInput"
              type="password"
              bind:value={currentPassword}
              placeholder="Isi jika ingin mengganti sandi"
              class="w-full min-h-[44px] px-3.5 py-2.5 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900"
            />
          </div>

          <div>
            <label for="newPassInput" class="block text-sm font-medium text-stone-800 mb-1">
              Kata Sandi Baru
            </label>
            <input
              id="newPassInput"
              type="password"
              bind:value={newPassword}
              placeholder="Minimal 6 karakter"
              class="w-full min-h-[44px] px-3.5 py-2.5 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900"
            />
          </div>

          <div>
            <label for="confirmPassInput" class="block text-sm font-medium text-stone-800 mb-1">
              Ulangi Kata Sandi Baru
            </label>
            <input
              id="confirmPassInput"
              type="password"
              bind:value={confirmNewPassword}
              placeholder="Ketik ulang kata sandi baru"
              class="w-full min-h-[44px] px-3.5 py-2.5 border border-stone-300 rounded-xl bg-white text-base sm:text-sm text-stone-900"
            />
          </div>
        </div>

        <div class="pt-2">
          <button
            type="submit"
            disabled={isSavingUser}
            class="w-full min-h-[46px] py-2.5 bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold rounded-xl transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2"
          >
            {#if isSavingUser}
              <Loader2 class="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Menyimpan...</span>
            {:else}
              <Save class="w-4 h-4" aria-hidden="true" />
              <span>Simpan Profil Akun</span>
            {/if}
          </button>
        </div>
      </form>
    </section>
  </div>
</div>
