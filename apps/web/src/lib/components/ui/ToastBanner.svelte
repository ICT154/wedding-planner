<script lang="ts">
  import CheckCircle2 from "lucide-svelte/icons/check-circle-2";
  import AlertCircle from "lucide-svelte/icons/alert-circle";
  import Info from "lucide-svelte/icons/info";
  import X from "lucide-svelte/icons/x";
  import { softReveal } from "$lib/utils/motion";

  interface Props {
    message: string;
    tone?: "success" | "error" | "info";
    ondismiss?: () => void;
  }

  let { message, tone = "info", ondismiss }: Props = $props();

  const toneClasses = $derived(
    tone === "success"
      ? "bg-emerald-50 border-emerald-200 text-emerald-950"
      : tone === "error"
        ? "bg-rose-50 border-rose-200 text-rose-950"
        : "bg-stone-100 border-stone-300 text-stone-900",
  );
</script>

{#if message}
  <div
    in:softReveal={{ direction: "in", y: -8, duration: 200 }}
    out:softReveal={{ direction: "out", y: -6, duration: 150 }}
    role={tone === "error" ? "alert" : "status"}
    aria-live="polite"
    class="rounded-xl border px-4 py-3 flex items-center justify-between gap-3 text-sm font-medium {toneClasses}"
  >
    <div class="flex items-center gap-2.5 min-w-0">
      {#if tone === "success"}
        <CheckCircle2 class="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
      {:else if tone === "error"}
        <AlertCircle class="w-4 h-4 text-rose-700 shrink-0" aria-hidden="true" />
      {:else}
        <Info class="w-4 h-4 text-stone-700 shrink-0" aria-hidden="true" />
      {/if}
      <span class="break-words">{message}</span>
    </div>
    {#if ondismiss}
      <button
        type="button"
        onclick={ondismiss}
        aria-label="Tutup pemberitahuan"
        class="min-h-[36px] min-w-[36px] rounded-lg hover:bg-black/5 inline-flex items-center justify-center shrink-0"
      >
        <X class="w-4 h-4" aria-hidden="true" />
      </button>
    {/if}
  </div>
{/if}
