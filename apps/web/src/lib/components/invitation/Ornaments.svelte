<script lang="ts">
  import type { InvitationTheme } from "@wedding/shared-types";

  interface Props {
    theme: InvitationTheme;
    variant: "emblem" | "divider" | "corner-tl" | "corner-br" | "monogram";
    color?: string;
    initials?: [string, string];
    class?: string;
  }

  let {
    theme,
    variant,
    color = "#8f723c",
    initials = ["A", "N"],
    class: className = "",
  }: Props = $props();
</script>

{#if variant === "emblem"}
  {#if theme === "javanese_heritage"}
    <!-- Siluet Gunungan Jawa Halus -->
    <svg
      viewBox="0 0 120 130"
      fill="none"
      aria-hidden="true"
      class="w-16 h-18 mx-auto {className}"
    >
      <path
        d="M60 8 C70 28, 92 48, 96 74 C98 88, 90 100, 76 106 L82 118 L38 118 L44 106 C30 100, 22 88, 24 74 C28 48, 50 28, 60 8 Z"
        stroke={color}
        stroke-width="1.35"
      />
      <path
        d="M60 22 C67 38, 82 54, 85 74 C86 85, 79 94, 68 98 L52 98 C41 94, 34 85, 35 74 C38 54, 53 38, 60 22 Z"
        stroke={color}
        stroke-width="0.9"
        stroke-opacity="0.7"
      />
      <path d="M60 36 L60 98" stroke={color} stroke-width="0.9" stroke-opacity="0.75" />
      <path
        d="M60 54 C52 50, 46 56, 46 64 C52 62, 57 60, 60 66 C63 60, 68 62, 74 64 C74 56, 68 50, 60 54 Z"
        stroke={color}
        stroke-width="0.9"
      />
      <circle cx="60" cy="79" r="4" stroke={color} stroke-width="0.9" />
      <line x1="30" y1="122" x2="90" y2="122" stroke={color} stroke-width="1" stroke-opacity="0.7" />
    </svg>
  {:else if theme === "royal_emerald"}
    <!-- Celestial Arch & Diamond Crest -->
    <svg
      viewBox="0 0 120 84"
      fill="none"
      aria-hidden="true"
      class="w-24 h-16 mx-auto {className}"
    >
      <path
        d="M22 68 C22 36, 40 16, 60 16 C80 16, 98 36, 98 68"
        stroke={color}
        stroke-width="1.2"
        stroke-opacity="0.85"
      />
      <path
        d="M30 68 C30 42, 44 24, 60 24 C76 24, 90 42, 90 68"
        stroke={color}
        stroke-width="0.8"
        stroke-opacity="0.5"
      />
      <path
        d="M60 6 L64 16 L60 26 L56 16 Z"
        fill={color}
        fill-opacity="0.85"
      />
      <path
        d="M60 40 L67 50 L60 60 L53 50 Z"
        stroke={color}
        stroke-width="1.1"
      />
      <circle cx="60" cy="50" r="2.2" fill={color} />
      <line x1="12" y1="68" x2="108" y2="68" stroke={color} stroke-width="0.9" stroke-opacity="0.6" />
    </svg>
  {:else}
    <!-- Botanical Olive Sprig -->
    <svg
      viewBox="0 0 140 68"
      fill="none"
      aria-hidden="true"
      class="w-28 h-14 mx-auto {className}"
    >
      <path
        d="M18 44 C40 42, 56 34, 70 22 C84 34, 100 42, 122 44"
        stroke={color}
        stroke-width="1.2"
        stroke-linecap="round"
      />
      <path
        d="M70 22 C66 13, 70 7, 70 7 C70 7, 74 13, 70 22 Z"
        stroke={color}
        stroke-width="1.1"
      />
      <path
        d="M48 35 C42 26, 46 19, 53 24 C55 29, 52 34, 48 35 Z"
        stroke={color}
        stroke-width="1.1"
      />
      <path
        d="M92 35 C98 26, 94 19, 87 24 C85 29, 88 34, 92 35 Z"
        stroke={color}
        stroke-width="1.1"
      />
      <path
        d="M34 41 C28 35, 30 28, 37 32 C39 36, 37 40, 34 41 Z"
        stroke={color}
        stroke-width="1"
        stroke-opacity="0.8"
      />
      <path
        d="M106 41 C112 35, 110 28, 103 32 C101 36, 103 40, 106 41 Z"
        stroke={color}
        stroke-width="1"
        stroke-opacity="0.8"
      />
      <circle cx="70" cy="44" r="2.2" fill={color} fill-opacity="0.8" />
      <circle cx="60" cy="48" r="1.4" fill={color} fill-opacity="0.55" />
      <circle cx="80" cy="48" r="1.4" fill={color} fill-opacity="0.55" />
    </svg>
  {/if}
{:else if variant === "divider"}
  <div class="flex items-center justify-center gap-4 my-2 {className}" aria-hidden="true">
    <span class="h-px w-14 sm:w-20 opacity-40" style="background-color: {color}"></span>
    {#if theme === "javanese_heritage"}
      <!-- Kawung 4-petal geometric motif -->
      <svg viewBox="0 0 36 36" fill="none" class="w-7 h-7 shrink-0">
        <ellipse cx="18" cy="9" rx="3.5" ry="6" stroke={color} stroke-width="1.1" />
        <ellipse cx="18" cy="27" rx="3.5" ry="6" stroke={color} stroke-width="1.1" />
        <ellipse cx="9" cy="18" rx="6" ry="3.5" stroke={color} stroke-width="1.1" />
        <ellipse cx="27" cy="18" rx="6" ry="3.5" stroke={color} stroke-width="1.1" />
        <circle cx="18" cy="18" r="2" fill={color} />
      </svg>
    {:else if theme === "royal_emerald"}
      <svg viewBox="0 0 40 24" fill="none" class="w-8 h-5 shrink-0">
        <path d="M20 2 L28 12 L20 22 L12 12 Z" stroke={color} stroke-width="1.1" />
        <path d="M20 7 L24 12 L20 17 L16 12 Z" fill={color} fill-opacity="0.75" />
        <circle cx="5" cy="12" r="1.5" fill={color} fill-opacity="0.65" />
        <circle cx="35" cy="12" r="1.5" fill={color} fill-opacity="0.65" />
      </svg>
    {:else}
      <svg viewBox="0 0 48 20" fill="none" class="w-10 h-4 shrink-0">
        <path d="M4 10 C12 10, 18 6, 24 10 C30 6, 36 10, 44 10" stroke={color} stroke-width="1.1" stroke-linecap="round" />
        <path d="M24 3 C26 6, 26 9, 24 10 C22 9, 22 6, 24 3 Z" fill={color} fill-opacity="0.8" />
        <circle cx="15" cy="12" r="1.3" fill={color} fill-opacity="0.6" />
        <circle cx="33" cy="12" r="1.3" fill={color} fill-opacity="0.6" />
      </svg>
    {/if}
    <span class="h-px w-14 sm:w-20 opacity-40" style="background-color: {color}"></span>
  </div>
{:else if variant === "corner-tl" || variant === "corner-br"}
  <svg
    viewBox="0 0 120 120"
    fill="none"
    aria-hidden="true"
    class="pointer-events-none select-none {variant === 'corner-br' ? 'rotate-180' : ''} {className}"
  >
    {#if theme === "javanese_heritage"}
      <path d="M10 10 L108 10 M10 10 L10 108" stroke={color} stroke-width="1.2" stroke-opacity="0.55" />
      <path d="M18 18 L84 18 M18 18 L18 84" stroke={color} stroke-width="0.8" stroke-opacity="0.38" />
      <path d="M18 18 C34 18, 42 26, 42 42 C26 42, 18 34, 18 18 Z" stroke={color} stroke-width="1" stroke-opacity="0.55" />
      <circle cx="30" cy="30" r="2.5" fill={color} fill-opacity="0.55" />
    {:else if theme === "royal_emerald"}
      <path d="M12 110 L12 24 C12 16, 16 12, 24 12 L110 12" stroke={color} stroke-width="1.1" stroke-opacity="0.55" />
      <path d="M20 82 L20 26 C20 22, 22 20, 26 20 L82 20" stroke={color} stroke-width="0.75" stroke-opacity="0.35" />
      <path d="M24 24 L31 24 L24 31 Z" fill={color} fill-opacity="0.5" />
    {:else}
      <!-- Botanical branch corner -->
      <path d="M10 92 C14 54, 34 22, 92 12" stroke={color} stroke-width="1.1" stroke-opacity="0.5" stroke-linecap="round" />
      <path d="M24 56 C16 46, 18 36, 28 42 C30 48, 28 53, 24 56 Z" stroke={color} stroke-width="1" stroke-opacity="0.5" />
      <path d="M44 33 C39 22, 45 15, 52 22 C52 28, 49 32, 44 33 Z" stroke={color} stroke-width="1" stroke-opacity="0.5" />
      <path d="M68 19 C65 11, 72 7, 77 14 C75 18, 72 20, 68 19 Z" stroke={color} stroke-width="0.9" stroke-opacity="0.45" />
      <path d="M18 76 C26 70, 32 74, 26 82 C22 82, 19 80, 18 76 Z" stroke={color} stroke-width="0.9" stroke-opacity="0.4" />
    {/if}
  </svg>
{:else if variant === "monogram"}
  <div
    class="relative inline-flex flex-col items-center justify-center rounded-t-[999px] rounded-b-2xl border px-7 py-14 select-none {className}"
    style="border-color: {color}66"
  >
    <div
      class="absolute inset-2 rounded-t-[999px] rounded-b-xl border pointer-events-none"
      style="border-color: {color}38"
    ></div>
    <div
      class="whitespace-nowrap text-5xl sm:text-6xl font-normal tracking-wider leading-none"
      style="color: {color}; font-family: var(--inv-display-font, 'Cormorant Garamond', Georgia, serif);"
    >
      <span>{initials[0]}</span>
      <span class="italic text-3xl sm:text-4xl mx-1.5 opacity-85">&amp;</span>
      <span>{initials[1]}</span>
    </div>
  </div>
{/if}
