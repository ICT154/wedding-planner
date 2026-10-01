<script lang="ts">
  import Bold from "lucide-svelte/icons/bold";
  import Italic from "lucide-svelte/icons/italic";
  import Underline from "lucide-svelte/icons/underline";
  import Strikethrough from "lucide-svelte/icons/strikethrough";
  import Heading from "lucide-svelte/icons/heading";
  import List from "lucide-svelte/icons/list";
  import ListOrdered from "lucide-svelte/icons/list-ordered";
  import Quote from "lucide-svelte/icons/quote";
  import Link from "lucide-svelte/icons/link";
  import Code from "lucide-svelte/icons/code";
  import Eye from "lucide-svelte/icons/eye";

  interface Props {
    value?: string;
    placeholder?: string;
    minHeight?: string;
    maxHeight?: string;
    disabled?: boolean;
    class?: string;
  }

  let {
    value = $bindable(""),
    placeholder = "Tulis detail catatan, kesepakatan fasilitas, paket yang termasuk, atau termin DP...",
    minHeight = "130px",
    maxHeight = "320px",
    disabled = false,
    class: className = "",
  }: Props = $props();

  let editorEl = $state<HTMLDivElement | null>(null);
  let isSourceMode = $state(false);
  let isFocused = $state(false);

  // Sync external value changes into editorEl when not focused
  $effect(() => {
    if (editorEl && !isSourceMode) {
      const currentHtml = editorEl.innerHTML;
      const targetHtml = value || "";
      if (currentHtml !== targetHtml && !isFocused) {
        editorEl.innerHTML = targetHtml;
      }
    }
  });

  function handleInput() {
    if (!editorEl) return;
    const html = editorEl.innerHTML;
    // Clean up empty break tag artifacts
    if (html === "<br>" || html === "<p><br></p>" || html.trim() === "") {
      value = "";
    } else {
      value = html;
    }
  }

  function format(command: string, arg: string | undefined = undefined) {
    if (disabled || isSourceMode) return;
    document.execCommand(command, false, arg);
    editorEl?.focus();
    handleInput();
  }

  function handleAddLink() {
    if (disabled || isSourceMode) return;
    const url = window.prompt("Masukkan URL tautan (cth. https://instagram.com/vendor):");
    if (url) {
      const validUrl = /^https?:\/\//i.test(url) ? url : `https://${url}`;
      format("createLink", validUrl);
    }
  }

  function toggleHeading() {
    if (disabled || isSourceMode) return;
    const block = document.queryCommandValue("formatBlock");
    if (block === "h3" || block === "heading") {
      format("formatBlock", "<p>");
    } else {
      format("formatBlock", "<h3>");
    }
  }

  function toggleBlockquote() {
    if (disabled || isSourceMode) return;
    const block = document.queryCommandValue("formatBlock");
    if (block === "blockquote") {
      format("formatBlock", "<p>");
    } else {
      format("formatBlock", "<blockquote>");
    }
  }
</script>

<div
  class="w-full rounded-lg border border-stone-300 bg-white transition-all shadow-2xs focus-within:border-stone-800 focus-within:ring-2 focus-within:ring-stone-800/10 {className} {disabled ? 'opacity-60 pointer-events-none' : ''}"
>
  <!-- WYSIWYG Toolbar -->
  <div class="flex flex-wrap items-center gap-0.5 p-1.5 bg-stone-50 border-b border-stone-200 rounded-t-lg select-none">
    <button
      type="button"
      onclick={() => format("bold")}
      class="p-1.5 rounded hover:bg-stone-200/80 text-stone-700 transition-colors cursor-pointer"
      title="Tebal (Bold - Ctrl+B)"
    >
      <Bold class="w-3.5 h-3.5" />
    </button>
    <button
      type="button"
      onclick={() => format("italic")}
      class="p-1.5 rounded hover:bg-stone-200/80 text-stone-700 transition-colors cursor-pointer"
      title="Miring (Italic - Ctrl+I)"
    >
      <Italic class="w-3.5 h-3.5" />
    </button>
    <button
      type="button"
      onclick={() => format("underline")}
      class="p-1.5 rounded hover:bg-stone-200/80 text-stone-700 transition-colors cursor-pointer"
      title="Garis Bawah (Underline - Ctrl+U)"
    >
      <Underline class="w-3.5 h-3.5" />
    </button>
    <button
      type="button"
      onclick={() => format("strikeThrough")}
      class="p-1.5 rounded hover:bg-stone-200/80 text-stone-700 transition-colors cursor-pointer"
      title="Coret (Strikethrough)"
    >
      <Strikethrough class="w-3.5 h-3.5" />
    </button>

    <div class="w-px h-4 bg-stone-300 mx-1"></div>

    <button
      type="button"
      onclick={toggleHeading}
      class="p-1.5 rounded hover:bg-stone-200/80 text-stone-700 transition-colors cursor-pointer inline-flex items-center gap-0.5"
      title="Judul Bagian (Heading 3)"
    >
      <Heading class="w-3.5 h-3.5" />
      <span class="text-[10px] font-bold">H3</span>
    </button>
    <button
      type="button"
      onclick={() => format("insertUnorderedList")}
      class="p-1.5 rounded hover:bg-stone-200/80 text-stone-700 transition-colors cursor-pointer"
      title="Daftar Poin (Bullet List)"
    >
      <List class="w-3.5 h-3.5" />
    </button>
    <button
      type="button"
      onclick={() => format("insertOrderedList")}
      class="p-1.5 rounded hover:bg-stone-200/80 text-stone-700 transition-colors cursor-pointer"
      title="Daftar Nomor (Numbered List)"
    >
      <ListOrdered class="w-3.5 h-3.5" />
    </button>
    <button
      type="button"
      onclick={toggleBlockquote}
      class="p-1.5 rounded hover:bg-stone-200/80 text-stone-700 transition-colors cursor-pointer"
      title="Kutipan / Catatan Penting (Blockquote)"
    >
      <Quote class="w-3.5 h-3.5" />
    </button>

    <div class="w-px h-4 bg-stone-300 mx-1"></div>

    <button
      type="button"
      onclick={handleAddLink}
      class="p-1.5 rounded hover:bg-stone-200/80 text-stone-700 transition-colors cursor-pointer"
      title="Sisipkan Tautan URL"
    >
      <Link class="w-3.5 h-3.5" />
    </button>

    <div class="ml-auto flex items-center">
      <button
        type="button"
        onclick={() => (isSourceMode = !isSourceMode)}
        class="px-2 py-1 text-[10px] font-medium rounded hover:bg-stone-200 text-stone-600 transition-colors cursor-pointer inline-flex items-center gap-1"
        title="Beralih mode tampilan Visual / HTML"
      >
        {#if isSourceMode}
          <Eye class="w-3 h-3 text-stone-700" />
          <span>Visual</span>
        {:else}
          <Code class="w-3 h-3 text-stone-700" />
          <span>HTML</span>
        {/if}
      </button>
    </div>
  </div>

  <!-- Editable Surface -->
  {#if isSourceMode}
    <textarea
      bind:value
      {disabled}
      class="w-full p-3 font-mono text-xs text-stone-800 bg-stone-50 rounded-b-lg focus:outline-none resize-y"
      style="min-height: {minHeight}; max-height: {maxHeight};"
      placeholder="Kode HTML catatan..."
    ></textarea>
  {:else}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      bind:this={editorEl}
      contenteditable={!disabled}
      oninput={handleInput}
      onfocus={() => (isFocused = true)}
      onblur={() => (isFocused = false)}
      data-placeholder={placeholder}
      class="wysiwyg-content w-full p-3 text-xs text-stone-900 rounded-b-lg focus:outline-none overflow-y-auto leading-relaxed"
      style="min-height: {minHeight}; max-height: {maxHeight};"
    ></div>
  {/if}
</div>

<style>
  .wysiwyg-content:empty:before {
    content: attr(data-placeholder);
    color: #a8a29e;
    pointer-events: none;
    display: block;
  }

  :global(.wysiwyg-content h3),
  :global(.prose-vendor h3) {
    font-size: 0.925rem;
    font-weight: 700;
    color: #1c1917;
    margin-top: 0.5rem;
    margin-bottom: 0.25rem;
  }

  :global(.wysiwyg-content p),
  :global(.prose-vendor p) {
    margin-bottom: 0.35rem;
  }

  :global(.wysiwyg-content ul),
  :global(.prose-vendor ul) {
    list-style-type: disc;
    padding-left: 1.25rem;
    margin-top: 0.25rem;
    margin-bottom: 0.35rem;
  }

  :global(.wysiwyg-content ol),
  :global(.prose-vendor ol) {
    list-style-type: decimal;
    padding-left: 1.25rem;
    margin-top: 0.25rem;
    margin-bottom: 0.35rem;
  }

  :global(.wysiwyg-content li),
  :global(.prose-vendor li) {
    margin-bottom: 0.15rem;
  }

  :global(.wysiwyg-content blockquote),
  :global(.prose-vendor blockquote) {
    border-left: 3px solid #d6d3d1;
    padding-left: 0.75rem;
    color: #57534e;
    font-style: italic;
    margin-top: 0.35rem;
    margin-bottom: 0.35rem;
    background-color: #fafaf9;
    padding-top: 0.25rem;
    padding-bottom: 0.25rem;
    border-radius: 0 0.25rem 0.25rem 0;
  }

  :global(.wysiwyg-content a),
  :global(.prose-vendor a) {
    color: #0f766e;
    text-decoration: underline;
    font-weight: 500;
  }

  :global(.wysiwyg-content b),
  :global(.wysiwyg-content strong),
  :global(.prose-vendor b),
  :global(.prose-vendor strong) {
    font-weight: 700;
    color: #1c1917;
  }
</style>
