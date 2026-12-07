<script lang="ts">
  import Heart from "lucide-svelte/icons/heart";
  import User from "lucide-svelte/icons/user";
  import Mail from "lucide-svelte/icons/mail";
  import Lock from "lucide-svelte/icons/lock";
  import Calendar from "lucide-svelte/icons/calendar";
  import ToastBanner from "$lib/components/ui/ToastBanner.svelte";

  let name = $state("");
  let email = $state("");
  let password = $state("");
  let role: "bride" | "groom" = $state("bride");
  let weddingDate = $state("");
  let errorMsg = $state("");
  let loading = $state(false);

  async function handleRegister(e: SubmitEvent) {
    e.preventDefault();
    errorMsg = "";
    loading = true;

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          role,
          weddingDate: weddingDate || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        errorMsg =
          data.error?.message ||
          "Pendaftaran gagal. Periksa kembali data yang Anda isi.";
        return;
      }

      window.location.href = "/dashboard";
    } catch {
      errorMsg = "Tidak dapat terhubung ke server. Periksa koneksi internet Anda.";
    } finally {
      loading = false;
    }
  }
</script>

<svelte:head>
  <title>Daftar Akun - Perencana Pernikahan</title>
</svelte:head>

<div class="min-h-[85dvh] flex flex-col justify-center items-center px-2 py-6">
  <div class="max-w-md w-full bg-[#fefefe] rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-6">
    <div class="text-center space-y-2">
      <div class="w-11 h-11 rounded-xl bg-stone-900 text-stone-100 mx-auto flex items-center justify-center">
        <Heart class="w-5 h-5 text-[#bca061]" aria-hidden="true" />
      </div>
      <h1 class="text-xl sm:text-2xl font-bold tracking-tight text-stone-900">
        Buat Akun Persiapan Nikah
      </h1>
      <p class="text-sm text-stone-600">
        Mulai catat rencana biaya, tabungan, dan daftar tamu dengan rapi.
      </p>
    </div>

    <ToastBanner message={errorMsg} tone="error" ondismiss={() => (errorMsg = "")} />

    <form onsubmit={handleRegister} class="space-y-4">
      <div>
        <label for="name" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Nama Lengkap
        </label>
        <div class="relative">
          <User class="w-4 h-4 text-stone-500 absolute left-3.5 top-3.5 pointer-events-none" aria-hidden="true" />
          <input
            id="name"
            type="text"
            bind:value={name}
            required
            autocomplete="name"
            placeholder="Nama lengkap Anda"
            class="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900 placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-stone-900/15 focus:border-stone-900"
          />
        </div>
      </div>

      <div>
        <label for="email" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Alamat Email
        </label>
        <div class="relative">
          <Mail class="w-4 h-4 text-stone-500 absolute left-3.5 top-3.5 pointer-events-none" aria-hidden="true" />
          <input
            id="email"
            type="email"
            bind:value={email}
            required
            autocomplete="email"
            placeholder="nama@email.com"
            class="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900 placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-stone-900/15 focus:border-stone-900"
          />
        </div>
      </div>

      <div>
        <label for="password" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Kata Sandi
        </label>
        <div class="relative">
          <Lock class="w-4 h-4 text-stone-500 absolute left-3.5 top-3.5 pointer-events-none" aria-hidden="true" />
          <input
            id="password"
            type="password"
            bind:value={password}
            required
            autocomplete="new-password"
            placeholder="Minimal 8 karakter"
            class="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900 placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-stone-900/15 focus:border-stone-900"
          />
        </div>
        <p class="text-xs text-stone-600 mt-1">
          Gunakan kombinasi huruf dan angka minimal 8 karakter.
        </p>
      </div>

      <fieldset class="space-y-1.5">
        <legend class="block text-sm font-semibold text-stone-800">
          Peran Anda
        </legend>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <label
            class="min-h-[44px] flex items-center justify-center p-3 border rounded-xl transition-colors text-sm font-medium {role === 'bride'
              ? 'border-stone-900 bg-stone-900 text-white font-semibold'
              : 'border-stone-300 bg-white text-stone-800 hover:bg-stone-50'}"
          >
            <input type="radio" name="role" value="bride" bind:group={role} class="sr-only" />
            Mempelai Wanita
          </label>
          <label
            class="min-h-[44px] flex items-center justify-center p-3 border rounded-xl transition-colors text-sm font-medium {role === 'groom'
              ? 'border-stone-900 bg-stone-900 text-white font-semibold'
              : 'border-stone-300 bg-white text-stone-800 hover:bg-stone-50'}"
          >
            <input type="radio" name="role" value="groom" bind:group={role} class="sr-only" />
            Mempelai Pria
          </label>
        </div>
      </fieldset>

      <div>
        <label for="weddingDate" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Rencana Tanggal Pernikahan (Opsional)
        </label>
        <div class="relative">
          <Calendar class="w-4 h-4 text-stone-500 absolute left-3.5 top-3.5 pointer-events-none" aria-hidden="true" />
          <input
            id="weddingDate"
            type="date"
            bind:value={weddingDate}
            class="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900/15 focus:border-stone-900"
          />
        </div>
        <p class="text-xs text-stone-600 mt-1">
          Bisa diubah kapan saja melalui halaman Pengaturan.
        </p>
      </div>

      <button
        type="submit"
        disabled={loading}
        class="w-full min-h-[46px] py-2.5 px-4 bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold rounded-xl transition-colors disabled:opacity-50"
      >
        {loading ? "Mendaftarkan akun..." : "Buat Akun & Mulai"}
      </button>
    </form>

    <div class="pt-2 border-t border-stone-100 text-center text-sm text-stone-600">
      Sudah punya akun?
      <a href="/login" class="text-[#735d33] font-semibold hover:text-stone-900 underline underline-offset-4 ml-1">
        Masuk di sini
      </a>
    </div>
  </div>
</div>
