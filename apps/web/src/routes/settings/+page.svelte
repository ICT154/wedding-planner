<script lang="ts">
  import { invalidateAll } from "$app/navigation";
  import { formatDateId, formatRupiah } from "@wedding/shared-utils";
  import Heart from "lucide-svelte/icons/heart";
  import Calendar from "lucide-svelte/icons/calendar";
  import MapPin from "lucide-svelte/icons/map-pin";
  import Wallet from "lucide-svelte/icons/wallet";
  import User from "lucide-svelte/icons/user";
  import Lock from "lucide-svelte/icons/lock";
  import CheckCircle2 from "lucide-svelte/icons/check-circle-2";
  import AlertCircle from "lucide-svelte/icons/alert-circle";
  import Loader2 from "lucide-svelte/icons/loader-2";
  import Save from "lucide-svelte/icons/save";
  import Clock from "lucide-svelte/icons/clock";
  import Settings from "lucide-svelte/icons/settings";
  import CurrencyInput from "$lib/components/CurrencyInput.svelte";

  let { data } = $props();

  // Wedding form state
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

  // User profile state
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
        weddingSuccessMsg = "Profil dan tanggal pernikahan berhasil diperbarui!";
        await invalidateAll();
      } else {
        weddingErrorMsg =
          json.error?.message ||
          (json.error?.details && json.error.details[0]?.message) ||
          json.error ||
          "Gagal memperbarui data pernikahan";
      }
    } catch (err: any) {
      weddingErrorMsg = err?.message || "Terjadi kesalahan saat menyimpan";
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
      userErrorMsg = "Konfirmasi password baru tidak cocok";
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
        userSuccessMsg = "Profil akun berhasil diperbarui!";
        currentPassword = "";
        newPassword = "";
        confirmNewPassword = "";
        await invalidateAll();
      } else {
        userErrorMsg =
          json.error?.message ||
          (json.error?.details && json.error.details[0]?.message) ||
          "Gagal memperbarui akun";
      }
    } catch (err: any) {
      userErrorMsg = err?.message || "Terjadi kesalahan saat menyimpan akun";
    } finally {
      isSavingUser = false;
    }
  }
</script>

<svelte:head>
  <title>Pengaturan - Personal Wedding Planner</title>
</svelte:head>

<div class="space-y-6 max-w-5xl mx-auto">
  <!-- Page Header -->
  <div class="bg-white p-5 rounded-xl border border-stone-200 shadow-2xs">
    <div class="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-700 text-[11px] font-medium mb-1.5">
      <Settings class="w-3.5 h-3.5 text-stone-600" />
      <span>Konfigurasi Akun & Acara</span>
    </div>
    <h1 class="text-xl sm:text-2xl font-bold tracking-tight text-stone-900">
      Pengaturan Pernikahan
    </h1>
    <p class="text-xs text-stone-500 mt-1">
      Sesuaikan nama kedua mempelai, tanggal pelaksanaan acara, kota lokasi, dan target anggaran.
    </p>
  </div>

  <!-- Live Wedding Banner Preview -->
  <div class="bg-white rounded-2xl p-6 border border-stone-200 shadow-2xs space-y-4">
    <div class="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
      Tampilan Langsung di Aplikasi & Undangan
    </div>

    <div class="bg-[#faf6ed] p-5 rounded-xl border border-stone-200/80 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
      <div class="space-y-1">
        <div class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200/70">
          <Heart class="w-3.5 h-3.5 text-[#8f7440]" />
          <span>Pasangan Calon Pengantin</span>
        </div>
        <h2 class="text-xl sm:text-2xl font-serif font-bold text-stone-900">
          {groomName || "Mempelai Pria"} & {brideName || "Mempelai Wanita"}
        </h2>
        <div class="flex flex-wrap items-center gap-3 text-xs text-stone-500 pt-0.5">
          <span class="inline-flex items-center gap-1">
            <Calendar class="w-3.5 h-3.5 text-stone-400" />
            {weddingDate ? formatDateId(new Date(weddingDate)) : "Tanggal belum ditentukan"}
          </span>
          {#if venueCity}
            <span class="text-stone-300">&bull;</span>
            <span class="inline-flex items-center gap-1">
              <MapPin class="w-3.5 h-3.5 text-stone-400" />
              {venueCity}
            </span>
          {/if}
        </div>
      </div>

      <div class="bg-white px-4 py-3 rounded-lg border border-stone-200 text-right min-w-[160px]">
        <div class="text-[10px] uppercase text-stone-400 font-semibold tracking-wider">
          Rencana Anggaran
        </div>
        <div class="text-base font-bold text-stone-900 font-mono tabular-nums">
          {formatRupiah(totalPlannedBudget)}
        </div>
        <div class="text-[10px] text-stone-500">
          Dana Cadangan: {contingencyPercentage}%
        </div>
      </div>
    </div>
  </div>

  <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <!-- Form 1: Pengaturan Profil Pernikahan (Col Span 2) -->
    <div class="lg:col-span-2 bg-white rounded-2xl p-6 border border-stone-200 shadow-2xs space-y-5">
      <div class="pb-3 border-b border-stone-100 flex items-center justify-between">
        <div>
          <h2 class="text-sm font-bold text-stone-900 uppercase tracking-tight flex items-center gap-2">
            <Heart class="w-4 h-4 text-[#8f7440]" />
            Informasi Pernikahan & Hari H
          </h2>
          <p class="text-xs text-stone-500 mt-0.5">
            Perubahan tanggal akan otomatis memperbarui countdown dan timeline acara.
          </p>
        </div>
      </div>

      {#if weddingSuccessMsg}
        <div class="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium rounded-xl flex items-center gap-2">
          <CheckCircle2 class="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{weddingSuccessMsg}</span>
        </div>
      {/if}

      {#if weddingErrorMsg}
        <div class="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium rounded-xl flex items-center gap-2">
          <AlertCircle class="w-4 h-4 text-rose-600 shrink-0" />
          <span>{weddingErrorMsg}</span>
        </div>
      {/if}

      <form onsubmit={handleUpdateWedding} class="space-y-4 text-xs">
        <!-- Nama Kedua Mempelai -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label for="groomInput" class="block font-medium text-stone-700 mb-1">
              Nama Mempelai Pria (Groom) <span class="text-rose-500">*</span>
            </label>
            <input
              id="groomInput"
              type="text"
              bind:value={groomName}
              required
              placeholder="Contoh: Ahmad Ghozali"
              class="w-full px-3.5 py-2 border border-stone-300 rounded-lg bg-white font-medium text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600"
            />
          </div>

          <div>
            <label for="brideInput" class="block font-medium text-stone-700 mb-1">
              Nama Mempelai Wanita (Bride) <span class="text-rose-500">*</span>
            </label>
            <input
              id="brideInput"
              type="text"
              bind:value={brideName}
              required
              placeholder="Contoh: Siti Aisyah"
              class="w-full px-3.5 py-2 border border-stone-300 rounded-lg bg-white font-medium text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600"
            />
          </div>
        </div>

        <!-- Tanggal Pernikahan & Kota -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label for="weddingDateInput" class="block font-medium text-stone-700 mb-1">
              Tanggal Pelaksanaan Pernikahan <span class="text-rose-500">*</span>
            </label>
            <div class="relative">
              <input
                id="weddingDateInput"
                type="date"
                bind:value={weddingDate}
                required
                class="w-full px-3.5 py-2 border border-stone-300 rounded-lg bg-white font-medium text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600"
              />
            </div>
            <span class="text-[11px] text-stone-500 mt-1 block">
              Format tanggal hari H akad / resepsi
            </span>
          </div>

          <div>
            <label for="venueCityInput" class="block font-medium text-stone-700 mb-1">
              Kota Lokasi Pernikahan
            </label>
            <input
              id="venueCityInput"
              type="text"
              bind:value={venueCity}
              placeholder="Contoh: Surabaya, Jawa Timur"
              class="w-full px-3.5 py-2 border border-stone-300 rounded-lg bg-white font-medium text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600"
            />
            <span class="text-[11px] text-stone-500 mt-1 block">
              Ditampilkan pada undangan resmi WhatsApp & web
            </span>
          </div>
        </div>

        <!-- Anggaran & Dana Cadangan -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-stone-100">
          <div>
            <label for="budgetInput" class="block font-medium text-stone-700 mb-1">
              Total Rencana Anggaran (Planned Budget)
            </label>
            <CurrencyInput
              id="budgetInput"
              bind:value={totalPlannedBudget}
            />
            <span class="text-[11px] text-stone-500 mt-1 block">
              {formatRupiah(totalPlannedBudget)}
            </span>
          </div>

          <div>
            <label for="contingencyInput" class="block font-medium text-stone-700 mb-1">
              Persentase Dana Cadangan (Contingency %)
            </label>
            <div class="relative">
              <input
                id="contingencyInput"
                type="number"
                bind:value={contingencyPercentage}
                min="0"
                max="50"
                class="w-full px-3.5 py-2 border border-stone-300 rounded-lg bg-white font-mono text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600"
              />
              <span class="absolute right-3 top-2.5 text-stone-400 text-xs font-bold">%</span>
            </div>
            <span class="text-[11px] text-stone-500 mt-1 block">
              Alokasi tak terduga: {formatRupiah(Math.round((totalPlannedBudget * contingencyPercentage) / 100))}
            </span>
          </div>
        </div>

        <!-- Batas Waktu RSVP -->
        <div class="pt-2 border-t border-stone-100">
          <label for="rsvpDeadlineInput" class="block font-medium text-stone-700 mb-1">
            Batas Akhir Konfirmasi RSVP Tamu (Opsional)
          </label>
          <input
            id="rsvpDeadlineInput"
            type="date"
            bind:value={rsvpDeadline}
            class="w-full sm:w-1/2 px-3.5 py-2 border border-stone-300 rounded-lg bg-white font-medium text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600"
          />
          <span class="text-[11px] text-stone-500 mt-1 block">
            Setelah tanggal ini, link RSVP web akan otomatis ditutup bagi tamu
          </span>
        </div>

        <div class="pt-4 border-t border-stone-100 flex justify-end">
          <button
            type="submit"
            disabled={isSavingWedding}
            class="inline-flex items-center gap-2 px-5 py-2.5 bg-stone-900 hover:bg-stone-800 text-white font-semibold rounded-xl shadow-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            {#if isSavingWedding}
              <Loader2 class="w-4 h-4 animate-spin" />
              <span>Menyimpan Perubahan...</span>
            {:else}
              <Save class="w-4 h-4" />
              <span>Simpan Perubahan Pernikahan</span>
            {/if}
          </button>
        </div>
      </form>
    </div>

    <!-- Form 2: Akun Pengguna & Password (Col Span 1) -->
    <div class="bg-white rounded-2xl p-6 border border-stone-200 shadow-2xs space-y-5">
      <div class="pb-3 border-b border-stone-100">
        <h2 class="text-sm font-bold text-stone-900 uppercase tracking-tight flex items-center gap-2">
          <User class="w-4 h-4 text-stone-700" />
          Profil Akun Pengguna
        </h2>
        <p class="text-[11px] text-stone-500 mt-0.5">
          Kredensial login Anda ke sistem
        </p>
      </div>

      {#if userSuccessMsg}
        <div class="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium rounded-xl flex items-center gap-2">
          <CheckCircle2 class="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{userSuccessMsg}</span>
        </div>
      {/if}

      {#if userErrorMsg}
        <div class="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium rounded-xl flex items-center gap-2">
          <AlertCircle class="w-4 h-4 text-rose-600 shrink-0" />
          <span>{userErrorMsg}</span>
        </div>
      {/if}

      <form onsubmit={handleUpdateUser} class="space-y-3.5 text-xs">
        <div>
          <label for="userNameInput" class="block font-medium text-stone-700 mb-1">
            Nama Pengguna
          </label>
          <input
            id="userNameInput"
            type="text"
            bind:value={userName}
            required
            class="w-full px-3 py-2 border border-stone-300 rounded-lg bg-white text-stone-900"
          />
        </div>

        <div>
          <label for="userEmailInput" class="block font-medium text-stone-700 mb-1">
            Email Terdaftar
          </label>
          <input
            id="userEmailInput"
            type="email"
            value={data.user.email}
            disabled
            class="w-full px-3 py-2 border border-stone-200 rounded-lg bg-stone-100 text-stone-500 cursor-not-allowed font-mono text-[11px]"
          />
        </div>

        <div>
          <label for="userPhoneInput" class="block font-medium text-stone-700 mb-1">
            Nomor Telepon
          </label>
          <input
            id="userPhoneInput"
            type="tel"
            bind:value={userPhone}
            placeholder="08123456789"
            class="w-full px-3 py-2 border border-stone-300 rounded-lg bg-white text-stone-900 font-mono"
          />
        </div>

        <!-- Section Ganti Password -->
        <div class="pt-3 border-t border-stone-100 space-y-2.5">
          <div class="text-[11px] font-bold text-stone-700 uppercase tracking-wider flex items-center gap-1.5">
            <Lock class="w-3 h-3 text-stone-500" />
            Ubah Password (Opsional)
          </div>

          <div>
            <label for="currPassInput" class="block font-medium text-stone-700 mb-1">
              Password Saat Ini
            </label>
            <input
              id="currPassInput"
              type="password"
              bind:value={currentPassword}
              placeholder="••••••••"
              class="w-full px-3 py-2 border border-stone-300 rounded-lg bg-white text-stone-900"
            />
          </div>

          <div>
            <label for="newPassInput" class="block font-medium text-stone-700 mb-1">
              Password Baru
            </label>
            <input
              id="newPassInput"
              type="password"
              bind:value={newPassword}
              placeholder="Minimal 6 karakter"
              class="w-full px-3 py-2 border border-stone-300 rounded-lg bg-white text-stone-900"
            />
          </div>

          <div>
            <label for="confirmPassInput" class="block font-medium text-stone-700 mb-1">
              Konfirmasi Password Baru
            </label>
            <input
              id="confirmPassInput"
              type="password"
              bind:value={confirmNewPassword}
              placeholder="Ulangi password baru"
              class="w-full px-3 py-2 border border-stone-300 rounded-lg bg-white text-stone-900"
            />
          </div>
        </div>

        <div class="pt-3 border-t border-stone-100">
          <button
            type="submit"
            disabled={isSavingUser}
            class="w-full py-2 bg-stone-900 hover:bg-stone-800 text-white font-semibold rounded-lg shadow-2xs transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-2"
          >
            {#if isSavingUser}
              <Loader2 class="w-3.5 h-3.5 animate-spin" />
              <span>Menyimpan...</span>
            {:else}
              <Save class="w-3.5 h-3.5" />
              <span>Simpan Profil Akun</span>
            {/if}
          </button>
        </div>
      </form>
    </div>
  </div>
</div>
