<script lang="ts">
  	import Heart from 'lucide-svelte/icons/heart';
	import User from 'lucide-svelte/icons/user';
	import Mail from 'lucide-svelte/icons/mail';
	import Lock from 'lucide-svelte/icons/lock';
	import Calendar from 'lucide-svelte/icons/calendar';
	import AlertCircle from 'lucide-svelte/icons/alert-circle';
	import ArrowRight from 'lucide-svelte/icons/arrow-right';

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
          "Pendaftaran gagal. Periksa kembali data Anda.";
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
  <title>Daftar Akun - Personal Wedding Planner</title>
</svelte:head>

<div class="min-h-[85vh] flex flex-col justify-center items-center px-4 py-8">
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
        Registrasi Wedding Planner
      </h1>
      <p class="text-xs text-stone-500 mt-1">
        Mulai rencanakan persiapan pernikahan secara rapi & terstruktur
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

    <form onsubmit={handleRegister} class="space-y-4">
      <div>
        <label
          for="name"
          class="block text-xs font-medium text-stone-700 mb-1.5"
          >Nama Lengkap</label
        >
        <div class="relative">
          <User
            class="w-4 h-4 text-stone-400 absolute left-3 top-2.5 pointer-events-none"
          />
          <input
            id="name"
            type="text"
            bind:value={name}
            required
            placeholder="Nama lengkap Anda"
            class="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900 focus:border-transparent bg-stone-50/50"
          />
        </div>
      </div>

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
            placeholder="Minimal 8 karakter (huruf & angka)"
            class="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900 focus:border-transparent bg-stone-50/50"
          />
        </div>
      </div>

      <div>
        <span class="block text-xs font-medium text-stone-700 mb-1.5"
          >Peran Anda</span
        >
        <div class="grid grid-cols-2 gap-3">
          <label
            class="flex items-center justify-center p-3 border rounded-lg cursor-pointer transition-colors text-xs font-medium {role ===
            'bride'
              ? 'border-stone-900 bg-stone-100 text-stone-900 font-semibold'
              : 'border-stone-200 text-stone-600 hover:bg-stone-50'}"
          >
            <input
              type="radio"
              name="role"
              value="bride"
              bind:group={role}
              class="sr-only"
            />
            Calon Mempelai Wanita (Bride)
          </label>
          <label
            class="flex items-center justify-center p-3 border rounded-lg cursor-pointer transition-colors text-xs font-medium {role ===
            'groom'
              ? 'border-stone-900 bg-stone-100 text-stone-900 font-semibold'
              : 'border-stone-200 text-stone-600 hover:bg-stone-50'}"
          >
            <input
              type="radio"
              name="role"
              value="groom"
              bind:group={role}
              class="sr-only"
            />
            Calon Mempelai Pria (Groom)
          </label>
        </div>
      </div>

      <div>
        <label
          for="weddingDate"
          class="block text-xs font-medium text-stone-700 mb-1.5"
        >
          Target Tanggal Pernikahan (opsional)
        </label>
        <div class="relative">
          <Calendar
            class="w-4 h-4 text-stone-400 absolute left-3 top-2.5 pointer-events-none"
          />
          <input
            id="weddingDate"
            type="date"
            bind:value={weddingDate}
            class="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900 focus:border-transparent bg-stone-50/50"
          />
        </div>
        <p class="text-[11px] text-stone-500 mt-1">
          Dapat disesuaikan kembali kapan saja di dashboard
        </p>
      </div>

      <button
        type="submit"
        disabled={loading}
        class="w-full py-2.5 px-4 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors disabled:opacity-50 cursor-pointer mt-3 inline-flex items-center justify-center gap-1.5"
      >
        <span>{loading ? "Mendaftarkan..." : "Mulai Perencanaan"}</span>
        {#if !loading}
          <ArrowRight class="w-3.5 h-3.5" />
        {/if}
      </button>
    </form>

    <div class="mt-6 text-center text-xs text-stone-500">
      Sudah memiliki akun?
      <a
        href="/login"
        class="text-stone-900 font-semibold hover:underline ml-1"
      >
        Masuk di sini
      </a>
    </div>
  </div>
</div>
