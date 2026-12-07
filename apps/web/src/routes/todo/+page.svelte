<script lang="ts">
  import { invalidateAll } from "$app/navigation";
  import { formatDateId } from "@wedding/shared-utils";
  import PageHeader from "$lib/components/ui/PageHeader.svelte";
  import ModalSheet from "$lib/components/ui/ModalSheet.svelte";
  import ConfirmDialog from "$lib/components/ui/ConfirmDialog.svelte";
  import ToastBanner from "$lib/components/ui/ToastBanner.svelte";
  import StateView from "$lib/components/ui/StateView.svelte";
  import Plus from "lucide-svelte/icons/plus";
  import Search from "lucide-svelte/icons/search";
  import FileText from "lucide-svelte/icons/file-text";
  import Calendar from "lucide-svelte/icons/calendar";
  import CheckCircle2 from "lucide-svelte/icons/check-circle-2";
  import AlertCircle from "lucide-svelte/icons/alert-circle";
  import Edit3 from "lucide-svelte/icons/edit-3";
  import Trash2 from "lucide-svelte/icons/trash-2";

  let { data } = $props();

  const CATEGORIES = [
    "Berkas & KUA / Catatan Sipil",
    "Administrasi RT / RW / Kelurahan",
    "Kesehatan & Medis Pranikah",
    "Busana & Penampilan",
    "Logistik & Mahar",
    "Briefing & Hari H",
    "Lainnya",
  ];

  const STANDARD_TEMPLATES = [
    {
      title: "Surat Pengantar RT & RW",
      category: "Administrasi RT / RW / Kelurahan",
      priority: "high",
      description: "Meminta surat pengantar nikah dari RT dan RW domisili masing-masing calon pengantin.",
      notes: "Bawa fotokopi KTP, KK, dan pas foto.",
    },
    {
      title: "Surat N1, N2, N4 dari Kantor Kelurahan / Desa",
      category: "Administrasi RT / RW / Kelurahan",
      priority: "high",
      description: "Surat keterangan untuk nikah, asal-usul, dan persetujuan mempelai dari kelurahan.",
      notes: "Bawa surat pengantar RT/RW, fotokopi akta kelahiran, dan ijazah.",
    },
    {
      title: "Surat Rekomendasi Numpang Nikah (KUA Asal)",
      category: "Berkas & KUA / Catatan Sipil",
      priority: "high",
      description: "Wajib diurus jika akad nikah berlangsung di luar kecamatan domisili KTP.",
      notes: "Diurus di KUA setempat dengan membawa berkas N1 sampai N4.",
    },
    {
      title: "Pemeriksaan Kesehatan Pranikah & Suntik TT di Puskesmas",
      category: "Kesehatan & Medis Pranikah",
      priority: "high",
      description: "Cek darah lengkap, golongan darah, dan imunisasi TT calon pengantin.",
      notes: "Surat keterangan sehat diserahkan saat pendaftaran KUA.",
    },
    {
      title: "Pas Foto Berlatar Biru (2x3 & 4x6)",
      category: "Berkas & KUA / Catatan Sipil",
      priority: "medium",
      description: "Foto formal berlatar biru untuk keperluan buku nikah atau akta.",
      notes: "Siapkan masing-masing 4 sampai 6 lembar.",
    },
    {
      title: "Pendaftaran Berkas Nikah ke KUA / Disdukcapil",
      category: "Berkas & KUA / Catatan Sipil",
      priority: "high",
      description: "Mendaftarkan pernikahan minimal 10 hari kerja sebelum hari H.",
      notes: "Bayar biaya nikah resmi ke kas negara bila nikah di luar KUA atau hari libur.",
    },
    {
      title: "Mengikuti Bimbingan Perkawinan (Bimwin)",
      category: "Berkas & KUA / Catatan Sipil",
      priority: "medium",
      description: "Menghadiri pembekalan pranikah yang diadakan KUA setempat.",
      notes: "Simpan sertifikat setelah pembekalan selesai.",
    },
    {
      title: "Menyiapkan Mahar / Mas Kawin",
      category: "Logistik & Mahar",
      priority: "high",
      description: "Memastikan kelengkapan mahar, perhiasan, dan perlengkapannya.",
      notes: "Periksa kembali kelengkapan sebelum hari akad.",
    },
    {
      title: "Fitting Busana Pengantin & Orang Tua",
      category: "Busana & Penampilan",
      priority: "medium",
      description: "Mencoba ukuran akhir busana akad, resepsi, dan seragam keluarga.",
      notes: "Cek kecocokan dengan sepatu dan aksesori.",
    },
    {
      title: "Briefing Keluarga & Gladi Resik",
      category: "Briefing & Hari H",
      priority: "medium",
      description: "Pertemuan singkat dengan saksi, pembawa cincin, dan penerima tamu.",
      notes: "Bagikan jadwal acara dan nomor kontak koordinator.",
    },
    {
      title: "Pengambilan Buku Nikah & Pembaruan KTP / KK",
      category: "Berkas & KUA / Catatan Sipil",
      priority: "low",
      description: "Mengurus pembaruan status perkawinan di KK dan KTP setelah acara.",
      notes: "Bawa buku nikah dan KTP lama ke Disdukcapil.",
    },
  ];

  let searchQuery = $state("");
  let selectedCategory = $state("all");
  let selectedStatus = $state<"all" | "todo" | "done">("all");
  let feedbackMsg = $state("");
  let feedbackTone: "success" | "error" = $state("success");

  let showModal = $state(false);
  let isEditing = $state(false);
  let editingId = $state<string | null>(null);

  let formTitle = $state("");
  let formCategory = $state(CATEGORIES[0]);
  let formDueDate = $state("");
  let formPriority = $state<"high" | "medium" | "low">("medium");
  let formDescription = $state("");
  let formNotes = $state("");
  let formError = $state("");
  let isSubmitting = $state(false);

  let confirmState = $state<{
    open: boolean;
    title: string;
    message: string;
    tone: "danger" | "primary";
    confirmLabel: string;
    loading: boolean;
    action: (() => Promise<void>) | null;
  }>({
    open: false,
    title: "",
    message: "",
    tone: "danger",
    confirmLabel: "Ya, Lanjutkan",
    loading: false,
    action: null,
  });

  function askConfirm(
    title: string,
    message: string,
    tone: "danger" | "primary",
    confirmLabel: string,
    action: () => Promise<void>,
  ) {
    confirmState = { open: true, title, message, tone, confirmLabel, loading: false, action };
  }

  async function runConfirmedAction() {
    if (!confirmState.action) return;
    confirmState.loading = true;
    try {
      await confirmState.action();
    } finally {
      confirmState = { ...confirmState, open: false, loading: false, action: null };
    }
  }

  const stats = $derived.by(() => {
    const list = data.tasks || [];
    const total = list.length;
    const done = list.filter((t: any) => t.status === "done").length;
    const pending = total - done;
    const percent = total > 0 ? Math.round((done / total) * 100) : 0;
    return { total, done, pending, percent };
  });

  const filteredTasks = $derived.by(() => {
    return (data.tasks || []).filter((task: any) => {
      if (selectedStatus === "done" && task.status !== "done") return false;
      if (selectedStatus === "todo" && task.status === "done") return false;
      if (selectedCategory !== "all" && task.category !== selectedCategory) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          task.title?.toLowerCase().includes(q) ||
          task.description?.toLowerCase().includes(q) ||
          task.notes?.toLowerCase().includes(q) ||
          task.category?.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  });

  function openCreateModal() {
    isEditing = false;
    editingId = null;
    formTitle = "";
    formCategory = CATEGORIES[0];
    formDueDate = "";
    formPriority = "medium";
    formDescription = "";
    formNotes = "";
    formError = "";
    showModal = true;
  }

  function openEditModal(task: any) {
    isEditing = true;
    editingId = task.id;
    formTitle = task.title || "";
    formCategory = task.category || CATEGORIES[0];
    formDueDate = task.dueDate ? new Date(task.dueDate).toISOString().split("T")[0] : "";
    formPriority = task.priority || "medium";
    formDescription = task.description || "";
    formNotes = task.notes || "";
    formError = "";
    showModal = true;
  }

  async function handleToggleStatus(task: any) {
    const newStatus = task.status === "done" ? "todo" : "done";
    const res = await fetch(`/api/weddings/${data.weddingId}/tasks/${task.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    if (res.ok) await invalidateAll();
  }

  async function handleSubmit(e: SubmitEvent) {
    e.preventDefault();
    if (!formTitle.trim()) {
      formError = "Judul tugas tidak boleh kosong.";
      return;
    }
    isSubmitting = true;
    formError = "";
    try {
      const url =
        isEditing && editingId
          ? `/api/weddings/${data.weddingId}/tasks/${editingId}`
          : `/api/weddings/${data.weddingId}/tasks`;
      const method = isEditing && editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: formTitle.trim(),
          category: formCategory,
          dueDate: formDueDate || undefined,
          priority: formPriority,
          description: formDescription.trim() || undefined,
          notes: formNotes.trim() || undefined,
        }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && !json?.error) {
        showModal = false;
        feedbackTone = "success";
        feedbackMsg = isEditing ? "Tugas berhasil diperbarui." : "Tugas baru ditambahkan.";
        await invalidateAll();
      } else {
        formError = json?.error?.message || "Gagal menyimpan tugas.";
      }
    } catch (err: any) {
      formError = err?.message || "Terjadi kesalahan koneksi.";
    } finally {
      isSubmitting = false;
    }
  }

  function handleDelete(task: any) {
    askConfirm(
      `Hapus tugas "${task.title}"?`,
      "Item checklist ini akan dihapus dari daftar Anda.",
      "danger",
      "Ya, Hapus",
      async () => {
        const res = await fetch(`/api/weddings/${data.weddingId}/tasks/${task.id}`, {
          method: "DELETE",
        });
        if (res.ok) {
          feedbackTone = "success";
          feedbackMsg = `"${task.title}" dihapus.`;
          await invalidateAll();
        } else {
          feedbackTone = "error";
          feedbackMsg = "Gagal menghapus tugas.";
        }
      },
    );
  }

  async function insertTemplates() {
    isSubmitting = true;
    try {
      for (const t of STANDARD_TEMPLATES) {
        await fetch(`/api/weddings/${data.weddingId}/tasks`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(t),
        });
      }
      feedbackTone = "success";
      feedbackMsg = "Daftar berkas & checklist nikah standar berhasil dimuat.";
      await invalidateAll();
    } finally {
      isSubmitting = false;
    }
  }

  function handleLoadTemplates() {
    if (data.tasks.length > 0) {
      askConfirm(
        "Muat daftar berkas nikah standar?",
        "11 tugas standar pengurusan KUA, RT/RW, kesehatan pranikah, dan briefing akan ditambahkan ke daftar Anda.",
        "primary",
        "Ya, Tambahkan",
        insertTemplates,
      );
    } else {
      insertTemplates();
    }
  }
</script>

<svelte:head>
  <title>Tugas & Berkas Nikah - Perencana Pernikahan</title>
</svelte:head>

<div class="space-y-6">
  <PageHeader
    title="Daftar Tugas & Berkas Nikah"
    description="Pantau pengurusan surat RT/RW, berkas KUA atau Catatan Sipil, tes kesehatan pranikah, dan kelengkapan mahar."
  >
    {#snippet actions()}
      <button
        type="button"
        onclick={handleLoadTemplates}
        disabled={isSubmitting}
        class="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-white hover:bg-stone-50 text-stone-800 text-sm font-semibold rounded-xl border border-stone-300 disabled:opacity-50"
      >
        <FileText class="w-4 h-4 text-[#735d33]" aria-hidden="true" />
        <span>Muat Berkas Standar</span>
      </button>

      <button
        type="button"
        onclick={openCreateModal}
        class="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold rounded-xl"
      >
        <Plus class="w-4 h-4" aria-hidden="true" />
        <span>Tambah Tugas</span>
      </button>
    {/snippet}
  </PageHeader>

  <ToastBanner message={feedbackMsg} tone={feedbackTone} ondismiss={() => (feedbackMsg = "")} />

  <!-- Ringkasan Progres -->
  <section class="bg-[#fefefe] rounded-2xl border border-stone-200 p-5 space-y-3">
    <div class="grid grid-cols-3 gap-3 text-center sm:text-left">
      <div>
        <div class="text-xs text-stone-600">Total Tugas</div>
        <div class="text-xl font-bold text-stone-900 tabular-nums">{stats.total}</div>
      </div>
      <div>
        <div class="text-xs text-emerald-900">Sudah Selesai</div>
        <div class="text-xl font-bold text-emerald-800 tabular-nums">{stats.done}</div>
      </div>
      <div>
        <div class="text-xs text-stone-600">Belum Beres</div>
        <div class="text-xl font-bold text-[#735d33] tabular-nums">{stats.pending}</div>
      </div>
    </div>

    <div class="space-y-1">
      <div class="flex justify-between text-xs text-stone-600">
        <span>Progres Kelengkapan</span>
        <strong class="text-stone-900 tabular-nums">{stats.percent}%</strong>
      </div>
      <div class="w-full h-2.5 bg-stone-100 rounded-full overflow-hidden">
        <div class="h-full rounded-full bg-emerald-700" style="width: {stats.percent}%"></div>
      </div>
    </div>
  </section>

  <!-- Filter Bar -->
  <div class="bg-[#fefefe] p-3.5 rounded-2xl border border-stone-200 flex flex-col md:flex-row gap-3">
    <div class="relative flex-1">
      <Search class="w-4 h-4 absolute left-3.5 top-3.5 text-stone-500 pointer-events-none" aria-hidden="true" />
      <input
        type="text"
        bind:value={searchQuery}
        aria-label="Cari tugas atau berkas"
        placeholder="Cari nama berkas atau catatan..."
        class="w-full min-h-[44px] pl-10 pr-3 py-2 text-base sm:text-sm bg-white border border-stone-300 rounded-xl text-stone-900"
      />
    </div>

    <select
      bind:value={selectedCategory}
      aria-label="Filter kategori berkas"
      class="min-h-[44px] px-3.5 py-2 text-base sm:text-sm bg-white border border-stone-300 rounded-xl text-stone-900"
    >
      <option value="all">Semua Kategori</option>
      {#each CATEGORIES as cat}
        <option value={cat}>{cat}</option>
      {/each}
    </select>

    <div class="grid grid-cols-3 bg-stone-100 p-1 rounded-xl border border-stone-200 text-xs font-semibold">
      <button
        type="button"
        onclick={() => (selectedStatus = "all")}
        class="min-h-[38px] px-3 rounded-lg {selectedStatus === 'all' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-700'}"
      >
        Semua
      </button>
      <button
        type="button"
        onclick={() => (selectedStatus = "todo")}
        class="min-h-[38px] px-3 rounded-lg {selectedStatus === 'todo' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-700'}"
      >
        Belum
      </button>
      <button
        type="button"
        onclick={() => (selectedStatus = "done")}
        class="min-h-[38px] px-3 rounded-lg {selectedStatus === 'done' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-700'}"
      >
        Selesai
      </button>
    </div>
  </div>

  <!-- Daftar Checklist -->
  <section class="bg-[#fefefe] rounded-2xl border border-stone-200 overflow-hidden">
    {#if filteredTasks.length === 0}
      <StateView
        variant="empty"
        title="Belum ada tugas di daftar ini"
        description={data.tasks.length === 0
          ? 'Klik "Muat Berkas Standar" untuk mengisi otomatis daftar surat RT/RW, KUA, dan kesehatan pranikah.'
          : "Ubah kata kunci pencarian atau filter untuk melihat item lainnya."}
        actionLabel={data.tasks.length === 0 ? "Muat Berkas Standar Sekarang" : undefined}
        onaction={data.tasks.length === 0 ? handleLoadTemplates : undefined}
      />
    {:else}
      <ul class="divide-y divide-stone-100">
        {#each filteredTasks as task}
          {@const isDone = task.status === "done"}
          <li class="p-4 sm:p-5 flex items-start gap-3 {isDone ? 'bg-stone-50/60' : ''}">
            <button
              type="button"
              onclick={() => handleToggleStatus(task)}
              aria-label={isDone ? `Tandai ${task.title} belum selesai` : `Tandai ${task.title} selesai`}
              class="min-h-[44px] min-w-[44px] -ml-2 -mt-1 rounded-xl flex items-center justify-center shrink-0 hover:bg-stone-100"
            >
              {#if isDone}
                <span class="w-6 h-6 rounded-md bg-emerald-700 text-white flex items-center justify-center">
                  <CheckCircle2 class="w-4 h-4" aria-hidden="true" />
                </span>
              {:else}
                <span class="w-6 h-6 rounded-md border-2 border-stone-400 bg-white"></span>
              {/if}
            </button>

            <div class="flex-1 min-w-0 space-y-1.5">
              <div class="flex flex-wrap items-center gap-2">
                <span class="font-bold text-base {isDone ? 'line-through text-stone-500' : 'text-stone-900'}">
                  {task.title}
                </span>

                {#if task.priority === "high"}
                  <span class="px-2 py-0.5 rounded-md text-xs font-semibold bg-rose-50 text-rose-900 border border-rose-200">
                    Penting
                  </span>
                {/if}
                {#if task.category}
                  <span class="px-2 py-0.5 rounded-md text-xs font-medium bg-stone-100 text-stone-700 border border-stone-200">
                    {task.category}
                  </span>
                {/if}
              </div>

              {#if task.description}
                <p class="text-sm text-stone-700 {isDone ? 'line-through text-stone-500' : ''}">
                  {task.description}
                </p>
              {/if}

              <div class="flex flex-wrap items-center gap-3 text-xs text-stone-600">
                {#if task.dueDate}
                  <span class="inline-flex items-center gap-1">
                    <Calendar class="w-3.5 h-3.5 text-stone-500" aria-hidden="true" />
                    <span>Batas: {formatDateId(task.dueDate)}</span>
                  </span>
                {/if}
                {#if task.notes}
                  <span class="inline-flex items-center gap-1 bg-stone-100 px-2.5 py-1 rounded-lg border border-stone-200 text-stone-700">
                    <AlertCircle class="w-3.5 h-3.5 text-stone-500 shrink-0" aria-hidden="true" />
                    <span>{task.notes}</span>
                  </span>
                {/if}
              </div>
            </div>

            <div class="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onclick={() => openEditModal(task)}
                aria-label="Ubah {task.title}"
                class="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
              >
                <Edit3 class="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onclick={() => handleDelete(task)}
                aria-label="Hapus {task.title}"
                class="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-stone-200 bg-white text-rose-700 hover:bg-rose-50"
              >
                <Trash2 class="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </li>
        {/each}
      </ul>
    {/if}
  </section>
</div>

<ModalSheet
  open={showModal}
  title={isEditing ? "Ubah Tugas / Berkas" : "Tambah Tugas / Berkas Baru"}
  maxWidth="max-w-md"
  onclose={() => (showModal = false)}
>
  <ToastBanner message={formError} tone="error" />

  <form onsubmit={handleSubmit} class="space-y-4">
    <div>
      <label for="formTitle" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Judul Tugas / Berkas <span class="text-rose-700">*</span>
      </label>
      <input
        id="formTitle"
        type="text"
        bind:value={formTitle}
        required
        placeholder="Contoh: Mengurus Surat N1-N4 ke Kelurahan"
        class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm border border-stone-300 rounded-xl bg-white text-stone-900"
      />
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label for="formCategory" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Kategori
        </label>
        <select
          id="formCategory"
          bind:value={formCategory}
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm border border-stone-300 rounded-xl bg-white text-stone-900"
        >
          {#each CATEGORIES as cat}
            <option value={cat}>{cat}</option>
          {/each}
        </select>
      </div>

      <div>
        <label for="formPriority" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Prioritas
        </label>
        <select
          id="formPriority"
          bind:value={formPriority}
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm border border-stone-300 rounded-xl bg-white text-stone-900"
        >
          <option value="high">Penting / Mendesak</option>
          <option value="medium">Normal</option>
          <option value="low">Bisa Menyusul</option>
        </select>
      </div>
    </div>

    <div>
      <label for="formDueDate" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Batas Waktu (Opsional)
      </label>
      <input
        id="formDueDate"
        type="date"
        bind:value={formDueDate}
        class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm border border-stone-300 rounded-xl bg-white text-stone-900"
      />
    </div>

    <div>
      <label for="formDescription" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Penjelasan Singkat
      </label>
      <textarea
        id="formDescription"
        rows="2"
        bind:value={formDescription}
        placeholder="Langkah yang harus dilakukan..."
        class="w-full px-3.5 py-2.5 text-base sm:text-sm border border-stone-300 rounded-xl bg-white text-stone-900"
      ></textarea>
    </div>

    <div>
      <label for="formNotes" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Syarat Dokumen / Catatan Tambahan
      </label>
      <input
        id="formNotes"
        type="text"
        bind:value={formNotes}
        placeholder="Contoh: Bawa fotokopi KTP, KK, dan pas foto"
        class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm border border-stone-300 rounded-xl bg-white text-stone-900"
      />
    </div>

    <div class="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
      <button
        type="button"
        onclick={() => (showModal = false)}
        class="min-h-[44px] px-4 py-2 border border-stone-300 text-stone-700 text-sm font-semibold rounded-xl hover:bg-stone-50"
      >
        Batal
      </button>
      <button
        type="submit"
        disabled={isSubmitting}
        class="min-h-[44px] px-5 py-2 bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold rounded-xl disabled:opacity-50"
      >
        {isSubmitting ? "Menyimpan..." : isEditing ? "Simpan Perubahan" : "Tambah Tugas"}
      </button>
    </div>
  </form>
</ModalSheet>

<ConfirmDialog
  open={confirmState.open}
  title={confirmState.title}
  message={confirmState.message}
  tone={confirmState.tone}
  confirmLabel={confirmState.confirmLabel}
  loading={confirmState.loading}
  onconfirm={runConfirmedAction}
  oncancel={() => (confirmState = { ...confirmState, open: false })}
/>
