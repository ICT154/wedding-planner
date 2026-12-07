<script lang="ts">
  import { slide } from "svelte/transition";
  import { formatRupiah, formatDateId, calcPercentage } from "@wedding/shared-utils";
  import { easeEmilOut, prefersReducedMotion } from "$lib/utils/motion";
  import Building2 from "lucide-svelte/icons/building-2";
  import ChevronDown from "lucide-svelte/icons/chevron-down";
  import CreditCard from "lucide-svelte/icons/credit-card";
  import Edit3 from "lucide-svelte/icons/edit-3";
  import Trash2 from "lucide-svelte/icons/trash-2";
  import Plus from "lucide-svelte/icons/plus";
  import CheckCircle2 from "lucide-svelte/icons/check-circle-2";
  import AlertCircle from "lucide-svelte/icons/alert-circle";
  import Clock from "lucide-svelte/icons/clock";

  interface Props {
    item: any;
    assignedVendor: any;
    dueInfo: { label: string; sublabel?: string; type: string; colorClass: string };
    isExpanded: boolean;
    onToggleExpand: () => void;
    onRecordPayment: () => void;
    onEditItem: () => void;
    onDeleteItem: () => void;
    onEditPayment: (payment: any) => void;
    onDeletePayment: (payment: any) => void;
    getPaymentTypeLabel: (type: string) => string;
  }

  let {
    item,
    assignedVendor,
    dueInfo,
    isExpanded,
    onToggleExpand,
    onRecordPayment,
    onEditItem,
    onDeleteItem,
    onEditPayment,
    onDeletePayment,
    getPaymentTypeLabel,
  }: Props = $props();

  const refCost = $derived(item.negotiatedCost ?? item.plannedCost ?? 0);
  const remaining = $derived(Math.max(0, refCost - (item.paidAmount || 0)));
  const percentPaid = $derived(calcPercentage(item.paidAmount || 0, refCost));
  const paymentsCount = $derived((item.payments || []).length);
</script>

<article class="bg-white rounded-2xl border border-stone-200 p-4 space-y-3">
  <div class="flex items-start justify-between gap-2">
    <div class="min-w-0 space-y-1">
      <div class="flex items-center gap-2 flex-wrap">
        <h4 class="text-base font-bold text-stone-900 leading-snug">{item.name}</h4>
        {#if item.isOverBudget}
          <span class="px-2 py-0.5 bg-rose-50 text-rose-900 border border-rose-200 text-xs rounded-md font-semibold">
            Melebihi Rencana
          </span>
        {/if}
      </div>

      <div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone-600">
        {#if item.vendorId && (assignedVendor || item.vendorName)}
          <span class="inline-flex items-center gap-1 font-medium text-stone-800">
            <Building2 class="w-3.5 h-3.5 text-stone-600" aria-hidden="true" />
            {item.vendorName || assignedVendor?.name}
          </span>
        {:else}
          <span>Urus sendiri (tanpa vendor)</span>
        {/if}
        {#if item.payer}
          <span>• Pembayar: {item.payer}</span>
        {/if}
      </div>
    </div>

    <span
      class="px-2.5 py-1 rounded-lg text-xs font-semibold shrink-0 {item.paymentStatus === 'paid'
        ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
        : item.paymentStatus === 'partial'
          ? 'bg-amber-50 text-amber-900 border border-amber-200'
          : 'bg-stone-100 text-stone-800 border border-stone-200'}"
    >
      {item.paymentStatus === "paid"
        ? "Lunas"
        : item.paymentStatus === "partial"
          ? "Cicilan"
          : "Belum Bayar"}
    </span>
  </div>

  <!-- Angka Ringkas -->
  <div class="grid grid-cols-2 gap-2.5 bg-stone-50 rounded-xl p-3 border border-stone-200 text-xs">
    <div>
      <div class="text-stone-600">Rencana Biaya</div>
      <div class="font-semibold text-stone-900 tabular-nums mt-0.5">{formatRupiah(item.plannedCost)}</div>
    </div>
    <div>
      <div class="text-stone-600">Harga Deal</div>
      <div class="font-semibold text-stone-900 tabular-nums mt-0.5">
        {item.negotiatedCost != null ? formatRupiah(item.negotiatedCost) : "Belum deal"}
      </div>
    </div>
    <div>
      <div class="text-stone-600">Sudah Dibayar</div>
      <div class="font-bold text-emerald-800 tabular-nums mt-0.5">{formatRupiah(item.paidAmount)}</div>
    </div>
    <div>
      <div class="text-stone-600">Sisa Tagihan</div>
      <div class="font-bold text-stone-900 tabular-nums mt-0.5">{formatRupiah(remaining)}</div>
    </div>
  </div>

  <!-- Progress & Jatuh Tempo -->
  <div class="space-y-2">
    <div class="w-full bg-stone-100 h-2 rounded-full overflow-hidden">
      <div class="bg-emerald-700 h-full rounded-full" style="width: {Math.min(100, percentPaid)}%"></div>
    </div>
    <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
      <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border {dueInfo.colorClass}">
        {#if dueInfo.type === "paid"}
          <CheckCircle2 class="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
        {:else if dueInfo.type === "overdue" || dueInfo.type === "today"}
          <AlertCircle class="w-3.5 h-3.5 text-rose-700" aria-hidden="true" />
        {:else if dueInfo.type === "urgent" || dueInfo.type === "soon"}
          <Clock class="w-3.5 h-3.5 text-amber-800" aria-hidden="true" />
        {/if}
        <span>{dueInfo.label}</span>
      </span>
      <span class="text-stone-600 font-medium tabular-nums">{percentPaid}% terbayar</span>
    </div>
  </div>

  {#if item.notes}
    <p class="text-xs text-stone-700 bg-stone-50 px-3 py-2 rounded-lg border border-stone-200">
      Catatan: {item.notes}
    </p>
  {/if}

  <!-- Tombol Aksi Ramah Sentuh -->
  <div class="flex flex-wrap items-center gap-2 pt-1">
    <button
      type="button"
      onclick={onRecordPayment}
      class="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold rounded-xl transition-colors"
    >
      <CreditCard class="w-4 h-4" aria-hidden="true" />
      <span>Catat Bayar</span>
    </button>

    <button
      type="button"
      onclick={onToggleExpand}
      aria-expanded={isExpanded}
      class="min-h-[44px] inline-flex items-center justify-center gap-1 px-3 py-2 bg-white hover:bg-stone-50 text-stone-800 border border-stone-300 text-xs font-semibold rounded-xl transition-colors"
    >
      <span>Riwayat ({paymentsCount})</span>
      <ChevronDown class="w-4 h-4 transition-transform {isExpanded ? 'rotate-180' : ''}" aria-hidden="true" />
    </button>

    <button
      type="button"
      onclick={onEditItem}
      aria-label="Ubah rincian {item.name}"
      class="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-700"
    >
      <Edit3 class="w-4 h-4" aria-hidden="true" />
    </button>

    <button
      type="button"
      onclick={onDeleteItem}
      aria-label="Hapus {item.name}"
      class="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-stone-300 bg-white hover:bg-rose-50 text-rose-700"
    >
      <Trash2 class="w-4 h-4" aria-hidden="true" />
    </button>
  </div>

  <!-- Riwayat Pembayaran di Mobile -->
  {#if isExpanded}
    <div
      transition:slide={{ duration: prefersReducedMotion() ? 0 : 200, easing: easeEmilOut }}
      class="pt-3 border-t border-stone-200 space-y-2.5"
    >
      <div class="flex items-center justify-between">
        <span class="text-xs font-bold text-stone-900">Riwayat Pembayaran ({paymentsCount})</span>
        <button
          type="button"
          onclick={onRecordPayment}
          class="text-xs font-semibold text-[#735d33] underline inline-flex items-center gap-1 min-h-[36px]"
        >
          <Plus class="w-3.5 h-3.5" aria-hidden="true" />
          Tambah Cicilan
        </button>
      </div>

      {#if !item.payments || item.payments.length === 0}
        <p class="text-xs text-stone-600 bg-stone-50 p-3 rounded-xl border border-dashed border-stone-300 text-center">
          Belum ada pembayaran yang dicatat untuk pos ini.
        </p>
      {:else}
        <div class="space-y-2">
          {#each item.payments as p}
            <div class="p-3 rounded-xl bg-stone-50 border border-stone-200 flex items-start justify-between gap-2 text-xs">
              <div class="space-y-0.5 min-w-0">
                <div class="font-bold text-emerald-800 tabular-nums">{formatRupiah(p.amount)}</div>
                <div class="text-stone-800 font-medium">
                  {getPaymentTypeLabel(p.paymentType)} • {formatDateId(p.paymentDate)}
                </div>
                <div class="text-stone-600">
                  {p.paymentMethod || "-"}{p.payer ? ` • ${p.payer}` : ""}
                </div>
                {#if p.notes}
                  <div class="text-stone-600 italic">{p.notes}</div>
                {/if}
              </div>
              <div class="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onclick={() => onEditPayment(p)}
                  aria-label="Edit pembayaran"
                  class="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg bg-white border border-stone-200 text-stone-700"
                >
                  <Edit3 class="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onclick={() => onDeletePayment(p)}
                  aria-label="Hapus pembayaran"
                  class="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg bg-white border border-stone-200 text-rose-700"
                >
                  <Trash2 class="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          {/each}
        </div>
      {/if}
    </div>
  {/if}
</article>
