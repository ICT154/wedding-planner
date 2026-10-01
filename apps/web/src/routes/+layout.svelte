<script lang="ts">
	import '../app.css';
	import { page } from '$app/stores';

	let { data, children } = $props();

	const isPublicPage = $derived(
		$page.url.pathname.startsWith('/login') ||
		$page.url.pathname.startsWith('/register') ||
		$page.url.pathname.startsWith('/rsvp')
	);

	const navItems = [
		{ name: 'Dashboard', href: '/dashboard', icon: '📊' },
		{ name: 'Budget', href: '/budget', icon: '💰' },
		{ name: 'Tabungan', href: '/savings', icon: '📈' },
		{ name: 'Vendor', href: '/vendors', icon: '🤝' },
		{ name: 'WO vs DIY', href: '/comparator', icon: '⚖️' },
		{ name: 'Timeline', href: '/timeline', icon: '🗓️' },
		{ name: 'Tamu & RSVP', href: '/guests', icon: '💌' },
		{ name: 'Check-in Hari H', href: '/check-in', icon: '📱' },
	];

	async function handleLogout() {
		await fetch('/api/auth/logout', { method: 'POST' });
		window.location.href = '/login';
	}
</script>

<div class="min-h-screen flex flex-col bg-[#faf8f5]">
	{#if !isPublicPage && data.user}
		<header class="bg-white border-b border-[#ede6dd] sticky top-0 z-40 shadow-xs">
			<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<div class="flex justify-between items-center h-16">
					<div class="flex items-center space-x-3">
						<span class="text-2xl">💍</span>
						<div>
							<a href="/dashboard" class="font-bold text-lg text-[#2d2a26] hover:text-[#c29b38] transition-colors">
								{#if data.wedding?.groomName || data.wedding?.brideName}
									{data.wedding?.groomName || 'Groom'} & {data.wedding?.brideName || 'Bride'}
								{:else}
									Personal Wedding Planner
								{/if}
							</a>
							{#if data.wedding?.weddingDate}
								<span class="ml-2 text-xs bg-[#f4ece1] text-[#8a6820] font-medium px-2 py-0.5 rounded-full">
									📅 {data.wedding.weddingDate}
								</span>
							{/if}
						</div>
					</div>

					<div class="flex items-center space-x-4">
						<div class="text-right hidden sm:block">
							<div class="text-xs font-semibold text-[#2d2a26]">{data.user.name}</div>
							<div class="text-[10px] text-[#8a8175] capitalize">Role: {data.role || 'Member'}</div>
						</div>
						<button
							onclick={handleLogout}
							class="text-xs text-[#9c3826] hover:bg-[#faeae7] px-2.5 py-1.5 rounded-md border border-[#f2c7bf] transition-colors cursor-pointer"
						>
							Keluar
						</button>
					</div>
				</div>

				<!-- Navigation bar tabs -->
				<nav class="flex space-x-1 sm:space-x-4 overflow-x-auto pb-2 scrollbar-none">
					{#each navItems as item}
						{@const active = $page.url.pathname.startsWith(item.href)}
						<a
							href={item.href}
							class="px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md whitespace-nowrap transition-colors {active
								? 'bg-[#c29b38] text-white shadow-xs'
								: 'text-[#6b645c] hover:text-[#2d2a26] hover:bg-[#f2ece4]'}"
						>
							<span class="mr-1">{item.icon}</span>
							{item.name}
						</a>
					{/each}
				</nav>
			</div>
		</header>
	{/if}

	<main class="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
		{@render children()}
	</main>

	<footer class="border-t border-[#ede6dd] bg-white py-4 text-center text-xs text-[#8a8175]">
		Personal Wedding Planner &copy; 2026 &bull; Dibuat untuk merencanakan pernikahan bahagia & terstruktur
	</footer>
</div>
