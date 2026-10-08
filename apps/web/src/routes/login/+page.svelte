<script lang="ts">
  	import Heart from 'lucide-svelte/icons/heart';
	import Lock from 'lucide-svelte/icons/lock';
	import Mail from 'lucide-svelte/icons/mail';
	import AlertCircle from 'lucide-svelte/icons/alert-circle';
	import ArrowRight from 'lucide-svelte/icons/arrow-right';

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
          "Login gagal. Periksa kembali email dan password.";
        return;
      }

      window.location.href = "/dashboard";
    } catch (err: any) {
      errorMsg = "Terjadi kesalahan koneksi ke server.";
    } finally {
      loading = false;
    }
  }
</script>

<svelte:head>
  <title>Masuk - Personal Wedding Planner</title>
</svelte:head>

<div class="min-h-[80vh] flex flex-col justify-center items-center px-4">
  <div
    class="max-w-md w-full bg-white rounded-xl shadow-xs border border-stone-200 p-8"
  >
    <div class="text-center mb-8">
      <div
        class="w-10 h-10 rounded-xl bg-stone-900 text-stone-100 mx-auto flex items-center justify-center mb-3"
      >
        <Heart class="w-5 h-5 text-[#8f7440]" />
      </div>
      <h1 class="text-xl font-bold tracking-tight text-stone-900">
        Masuk ke Planner
      </h1>
      <p class="text-xs text-stone-500 mt-1">
        Platform terstruktur manajemen persiapan pernikahan Anda
      </p>
    </div>

    {#if errorMsg}
      <div
        class="mb-5 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2"
      >
        <AlertCircle class="w-4 h-4 shrink-0 text-rose-600" />
        <span>{errorMsg}</span>
      </div>
    {/if}

    <form onsubmit={handleLogin} class="space-y-4">
      <div>
        <label
          for="email"
          class="block text-xs font-medium text-stone-700 mb-1.5"
          >Alamat Email</label
        >
        <div class="relative">
          <Mail
            class="w-4 h-4 text-stone-400 absolute left-3 top-2.5 pointer-events-none"
          />
          <input
            id="email"
            type="email"
            bind:value={email}
            required
            placeholder="nama@email.com"
            class="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900 focus:border-transparent bg-stone-50/50"
          />
        </div>
      </div>

      <div>
        <label
          for="password"
          class="block text-xs font-medium text-stone-700 mb-1.5"
          >Kata Sandi</label
        >
        <div class="relative">
          <Lock
            class="w-4 h-4 text-stone-400 absolute left-3 top-2.5 pointer-events-none"
          />
          <input
            id="password"
            type="password"
            bind:value={password}
            required
            placeholder="Minimal 8 karakter"
            class="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900 focus:border-transparent bg-stone-50/50"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        class="w-full py-2.5 px-4 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors disabled:opacity-50 cursor-pointer mt-2 inline-flex items-center justify-center gap-1.5"
      >
        <span>{loading ? "Memproses..." : "Masuk ke Aplikasi"}</span>
        {#if !loading}
          <ArrowRight class="w-3.5 h-3.5" />
        {/if}
      </button>
    </form>

    <div class="mt-6 text-center text-xs text-stone-500">
      Belum memiliki akun?
      <a
        href="/register"
        class="text-stone-900 font-semibold hover:underline ml-1"
      >
        Daftar sebagai Pengantin
      </a>
    </div>
  </div>
</div>
