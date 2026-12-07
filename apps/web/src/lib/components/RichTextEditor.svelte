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
  class="w-full rounded-lg border border-stone-300 bg-white transition-[border-color,box-shadow] shadow-2xs focus-within:border-stone-800 focus-within:ring-2 focus-within:ring-stone-800/10 {className} {disabled ? 'opacity-60 pointer-events-none' : ''}"
>
  <!-- WYSIWYG Toolbar -->
  <div class="flex flex-wrap items-center gap-1 p-2 bg-stone-50 border-b border-stone-200 rounded-t-lg select-none">
    <button
      type="button"
      onclick={() => format("bold")}
      aria-label="Tebalkan teks"
      class="min-h-[36px] min-w-[36px] p-2 rounded hover:bg-stone-200/80 text-stone-700 transition-colors cursor-pointer inline-flex items-center justify-center"
      title="Tebal (Ctrl+B)"
    >
      <Bold class="w-4 h-4" aria-hidden="true" />
    </button>
    <button
      type="button"
      onclick={() => format("italic")}
      aria-label="Miringkan teks"
      class="min-h-[36px] min-w-[36px] p-2 rounded hover:bg-stone-200/80 text-stone-700 transition-colors cursor-pointer inline-flex items-center justify-center"
      title="Miring (Ctrl+I)"
    >
      <Italic class="w-4 h-4" aria-hidden="true" />
    </button>
    <button
      type="button"
      onclick={() => format("underline")}
      aria-label="Garis bawah teks"
      class="min-h-[36px] min-w-[36px] p-2 rounded hover:bg-stone-200/80 text-stone-700 transition-colors cursor-pointer inline-flex items-center justify-center"
      title="Garis Bawah (Ctrl+U)"
    >
      <Underline class="w-4 h-4" aria-hidden="true" />
    </button>
    <button
      type="button"
      onclick={() => format("strikeThrough")}
      aria-label="Coret teks"
      class="min-h-[36px] min-w-[36px] p-2 rounded hover:bg-stone-200/80 text-stone-700 transition-colors cursor-pointer inline-flex items-center justify-center"
      title="Coret"
    >
      <Strikethrough class="w-4 h-4" aria-hidden="true" />
    </button>

    <div class="w-px h-5 bg-stone-300 mx-0.5"></div>

    <button
      type="button"
      onclick={toggleHeading}
      aria-label="Judul bagian"
      class="min-h-[36px] px-2 rounded hover:bg-stone-200/80 text-stone-700 transition-colors cursor-pointer inline-flex items-center gap-1"
      title="Judul Bagian"
    >
      <Heading class="w-4 h-4" aria-hidden="true" />
      <span class="text-xs font-bold">Judul</span>
    </button>
    <button
      type="button"
      onclick={() => format("insertUnorderedList")}
      aria-label="Daftar poin"
      class="min-h-[36px] min-w-[36px] p-2 rounded hover:bg-stone-200/80 text-stone-700 transition-colors cursor-pointer inline-flex items-center justify-center"
      title="Daftar Poin"
    >
      <List class="w-4 h-4" aria-hidden="true" />
    </button>
    <button
      type="button"
      onclick={() => format("insertOrderedList")}
      aria-label="Daftar bernomor"
      class="min-h-[36px] min-w-[36px] p-2 rounded hover:bg-stone-200/80 text-stone-700 transition-colors cursor-pointer inline-flex items-center justify-center"
      title="Daftar Nomor"
    >
      <ListOrdered class="w-4 h-4" aria-hidden="true" />
    </button>
    <button
      type="button"
      onclick={toggleBlockquote}
      aria-label="Kutipan penting"
      class="min-h-[36px] min-w-[36px] p-2 rounded hover:bg-stone-200/80 text-stone-700 transition-colors cursor-pointer inline-flex items-center justify-center"
      title="Catatan Penting"
    >
      <Quote class="w-4 h-4" aria-hidden="true" />
    </button>

    <div class="w-px h-5 bg-stone-300 mx-0.5"></div>

    <button
      type="button"
      onclick={handleAddLink}
      aria-label="Sisipkan tautan"
      class="min-h-[36px] min-w-[36px] p-2 rounded hover:bg-stone-200/80 text-stone-700 transition-colors cursor-pointer inline-flex items-center justify-center"
      title="Sisipkan Tautan"
    >
      <Link class="w-4 h-4" aria-hidden="true" />
    </button>

    <div class="ml-auto flex items-center">
      <button
        type="button"
        onclick={() => (isSourceMode = !isSourceMode)}
        aria-label={isSourceMode ? "Kembali ke tampilan visual" : "Lihat mode teks mentah"}
        class="min-h-[36px] px-2.5 py-1 text-xs font-medium rounded hover:bg-stone-200 text-stone-700 transition-colors cursor-pointer inline-flex items-center gap-1"
        title="Beralih mode tampilan"
      >
        {#if isSourceMode}
          <Eye class="w-3.5 h-3.5 text-stone-700" aria-hidden="true" />
          <span>Visual</span>
        {:else}
          <Code class="w-3.5 h-3.5 text-stone-700" aria-hidden="true" />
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
      class="w-full p-3 text-sm text-stone-800 bg-stone-50 rounded-b-lg focus:outline-none resize-y"
      style="min-height: {minHeight}; max-height: {maxHeight};"
      placeholder="Isi catatan dalam format HTML..."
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
      class="wysiwyg-content w-full p-3 text-sm text-stone-900 rounded-b-lg focus:outline-none overflow-y-auto leading-relaxed"
      style="min-height: {minHeight}; max-height: {maxHeight};"
    ></div>
  {/if}
</div>

<style>
  .wysiwyg-content:empty:before {
    content: attr(data-placeholder);
    color: #5c5447;
    pointer-events: none;
    display: block;
  }

  :global(.wysiwyg-content h3),
  :global(.prose-vendor h3) {
    font-size: 0.925rem;
    font-weight: 700;
    color: #15211b;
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
    border-left: 3px solid #8f7440;
    padding-left: 0.75rem;
    color: #5c5447;
    font-style: italic;
    margin-top: 0.35rem;
    margin-bottom: 0.35rem;
    background-color: #faf6ed;
    padding-top: 0.25rem;
    padding-bottom: 0.25rem;
    border-radius: 0 0.25rem 0.25rem 0;
  }

  :global(.wysiwyg-content a),
  :global(.prose-vendor a) {
    color: #735d33;
    text-decoration: underline;
    font-weight: 500;
  }

  :global(.wysiwyg-content b),
  :global(.wysiwyg-content strong),
  :global(.prose-vendor b),
  :global(.prose-vendor strong) {
    font-weight: 700;
    color: #15211b;
  }
</style>
