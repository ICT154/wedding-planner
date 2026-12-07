<script lang="ts">
  import type { InvitationTheme } from "@wedding/shared-types";

  interface Props {
    theme: InvitationTheme;
    variant?: "cover" | "hero" | "closing";
    uid?: string;
  }

  let { theme, variant = "hero", uid = "bg" }: Props = $props();
  const patId = $derived(`pat-${theme}-${variant}-${uid}`);
</script>

<div class="pointer-events-none select-none absolute inset-0 overflow-hidden" aria-hidden="true">
  {#if theme === "botanical_ivory"}
    <!-- 1. Layered Soft Watercolor Washes (Sage, Champagne, Warm Gold) -->
    <div
      class="absolute inset-0"
      style="background:
        radial-gradient(ellipse 65% 50% at 12% 14%, rgba(169, 186, 166, 0.24) 0%, transparent 65%),
        radial-gradient(ellipse 60% 48% at 88% 18%, rgba(214, 187, 134, 0.24) 0%, transparent 64%),
        radial-gradient(ellipse 58% 50% at 86% 86%, rgba(169, 186, 166, 0.22) 0%, transparent 65%),
        radial-gradient(ellipse 55% 45% at 14% 88%, rgba(214, 187, 134, 0.20) 0%, transparent 62%),
        radial-gradient(circle at 50% 44%, rgba(255, 253, 248, 0.72) 0%, transparent 60%);"
    ></div>

    <!-- 2. Delicate Botanical Dotted Arch Watermark & Seamless Subtle Micro-Pattern -->
    <svg class="absolute inset-0 w-full h-full opacity-[0.42]" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id={patId} width="64" height="64" patternUnits="userSpaceOnUse">
          <circle cx="32" cy="32" r="1.1" fill="#b4975a" fill-opacity="0.35" />
          <circle cx="0" cy="0" r="0.8" fill="#8fa390" fill-opacity="0.3" />
          <circle cx="64" cy="0" r="0.8" fill="#8fa390" fill-opacity="0.3" />
          <circle cx="0" cy="64" r="0.8" fill="#8fa390" fill-opacity="0.3" />
          <circle cx="64" cy="64" r="0.8" fill="#8fa390" fill-opacity="0.3" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#{patId})" />
    </svg>

    <!-- 3. Lush Layered Botanical Foliage — Top Left -->
    <svg
      viewBox="0 0 320 320"
      fill="none"
      class="inv-sway-slow absolute -top-6 -left-6 w-52 h-52 sm:w-72 sm:h-72 md:w-80 md:h-80"
    >
      <!-- Soft Watercolor Sage Leaves -->
      <path d="M18 18 C70 65, 118 110, 188 148" stroke="#859a86" stroke-width="1.3" stroke-opacity="0.45" stroke-linecap="round" />
      <path d="M62 56 C48 24, 72 8, 92 34 C96 46, 82 58, 62 56 Z" fill="#9fb29e" fill-opacity="0.22" stroke="#7a8f7c" stroke-width="0.9" stroke-opacity="0.45" />
      <path d="M98 86 C116 58, 146 66, 134 94 C124 104, 108 98, 98 86 Z" fill="#c7ab70" fill-opacity="0.20" stroke="#9d8147" stroke-width="0.9" stroke-opacity="0.45" />
      <path d="M46 88 C20 82, 16 110, 44 114 C56 112, 58 98, 46 88 Z" fill="#9fb29e" fill-opacity="0.22" stroke="#7a8f7c" stroke-width="0.9" stroke-opacity="0.4" />
      <path d="M132 114 C156 96, 182 110, 166 132 C154 138, 140 128, 132 114 Z" fill="#9fb29e" fill-opacity="0.24" stroke="#7a8f7c" stroke-width="0.9" stroke-opacity="0.45" />
      <path d="M88 122 C66 128, 68 156, 96 150 C108 144, 104 128, 88 122 Z" fill="#c7ab70" fill-opacity="0.18" stroke="#9d8147" stroke-width="0.9" stroke-opacity="0.4" />
      <!-- Fine Gold Accent Sprig -->
      <path d="M8 120 C54 102, 104 68, 152 18" stroke="#b59454" stroke-width="1.15" stroke-opacity="0.55" stroke-linecap="round" />
      <path d="M44 102 C36 84, 52 72, 62 86 C62 96, 54 102, 44 102 Z" stroke="#b59454" stroke-width="1" stroke-opacity="0.55" />
      <path d="M84 74 C76 56, 94 46, 102 60 C102 70, 94 74, 84 74 Z" stroke="#b59454" stroke-width="1" stroke-opacity="0.55" />
      <path d="M120 44 C114 28, 130 20, 138 32 C136 40, 128 44, 120 44 Z" stroke="#b59454" stroke-width="1" stroke-opacity="0.5" />
      <circle cx="164" cy="36" r="2.2" fill="#b59454" fill-opacity="0.55" />
      <circle cx="116" cy="148" r="2" fill="#859a86" fill-opacity="0.45" />
    </svg>

    <!-- 4. Lush Layered Botanical Foliage — Bottom Right -->
    <svg
      viewBox="0 0 320 320"
      fill="none"
      class="inv-sway-slow-alt absolute -bottom-6 -right-6 w-52 h-52 sm:w-72 sm:h-72 md:w-80 md:h-80 rotate-180"
    >
      <path d="M18 18 C70 65, 118 110, 188 148" stroke="#859a86" stroke-width="1.3" stroke-opacity="0.45" stroke-linecap="round" />
      <path d="M62 56 C48 24, 72 8, 92 34 C96 46, 82 58, 62 56 Z" fill="#9fb29e" fill-opacity="0.22" stroke="#7a8f7c" stroke-width="0.9" stroke-opacity="0.45" />
      <path d="M98 86 C116 58, 146 66, 134 94 C124 104, 108 98, 98 86 Z" fill="#c7ab70" fill-opacity="0.20" stroke="#9d8147" stroke-width="0.9" stroke-opacity="0.45" />
      <path d="M46 88 C20 82, 16 110, 44 114 C56 112, 58 98, 46 88 Z" fill="#9fb29e" fill-opacity="0.22" stroke="#7a8f7c" stroke-width="0.9" stroke-opacity="0.4" />
      <path d="M132 114 C156 96, 182 110, 166 132 C154 138, 140 128, 132 114 Z" fill="#9fb29e" fill-opacity="0.24" stroke="#7a8f7c" stroke-width="0.9" stroke-opacity="0.45" />
      <path d="M88 122 C66 128, 68 156, 96 150 C108 144, 104 128, 88 122 Z" fill="#c7ab70" fill-opacity="0.18" stroke="#9d8147" stroke-width="0.9" stroke-opacity="0.4" />
      <path d="M8 120 C54 102, 104 68, 152 18" stroke="#b59454" stroke-width="1.15" stroke-opacity="0.55" stroke-linecap="round" />
      <path d="M44 102 C36 84, 52 72, 62 86 C62 96, 54 102, 44 102 Z" stroke="#b59454" stroke-width="1" stroke-opacity="0.55" />
      <path d="M84 74 C76 56, 94 46, 102 60 C102 70, 94 74, 84 74 Z" stroke="#b59454" stroke-width="1" stroke-opacity="0.55" />
      <path d="M120 44 C114 28, 130 20, 138 32 C136 40, 128 44, 120 44 Z" stroke="#b59454" stroke-width="1" stroke-opacity="0.5" />
      <circle cx="164" cy="36" r="2.2" fill="#b59454" fill-opacity="0.55" />
    </svg>

    <!-- 5. Subtle Opposite Corner Sprigs (Top Right & Bottom Left) -->
    <svg
      viewBox="0 0 200 200"
      fill="none"
      class="absolute -top-2 -right-2 w-32 h-32 sm:w-48 sm:h-48 opacity-65 -scale-x-100"
    >
      <path d="M12 110 C22 62, 58 24, 118 14" stroke="#b59454" stroke-width="1" stroke-opacity="0.45" />
      <path d="M36 72 C24 58, 32 42, 46 52 C48 62, 44 68, 36 72 Z" fill="#c7ab70" fill-opacity="0.16" stroke="#b59454" stroke-width="0.85" stroke-opacity="0.45" />
      <path d="M68 42 C60 28, 72 18, 82 28 C82 36, 76 42, 68 42 Z" fill="#9fb29e" fill-opacity="0.18" stroke="#7a8f7c" stroke-width="0.85" stroke-opacity="0.45" />
    </svg>
    <svg
      viewBox="0 0 200 200"
      fill="none"
      class="absolute -bottom-2 -left-2 w-32 h-32 sm:w-48 sm:h-48 opacity-65 -scale-y-100"
    >
      <path d="M12 110 C22 62, 58 24, 118 14" stroke="#b59454" stroke-width="1" stroke-opacity="0.45" />
      <path d="M36 72 C24 58, 32 42, 46 52 C48 62, 44 68, 36 72 Z" fill="#c7ab70" fill-opacity="0.16" stroke="#b59454" stroke-width="0.85" stroke-opacity="0.45" />
      <path d="M68 42 C60 28, 72 18, 82 28 C82 36, 76 42, 68 42 Z" fill="#9fb29e" fill-opacity="0.18" stroke="#7a8f7c" stroke-width="0.85" stroke-opacity="0.45" />
    </svg>
  {:else if theme === "royal_emerald"}
    <!-- 1. Candlelit Velvet Emerald Multi-Layer Lighting -->
    <div
      class="absolute inset-0"
      style="background:
        radial-gradient(ellipse 68% 52% at 50% 34%, rgba(35, 86, 68, 0.52) 0%, transparent 66%),
        radial-gradient(circle at 50% 24%, rgba(214, 184, 123, 0.14) 0%, transparent 45%),
        radial-gradient(ellipse 55% 45% at 12% 85%, rgba(214, 184, 123, 0.11) 0%, transparent 60%),
        radial-gradient(ellipse 55% 45% at 88% 15%, rgba(214, 184, 123, 0.10) 0%, transparent 60%),
        radial-gradient(ellipse 95% 95% at 50% 50%, transparent 45%, rgba(4, 11, 8, 0.65) 100%);"
    ></div>

    <!-- 2. Art Deco Gold Diamond Lattice Wallpaper Pattern -->
    <svg class="absolute inset-0 w-full h-full opacity-[0.14]" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id={patId} width="56" height="56" patternUnits="userSpaceOnUse">
          <path d="M28 0 L56 28 L28 56 L0 28 Z" fill="none" stroke="#d6b87b" stroke-width="0.7" />
          <path d="M28 14 L42 28 L28 42 L14 28 Z" fill="none" stroke="#d6b87b" stroke-width="0.45" stroke-opacity="0.7" />
          <circle cx="28" cy="28" r="1.1" fill="#e5cb94" fill-opacity="0.85" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#{patId})" />
    </svg>

    <!-- 3. Monumental Subtle Arch Halo Behind Center -->
    {#if variant !== "closing"}
      <svg
        viewBox="0 0 600 760"
        fill="none"
        class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] sm:w-[680px] h-auto opacity-[0.22]"
      >
        <path d="M60 720 L60 300 C60 140, 168 40, 300 40 C432 40, 540 140, 540 300 L540 720" stroke="#d6b87b" stroke-width="1.2" />
        <path d="M78 720 L78 302 C78 152, 178 58, 300 58 C422 58, 522 152, 522 302 L522 720" stroke="#d6b87b" stroke-width="0.7" stroke-dasharray="4 6" />
        <path d="M300 18 L308 38 L300 58 L292 38 Z" fill="#d6b87b" fill-opacity="0.65" />
      </svg>
    {/if}

    <!-- 4. Delicate Celestial Pinpoint Stars -->
    <svg viewBox="0 0 800 600" fill="none" class="absolute inset-0 w-full h-full opacity-55">
      <path d="M120 110 L123 118 L131 121 L123 124 L120 132 L117 124 L109 121 L117 118 Z" fill="#e5cb94" fill-opacity="0.65" />
      <path d="M680 150 L682 156 L688 158 L682 160 L680 166 L678 160 L672 158 L678 156 Z" fill="#e5cb94" fill-opacity="0.6" />
      <path d="M170 470 L172 475 L177 477 L172 479 L170 484 L168 479 L163 477 L168 475 Z" fill="#e5cb94" fill-opacity="0.5" />
      <path d="M640 440 L643 447 L650 450 L643 453 L640 460 L637 453 L630 450 L637 447 Z" fill="#e5cb94" fill-opacity="0.55" />
      <circle cx="240" cy="84" r="1.4" fill="#e5cb94" fill-opacity="0.45" />
      <circle cx="560" cy="96" r="1.6" fill="#e5cb94" fill-opacity="0.5" />
      <circle cx="92" cy="310" r="1.5" fill="#e5cb94" fill-opacity="0.4" />
      <circle cx="718" cy="300" r="1.5" fill="#e5cb94" fill-opacity="0.4" />
    </svg>
  {:else}
    <!-- KLASIK JAWA / HERITAGE -->
    {#if variant === "cover"}
      <!-- Deep Warm Soga Teakwood Glow + Batik Kawung Gold Filigree -->
      <div
        class="absolute inset-0"
        style="background:
          radial-gradient(ellipse 68% 55% at 50% 42%, rgba(168, 125, 57, 0.24) 0%, transparent 64%),
          radial-gradient(ellipse 50% 40% at 15% 18%, rgba(196, 156, 84, 0.14) 0%, transparent 60%),
          radial-gradient(ellipse 50% 40% at 85% 84%, rgba(196, 156, 84, 0.14) 0%, transparent 60%),
          radial-gradient(ellipse 95% 95% at 50% 50%, transparent 40%, rgba(18, 10, 6, 0.72) 100%);"
      ></div>

      <!-- Authentic Seamless Batik Kawung Pattern -->
      <svg class="absolute inset-0 w-full h-full opacity-[0.14]" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id={patId} width="60" height="60" patternUnits="userSpaceOnUse">
            <ellipse cx="30" cy="14" rx="7" ry="12" fill="none" stroke="#d4b16a" stroke-width="0.9" />
            <ellipse cx="30" cy="46" rx="7" ry="12" fill="none" stroke="#d4b16a" stroke-width="0.9" />
            <ellipse cx="14" cy="30" rx="12" ry="7" fill="none" stroke="#d4b16a" stroke-width="0.9" />
            <ellipse cx="46" cy="30" rx="12" ry="7" fill="none" stroke="#d4b16a" stroke-width="0.9" />
            <circle cx="30" cy="30" r="2.2" fill="#d4b16a" fill-opacity="0.7" />
            <circle cx="0" cy="0" r="1.6" fill="#d4b16a" fill-opacity="0.5" />
            <circle cx="60" cy="0" r="1.6" fill="#d4b16a" fill-opacity="0.5" />
            <circle cx="0" cy="60" r="1.6" fill="#d4b16a" fill-opacity="0.5" />
            <circle cx="60" cy="60" r="1.6" fill="#d4b16a" fill-opacity="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#{patId})" />
      </svg>

      <!-- Subtle Gunungan Silhouette Watermark Behind Center -->
      <svg
        viewBox="0 0 360 440"
        fill="none"
        class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[340px] sm:w-[440px] opacity-[0.12]"
      >
        <path
          d="M180 18 C216 92, 294 166, 310 264 C316 314, 286 356, 238 378 L258 418 L102 418 L122 378 C74 356, 44 314, 50 264 C66 166, 144 92, 180 18 Z"
          stroke="#d4b16a"
          stroke-width="1.6"
        />
        <path
          d="M180 54 C208 114, 270 176, 282 260 C287 302, 260 338, 220 356 L140 356 C100 338, 73 302, 78 260 C90 176, 152 114, 180 54 Z"
          stroke="#d4b16a"
          stroke-width="1"
          stroke-opacity="0.7"
        />
      </svg>
    {:else}
      <!-- Warm Parchment Soga with Subtle Batik Kawung & Bronze Vignette -->
      <div
        class="absolute inset-0"
        style="background:
          radial-gradient(ellipse 65% 48% at 50% 30%, rgba(255, 250, 240, 0.72) 0%, transparent 65%),
          radial-gradient(ellipse 55% 45% at 10% 15%, rgba(186, 142, 76, 0.20) 0%, transparent 62%),
          radial-gradient(ellipse 55% 45% at 90% 85%, rgba(186, 142, 76, 0.20) 0%, transparent 62%),
          radial-gradient(ellipse 50% 42% at 90% 14%, rgba(139, 98, 45, 0.12) 0%, transparent 60%);"
      ></div>

      <svg class="absolute inset-0 w-full h-full opacity-[0.11]" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id={patId} width="64" height="64" patternUnits="userSpaceOnUse">
            <ellipse cx="32" cy="15" rx="7" ry="12" fill="none" stroke="#8b652b" stroke-width="0.9" />
            <ellipse cx="32" cy="49" rx="7" ry="12" fill="none" stroke="#8b652b" stroke-width="0.9" />
            <ellipse cx="15" cy="32" rx="12" ry="7" fill="none" stroke="#8b652b" stroke-width="0.9" />
            <ellipse cx="49" cy="32" rx="12" ry="7" fill="none" stroke="#8b652b" stroke-width="0.9" />
            <circle cx="32" cy="32" r="2" fill="#8b652b" fill-opacity="0.6" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#{patId})" />
      </svg>
    {/if}
  {/if}
</div>

<style>
  @keyframes invSway {
    0%, 100% {
      transform: translate3d(0, 0, 0) rotate(0deg);
    }
    50% {
      transform: translate3d(3px, 4px, 0) rotate(1.2deg);
    }
  }

  @keyframes invSwayAlt {
    0%, 100% {
      transform: rotate(180deg) translate3d(0, 0, 0);
    }
    50% {
      transform: rotate(181.2deg) translate3d(3px, 4px, 0);
    }
  }

  .inv-sway-slow {
    animation: invSway 11s ease-in-out infinite;
    transform-origin: top left;
  }

  .inv-sway-slow-alt {
    animation: invSwayAlt 12s ease-in-out infinite;
    transform-origin: bottom right;
  }

  @media (prefers-reduced-motion: reduce) {
    .inv-sway-slow,
    .inv-sway-slow-alt {
      animation: none;
    }
  }
</style>
