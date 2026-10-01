<script lang="ts" generics="T extends number | null | undefined">
  interface Props {
    value?: T;
    id?: string;
    name?: string;
    placeholder?: string;
    required?: boolean;
    min?: number;
    max?: number;
    disabled?: boolean;
    class?: string;
    prefix?: string;
    allowZero?: boolean;
    onchange?: (value: T) => void;
  }

  let {
    value = $bindable(0 as unknown as T),
    id,
    name,
    placeholder = "0",
    required = false,
    min,
    max,
    disabled = false,
    class: className = "",
    prefix = "Rp",
    allowZero = true,
    onchange,
  }: Props = $props();

  function formatDisplay(num: number | undefined | null): string {
    if (num === undefined || num === null || (num === 0 && !allowZero)) {
      return "";
    }
    return new Intl.NumberFormat("id-ID").format(num);
  }

  let displayValue = $state(formatDisplay(value as number | null | undefined));
  let inputEl = $state<HTMLInputElement | null>(null);

  // Sync displayValue when external value changes
  $effect(() => {
    const formatted = formatDisplay(value as number | null | undefined);
    const currentDigits = displayValue.replace(/\D/g, "");
    const incomingDigits =
      value === null || value === undefined ? "" : (value as number).toString();
    if (currentDigits !== incomingDigits) {
      displayValue = formatted;
    }
  });

  function handleInput(e: Event) {
    const input = e.target as HTMLInputElement;
    const raw = input.value;
    const cursorPos = input.selectionStart ?? raw.length;
    const digitsBeforeCursor = raw.slice(0, cursorPos).replace(/\D/g, "").length;

    const digits = raw.replace(/\D/g, "");
    let num: number | null = digits ? parseInt(digits, 10) : null;

    if (num !== null && max !== undefined && num > max) {
      num = max;
    }

    if (num === null) {
      value = (allowZero && raw.trim() !== "" ? 0 : null) as unknown as T;
    } else {
      value = num as unknown as T;
    }

    const formatted = digits
      ? new Intl.NumberFormat("id-ID").format(num ?? 0)
      : allowZero && raw.trim() !== ""
        ? "0"
        : "";
    displayValue = formatted;

    requestAnimationFrame(() => {
      if (!inputEl) return;
      let newCursor = 0;
      let count = 0;
      for (let i = 0; i < formatted.length; i++) {
        if (/\d/.test(formatted[i])) {
          count++;
        }
        if (count === digitsBeforeCursor) {
          newCursor = i + 1;
          break;
        }
      }
      if (count < digitsBeforeCursor) {
        newCursor = formatted.length;
      }
      inputEl.setSelectionRange(newCursor, newCursor);
    });

    onchange?.(value);
  }

  function handleBlur() {
    displayValue = formatDisplay(value as number | null | undefined);
  }
</script>

<div
  class="relative flex items-stretch w-full rounded-lg border border-stone-300 bg-white transition-all shadow-2xs focus-within:border-stone-800 focus-within:ring-2 focus-within:ring-stone-800/10 {className}"
>
  {#if prefix}
    <div
      class="px-2.5 sm:px-3 bg-stone-50 border-r border-stone-200 text-stone-500 font-mono text-xs flex items-center justify-center select-none shrink-0 rounded-l-lg font-medium"
    >
      {prefix}
    </div>
  {/if}
  <input
    bind:this={inputEl}
    {id}
    {name}
    type="text"
    inputmode="numeric"
    value={displayValue}
    oninput={handleInput}
    onblur={handleBlur}
    {placeholder}
    {required}
    {disabled}
    class="w-full px-3 py-2 text-xs sm:text-sm font-mono text-stone-900 bg-transparent rounded-r-lg focus:outline-none tabular-nums placeholder:text-stone-400 disabled:bg-stone-50 disabled:text-stone-400"
  />
</div>
