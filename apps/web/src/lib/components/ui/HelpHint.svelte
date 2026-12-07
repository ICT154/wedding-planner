<script lang="ts">
  import { slide } from "svelte/transition";
  import HelpCircle from "lucide-svelte/icons/help-circle";
  import { easeEmilOut, prefersReducedMotion } from "$lib/utils/motion";

  interface Props {
    label: string;
    text: string;
  }

  let { label, text }: Props = $props();
  let open = $state(false);
</script>

<div class="inline-block">
  <button
    type="button"
    onclick={() => (open = !open)}
    aria-expanded={open}
    class="inline-flex items-center gap-1.5 text-sm font-medium text-[#735d33] hover:text-stone-900 underline decoration-stone-300 underline-offset-4 min-h-[36px] px-1 rounded-md"
  >
    <HelpCircle class="w-4 h-4 shrink-0" aria-hidden="true" />
    <span>{label}</span>
  </button>

  {#if open}
    <div
      transition:slide={{ duration: prefersReducedMotion() ? 0 : 200, easing: easeEmilOut }}
      class="mt-2 p-3.5 rounded-xl bg-stone-100 border border-stone-200 text-sm text-stone-800 leading-relaxed max-w-xl"
    >
      {text}
    </div>
  {/if}
</div>
