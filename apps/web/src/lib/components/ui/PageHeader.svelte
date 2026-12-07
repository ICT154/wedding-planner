<script lang="ts">
  import type { Snippet } from "svelte";
  import ArrowLeft from "lucide-svelte/icons/arrow-left";

  interface Props {
    title: string;
    description?: string;
    backHref?: string;
    backLabel?: string;
    actions?: Snippet;
  }

  let { title, description, backHref, backLabel = "Kembali", actions }: Props = $props();
</script>

<header
  class="bg-[#fefefe] rounded-2xl border border-stone-200 p-4 sm:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
>
  <div class="space-y-1.5 min-w-0">
    {#if backHref}
      <a
        href={backHref}
        class="wp-tactile inline-flex items-center gap-1.5 text-sm font-medium text-[#735d33] hover:text-stone-900 min-h-[36px] -ml-1 px-1 rounded-md"
      >
        <ArrowLeft class="w-4 h-4" aria-hidden="true" />
        <span>{backLabel}</span>
      </a>
    {/if}
    <h1 class="text-xl sm:text-2xl font-bold tracking-tight text-stone-900 leading-snug">
      {title}
    </h1>
    {#if description}
      <p class="text-sm text-stone-600 max-w-2xl leading-relaxed">
        {description}
      </p>
    {/if}
  </div>

  {#if actions}
    <div class="flex flex-wrap items-center gap-2.5 w-full md:w-auto md:justify-end shrink-0">
      {@render actions()}
    </div>
  {/if}
</header>
