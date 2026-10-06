<script lang="ts">
  import { invalidateAll } from "$app/navigation";
  import { formatDateId } from "@wedding/shared-utils";
  import CheckSquare from "lucide-svelte/icons/check-square";
  import Square from "lucide-svelte/icons/square";
  import Plus from "lucide-svelte/icons/plus";
  import Search from "lucide-svelte/icons/search";
  import FileText from "lucide-svelte/icons/file-text";
  import Calendar from "lucide-svelte/icons/calendar";
  import CheckCircle2 from "lucide-svelte/icons/check-circle-2";
  import Clock from "lucide-svelte/icons/clock";
  import AlertCircle from "lucide-svelte/icons/alert-circle";
  import Edit3 from "lucide-svelte/icons/edit-3";
  import Trash2 from "lucide-svelte/icons/trash-2";
  import X from "lucide-svelte/icons/x";
  import Sparkles from "lucide-svelte/icons/sparkles";
  import Filter from "lucide-svelte/icons/filter";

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

  // Standard Wedding Preparation Template Checklist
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
      description: "Wajib diurus jika salah satu pihak atau akad nikah berlangsung di luar wilayah kecamatan domisili.",
      notes: "Diurus di KUA setempat sesuai KTP dengan membawa berkas N1-N4 kelurahan.",
    },
    {
      title: "Pemeriksaan Kesehatan Pranikah & Vaksin TT di Puskesmas",
      category: "Kesehatan & Medis Pranikah",
      priority: "high",
      description: "Cek darah lengkap, Hb, golongan darah, skrining talasemia, dan suntik imunisasi TT.",
      notes: "Surat keterangan sehat dan sertifikat imunisasi diserahkan saat pendaftaran KUA.",
    },
    {
      title: "Pas Foto Berlatar Biru (2x3 & 4x6)",
      category: "Berkas & KUA / Catatan Sipil",
      priority: "medium",
      description: "Foto formal berlatar belakang biru (pria berjas/kemeja rapi, wanita berkerudung/berbusana rapi).",
      notes: "Siapkan masing-masing 4-6 lembar ukuran 2x3 dan 4x6.",
    },
    {
      title: "Pendaftaran Berkas Nikah ke KUA / Disdukcapil",
      category: "Berkas & KUA / Catatan Sipil",
      priority: "high",
      description: "Mendaftarkan pernikahan minimal 10 hari kerja sebelum hari H melalui portal Simkah atau langsung.",
      notes: "Lakukan pembayaran biaya nikah (bila nikah di luar KUA/hari libur) ke kas negara.",
    },
    {
      title: "Mengikuti Bimbingan Perkawinan (Bimwin) Pranikah",
      category: "Berkas & KUA / Catatan Sipil",
      priority: "medium",
      description: "Menghadiri kursus pranikah yang diselenggarakan oleh KUA kecamatan setempat.",
      notes: "Sertifikat bimwin akan didapatkan setelah pembekalan selesai.",
    },
    {
      title: "Pengecekan & Persiapan Mahar / Mas Kawin",
      category: "Logistik & Mahar",
      priority: "high",
      description: "Menyiapkan nominal uang kuno/hias, perhiasan emas/logam mulia, dan seperangkat alat sholat.",
      notes: "Pastikan fisik mahar sudah diperiksa kelengkapan dan kebersihannya.",
    },
    {
      title: "Fitting Busana Pengantin & Orang Tua",
      category: "Busana & Penampilan",
      priority: "medium",
      description: "Fitting terakhir busana akad, resepsi, serta pakaian orang tua dan seragam keluarga.",
      notes: "Pastikan sepatu dan aksesori sudah serasi dan nyaman dikenakan.",
    },
    {
      title: "Briefing Panitia Keluarga & Gladi Resik",
      category: "Briefing & Hari H",
      priority: "medium",
      description: "Pertemuan teknis dengan seluruh panitia keluarga, pembawa cincin, saksi, dan penerima tamu.",
      notes: "Bagikan susunan acara (rundown) dan nomor kontak darurat koordinator.",
    },
    {
      title: "Pengambilan Buku Nikah & Pembaruan KTP / KK (Pasca Akad)",
      category: "Berkas & KUA / Catatan Sipil",
      priority: "low",
      description: "Memastikan buku nikah/akta perkawinan sudah ditandatangani dan memperbarui status perkawinan di Disdukcapil.",
      notes: "Buat Kartu Keluarga baru dan ubah status di KTP elektronik.",
    },
  ];

  // Filters & Search
  let searchQuery = $state("");
  let selectedCategory = $state("all");
  let selectedStatus = $state<"all" | "todo" | "done">("all");

  // Modals state
  let showModal = $state(false);
  let isEditing = $state(false);
  let editingId = $state<string | null>(null);

  // Form state
  let formTitle = $state("");
  let formCategory = $state(CATEGORIES[0]);
  let formDueDate = $state("");
  let formPriority = $state<"high" | "medium" | "low">("medium");
  let formDescription = $state("");
  let formNotes = $state("");
  let formError = $state("");
  let isSubmitting = $state(false);

  // Progress calculations
  const stats = $derived.by(() => {
    const list = data.tasks || [];
    const total = list.length;
    const done = list.filter((t: any) => t.status === "done").length;
    const pending = total - done;
    const percent = total > 0 ? Math.round((done / total) * 100) : 0;
    return { total, done, pending, percent };
  });

  // Filtered task list
  const filteredTasks = $derived.by(() => {
    return (data.tasks || []).filter((task: any) => {
      if (selectedStatus === "done" && task.status !== "done") return false;
      if (selectedStatus === "todo" && task.status === "done") return false;
      if (selectedCategory !== "all" && task.category !== selectedCategory) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = task.title?.toLowerCase().includes(q);
        const matchDesc = task.description?.toLowerCase().includes(q);
        const matchNotes = task.notes?.toLowerCase().includes(q);
        const matchCat = task.category?.toLowerCase().includes(q);
        if (!matchTitle && !matchDesc && !matchNotes && !matchCat) return false;
      }
      return true;
    });
  });

  function openCreateModal(defaultCategory?: string) {
    isEditing = false;
    editingId = null;
    formTitle = "";
    formCategory = defaultCategory || CATEGORIES[0];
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
    try {
      const res = await fetch(`/api/weddings/${data.weddingId}/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        await invalidateAll();
      }
    } catch (e) {
      console.error(e);
    }
  }

  async function handleSubmit(e: SubmitEvent) {
    e.preventDefault();
    if (!formTitle.trim()) {
      formError = "Judul to do tidak boleh kosong";
      return;
    }

    isSubmitting = true;
    formError = "";

    const payload = {
      title: formTitle.trim(),
      category: formCategory,
      dueDate: formDueDate || undefined,
      priority: formPriority,
      description: formDescription.trim() || undefined,
      notes: formNotes.trim() || undefined,
    };

    try {
      const url = isEditing && editingId
        ? `/api/weddings/${data.weddingId}/tasks/${editingId}`
        : `/api/weddings/${data.weddingId}/tasks`;

      const method = isEditing && editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json().catch(() => null);
      if (res.ok && !json?.error) {
        showModal = false;
        await invalidateAll();
      } else {
        formError = json?.error?.message || "Gagal menyimpan to do";
      }
    } catch (err: any) {
      formError = err?.message || "Terjadi kesalahan koneksi";
    } finally {
      isSubmitting = false;
    }
  }

  async function handleDelete(task: any) {
    if (!confirm(`Hapus to do "${task.title}"?`)) return;

    try {
      const res = await fetch(`/api/weddings/${data.weddingId}/tasks/${task.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        await invalidateAll();
      } else {
        alert("Gagal menghapus to do");
      }
    } catch (e) {
      console.error(e);
    }
  }

  async function handleLoadTemplates() {
    if (data.tasks.length > 0) {
      if (!confirm("Tambahkan daftar checklist berkas pernikahan standar ke daftar Anda?")) {
        return;
      }
    }

    isSubmitting = true;
    try {
      for (const t of STANDARD_TEMPLATES) {
        await fetch(`/api/weddings/${data.weddingId}/tasks`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(t),
        });
      }
      await invalidateAll();
    } finally {
      isSubmitting = false;
    }
  }
</script>

<svelte:head>
  <title>To Do & Berkas - Personal Wedding Planner</title>
</svelte:head>

<div class="space-y-6 max-w-7xl mx-auto pb-16">
  <!-- Header & Actions -->
  <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 rounded-xl border border-stone-200 shadow-2xs">
    <div>
      <div class="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-700 text-[11px] font-medium mb-1.5">
        <CheckSquare class="w-3.5 h-3.5 text-[#c29b38]" />
        <span>Checklist Persiapan Pranikah</span>
      </div>
      <h1 class="text-xl sm:text-2xl font-bold tracking-tight text-stone-900">
        To Do & Berkas Pernikahan
      </h1>
      <p class="text-xs text-stone-500 mt-1">
        Pantau kelengkapan administrasi KUA/Catatan Sipil, berkas kelurahan, tes kesehatan, dan persiapan teknis.
      </p>
    </div>

    <div class="flex flex-wrap items-center gap-2 w-full sm:w-auto">
      <button
        onclick={handleLoadTemplates}
        disabled={isSubmitting}
        class="inline-flex items-center gap-1.5 px-3.5 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold rounded-lg border border-stone-300 transition-colors cursor-pointer disabled:opacity-50"
        title="Muat template berkas KUA, kelurahan, dan kesehatan secara otomatis"
      >
        <Sparkles class="w-3.5 h-3.5 text-[#c29b38]" />
        <span>Muat Berkas Standar</span>
      </button>

      <button
        onclick={() => openCreateModal()}
        class="inline-flex items-center gap-1.5 px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-lg shadow-2xs transition-colors cursor-pointer"
      >
        <Plus class="w-3.5 h-3.5" />
        <span>Tambah To Do Baru</span>
      </button>
    </div>
  </div>

  <!-- Progress Bar & Quick Stats Cards -->
  <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
    <!-- Card 1: Total Tasks -->
    <div class="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs space-y-1">
      <div class="flex items-center justify-between text-stone-500">
        <span class="text-[11px] font-semibold uppercase tracking-wider text-stone-600">Total To Do</span>
        <FileText class="w-4 h-4 text-stone-500" />
      </div>
      <div class="text-2xl font-bold text-stone-900 tabular-nums">
        {stats.total} <span class="text-xs font-normal text-stone-500">Hal</span>
      </div>
      <p class="text-[11px] text-stone-400">Seluruh tugas & berkas yang terdata</p>
    </div>

    <!-- Card 2: Selesai -->
    <div class="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs space-y-1">
      <div class="flex items-center justify-between text-stone-500">
        <span class="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">Sudah Selesai</span>
        <CheckCircle2 class="w-4 h-4 text-emerald-600" />
      </div>
      <div class="text-2xl font-bold text-emerald-800 tabular-nums">
        {stats.done} <span class="text-xs font-normal text-emerald-600">Selesai</span>
      </div>
      <p class="text-[11px] text-emerald-700/80">Dokumen / tugas telah beres</p>
    </div>

    <!-- Card 3: Belum Selesai -->
    <div class="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs space-y-1">
      <div class="flex items-center justify-between text-stone-500">
        <span class="text-[11px] font-semibold uppercase tracking-wider text-amber-700">Belum Selesai</span>
        <Clock class="w-4 h-4 text-amber-600" />
      </div>
      <div class="text-2xl font-bold text-amber-800 tabular-nums">
        {stats.pending} <span class="text-xs font-normal text-amber-600">Pending</span>
      </div>
      <p class="text-[11px] text-amber-700/80">Perlu disiapkan & diselesaikan</p>
    </div>

    <!-- Card 4: Progress Percentage -->
    <div class="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs space-y-2">
      <div class="flex items-center justify-between text-stone-500">
        <span class="text-[11px] font-semibold uppercase tracking-wider text-[#c29b38]">Tingkat Penyelesaian</span>
        <CheckSquare class="w-4 h-4 text-[#c29b38]" />
      </div>
      <div class="flex items-baseline justify-between">
        <span class="text-2xl font-bold text-stone-900 tabular-nums">
          {stats.percent}%
        </span>
        <span class="text-xs text-stone-500">
          {stats.done} dari {stats.total}
        </span>
      </div>
      <div class="w-full h-1.5 bg-stone-100 rounded-full overflow-hidden">
        <div
          class="h-full rounded-full transition-all duration-500 {stats.percent >= 100 ? 'bg-emerald-600' : 'bg-[#c29b38]'}"
          style="width: {stats.percent}%"
        ></div>
      </div>
    </div>
  </div>

  <!-- Search & Filter Controls -->
  <div class="bg-white p-3.5 rounded-xl border border-stone-200 shadow-2xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
    <!-- Search Bar -->
    <div class="relative flex-1 max-w-md">
      <Search class="w-3.5 h-3.5 absolute left-3 top-3 text-stone-400" />
      <input
        type="text"
        bind:value={searchQuery}
        placeholder="Cari berkas, tugas, atau catatan..."
        class="w-full pl-9 pr-3 py-1.5 text-xs bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:bg-white focus:border-stone-400 transition-colors"
      />
    </div>

    <!-- Filter Dropdowns -->
    <div class="flex flex-wrap items-center gap-2">
      <div class="flex items-center gap-1.5 text-xs text-stone-500">
        <Filter class="w-3.5 h-3.5 text-stone-400" />
        <span class="hidden sm:inline">Kategori:</span>
      </div>
      <select
        bind:value={selectedCategory}
        class="px-2.5 py-1.5 text-xs bg-stone-50 border border-stone-200 rounded-lg text-stone-700 cursor-pointer focus:bg-white"
      >
        <option value="all">Semua Kategori</option>
        {#each CATEGORIES as cat}
          <option value={cat}>{cat}</option>
        {/each}
      </select>

      <div class="flex bg-stone-100 p-0.5 rounded-lg border border-stone-200 text-xs">
        <button
          onclick={() => (selectedStatus = "all")}
          class="px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer {selectedStatus === 'all' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-600 hover:text-stone-900'}"
        >
          Semua
        </button>
        <button
          onclick={() => (selectedStatus = "todo")}
          class="px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer {selectedStatus === 'todo' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-600 hover:text-stone-900'}"
        >
          Belum Selesai
        </button>
        <button
          onclick={() => (selectedStatus = "done")}
          class="px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer {selectedStatus === 'done' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-600 hover:text-stone-900'}"
        >
          Selesai
        </button>
      </div>
    </div>
  </div>

  <!-- Checklist List Container -->
  <div class="bg-white rounded-xl border border-stone-200 shadow-2xs overflow-hidden">
    <div class="bg-stone-50 px-5 py-3 border-b border-stone-200 flex justify-between items-center">
      <span class="font-semibold text-xs text-stone-900">
        Daftar Checklist ({filteredTasks.length} Item)
      </span>
      <span class="text-xs text-stone-500">
        Klik kotak centang untuk menandai selesai
      </span>
    </div>

    {#if filteredTasks.length === 0}
      <div class="p-12 text-center space-y-3">
        <div class="w-12 h-12 rounded-xl bg-stone-100 text-stone-400 flex items-center justify-center mx-auto">
          <CheckSquare class="w-6 h-6" />
        </div>
        <div>
          <h3 class="text-sm font-bold text-stone-800">Tidak ada to do yang sesuai</h3>
          <p class="text-xs text-stone-500 mt-1 max-w-sm mx-auto">
            {data.tasks.length === 0
              ? 'Mulai dengan menambahkan to do baru atau klik "Muat Berkas Standar" untuk checklist otomatis.'
              : 'Ubah filter atau kata kunci pencarian Anda untuk melihat item lain.'}
          </p>
        </div>
        {#if data.tasks.length === 0}
          <div class="pt-2">
            <button
              onclick={handleLoadTemplates}
              class="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-lg shadow-2xs cursor-pointer inline-flex items-center gap-1.5"
            >
              <Sparkles class="w-3.5 h-3.5 text-[#c29b38]" />
              <span>Muat Berkas Standar Sekarang</span>
            </button>
          </div>
        {/if}
      </div>
    {:else}
      <ul class="divide-y divide-stone-100">
        {#each filteredTasks as task}
          {@const isDone = task.status === "done"}
          <li class="p-4 sm:p-5 hover:bg-stone-50/70 transition-colors flex items-start gap-3.5 {isDone ? 'bg-stone-50/40 opacity-75' : ''}">
            <!-- Toggle Checkbox Button -->
            <button
              type="button"
              onclick={() => handleToggleStatus(task)}
              class="mt-0.5 text-stone-400 hover:text-stone-900 cursor-pointer transition-colors shrink-0"
              title={isDone ? "Tandai belum selesai" : "Tandai selesai"}
            >
              {#if isDone}
                <div class="w-5 h-5 rounded bg-emerald-600 text-white flex items-center justify-center">
                  <CheckCircle2 class="w-3.5 h-3.5 stroke-[2.5]" />
                </div>
              {:else}
                <div class="w-5 h-5 rounded border-2 border-stone-300 hover:border-stone-500 bg-white flex items-center justify-center transition-colors"></div>
              {/if}
            </button>

            <!-- Task Content -->
            <div class="flex-1 min-w-0 space-y-1">
              <div class="flex flex-wrap items-center gap-2">
                <span class="font-bold text-xs sm:text-sm {isDone ? 'line-through text-stone-400' : 'text-stone-900'}">
                  {task.title}
                </span>

                <!-- Priority Badge -->
                {#if task.priority === "high"}
                  <span class="px-1.5 py-0.2 rounded text-[9px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                    Penting
                  </span>
                {:else if task.priority === "medium"}
                  <span class="px-1.5 py-0.2 rounded text-[9px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
                    Sedang
                  </span>
                {:else}
                  <span class="px-1.5 py-0.2 rounded text-[9px] font-medium bg-stone-100 text-stone-600 border border-stone-200">
                    Biasa
                  </span>
                {/if}

                <!-- Category Badge -->
                {#if task.category}
                  <span class="px-2 py-0.5 rounded text-[10px] font-medium bg-stone-100 text-stone-600 border border-stone-200/80">
                    {task.category}
                  </span>
                {/if}
              </div>

              {#if task.description}
                <p class="text-xs text-stone-600 {isDone ? 'line-through text-stone-400' : ''}">
                  {task.description}
                </p>
              {/if}

              <!-- Sub-details: Due date & Notes -->
              <div class="flex flex-wrap items-center gap-3 pt-0.5 text-[11px] text-stone-500">
                {#if task.dueDate}
                  <span class="inline-flex items-center gap-1">
                    <Calendar class="w-3 h-3 text-stone-400" />
                    <span>Batas Waktu: {formatDateId(task.dueDate)}</span>
                  </span>
                {/if}

                {#if task.notes}
                  <span class="inline-flex items-center gap-1 text-stone-500 italic bg-stone-100/70 px-2 py-0.5 rounded border border-stone-200/60 max-w-md truncate">
                    <AlertCircle class="w-3 h-3 text-stone-400 shrink-0" />
                    <span>{task.notes}</span>
                  </span>
                {/if}
              </div>
            </div>

            <!-- Action buttons -->
            <div class="flex items-center gap-1 shrink-0 pt-0.5">
              <button
                type="button"
                onclick={() => openEditModal(task)}
                class="p-1.5 text-stone-400 hover:text-stone-700 hover:bg-stone-200/60 rounded-md transition-colors cursor-pointer"
                title="Edit To Do"
              >
                <Edit3 class="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onclick={() => handleDelete(task)}
                class="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                title="Hapus To Do"
              >
                <Trash2 class="w-3.5 h-3.5" />
              </button>
            </div>
          </li>
        {/each}
      </ul>
    {/if}
  </div>
</div>

<!-- Modal Tambah / Edit To Do -->
{#if showModal}
  <div class="fixed inset-0 bg-stone-900/50 flex items-center justify-center p-4 z-50">
    <div class="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl border border-stone-200">
      <div class="flex justify-between items-center pb-3 border-b border-stone-100">
        <h3 class="font-bold text-sm text-stone-900">
          {isEditing ? "Edit Checklist To Do" : "Tambah Checklist To Do Baru"}
        </h3>
        <button
          onclick={() => (showModal = false)}
          class="text-stone-400 hover:text-stone-600 cursor-pointer"
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      {#if formError}
        <div class="p-3 bg-rose-50 text-rose-800 text-xs rounded-lg border border-rose-200 flex items-start gap-2">
          <AlertCircle class="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
          <span>{formError}</span>
        </div>
      {/if}

      <form onsubmit={handleSubmit} class="space-y-3 text-xs">
        <div>
          <label for="formTitle" class="block font-medium text-stone-700 mb-1">
            Judul Tugas / Berkas <span class="text-rose-500">*</span>
          </label>
          <input
            id="formTitle"
            type="text"
            bind:value={formTitle}
            required
            placeholder="Contoh: Mengurus Surat N1-N4 ke Kelurahan"
            class="w-full px-3 py-2 border border-stone-300 rounded-lg bg-stone-50/50 focus:bg-white"
          />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label for="formCategory" class="block font-medium text-stone-700 mb-1">
              Kategori
            </label>
            <select
              id="formCategory"
              bind:value={formCategory}
              class="w-full px-3 py-2 border border-stone-300 rounded-lg bg-white"
            >
              {#each CATEGORIES as cat}
                <option value={cat}>{cat}</option>
              {/each}
            </select>
          </div>

          <div>
            <label for="formPriority" class="block font-medium text-stone-700 mb-1">
              Prioritas
            </label>
            <select
              id="formPriority"
              bind:value={formPriority}
              class="w-full px-3 py-2 border border-stone-300 rounded-lg bg-white"
            >
              <option value="high">Penting / Mendesak</option>
              <option value="medium">Sedang / Normal</option>
              <option value="low">Rendah / Opsional</option>
            </select>
          </div>
        </div>

        <div>
          <label for="formDueDate" class="block font-medium text-stone-700 mb-1">
            Batas Waktu (Deadline)
          </label>
          <input
            id="formDueDate"
            type="date"
            bind:value={formDueDate}
            class="w-full px-3 py-2 border border-stone-300 rounded-lg bg-white"
          />
        </div>

        <div>
          <label for="formDescription" class="block font-medium text-stone-700 mb-1">
            Keterangan / Deskripsi
          </label>
          <textarea
            id="formDescription"
            rows="2"
            bind:value={formDescription}
            placeholder="Langkah atau penjelasan yang harus diselesaikan..."
            class="w-full px-3 py-2 border border-stone-300 rounded-lg bg-stone-50/50 focus:bg-white"
          ></textarea>
        </div>

        <div>
          <label for="formNotes" class="block font-medium text-stone-700 mb-1">
            Catatan Tambahan (Syarat berkas / dokumen yang perlu dibawa)
          </label>
          <input
            id="formNotes"
            type="text"
            bind:value={formNotes}
            placeholder="Contoh: Bawa fotokopi KTP, KK, dan pas foto 2 lembar"
            class="w-full px-3 py-2 border border-stone-300 rounded-lg bg-stone-50/50 focus:bg-white"
          />
        </div>

        <div class="flex justify-end gap-2 pt-3 border-t border-stone-100">
          <button
            type="button"
            onclick={() => (showModal = false)}
            class="px-3.5 py-1.5 border border-stone-300 text-stone-600 rounded-lg hover:bg-stone-50 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            class="px-4 py-1.5 bg-stone-900 hover:bg-stone-800 text-white font-semibold rounded-lg shadow-2xs cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? "Menyimpan..." : isEditing ? "Simpan Perubahan" : "Tambah To Do"}
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}
