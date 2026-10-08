<script lang="ts">
  import "../app.css";
  import { page } from "$app/stores";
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

  let { data, children } = $props();

  const isPublicPage = $derived(
    $page.url.pathname.startsWith("/login") ||
      $page.url.pathname.startsWith("/register") ||
      $page.url.pathname.startsWith("/rsvp"),
  );

  const navItems = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "Budget", href: "/budget", icon: Wallet },
    { name: "Tabungan", href: "/savings", icon: TrendingUp },
    { name: "Vendor", href: "/vendors", icon: Building2 },
    { name: "WO vs DIY", href: "/comparator", icon: Scale },
    { name: "Timeline", href: "/timeline", icon: CalendarCheck },
    { name: "To Do", href: "/todo", icon: CheckSquare },
    { name: "Tamu & RSVP", href: "/guests", icon: Users },
    { name: "Tanda Kasih", href: "/gifts", icon: Gift },
    { name: "Check-in Hari H", href: "/check-in", icon: QrCode },
    { name: "Pengaturan", href: "/settings", icon: Settings },
  ];

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }
</script>

<div class="min-h-screen flex flex-col bg-[#faf6ed] text-stone-900">
  {#if !isPublicPage && data.user}
    <header class="bg-[#fefefe] border-b border-stone-200 sticky top-0 z-40">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex justify-between items-center h-16">
          <div class="flex items-center space-x-3">
            <div
              class="w-8 h-8 rounded-lg bg-stone-900 text-stone-100 flex items-center justify-center"
            >
              <Heart class="w-4 h-4 text-[#8f7440]" />
            </div>
            <div>
              <a
                href="/dashboard"
                class="font-semibold text-sm tracking-tight text-stone-900 hover:text-[#8f7440] transition-colors"
              >
                {#if data.wedding?.groomName || data.wedding?.brideName}
                  {data.wedding?.groomName || "Groom"} & {data.wedding
                    ?.brideName || "Bride"}
                {:else}
                  Personal Wedding Planner
                {/if}
              </a>
              {#if data.wedding?.weddingDate}
                <span
                  class="ml-2 inline-flex items-center gap-1 text-[11px] bg-stone-100 text-stone-600 font-medium px-2 py-0.5 rounded-md border border-stone-200"
                >
                  <Calendar class="w-3 h-3 text-stone-500" />
                  {data.wedding.weddingDate}
                </span>
              {/if}
            </div>
          </div>

          <div class="flex items-center space-x-2 sm:space-x-3">
            <div class="text-right hidden sm:block pr-1">
              <div class="text-xs font-semibold text-stone-900">
                {data.user.name}
              </div>
              <div class="text-[10px] text-stone-500 uppercase tracking-wider">
                {data.role || "Member"}
              </div>
            </div>

            <a
              href="/settings"
              title="Pengaturan Profil & Pernikahan"
              class="inline-flex items-center gap-1.5 text-xs text-stone-600 hover:text-stone-900 hover:bg-stone-100 px-2.5 py-1.5 rounded-md border border-stone-200 transition-colors"
            >
              <Settings class="w-3.5 h-3.5 text-stone-500" />
              <span class="hidden sm:inline">Pengaturan</span>
            </a>

            <button
              onclick={handleLogout}
              class="inline-flex items-center gap-1.5 text-xs text-stone-600 hover:text-rose-700 hover:bg-stone-100 px-2.5 py-1.5 rounded-md border border-stone-200 transition-colors cursor-pointer"
            >
              <LogOut class="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>

        <!-- Navigation bar tabs -->
        <nav
          class="flex space-x-1 sm:space-x-2 overflow-x-auto pb-2 scrollbar-none border-t border-stone-100 pt-1.5"
        >
          {#each navItems as item}
            {@const active = $page.url.pathname.startsWith(item.href)}
            {@const Icon = item.icon}
            <a
              href={item.href}
              class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors {active
                ? 'bg-stone-900 text-white shadow-2xs'
                : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'}"
            >
              <Icon
                class="w-3.5 h-3.5 {active
                  ? 'text-[#8f7440]'
                  : 'text-stone-400'}"
              />
              <span>{item.name}</span>
            </a>
          {/each}
        </nav>
      </div>
    </header>
  {/if}

  <main class="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
    {@render children()}
  </main>

  <footer
    class="border-t border-stone-200 bg-[#fefefe] py-4 text-center text-xs text-stone-500"
  >
    Personal Wedding Planner &bull; Enterprise-grade Wedding Management
    Architecture
  </footer>
</div>
