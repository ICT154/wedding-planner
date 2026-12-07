<script lang="ts">
  import "../app.css";
  import { page } from "$app/stores";
  import { afterNavigate } from "$app/navigation";
  import { backdropFade, panelTransition, popoverTransition, softReveal } from "$lib/utils/motion";
  import LayoutDashboard from "lucide-svelte/icons/layout-dashboard";
  import Wallet from "lucide-svelte/icons/wallet";
  import TrendingUp from "lucide-svelte/icons/trending-up";
  import Building2 from "lucide-svelte/icons/building-2";
  import Scale from "lucide-svelte/icons/scale";
  import CalendarCheck from "lucide-svelte/icons/calendar-check";
  import Users from "lucide-svelte/icons/users";
  import QrCode from "lucide-svelte/icons/qr-code";
  import LogOut from "lucide-svelte/icons/log-out";
  import Calendar from "lucide-svelte/icons/calendar";
  import Heart from "lucide-svelte/icons/heart";
  import Gift from "lucide-svelte/icons/gift";
  import Settings from "lucide-svelte/icons/settings";
  import CheckSquare from "lucide-svelte/icons/check-square";
  import Menu from "lucide-svelte/icons/menu";
  import X from "lucide-svelte/icons/x";
  import ChevronDown from "lucide-svelte/icons/chevron-down";
  import MailOpen from "lucide-svelte/icons/mail-open";

  let { data, children } = $props();

  const isStandaloneInvitation = $derived(
    $page.url.pathname.startsWith("/undangan") ||
      $page.url.pathname.startsWith("/rsvp"),
  );

  const isPublicPage = $derived(
    $page.url.pathname.startsWith("/login") ||
      $page.url.pathname.startsWith("/register") ||
      isStandaloneInvitation,
  );

  type NavGroup = {
    id: string;
    label: string;
    items: Array<{ name: string; description: string; href: string; icon: any }>;
  };

  const navGroups: NavGroup[] = [
    {
      id: "keuangan",
      label: "Keuangan",
      items: [
        {
          name: "Anggaran Biaya",
          description: "Rencana biaya, deal vendor, dan cicilan",
          href: "/budget",
          icon: Wallet,
        },
        {
          name: "Tabungan",
          description: "Target bulanan dan dompet persiapan",
          href: "/savings",
          icon: TrendingUp,
        },
        {
          name: "Tanda Kasih",
          description: "Catatan amplop tunai, transfer, dan kado",
          href: "/gifts",
          icon: Gift,
        },
      ],
    },
    {
      id: "vendor",
      label: "Vendor",
      items: [
        {
          name: "Daftar Vendor",
          description: "Catatan harga dan kontak penyedia jasa",
          href: "/vendors",
          icon: Building2,
        },
        {
          name: "Bandingkan WO",
          description: "Paket Wedding Organizer vs urus sendiri",
          href: "/comparator",
          icon: Scale,
        },
      ],
    },
    {
      id: "persiapan",
      label: "Persiapan",
      items: [
        {
          name: "Jadwal & Acara",
          description: "Agenda, kalender, dan tenggat waktu",
          href: "/timeline",
          icon: CalendarCheck,
        },
        {
          name: "Tugas & Berkas",
          description: "Checklist KUA, RT/RW, dan dokumen nikah",
          href: "/todo",
          icon: CheckSquare,
        },
      ],
    },
    {
      id: "tamu",
      label: "Tamu & Hari H",
      items: [
        {
          name: "Undangan Online",
          description: "Desain halaman undangan, tema, galeri, dan link berbagi",
          href: "/invitation",
          icon: MailOpen,
        },
        {
          name: "Tamu & Undangan",
          description: "Daftar tamu, link RSVP, dan kirim WhatsApp",
          href: "/guests",
          icon: Users,
        },
        {
          name: "Check-in Hari H",
          description: "Scan QR dan presensi meja resepsionis",
          href: "/check-in",
          icon: QrCode,
        },
      ],
    },
  ];

  const mobileBottomItems = [
    { name: "Beranda", href: "/dashboard", icon: LayoutDashboard },
    { name: "Biaya", href: "/budget", icon: Wallet },
    { name: "Tamu", href: "/guests", icon: Users },
    { name: "Jadwal", href: "/timeline", icon: CalendarCheck },
  ];

  let openDesktopGroup = $state<string | null>(null);
  let mobileMenuOpen = $state(false);
  let menuButtonEl = $state<HTMLButtonElement | null>(null);

  const roleLabel = $derived(
    data.role === "bride"
      ? "Mempelai Wanita"
      : data.role === "groom"
        ? "Mempelai Pria"
        : data.role === "admin"
          ? "Panitia / Admin"
          : "Anggota",
  );

  function isGroupActive(group: NavGroup, pathname: string): boolean {
    return group.items.some((it) => pathname.startsWith(it.href));
  }

  function closeAllMenus() {
    openDesktopGroup = null;
    if (mobileMenuOpen) {
      mobileMenuOpen = false;
      menuButtonEl?.focus();
    }
  }

  afterNavigate(() => {
    openDesktopGroup = null;
    mobileMenuOpen = false;
  });

  function handleWindowKeydown(e: KeyboardEvent) {
    if (e.key === "Escape") {
      if (openDesktopGroup || mobileMenuOpen) {
        e.preventDefault();
        closeAllMenus();
      }
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }
</script>

<svelte:window
  onkeydown={handleWindowKeydown}
  onclick={(e) => {
    const target = e.target as HTMLElement | null;
    if (openDesktopGroup && target && !target.closest("[data-desktop-nav]")) {
      openDesktopGroup = null;
    }
  }}
/>

{#if isStandaloneInvitation}
  {@render children()}
{:else}
<div class="min-h-dvh flex flex-col bg-[#faf6ed] text-stone-900">
  {#if !isPublicPage && data.user}
    <header class="bg-[#fefefe] border-b border-stone-200 sticky top-0 z-40">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex justify-between items-center h-14 md:h-16 gap-3">
          <!-- Brand & Couple Info -->
          <div class="flex items-center gap-3 min-w-0">
            <a
              href="/dashboard"
              class="w-9 h-9 rounded-xl bg-stone-900 text-stone-100 flex items-center justify-center shrink-0"
              aria-label="Kembali ke Beranda"
            >
              <Heart class="w-4 h-4 text-[#bca061]" aria-hidden="true" />
            </a>
            <div class="min-w-0">
              <a
                href="/dashboard"
                class="font-bold text-sm sm:text-base tracking-tight text-stone-900 hover:text-[#735d33] transition-colors truncate block"
              >
                {#if data.wedding?.groomName || data.wedding?.brideName}
                  {data.wedding?.groomName || "Mempelai Pria"} & {data.wedding?.brideName || "Mempelai Wanita"}
                {:else}
                  Perencana Pernikahan
                {/if}
              </a>
              {#if data.wedding?.weddingDate}
                <div class="flex items-center gap-1 text-xs text-stone-600">
                  <Calendar class="w-3 h-3 text-[#735d33] shrink-0" aria-hidden="true" />
                  <span>Hari H: {data.wedding.weddingDate}</span>
                </div>
              {/if}
            </div>
          </div>

          <!-- Desktop Grouped Navigation -->
          <nav
            aria-label="Navigasi utama"
            class="hidden lg:flex items-center gap-1"
            data-desktop-nav
          >
            <a
              href="/dashboard"
              class="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors {$page.url.pathname.startsWith('/dashboard')
                ? 'bg-stone-900 text-white font-semibold'
                : 'text-stone-700 hover:text-stone-900 hover:bg-stone-100'}"
            >
              <LayoutDashboard class="w-4 h-4" aria-hidden="true" />
              <span>Beranda</span>
            </a>

            {#each navGroups as group}
              {@const groupActive = isGroupActive(group, $page.url.pathname)}
              {@const isOpen = openDesktopGroup === group.id}
              <div class="relative">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onclick={() => (openDesktopGroup = isOpen ? null : group.id)}
                  class="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors {groupActive
                    ? 'bg-stone-900 text-white font-semibold'
                    : 'text-stone-700 hover:text-stone-900 hover:bg-stone-100'}"
                >
                  <span>{group.label}</span>
                  <ChevronDown
                    class="w-3.5 h-3.5 transition-transform {isOpen ? 'rotate-180' : ''}"
                    aria-hidden="true"
                  />
                </button>

                {#if isOpen}
                  <div
                    in:popoverTransition={{ direction: "in", origin: "top left" }}
                    out:popoverTransition={{ direction: "out", origin: "top left" }}
                    class="absolute left-0 mt-1.5 w-72 bg-[#fefefe] rounded-2xl border border-stone-200 shadow-lg p-2 z-50 space-y-1"
                  >
                    <div class="px-3 py-1 text-xs font-semibold text-stone-600">
                      {group.label}
                    </div>
                    {#each group.items as item}
                      {@const active = $page.url.pathname.startsWith(item.href)}
                      {@const Icon = item.icon}
                      <a
                        href={item.href}
                        onclick={() => (openDesktopGroup = null)}
                        class="flex items-start gap-3 px-3 py-2.5 rounded-xl transition-colors {active
                          ? 'bg-stone-900 text-white'
                          : 'text-stone-800 hover:bg-stone-100'}"
                      >
                        <Icon
                          class="w-4 h-4 mt-0.5 shrink-0 {active ? 'text-[#bca061]' : 'text-[#735d33]'}"
                          aria-hidden="true"
                        />
                        <div class="min-w-0">
                          <div class="text-sm font-semibold leading-tight">{item.name}</div>
                          <div class="text-xs mt-0.5 {active ? 'text-stone-300' : 'text-stone-600'}">
                            {item.description}
                          </div>
                        </div>
                      </a>
                    {/each}
                  </div>
                {/if}
              </div>
            {/each}
          </nav>

          <!-- User & Settings Controls -->
          <div class="flex items-center gap-2 shrink-0">
            <div class="text-right hidden xl:block pr-1">
              <div class="text-xs font-semibold text-stone-900">{data.user.name}</div>
              <div class="text-xs text-stone-600">{roleLabel}</div>
            </div>

            <a
              href="/settings"
              aria-label="Pengaturan acara dan profil"
              class="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 text-sm font-medium text-stone-700 hover:text-stone-900 hover:bg-stone-100 px-3 rounded-xl border border-stone-200 transition-colors {$page.url.pathname.startsWith('/settings')
                ? 'bg-stone-100 border-stone-400 text-stone-900'
                : ''}"
            >
              <Settings class="w-4 h-4 text-stone-700" aria-hidden="true" />
              <span class="hidden sm:inline">Pengaturan</span>
            </a>

            <button
              type="button"
              onclick={handleLogout}
              aria-label="Keluar dari akun"
              class="hidden md:inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-stone-700 hover:text-rose-800 hover:bg-rose-50 px-3 rounded-xl border border-stone-200 transition-colors"
            >
              <LogOut class="w-4 h-4" aria-hidden="true" />
              <span class="hidden lg:inline">Keluar</span>
            </button>

            <!-- Tablet Menu Trigger (md to lg) -->
            <button
              type="button"
              onclick={() => (mobileMenuOpen = true)}
              aria-expanded={mobileMenuOpen}
              aria-label="Buka semua menu"
              class="hidden md:inline-flex lg:hidden min-h-[44px] items-center gap-1.5 px-3 rounded-xl border border-stone-300 bg-white text-sm font-semibold text-stone-800 hover:bg-stone-50"
            >
              <Menu class="w-4 h-4" aria-hidden="true" />
              <span>Menu</span>
            </button>
          </div>
        </div>

        <!-- Secondary Context Bar on Desktop for Quick Sub-page Switching -->
        {#each navGroups as group}
          {#if isGroupActive(group, $page.url.pathname)}
            <div class="hidden lg:flex items-center gap-1.5 pb-2.5 pt-0.5 border-t border-stone-100">
              <span class="text-xs font-medium text-stone-600 mr-2">{group.label}:</span>
              {#each group.items as item}
                {@const active = $page.url.pathname.startsWith(item.href)}
                {@const Icon = item.icon}
                <a
                  href={item.href}
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors {active
                    ? 'bg-amber-100 text-stone-900 border border-amber-300'
                    : 'text-stone-700 hover:bg-stone-100'}"
                >
                  <Icon class="w-3.5 h-3.5 text-[#735d33]" aria-hidden="true" />
                  <span>{item.name}</span>
                </a>
              {/each}
            </div>
          {/if}
        {/each}
      </div>
    </header>
  {/if}

  <main
    class="flex-1 max-w-7xl w-full mx-auto px-4 py-4 sm:p-6 lg:p-8 {!isPublicPage && data.user
      ? 'pb-28 md:pb-10'
      : ''}"
  >
    {#key $page.url.pathname}
      <div in:softReveal={{ direction: "in", y: 6, duration: 200 }}>
        {@render children()}
      </div>
    {/key}
  </main>

  <footer
    class="border-t border-stone-200 bg-[#fefefe] py-4 px-4 text-center text-xs text-stone-600 {!isPublicPage && data.user
      ? 'pb-24 md:pb-4'
      : ''}"
  >
    Perencana Pernikahan Personal - Catatan rapi dari persiapan hingga Hari H
  </footer>

  <!-- Mobile Fixed Bottom Navigation Bar (< md) -->
  {#if !isPublicPage && data.user}
    <nav
      aria-label="Navigasi cepat mobile"
      class="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#fefefe] border-t border-stone-200 pb-[env(safe-area-inset-bottom)] shadow-sm"
    >
      <div class="grid grid-cols-5 gap-1 px-1.5 py-1.5">
        {#each mobileBottomItems as item}
          {@const active = $page.url.pathname.startsWith(item.href)}
          {@const Icon = item.icon}
          <a
            href={item.href}
            class="wp-tactile min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl px-1 {active
              ? 'bg-stone-900 text-white font-semibold'
              : 'text-stone-700 hover:bg-stone-100'}"
          >
            <Icon
              class="w-5 h-5 {active ? 'text-[#bca061]' : 'text-stone-600'}"
              aria-hidden="true"
            />
            <span class="text-[11px] leading-none">{item.name}</span>
          </a>
        {/each}

        <button
          bind:this={menuButtonEl}
          type="button"
          onclick={() => (mobileMenuOpen = true)}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-nav-drawer"
          class="min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl px-1 transition-colors {mobileMenuOpen
            ? 'bg-stone-900 text-white font-semibold'
            : 'text-stone-700 hover:bg-stone-100'}"
        >
          <Menu class="w-5 h-5" aria-hidden="true" />
          <span class="text-[11px] leading-none font-medium">Menu</span>
        </button>
      </div>
    </nav>
  {/if}

  <!-- Mobile & Tablet Full Navigation Sheet -->
  {#if mobileMenuOpen && !isPublicPage && data.user}
    <div
      in:backdropFade={{ direction: "in" }}
      out:backdropFade={{ direction: "out" }}
      class="fixed inset-0 z-50 bg-[#15211b]/60 flex items-end md:items-center justify-center p-0 md:p-4 lg:hidden"
      role="presentation"
      onclick={(e) => {
        if (e.target === e.currentTarget) closeAllMenus();
      }}
    >
      <div
        in:panelTransition={{ direction: "in", mobileDrawer: true }}
        out:panelTransition={{ direction: "out", mobileDrawer: true }}
        id="mobile-nav-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mobile-nav-title"
        class="w-full max-w-lg bg-[#fefefe] rounded-t-2xl md:rounded-2xl border border-stone-200 max-h-[88dvh] flex flex-col overflow-hidden"
      >
        <div class="flex items-center justify-between px-5 py-4 border-b border-stone-200 shrink-0">
          <div>
            <h2 id="mobile-nav-title" class="text-base font-bold text-stone-900">
              Semua Fitur Persiapan
            </h2>
            <p class="text-xs text-stone-600">
              {data.user.name} ({roleLabel})
            </p>
          </div>
          <button
            type="button"
            onclick={closeAllMenus}
            aria-label="Tutup menu"
            class="min-h-[44px] min-w-[44px] rounded-xl text-stone-700 hover:bg-stone-100 inline-flex items-center justify-center"
          >
            <X class="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div class="p-4 overflow-y-auto space-y-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <a
            href="/dashboard"
            class="flex items-center gap-3 p-3.5 rounded-xl border transition-colors min-h-[48px] {$page.url.pathname.startsWith('/dashboard')
              ? 'bg-stone-900 text-white border-stone-900'
              : 'bg-stone-50 text-stone-900 border-stone-200 hover:bg-stone-100'}"
          >
            <LayoutDashboard class="w-5 h-5 shrink-0" aria-hidden="true" />
            <div>
              <div class="text-sm font-semibold">Beranda Ringkasan</div>
              <div class="text-xs {$page.url.pathname.startsWith('/dashboard') ? 'text-stone-300' : 'text-stone-600'}">
                Hitung mundur Hari H dan ringkasan persiapan
              </div>
            </div>
          </a>

          {#each navGroups as group}
            <div class="space-y-2">
              <div class="px-1 text-xs font-semibold text-stone-600">
                {group.label}
              </div>
              <div class="grid grid-cols-1 gap-2">
                {#each group.items as item}
                  {@const active = $page.url.pathname.startsWith(item.href)}
                  {@const Icon = item.icon}
                  <a
                    href={item.href}
                    class="flex items-center gap-3 p-3.5 rounded-xl border transition-colors min-h-[48px] {active
                      ? 'bg-stone-900 text-white border-stone-900'
                      : 'bg-white text-stone-900 border-stone-200 hover:bg-stone-50'}"
                  >
                    <Icon
                      class="w-5 h-5 shrink-0 {active ? 'text-[#bca061]' : 'text-[#735d33]'}"
                      aria-hidden="true"
                    />
                    <div class="min-w-0">
                      <div class="text-sm font-semibold">{item.name}</div>
                      <div class="text-xs {active ? 'text-stone-300' : 'text-stone-600'}">
                        {item.description}
                      </div>
                    </div>
                  </a>
                {/each}
              </div>
            </div>
          {/each}

          <div class="pt-2 border-t border-stone-200 grid grid-cols-2 gap-2.5">
            <a
              href="/settings"
              class="min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-stone-300 bg-white text-sm font-semibold text-stone-800 hover:bg-stone-50"
            >
              <Settings class="w-4 h-4" aria-hidden="true" />
              <span>Pengaturan</span>
            </a>
            <button
              type="button"
              onclick={handleLogout}
              class="min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-rose-200 bg-rose-50 text-sm font-semibold text-rose-800 hover:bg-rose-100"
            >
              <LogOut class="w-4 h-4" aria-hidden="true" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  {/if}
</div>
{/if}
