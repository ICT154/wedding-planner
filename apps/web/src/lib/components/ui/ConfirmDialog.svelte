<script lang="ts">
  import AlertTriangle from "lucide-svelte/icons/alert-triangle";
  import { backdropFade, panelTransition } from "$lib/utils/motion";

  interface Props {
    open: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    tone?: "danger" | "primary";
    loading?: boolean;
    onconfirm: () => void;
    oncancel: () => void;
  }

  let {
    open,
    title,
    message,
    confirmLabel = "Ya, Lanjutkan",
    cancelLabel = "Batal",
    tone = "primary",
    loading = false,
    onconfirm,
    oncancel,
  }: Props = $props();

  function handleKeydown(e: KeyboardEvent) {
    if (open && e.key === "Escape" && !loading) {
      e.preventDefault();
      oncancel();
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
      if (e.target === e.currentTarget && !loading) oncancel();
    }}
  >
    <div
      in:panelTransition={{ direction: "in", mobileDrawer: true }}
      out:panelTransition={{ direction: "out", mobileDrawer: true }}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-desc"
      class="w-full max-w-md bg-[#fefefe] rounded-t-2xl sm:rounded-2xl border border-stone-200 shadow-lg p-5 sm:p-6 space-y-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
    >
      <div class="flex items-start gap-3">
        {#if tone === "danger"}
          <div class="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center shrink-0">
            <AlertTriangle class="w-5 h-5 text-rose-700" aria-hidden="true" />
          </div>
        {/if}
        <div class="space-y-1">
          <h2 id="confirm-dialog-title" class="text-base font-bold text-stone-900">
            {title}
          </h2>
          <p id="confirm-dialog-desc" class="text-sm text-stone-600 leading-relaxed">
            {message}
          </p>
        </div>
      </div>

      <div class="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
        <button
          type="button"
          onclick={oncancel}
          disabled={loading}
          class="min-h-[44px] px-4 py-2.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-sm font-semibold text-stone-800 transition-colors"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onclick={onconfirm}
          disabled={loading}
          class="min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold text-white transition-colors disabled:opacity-50 {tone === 'danger'
            ? 'bg-rose-700 hover:bg-rose-800'
            : 'bg-stone-900 hover:bg-stone-800'}"
        >
          {loading ? "Memproses..." : confirmLabel}
        </button>
      </div>
    </div>
  </div>
{/if}
