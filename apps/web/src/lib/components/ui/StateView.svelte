<script lang="ts">
  import AlertCircle from "lucide-svelte/icons/alert-circle";
  import Inbox from "lucide-svelte/icons/inbox";
  import Loader2 from "lucide-svelte/icons/loader-2";

  interface Props {
    variant: "empty" | "loading" | "error";
    title: string;
    description?: string;
    actionLabel?: string;
    onaction?: () => void;
    actionHref?: string;
  }

  let {
    variant,
    title,
    description,
    actionLabel,
    onaction,
    actionHref,
  }: Props = $props();
</script>

<div
  class="bg-[#fefefe] rounded-2xl border border-stone-200 p-6 sm:p-10 text-center flex flex-col items-center justify-center gap-3"
  role={variant === "error" ? "alert" : "status"}
>
  <div
    class="w-11 h-11 rounded-xl flex items-center justify-center {variant === 'error'
      ? 'bg-rose-50 text-rose-700 border border-rose-200'
      : 'bg-stone-100 text-stone-700 border border-stone-200'}"
  >
    {#if variant === "loading"}
      <Loader2 class="w-5 h-5 animate-spin" aria-hidden="true" />
    {:else if variant === "error"}
      <AlertCircle class="w-5 h-5" aria-hidden="true" />
    {:else}
      <Inbox class="w-5 h-5" aria-hidden="true" />
    {/if}
  </div>

  <div class="space-y-1 max-w-md">
    <h2 class="text-base font-bold text-stone-900">{title}</h2>
    {#if description}
      <p class="text-sm text-stone-600 leading-relaxed">{description}</p>
    {/if}
  </div>

  {#if actionLabel && actionHref}
    <a
      href={actionHref}
      class="mt-1 min-h-[44px] px-5 py-2.5 bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold rounded-xl inline-flex items-center justify-center transition-colors"
    >
      {actionLabel}
    </a>
  {:else if actionLabel && onaction}
    <button
      type="button"
      onclick={onaction}
      class="mt-1 min-h-[44px] px-5 py-2.5 bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold rounded-xl inline-flex items-center justify-center transition-colors"
    >
      {actionLabel}
    </button>
  {/if}
</div>
