<script lang="ts">
	let name = $state('');
	let email = $state('');
	let password = $state('');
	let role: 'bride' | 'groom' = $state('bride');
	let weddingDate = $state('');
	let errorMsg = $state('');
	let loading = $state(false);

	async function handleRegister(e: SubmitEvent) {
		e.preventDefault();
		errorMsg = '';
		loading = true;

		try {
			const res = await fetch('/api/auth/register', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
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
				errorMsg = data.error?.message || 'Pendaftaran gagal. Periksa kembali data Anda.';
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

<div class="min-h-[85vh] flex flex-col justify-center items-center px-4 py-8">
	<div class="max-w-md w-full bg-white rounded-2xl shadow-sm border border-[#ede6dd] p-8">
		<div class="text-center mb-8">
			<span class="text-4xl">💒</span>
			<h1 class="text-2xl font-bold text-[#2d2a26] mt-2">Daftar Wedding Planner</h1>
			<p class="text-sm text-[#7a7267] mt-1">Mulai rencanakan pernikahan impian Anda bersama pasangan</p>
		</div>

		{#if errorMsg}
			<div class="mb-5 p-3 rounded-lg bg-[#fdf2f0] border border-[#f5c6cb] text-[#9c3826] text-xs">
				⚠️ {errorMsg}
			</div>
		{/if}

		<form onsubmit={handleRegister} class="space-y-4">
			<div>
				<label for="name" class="block text-xs font-semibold text-[#4a453f] mb-1">Nama Lengkap</label>
				<input
					id="name"
					type="text"
					bind:value={name}
					required
					placeholder="cth. Rina Kusuma"
					class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3] focus:outline-none focus:ring-2 focus:ring-[#c29b38] focus:border-transparent bg-[#faf8f5]"
				/>
			</div>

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
					placeholder="Minimal 8 karakter (huruf & angka)"
					class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3] focus:outline-none focus:ring-2 focus:ring-[#c29b38] focus:border-transparent bg-[#faf8f5]"
				/>
			</div>

			<div>
				<span class="block text-xs font-semibold text-[#4a453f] mb-1">Peran Anda</span>
				<div class="grid grid-cols-2 gap-3">
					<label
						class="flex items-center justify-center p-3 border rounded-lg cursor-pointer transition-colors text-xs font-medium {role === 'bride'
							? 'border-[#c29b38] bg-[#fbf6ec] text-[#8a6820]'
							: 'border-[#ede6dd] text-[#6b645c] hover:bg-[#faf8f5]'}"
					>
						<input type="radio" name="role" value="bride" bind:group={role} class="sr-only" />
						👰 Calon Mempelai Wanita (Bride)
					</label>
					<label
						class="flex items-center justify-center p-3 border rounded-lg cursor-pointer transition-colors text-xs font-medium {role === 'groom'
							? 'border-[#c29b38] bg-[#fbf6ec] text-[#8a6820]'
							: 'border-[#ede6dd] text-[#6b645c] hover:bg-[#faf8f5]'}"
					>
						<input type="radio" name="role" value="groom" bind:group={role} class="sr-only" />
						🤵 Calon Mempelai Pria (Groom)
					</label>
				</div>
			</div>

			<div>
				<label for="weddingDate" class="block text-xs font-semibold text-[#4a453f] mb-1">
					Rencana Tanggal Pernikahan (opsional)
				</label>
				<input
					id="weddingDate"
					type="date"
					bind:value={weddingDate}
					class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3] focus:outline-none focus:ring-2 focus:ring-[#c29b38] focus:border-transparent bg-[#faf8f5]"
				/>
				<p class="text-[11px] text-[#8a8175] mt-1">Dapat diubah atau ditentukan nanti di halaman profil</p>
			</div>

			<button
				type="submit"
				disabled={loading}
				class="w-full py-2.5 px-4 bg-[#c29b38] hover:bg-[#a88229] text-white text-sm font-semibold rounded-lg shadow-xs transition-colors disabled:opacity-50 cursor-pointer mt-3"
			>
				{loading ? 'Mendaftarkan...' : 'Mulai Rencanakan Sekarang ✨'}
			</button>
		</form>

		<div class="mt-6 text-center text-xs text-[#7a7267]">
			Sudah memiliki akun?
			<a href="/login" class="text-[#c29b38] font-semibold hover:underline ml-1">
				Masuk di sini
			</a>
		</div>
	</div>
</div>
