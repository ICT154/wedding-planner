<script lang="ts">
  import Heart from "lucide-svelte/icons/heart";
  import Lock from "lucide-svelte/icons/lock";
  import Mail from "lucide-svelte/icons/mail";
  import ToastBanner from "$lib/components/ui/ToastBanner.svelte";

  let email = $state("");
  let password = $state("");
  let errorMsg = $state("");
  let loading = $state(false);

  async function handleLogin(e: SubmitEvent) {
    e.preventDefault();
    errorMsg = "";
    loading = true;

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        errorMsg =
          data.error?.message ||
          "Email atau kata sandi belum sesuai. Silakan periksa kembali.";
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
  <title>Masuk - Perencana Pernikahan</title>
</svelte:head>

<div class="min-h-[82dvh] flex flex-col justify-center items-center px-2 py-6">
  <div class="max-w-md w-full bg-[#fefefe] rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-6">
    <div class="text-center space-y-2">
      <div class="w-11 h-11 rounded-xl bg-stone-900 text-stone-100 mx-auto flex items-center justify-center">
        <Heart class="w-5 h-5 text-[#bca061]" aria-hidden="true" />
      </div>
      <h1 class="text-xl sm:text-2xl font-bold tracking-tight text-stone-900">
        Masuk ke Perencana Pernikahan
      </h1>
      <p class="text-sm text-stone-600">
        Kelola anggaran, jadwal, vendor, dan tamu dalam satu tempat.
      </p>
    </div>

    <ToastBanner message={errorMsg} tone="error" ondismiss={() => (errorMsg = "")} />

    <form onsubmit={handleLogin} class="space-y-4">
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
            autocomplete="current-password"
            placeholder="Masukkan kata sandi"
            class="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900 placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-stone-900/15 focus:border-stone-900"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        class="w-full min-h-[46px] py-2.5 px-4 bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold rounded-xl transition-colors disabled:opacity-50"
      >
        {loading ? "Sedang masuk..." : "Masuk"}
      </button>
    </form>

    <div class="pt-2 border-t border-stone-100 text-center text-sm text-stone-600">
      Belum punya akun?
      <a href="/register" class="text-[#735d33] font-semibold hover:text-stone-900 underline underline-offset-4 ml-1">
        Daftar Sekarang
      </a>
    </div>
  </div>
</div>
