<script lang="ts">
	let email = $state('');
	let password = $state('');
	let errorMsg = $state('');
	let loading = $state(false);

	async function handleLogin(e: SubmitEvent) {
		e.preventDefault();
		errorMsg = '';
		loading = true;

		try {
			const res = await fetch('/api/auth/login', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ email, password }),
			});

			const data = await res.json();

			if (!res.ok) {
				errorMsg = data.error?.message || 'Login gagal. Periksa kembali email dan password.';
				return;
			}

			window.location.href = '/dashboard';
		} catch (err: any) {
			errorMsg = 'Terjadi kesalahan koneksi ke server.';
		} finally {
			loading = false;
		}
	}
</script>

<div class="min-h-[80vh] flex flex-col justify-center items-center px-4">
	<div class="max-w-md w-full bg-white rounded-2xl shadow-sm border border-[#ede6dd] p-8">
		<div class="text-center mb-8">
			<span class="text-4xl">💍</span>
			<h1 class="text-2xl font-bold text-[#2d2a26] mt-2">Wedding Planner</h1>
			<p class="text-sm text-[#7a7267] mt-1">Masuk untuk mengelola persiapan pernikahan Anda</p>
		</div>

		{#if errorMsg}
			<div class="mb-5 p-3 rounded-lg bg-[#fdf2f0] border border-[#f5c6cb] text-[#9c3826] text-xs">
				⚠️ {errorMsg}
			</div>
		{/if}

		<form onsubmit={handleLogin} class="space-y-4">
			<div>
				<label for="email" class="block text-xs font-semibold text-[#4a453f] mb-1">Email</label>
				<input
					id="email"
					type="email"
					bind:value={email}
					required
					placeholder="nama@email.com"
					class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3] focus:outline-none focus:ring-2 focus:ring-[#c29b38] focus:border-transparent bg-[#faf8f5]"
				/>
			</div>

			<div>
				<label for="password" class="block text-xs font-semibold text-[#4a453f] mb-1">Password</label>
				<input
					id="password"
					type="password"
					bind:value={password}
					required
					placeholder="Minimal 8 karakter"
					class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3] focus:outline-none focus:ring-2 focus:ring-[#c29b38] focus:border-transparent bg-[#faf8f5]"
				/>
			</div>

			<button
				type="submit"
				disabled={loading}
				class="w-full py-2.5 px-4 bg-[#c29b38] hover:bg-[#a88229] text-white text-sm font-semibold rounded-lg shadow-xs transition-colors disabled:opacity-50 cursor-pointer mt-2"
			>
				{loading ? 'Memproses...' : 'Masuk ke Planner'}
			</button>
		</form>

		<div class="mt-6 text-center text-xs text-[#7a7267]">
			Belum memiliki akun?
			<a href="/register" class="text-[#c29b38] font-semibold hover:underline ml-1">
				Daftar sebagai Pengantin
			</a>
		</div>
	</div>
</div>
