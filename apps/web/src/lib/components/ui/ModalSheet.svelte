<script lang="ts">
  import type { Snippet } from "svelte";
  import X from "lucide-svelte/icons/x";
  import { backdropFade, panelTransition } from "$lib/utils/motion";

  interface Props {
    open: boolean;
    title: string;
    subtitle?: string;
    maxWidth?: string;
    onclose: () => void;
    children: Snippet;
    footer?: Snippet;
  }

  let {
    open,
    title,
    subtitle,
    maxWidth = "max-w-lg",
    onclose,
    children,
    footer,
  }: Props = $props();

  const headingId = $derived(`modal-title-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`);

  function handleKeydown(e: KeyboardEvent) {
    if (open && e.key === "Escape") {
      e.preventDefault();
      onclose();
    }
  }
</script>

<svelte:window onkeydown={handleKeydown} />

{#if open}
  <div
    in:backdropFade={{ direction: "in" }}
    out:backdropFade={{ direction: "out" }}
    class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#15211b]/60"
    role="presentation"
    onclick={(e) => {
      if (e.target === e.currentTarget) onclose();
    }}
  >
    <div
      in:panelTransition={{ direction: "in", mobileDrawer: true }}
      out:panelTransition={{ direction: "out", mobileDrawer: true }}
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
      class="w-full {maxWidth} bg-[#fefefe] rounded-t-2xl sm:rounded-2xl border border-stone-200 shadow-lg flex flex-col max-h-[92dvh] overflow-hidden"
    >
      <!-- Sticky Dialog Header -->
      <div class="flex items-start justify-between gap-3 px-5 py-4 border-b border-stone-200 bg-[#fefefe] shrink-0">
        <div class="min-w-0">
          <h2 id={headingId} class="text-base sm:text-lg font-bold text-stone-900 leading-snug">
            {title}
          </h2>
          {#if subtitle}
            <p class="text-sm text-stone-600 mt-0.5 leading-snug">
              {subtitle}
            </p>
          {/if}
        </div>
        <button
          type="button"
          onclick={onclose}
          aria-label="Tutup jendela"
          class="min-h-[44px] min-w-[44px] -mr-2 -mt-1 rounded-xl text-stone-600 hover:text-stone-900 hover:bg-stone-100 inline-flex items-center justify-center shrink-0 transition-colors"
        >
          <X class="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      <!-- Scrollable Body -->
      <div class="p-5 overflow-y-auto flex-1 space-y-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        {@render children()}
      </div>

      {#if footer}
        <div class="px-5 py-3.5 border-t border-stone-200 bg-stone-50 flex flex-wrap items-center justify-end gap-2.5 shrink-0 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
          {@render footer()}
        </div>
      {/if}
    </div>
  </div>
{/if}
