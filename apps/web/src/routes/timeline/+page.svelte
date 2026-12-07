<script lang="ts">
  import { onMount } from "svelte";
  import { invalidateAll } from "$app/navigation";
  import { softReveal } from "$lib/utils/motion";
  import PageHeader from "$lib/components/ui/PageHeader.svelte";
  import ModalSheet from "$lib/components/ui/ModalSheet.svelte";
  import ConfirmDialog from "$lib/components/ui/ConfirmDialog.svelte";
  import ToastBanner from "$lib/components/ui/ToastBanner.svelte";
  import StateView from "$lib/components/ui/StateView.svelte";
  import RichTextEditor from "$lib/components/RichTextEditor.svelte";
  import Plus from "lucide-svelte/icons/plus";
  import Lock from "lucide-svelte/icons/lock";
  import Check from "lucide-svelte/icons/check";
  import Clock from "lucide-svelte/icons/clock";
  import CalendarDays from "lucide-svelte/icons/calendar-days";
  import Kanban from "lucide-svelte/icons/kanban";
  import List from "lucide-svelte/icons/list";
  import ChevronLeft from "lucide-svelte/icons/chevron-left";
  import ChevronRight from "lucide-svelte/icons/chevron-right";
  import Pencil from "lucide-svelte/icons/pencil";
  import Trash2 from "lucide-svelte/icons/trash-2";
  import Eye from "lucide-svelte/icons/eye";
  import Printer from "lucide-svelte/icons/printer";
  import Search from "lucide-svelte/icons/search";
  import X from "lucide-svelte/icons/x";
  import Building2 from "lucide-svelte/icons/building-2";
  import Heart from "lucide-svelte/icons/heart";

  let { data } = $props();

  let activeView = $state<"agenda" | "calendar" | "kanban">("calendar");
  let activeKanbanCol = $state<"todo" | "in_progress" | "blocked" | "done">("todo");
  let selectedCalendarDateStr = $state<string>(new Date().toISOString().split("T")[0]);

  onMount(() => {
    if (window.innerWidth < 768) {
      activeView = "agenda";
    }
  });

  let milestoneFilter = $state("all");
  let categoryFilter = $state("all");
  let priorityFilter = $state("all");
  let statusFilter = $state("all");
  let searchQuery = $state("");
  let feedbackMsg = $state("");
  let feedbackTone: "success" | "error" = $state("success");

  const weddingDateStr = $derived(data.wedding?.weddingDate || null);
  const weddingDateObj = $derived(weddingDateStr ? new Date(weddingDateStr) : null);

  let calCurrent = $state(new Date());

  $effect(() => {
    if (weddingDateObj) {
      calCurrent = new Date(weddingDateObj.getFullYear(), weddingDateObj.getMonth(), 1);
      selectedCalendarDateStr = weddingDateStr!.split("T")[0];
    }
  });

  const MONTH_NAMES_ID = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember",
  ];
  const DAY_NAMES_ID = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

  function prevMonth() {
    calCurrent = new Date(calCurrent.getFullYear(), calCurrent.getMonth() - 1, 1);
  }
  function nextMonth() {
    calCurrent = new Date(calCurrent.getFullYear(), calCurrent.getMonth() + 1, 1);
  }
  function goToToday() {
    const today = new Date();
    calCurrent = new Date(today.getFullYear(), today.getMonth(), 1);
    selectedCalendarDateStr = today.toISOString().split("T")[0];
  }
  function goToWeddingMonth() {
    if (weddingDateObj && weddingDateStr) {
      calCurrent = new Date(weddingDateObj.getFullYear(), weddingDateObj.getMonth(), 1);
      selectedCalendarDateStr = weddingDateStr.split("T")[0];
    }
  }

  const columns: Array<{ id: "todo" | "in_progress" | "blocked" | "done"; name: string; badge: string }> = [
    { id: "todo", name: "Belum Mulai", badge: "bg-stone-100 text-stone-800 border-stone-300" },
    { id: "in_progress", name: "Dikerjakan", badge: "bg-amber-50 text-amber-900 border-amber-200" },
    { id: "blocked", name: "Tertunda", badge: "bg-rose-50 text-rose-900 border-rose-200" },
    { id: "done", name: "Selesai", badge: "bg-emerald-50 text-emerald-900 border-emerald-200" },
  ];

  const statusLabels: Record<string, string> = {
    todo: "Belum Mulai",
    in_progress: "Dikerjakan",
    blocked: "Tertunda",
    done: "Selesai",
  };

  const milestones = ["H-12", "H-9", "H-6", "H-3", "H-1M", "H-1W", "H-1D", "H-Day"];

  function isTaskOverdue(task: any): boolean {
    if (task.status === "done" || !task.dueDate) return false;
    const due = new Date(task.dueDate.split("T")[0]);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    due.setHours(0, 0, 0, 0);
    return due < today;
  }

  function getDeadlineDiffText(dueDateStr: string | null | undefined) {
    if (!dueDateStr) return null;
    const due = new Date(dueDateStr.split("T")[0]);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    due.setHours(0, 0, 0, 0);
    const diffDays = Math.round((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return { text: "Hari ini", isPast: false };
    if (diffDays === 1) return { text: "Besok", isPast: false };
    if (diffDays > 1) return { text: `${diffDays} hari lagi`, isPast: false };
    return { text: `Lewat ${Math.abs(diffDays)} hari`, isPast: true };
  }

  const availableCategories = $derived<string[]>([
    "all",
    ...Array.from(new Set<string>((data.tasks || []).map((t: any) => (t.category || "Umum") as string))),
  ]);

  const totalTasksCount = $derived(data.tasks.length);
  const doneTasksCount = $derived(data.tasks.filter((t: any) => t.status === "done").length);
  const overdueTasksCount = $derived(data.tasks.filter(isTaskOverdue).length);
  const progressPercent = $derived(
    totalTasksCount > 0 ? Math.round((doneTasksCount / totalTasksCount) * 100) : 0,
  );

  const filteredTasks = $derived.by(() => {
    return (data.tasks || []).filter((t: any) => {
      if (milestoneFilter !== "all" && t.milestoneLabel !== milestoneFilter) return false;
      if (categoryFilter !== "all" && (t.category || "Umum") !== categoryFilter) return false;
      if (priorityFilter !== "all" && t.priority !== priorityFilter) return false;
      if (statusFilter !== "all") {
        if (statusFilter === "overdue") {
          if (!isTaskOverdue(t)) return false;
        } else if (t.status !== statusFilter) {
          return false;
        }
      }
      if (searchQuery.trim() !== "") {
        const q = searchQuery.toLowerCase();
        const match =
          t.title?.toLowerCase().includes(q) ||
          t.description?.toLowerCase().includes(q) ||
          t.category?.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  });

  const activeKanbanTasks = $derived(
    filteredTasks.filter((t: any) => t.status === activeKanbanCol),
  );

  interface CalendarDay {
    dateStr: string;
    dayNumber: number;
    isCurrentMonth: boolean;
    isToday: boolean;
    isWeddingDay: boolean;
    tasks: any[];
  }

  const calendarDays = $derived.by(() => {
    const year = calCurrent.getFullYear();
    const month = calCurrent.getMonth();
    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);
    const startDayOfWeek = (firstDayOfMonth.getDay() + 6) % 7;
    const totalDaysInMonth = lastDayOfMonth.getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();
    const todayStr = new Date().toISOString().split("T")[0];
    const wDayStr = weddingDateStr ? weddingDateStr.split("T")[0] : null;
    const days: CalendarDay[] = [];

    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      const d = new Date(year, month - 1, daysInPrevMonth - i);
      const dStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      days.push({
        dateStr: dStr,
        dayNumber: daysInPrevMonth - i,
        isCurrentMonth: false,
        isToday: dStr === todayStr,
        isWeddingDay: dStr === wDayStr,
        tasks: filteredTasks.filter((t: any) => t.dueDate && t.dueDate.split("T")[0] === dStr),
      });
    }
    for (let i = 1; i <= totalDaysInMonth; i++) {
      const dStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(i).padStart(2, "0")}`;
      days.push({
        dateStr: dStr,
        dayNumber: i,
        isCurrentMonth: true,
        isToday: dStr === todayStr,
        isWeddingDay: dStr === wDayStr,
        tasks: filteredTasks.filter((t: any) => t.dueDate && t.dueDate.split("T")[0] === dStr),
      });
    }
    const remaining = (7 - (days.length % 7)) % 7;
    for (let i = 1; i <= remaining; i++) {
      const d = new Date(year, month + 1, i);
      const dStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      days.push({
        dateStr: dStr,
        dayNumber: i,
        isCurrentMonth: false,
        isToday: dStr === todayStr,
        isWeddingDay: dStr === wDayStr,
        tasks: filteredTasks.filter((t: any) => t.dueDate && t.dueDate.split("T")[0] === dStr),
      });
    }
    return days;
  });

  const selectedDayTasks = $derived(
    filteredTasks.filter(
      (t: any) => t.dueDate && t.dueDate.split("T")[0] === selectedCalendarDateStr,
    ),
  );

  const agendaTasks = $derived.by(() => {
    return [...filteredTasks].sort((a: any, b: any) => {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    });
  });

  async function updateTaskStatus(taskId: string, newStatus: string) {
    feedbackMsg = "";
    try {
      const res = await fetch(`/api/weddings/${data.weddingId}/tasks/${taskId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const json = await res.json();
      if (!res.ok) {
        feedbackTone = "error";
        feedbackMsg = json.error?.message || "Gagal mengubah status jadwal.";
        return;
      }
      await invalidateAll();
    } catch {
      feedbackTone = "error";
      feedbackMsg = "Terjadi kesalahan saat memperbarui status.";
    }
  }

  async function toggleDone(task: any) {
    await updateTaskStatus(task.id, task.status === "done" ? "todo" : "done");
  }

  // Add Task Modal
  let showAddModal = $state(false);
  let title = $state("");
  let category = $state("Umum");
  let dueDate = $state("");
  let priority: "high" | "medium" | "low" = $state("medium");
  let vendorId = $state("");
  let selectedDeps = $state<string[]>([]);
  let notes = $state("");
  let isSubmitting = $state(false);
  let addErrorMsg = $state("");

  function openAddModal(prefilledDate?: string) {
    title = "";
    category = "Umum";
    dueDate = prefilledDate || "";
    priority = "medium";
    vendorId = "";
    selectedDeps = [];
    notes = "";
    addErrorMsg = "";
    showAddModal = true;
  }

  async function handleCreateTask(e: SubmitEvent) {
    e.preventDefault();
    isSubmitting = true;
    addErrorMsg = "";
    try {
      const res = await fetch(`/api/weddings/${data.weddingId}/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          category: category.trim() || "Umum",
          dueDate: dueDate || undefined,
          priority,
          vendorId: vendorId || undefined,
          notes: notes || undefined,
          dependencies: selectedDeps,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        addErrorMsg = json.error?.message || "Gagal membuat jadwal.";
        return;
      }
      showAddModal = false;
      feedbackTone = "success";
      feedbackMsg = "Jadwal baru berhasil ditambahkan.";
      await invalidateAll();
    } catch {
      addErrorMsg = "Terjadi kesalahan koneksi.";
    } finally {
      isSubmitting = false;
    }
  }

  // Edit Task Modal
  let showEditModal = $state(false);
  let editId = $state("");
  let editTitle = $state("");
  let editCategory = $state("Umum");
  let editDueDate = $state("");
  let editPriority: "high" | "medium" | "low" = $state("medium");
  let editStatus: "todo" | "in_progress" | "blocked" | "done" = $state("todo");
  let editVendorId = $state("");
  let editSelectedDeps = $state<string[]>([]);
  let editNotes = $state("");
  let isEditing = $state(false);
  let editErrorMsg = $state("");

  function openEditModal(task: any) {
    editId = task.id;
    editTitle = task.title || "";
    editCategory = task.category || "Umum";
    editDueDate = task.dueDate ? task.dueDate.split("T")[0] : "";
    editPriority = task.priority || "medium";
    editStatus = task.status || "todo";
    editVendorId = task.vendorId || "";
    editSelectedDeps = task.dependencies || [];
    editNotes = task.notes || "";
    editErrorMsg = "";
    showEditModal = true;
  }

  async function handleUpdateTask(e: SubmitEvent) {
    e.preventDefault();
    if (!editId) return;
    isEditing = true;
    editErrorMsg = "";
    try {
      const res = await fetch(`/api/weddings/${data.weddingId}/tasks/${editId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle.trim(),
          category: editCategory.trim() || "Umum",
          dueDate: editDueDate || null,
          priority: editPriority,
          status: editStatus,
          vendorId: editVendorId || null,
          notes: editNotes || null,
          dependencies: editSelectedDeps,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        editErrorMsg = json.error?.message || "Gagal memperbarui jadwal.";
        return;
      }
      showEditModal = false;
      feedbackTone = "success";
      feedbackMsg = "Jadwal berhasil diperbarui.";
      await invalidateAll();
    } catch {
      editErrorMsg = "Terjadi kesalahan koneksi.";
    } finally {
      isEditing = false;
    }
  }

  // Confirm Delete
  let confirmState = $state<{
    open: boolean;
    task: any;
    loading: boolean;
  }>({ open: false, task: null, loading: false });

  function openDeleteModal(task: any) {
    confirmState = { open: true, task, loading: false };
  }

  async function handleDeleteTask() {
    if (!confirmState.task) return;
    confirmState.loading = true;
    try {
      const res = await fetch(`/api/weddings/${data.weddingId}/tasks/${confirmState.task.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        if (viewingTask && viewingTask.id === confirmState.task.id) {
          showDetailModal = false;
          viewingTask = null;
        }
        confirmState = { open: false, task: null, loading: false };
        feedbackTone = "success";
        feedbackMsg = "Jadwal berhasil dihapus.";
        await invalidateAll();
      } else {
        feedbackTone = "error";
        feedbackMsg = "Gagal menghapus jadwal.";
      }
    } finally {
      confirmState.loading = false;
    }
  }

  let showDetailModal = $state(false);
  let viewingTask = $state<any>(null);

  function openDetailModal(task: any) {
    viewingTask = task;
    showDetailModal = true;
  }
</script>

<svelte:head>
  <title>Jadwal & Acara - Perencana Pernikahan</title>
</svelte:head>

<div class="space-y-6">
  <PageHeader
    title="Jadwal & Agenda Acara"
    description="Atur jadwal rapat vendor, fitting baju, dan susunan waktu persiapan menuju Hari H. (Untuk daftar berkas KUA/RT/RW, buka menu Tugas & Berkas)."
  >
    {#snippet actions()}
      <button
        type="button"
        onclick={() => window.print()}
        class="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-white hover:bg-stone-50 text-stone-800 text-sm font-semibold rounded-xl border border-stone-300 print:hidden"
      >
        <Printer class="w-4 h-4" aria-hidden="true" />
        <span>Cetak</span>
      </button>

      <button
        type="button"
        onclick={() => openAddModal()}
        class="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-stone-900 hover:bg-stone-800 text-sm font-semibold text-white rounded-xl print:hidden"
      >
        <Plus class="w-4 h-4" aria-hidden="true" />
        <span>Tambah Jadwal</span>
      </button>
    {/snippet}
  </PageHeader>

  <ToastBanner message={feedbackMsg} tone={feedbackTone} ondismiss={() => (feedbackMsg = "")} />

  <!-- Ringkasan Progres + Pilihan Tampilan -->
  <div class="bg-[#fefefe] rounded-2xl border border-stone-200 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
    <div class="flex flex-wrap items-center gap-4 text-sm">
      <div>
        <span class="text-stone-600">Selesai:</span>
        <strong class="text-emerald-800 ml-1">{doneTasksCount} dari {totalTasksCount} ({progressPercent}%)</strong>
      </div>
      {#if overdueTasksCount > 0}
        <span class="px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-900 text-xs font-semibold">
          {overdueTasksCount} lewat tenggat
        </span>
      {/if}
    </div>

    <div role="tablist" aria-label="Mode tampilan jadwal" class="grid grid-cols-3 gap-1.5 bg-stone-100 p-1 rounded-xl border border-stone-200 w-full md:w-auto">
      <button
        type="button"
        role="tab"
        aria-selected={activeView === "agenda"}
        onclick={() => (activeView = "agenda")}
        class="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors {activeView === 'agenda'
          ? 'bg-white text-stone-900 shadow-xs'
          : 'text-stone-700'}"
      >
        <List class="w-4 h-4" aria-hidden="true" />
        <span>Daftar</span>
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={activeView === "calendar"}
        onclick={() => (activeView = "calendar")}
        class="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors {activeView === 'calendar'
          ? 'bg-white text-stone-900 shadow-xs'
          : 'text-stone-700'}"
      >
        <CalendarDays class="w-4 h-4" aria-hidden="true" />
        <span>Kalender</span>
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={activeView === "kanban"}
        onclick={() => (activeView = "kanban")}
        class="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors {activeView === 'kanban'
          ? 'bg-white text-stone-900 shadow-xs'
          : 'text-stone-700'}"
      >
        <Kanban class="w-4 h-4" aria-hidden="true" />
        <span>Status</span>
      </button>
    </div>
  </div>

  <!-- Pencarian & Filter -->
  <div class="bg-[#fefefe] p-3.5 rounded-2xl border border-stone-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 print:hidden">
    <div class="relative">
      <Search class="w-4 h-4 absolute left-3.5 top-3.5 text-stone-500 pointer-events-none" aria-hidden="true" />
      <input
        type="text"
        bind:value={searchQuery}
        aria-label="Cari jadwal"
        placeholder="Cari agenda atau kategori..."
        class="w-full min-h-[44px] pl-10 pr-3 py-2 text-base sm:text-sm bg-white rounded-xl border border-stone-300 text-stone-900"
      />
    </div>

    <select
      bind:value={categoryFilter}
      aria-label="Filter kategori jadwal"
      class="min-h-[44px] px-3 py-2 text-base sm:text-sm bg-white rounded-xl border border-stone-300 text-stone-900"
    >
      <option value="all">Semua Kategori</option>
      {#each availableCategories.filter((c) => c !== "all") as cat}
        <option value={cat}>{cat}</option>
      {/each}
    </select>

    <select
      bind:value={statusFilter}
      aria-label="Filter status jadwal"
      class="min-h-[44px] px-3 py-2 text-base sm:text-sm bg-white rounded-xl border border-stone-300 text-stone-900"
    >
      <option value="all">Semua Status</option>
      <option value="todo">Belum Mulai</option>
      <option value="in_progress">Dikerjakan</option>
      <option value="blocked">Tertunda</option>
      <option value="done">Selesai</option>
      <option value="overdue">Lewat Tenggat</option>
    </select>

    <select
      bind:value={milestoneFilter}
      aria-label="Filter waktu hitung mundur"
      class="min-h-[44px] px-3 py-2 text-base sm:text-sm bg-white rounded-xl border border-stone-300 text-stone-900"
    >
      <option value="all">Semua Rentang Waktu</option>
      {#each milestones as ms}
        <option value={ms}>{ms}</option>
      {/each}
    </select>
  </div>

  <!-- VIEW 1: DAFTAR AGENDA -->
  {#if activeView === "agenda"}
    <section in:softReveal={{ direction: "in", y: 6, duration: 180 }} class="bg-[#fefefe] rounded-2xl border border-stone-200 overflow-hidden">
      {#if agendaTasks.length === 0}
        <StateView
          variant="empty"
          title="Belum ada jadwal yang cocok"
          description="Tambahkan jadwal persiapan pertama Anda atau ubah filter pencarian di atas."
          actionLabel="Tambah Jadwal Baru"
          onaction={() => openAddModal()}
        />
      {:else}
        <div class="divide-y divide-stone-100">
          {#each agendaTasks as task}
            {@const diffInfo = getDeadlineDiffText(task.dueDate)}
            <div class="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div class="flex items-start gap-3 flex-1 min-w-0">
                <button
                  type="button"
                  onclick={() => toggleDone(task)}
                  aria-label={task.status === "done" ? `Tandai ${task.title} belum selesai` : `Tandai ${task.title} selesai`}
                  class="min-h-[40px] min-w-[40px] -ml-1.5 rounded-xl flex items-center justify-center shrink-0 hover:bg-stone-100"
                >
                  <span
                    class="w-6 h-6 rounded-md border-2 flex items-center justify-center {task.status === 'done'
                      ? 'bg-emerald-700 border-emerald-700 text-white'
                      : 'border-stone-400 bg-white'}"
                  >
                    {#if task.status === "done"}
                      <Check class="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                    {/if}
                  </span>
                </button>

                <div class="space-y-1 min-w-0">
                  <button
                    type="button"
                    onclick={() => openDetailModal(task)}
                    class="text-left text-base font-bold text-stone-900 hover:text-[#735d33] {task.status === 'done'
                      ? 'line-through text-stone-500'
                      : ''}"
                  >
                    {task.title}
                  </button>

                  <div class="flex flex-wrap items-center gap-2 text-xs text-stone-600">
                    <span class="px-2 py-0.5 rounded-md bg-stone-100 border border-stone-200 font-medium text-stone-800">
                      {task.category || "Umum"}
                    </span>
                    <span class="px-2 py-0.5 rounded-md border {task.status === 'done' ? 'bg-emerald-50 text-emerald-900 border-emerald-200' : task.status === 'in_progress' ? 'bg-amber-50 text-amber-900 border-amber-200' : task.status === 'blocked' ? 'bg-rose-50 text-rose-900 border-rose-200' : 'bg-stone-50 text-stone-700 border-stone-200'}">
                      {statusLabels[task.status] || task.status}
                    </span>
                    {#if task.dueDate}
                      <span>Tanggal: {task.dueDate.split("T")[0]}</span>
                    {/if}
                    {#if diffInfo && task.status !== "done"}
                      <span class="font-semibold {diffInfo.isPast ? 'text-rose-800' : 'text-[#735d33]'}">
                        ({diffInfo.text})
                      </span>
                    {/if}
                  </div>
                </div>
              </div>

              <div class="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                <button
                  type="button"
                  onclick={() => openDetailModal(task)}
                  aria-label="Lihat detail {task.title}"
                  class="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
                >
                  <Eye class="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onclick={() => openEditModal(task)}
                  aria-label="Ubah {task.title}"
                  class="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
                >
                  <Pencil class="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onclick={() => openDeleteModal(task)}
                  aria-label="Hapus {task.title}"
                  class="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-stone-200 bg-white text-rose-700 hover:bg-rose-50"
                >
                  <Trash2 class="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          {/each}
        </div>
      {/if}
    </section>

  <!-- VIEW 2: KALENDER BULANAN -->
  {:else if activeView === "calendar"}
    <section in:softReveal={{ direction: "in", y: 6, duration: 180 }} class="bg-[#fefefe] rounded-2xl border border-stone-200 overflow-hidden">
      <div class="p-4 border-b border-stone-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-stone-50">
        <div class="flex items-center gap-2">
          <button
            type="button"
            onclick={prevMonth}
            aria-label="Bulan sebelumnya"
            class="min-h-[44px] min-w-[44px] rounded-xl border border-stone-300 bg-white hover:bg-stone-100 text-stone-800 inline-flex items-center justify-center"
          >
            <ChevronLeft class="w-5 h-5" aria-hidden="true" />
          </button>
          <h2 class="text-base sm:text-lg font-bold text-stone-900 min-w-[140px] text-center">
            {MONTH_NAMES_ID[calCurrent.getMonth()]} {calCurrent.getFullYear()}
          </h2>
          <button
            type="button"
            onclick={nextMonth}
            aria-label="Bulan berikutnya"
            class="min-h-[44px] min-w-[44px] rounded-xl border border-stone-300 bg-white hover:bg-stone-100 text-stone-800 inline-flex items-center justify-center"
          >
            <ChevronRight class="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div class="flex items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onclick={goToToday}
            class="min-h-[40px] flex-1 sm:flex-initial px-3 py-1.5 text-xs font-semibold rounded-xl border border-stone-300 bg-white hover:bg-stone-100 text-stone-800"
          >
            Hari Ini
          </button>
          {#if weddingDateObj}
            <button
              type="button"
              onclick={goToWeddingMonth}
              class="min-h-[40px] flex-1 sm:flex-initial px-3 py-1.5 text-xs font-semibold rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-stone-900 inline-flex items-center justify-center gap-1.5"
            >
              <Heart class="w-3.5 h-3.5 text-[#735d33]" aria-hidden="true" />
              <span>Bulan Hari H</span>
            </button>
          {/if}
        </div>
      </div>

      <div class="grid grid-cols-7 border-b border-stone-200 bg-stone-100 text-center text-xs font-bold text-stone-700 py-2">
        {#each DAY_NAMES_ID as dName}
          <div>{dName}</div>
        {/each}
      </div>

      <!-- Mobile Compact Calendar Grid (< md) -->
      <div class="md:hidden">
        <div class="grid grid-cols-7 divide-x divide-y divide-stone-200">
          {#each calendarDays as day}
            {@const isSelected = selectedCalendarDateStr === day.dateStr}
            <button
              type="button"
              onclick={() => (selectedCalendarDateStr = day.dateStr)}
              aria-label="Tanggal {day.dayNumber}, {day.tasks.length} jadwal"
              class="min-h-[52px] p-1 flex flex-col items-center justify-between transition-colors {isSelected
                ? 'bg-stone-900 text-white'
                : day.isWeddingDay
                  ? 'bg-amber-100 text-stone-900'
                  : day.isCurrentMonth
                    ? 'bg-white text-stone-900'
                    : 'bg-stone-50 text-stone-500'}"
            >
              <span class="text-xs font-bold {day.isToday && !isSelected ? 'underline decoration-2' : ''}">
                {day.dayNumber}
              </span>
              {#if day.tasks.length > 0}
                <span class="inline-flex items-center gap-0.5">
                  <span class="w-1.5 h-1.5 rounded-full {isSelected ? 'bg-[#bca061]' : 'bg-[#735d33]'}"></span>
                  {#if day.tasks.length > 1}
                    <span class="text-[10px] font-bold">{day.tasks.length}</span>
                  {/if}
                </span>
              {/if}
            </button>
          {/each}
        </div>

        <!-- Daftar Jadwal Tanggal Terpilih di Mobile -->
        <div class="p-4 border-t border-stone-200 bg-stone-50 space-y-3">
          {#key selectedCalendarDateStr}
            <div in:softReveal={{ direction: "in", y: 4, duration: 160 }} class="space-y-3">
              <div class="flex items-center justify-between gap-2">
                <h3 class="text-sm font-bold text-stone-900">
                  Jadwal Tanggal {selectedCalendarDateStr}
                </h3>
                <button
                  type="button"
                  onclick={() => openAddModal(selectedCalendarDateStr)}
                  class="min-h-[40px] inline-flex items-center gap-1 px-3 py-1.5 bg-stone-900 text-white rounded-xl text-xs font-semibold"
                >
                  <Plus class="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Tambah</span>
                </button>
              </div>

              {#if selectedDayTasks.length === 0}
                <p class="text-xs text-stone-600">Tidak ada jadwal di tanggal ini.</p>
              {:else}
                <div class="space-y-2">
                  {#each selectedDayTasks as t}
                    <button
                      type="button"
                      onclick={() => openDetailModal(t)}
                      class="w-full text-left p-3 rounded-xl bg-white border border-stone-200 flex items-center justify-between gap-2"
                    >
                      <span class="text-sm font-semibold text-stone-900 {t.status === 'done' ? 'line-through text-stone-500' : ''}">
                        {t.title}
                      </span>
                      <span class="text-xs text-stone-600 shrink-0">{statusLabels[t.status] || t.status}</span>
                    </button>
                  {/each}
                </div>
              {/if}
            </div>
          {/key}
        </div>
      </div>

      <!-- Desktop Full Calendar Grid (md+) -->
      <div class="hidden md:grid grid-cols-7 auto-rows-fr divide-x divide-y divide-stone-200">
        {#each calendarDays as day}
          <div
            class="min-h-[110px] p-2 flex flex-col justify-between {day.isCurrentMonth
              ? day.isWeddingDay
                ? 'bg-amber-50 ring-1 ring-inset ring-amber-300'
                : 'bg-white'
              : 'bg-stone-50 text-stone-500'}"
          >
            <div class="flex justify-between items-start">
              <span
                class="text-xs font-bold inline-flex items-center justify-center w-6 h-6 rounded-full {day.isToday
                  ? 'bg-stone-900 text-white'
                  : day.isWeddingDay
                    ? 'bg-[#735d33] text-white'
                    : ''}"
              >
                {day.dayNumber}
              </span>

              <button
                type="button"
                onclick={() => openAddModal(day.dateStr)}
                aria-label="Tambah jadwal tanggal {day.dateStr}"
                class="min-h-[28px] min-w-[28px] rounded-lg hover:bg-stone-200 text-stone-600 inline-flex items-center justify-center"
              >
                <Plus class="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <div class="space-y-1 my-1 max-h-[80px] overflow-y-auto">
              {#each day.tasks as task}
                <button
                  type="button"
                  onclick={() => openDetailModal(task)}
                  class="w-full text-left px-2 py-1 rounded text-xs font-medium border truncate block {task.status === 'done'
                    ? 'bg-emerald-50 text-emerald-900 border-emerald-200 line-through'
                    : isTaskOverdue(task)
                      ? 'bg-rose-50 text-rose-900 border-rose-300'
                      : 'bg-stone-100 text-stone-900 border-stone-200 hover:bg-stone-200'}"
                >
                  {task.title}
                </button>
              {/each}
            </div>
          </div>
        {/each}
      </div>
    </section>

  <!-- VIEW 3: PAPAN STATUS (KANBAN) -->
  {:else}
    <div in:softReveal={{ direction: "in", y: 6, duration: 180 }} class="space-y-4">
    <!-- Mobile Status Tabs (< md) -->
    <div class="md:hidden space-y-4">
      <div class="grid grid-cols-2 gap-2">
        {#each columns as col}
          {@const count = filteredTasks.filter((t: any) => t.status === col.id).length}
          <button
            type="button"
            onclick={() => (activeKanbanCol = col.id)}
            class="min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between {activeKanbanCol === col.id
              ? 'bg-stone-900 text-white border-stone-900'
              : 'bg-white text-stone-800 border-stone-300'}"
          >
            <span>{col.name}</span>
            <span class="px-1.5 py-0.5 rounded bg-black/10">{count}</span>
          </button>
        {/each}
      </div>

      {#if activeKanbanTasks.length === 0}
        <StateView
          variant="empty"
          title="Belum ada jadwal di status ini"
          description="Pilih status lain atau tambahkan jadwal baru."
        />
      {:else}
        <div class="space-y-3">
          {#each activeKanbanTasks as task}
            <article class="bg-[#fefefe] rounded-2xl p-4 border border-stone-200 space-y-3">
              <div class="flex justify-between items-start gap-2">
                <button
                  type="button"
                  onclick={() => openDetailModal(task)}
                  class="text-left font-bold text-base text-stone-900"
                >
                  {task.title}
                </button>
                <div class="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onclick={() => openEditModal(task)}
                    aria-label="Ubah {task.title}"
                    class="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-stone-200 text-stone-700"
                  >
                    <Pencil class="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onclick={() => openDeleteModal(task)}
                    aria-label="Hapus {task.title}"
                    class="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-stone-200 text-rose-700"
                  >
                    <Trash2 class="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div class="text-xs text-stone-600">
                {task.category || "Umum"}{task.dueDate ? ` • ${task.dueDate.split("T")[0]}` : ""}
              </div>

              <div class="grid grid-cols-2 gap-2 pt-1">
                {#each columns.filter((c) => c.id !== task.status) as targetCol}
                  <button
                    type="button"
                    onclick={() => updateTaskStatus(task.id, targetCol.id)}
                    class="min-h-[40px] px-3 py-1.5 rounded-xl border border-stone-300 bg-stone-50 hover:bg-stone-100 text-xs font-semibold text-stone-900"
                  >
                    Pindah: {targetCol.name}
                  </button>
                {/each}
              </div>
            </article>
          {/each}
        </div>
      {/if}
    </div>

    <!-- Desktop Kanban Board (md+) -->
    <div class="hidden md:grid grid-cols-2 lg:grid-cols-4 gap-4">
      {#each columns as col}
        {@const colTasks = filteredTasks.filter((t: any) => t.status === col.id)}
        <div class="bg-stone-100 rounded-2xl border border-stone-200 p-3.5 flex flex-col min-h-[440px]">
          <div class="flex justify-between items-center pb-2.5 mb-3 border-b border-stone-200">
            <span class="text-xs font-bold px-2.5 py-1 rounded-lg border {col.badge}">
              {col.name}
            </span>
            <span class="text-xs font-semibold text-stone-700">{colTasks.length}</span>
          </div>

          <div class="space-y-2.5 flex-1">
            {#if colTasks.length === 0}
              <div class="py-10 text-center text-xs text-stone-600">Kosong</div>
            {:else}
              {#each colTasks as task}
                {@const diffInfo = getDeadlineDiffText(task.dueDate)}
                <div class="bg-[#fefefe] rounded-xl p-3.5 border border-stone-200 space-y-2.5">
                  <div class="flex justify-between items-start gap-2">
                    <button
                      type="button"
                      onclick={() => openDetailModal(task)}
                      class="text-left font-bold text-sm text-stone-900 hover:text-[#735d33] {task.status === 'done' ? 'line-through text-stone-500' : ''}"
                    >
                      {task.title}
                    </button>
                    <div class="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onclick={() => openEditModal(task)}
                        aria-label="Ubah {task.title}"
                        class="min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded-lg text-stone-600 hover:bg-stone-100"
                      >
                        <Pencil class="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onclick={() => openDeleteModal(task)}
                        aria-label="Hapus {task.title}"
                        class="min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded-lg text-rose-700 hover:bg-rose-50"
                      >
                        <Trash2 class="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div class="flex flex-wrap items-center gap-1.5 text-xs">
                    <span class="px-2 py-0.5 bg-stone-100 text-stone-700 rounded border border-stone-200">
                      {task.category || "Umum"}
                    </span>
                    {#if diffInfo && task.status !== "done"}
                      <span class="font-semibold px-2 py-0.5 rounded {diffInfo.isPast ? 'text-rose-900 bg-rose-50 border border-rose-200' : 'text-amber-900 bg-amber-50 border border-amber-200'}">
                        {diffInfo.text}
                      </span>
                    {/if}
                  </div>

                  {#if task.dependencies && task.dependencies.length > 0}
                    <div class="text-xs text-rose-900 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-lg flex items-center gap-1.5">
                      <Lock class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Menunggu {task.dependencies.length} tugas sebelumnya</span>
                    </div>
                  {/if}

                  <div class="flex flex-wrap gap-1.5 pt-1 border-t border-stone-100">
                    {#if task.status !== "in_progress"}
                      <button
                        type="button"
                        onclick={() => updateTaskStatus(task.id, "in_progress")}
                        class="flex-1 min-h-[36px] px-2 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 text-xs font-semibold"
                      >
                        Kerjakan
                      </button>
                    {/if}
                    {#if task.status !== "done"}
                      <button
                        type="button"
                        onclick={() => updateTaskStatus(task.id, "done")}
                        class="flex-1 min-h-[36px] px-2 py-1 rounded-lg bg-emerald-50 text-emerald-900 border border-emerald-200 text-xs font-semibold"
                      >
                        Selesai
                      </button>
                    {/if}
                  </div>
                </div>
              {/each}
            {/if}
          </div>
        </div>
      {/each}
    </div>
    </div>
  {/if}
</div>

<!-- Modal Tambah Jadwal -->
<ModalSheet
  open={showAddModal}
  title="Tambah Jadwal Baru"
  maxWidth="max-w-lg"
  onclose={() => (showAddModal = false)}
>
  <ToastBanner message={addErrorMsg} tone="error" />

  <form onsubmit={handleCreateTask} class="space-y-4">
    <div>
      <label for="tTitle" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Nama Jadwal / Kegiatan <span class="text-rose-700">*</span>
      </label>
      <input
        id="tTitle"
        type="text"
        bind:value={title}
        required
        placeholder="Contoh: Cicip menu katering atau bayar DP gedung"
        class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
      />
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label for="tCat" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Kategori
        </label>
        <input
          id="tCat"
          type="text"
          bind:value={category}
          placeholder="Contoh: Gedung, Katering, Busana"
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        />
      </div>

      <div>
        <label for="tPri" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Prioritas
        </label>
        <select
          id="tPri"
          bind:value={priority}
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        >
          <option value="high">Penting / Mendesak</option>
          <option value="medium">Normal</option>
          <option value="low">Bisa Menyusul</option>
        </select>
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label for="tDue" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Tanggal Pelaksanaan / Tenggat
        </label>
        <input
          id="tDue"
          type="date"
          bind:value={dueDate}
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        />
      </div>

      <div>
        <label for="tVen" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Vendor Terkait (Opsional)
        </label>
        <select
          id="tVen"
          bind:value={vendorId}
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        >
          <option value="">Tanpa Vendor</option>
          {#each data.vendors || [] as v}
            <option value={v.id}>{v.name}</option>
          {/each}
        </select>
      </div>
    </div>

    <div>
      <span class="block text-sm font-semibold text-stone-800 mb-1.5">
        Catatan & Rincian
      </span>
      <RichTextEditor
        bind:value={notes}
        placeholder="Tulis lokasi pertemuan, nama kontak, atau daftar hal yang perlu dibawa..."
        minHeight="100px"
        maxHeight="200px"
      />
    </div>

    <div class="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
      <button
        type="button"
        onclick={() => (showAddModal = false)}
        class="min-h-[44px] px-4 py-2 text-sm font-semibold text-stone-700 rounded-xl border border-stone-300 hover:bg-stone-50"
      >
        Batal
      </button>
      <button
        type="submit"
        disabled={isSubmitting}
        class="min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-stone-900 hover:bg-stone-800 disabled:opacity-50 rounded-xl"
      >
        {isSubmitting ? "Menyimpan..." : "Simpan Jadwal"}
      </button>
    </div>
  </form>
</ModalSheet>

<!-- Modal Edit Jadwal -->
<ModalSheet
  open={showEditModal}
  title="Ubah Jadwal"
  maxWidth="max-w-lg"
  onclose={() => (showEditModal = false)}
>
  <ToastBanner message={editErrorMsg} tone="error" />

  <form onsubmit={handleUpdateTask} class="space-y-4">
    <div>
      <label for="editTTitle" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Nama Jadwal <span class="text-rose-700">*</span>
      </label>
      <input
        id="editTTitle"
        type="text"
        bind:value={editTitle}
        required
        class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
      />
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label for="editTCat" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Kategori
        </label>
        <input
          id="editTCat"
          type="text"
          bind:value={editCategory}
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        />
      </div>

      <div>
        <label for="editTStat" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Status
        </label>
        <select
          id="editTStat"
          bind:value={editStatus}
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        >
          <option value="todo">Belum Mulai</option>
          <option value="in_progress">Dikerjakan</option>
          <option value="blocked">Tertunda</option>
          <option value="done">Selesai</option>
        </select>
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label for="editTDue" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Tanggal
        </label>
        <input
          id="editTDue"
          type="date"
          bind:value={editDueDate}
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        />
      </div>

      <div>
        <label for="editTPri" class="block text-sm font-semibold text-stone-800 mb-1.5">
          Prioritas
        </label>
        <select
          id="editTPri"
          bind:value={editPriority}
          class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
        >
          <option value="high">Penting / Mendesak</option>
          <option value="medium">Normal</option>
          <option value="low">Bisa Menyusul</option>
        </select>
      </div>
    </div>

    <div>
      <label for="editTVen" class="block text-sm font-semibold text-stone-800 mb-1.5">
        Vendor Terkait (Opsional)
      </label>
      <select
        id="editTVen"
        bind:value={editVendorId}
        class="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-stone-300 bg-white text-stone-900"
      >
        <option value="">Tanpa Vendor</option>
        {#each data.vendors || [] as v}
          <option value={v.id}>{v.name}</option>
        {/each}
      </select>
    </div>

    <div>
      <span class="block text-sm font-semibold text-stone-800 mb-1.5">
        Catatan & Rincian
      </span>
      <RichTextEditor bind:value={editNotes} minHeight="100px" maxHeight="220px" />
    </div>

    <div class="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
      <button
        type="button"
        onclick={() => (showEditModal = false)}
        class="min-h-[44px] px-4 py-2 text-sm font-semibold text-stone-700 rounded-xl border border-stone-300 hover:bg-stone-50"
      >
        Batal
      </button>
      <button
        type="submit"
        disabled={isEditing}
        class="min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-stone-900 hover:bg-stone-800 disabled:opacity-50 rounded-xl"
      >
        {isEditing ? "Menyimpan..." : "Simpan Perubahan"}
      </button>
    </div>
  </form>
</ModalSheet>

<!-- Modal Detail Jadwal -->
<ModalSheet
  open={showDetailModal && Boolean(viewingTask)}
  title={viewingTask?.title || "Detail Jadwal"}
  maxWidth="max-w-lg"
  onclose={() => (showDetailModal = false)}
>
  {#if viewingTask}
    {@const diffInfo = getDeadlineDiffText(viewingTask.dueDate)}
    {@const linkedVendor = (data.vendors || []).find((v: any) => v.id === viewingTask.vendorId)}
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm bg-stone-50 p-3.5 rounded-xl border border-stone-200">
      <div>
        <div class="text-xs text-stone-600">Status</div>
        <div class="font-bold text-stone-900">{statusLabels[viewingTask.status] || viewingTask.status}</div>
      </div>
      <div>
        <div class="text-xs text-stone-600">Tanggal</div>
        <div class="font-bold text-stone-900">
          {viewingTask.dueDate ? viewingTask.dueDate.split("T")[0] : "Belum diatur"}
          {#if diffInfo}
            <span class="text-xs font-semibold ml-1 {diffInfo.isPast ? 'text-rose-800' : 'text-[#735d33]'}">
              ({diffInfo.text})
            </span>
          {/if}
        </div>
      </div>
      {#if linkedVendor}
        <div class="sm:col-span-2 flex items-center gap-2 pt-2 border-t border-stone-200">
          <Building2 class="w-4 h-4 text-stone-600" aria-hidden="true" />
          <span>Vendor: <strong>{linkedVendor.name}</strong></span>
        </div>
      {/if}
    </div>

    <div class="space-y-1.5">
      <div class="text-sm font-bold text-stone-900">Catatan</div>
      {#if viewingTask.notes}
        <div class="p-3.5 bg-stone-50 rounded-xl border border-stone-200 text-sm text-stone-800 prose-vendor max-h-56 overflow-y-auto">
          {@html viewingTask.notes}
        </div>
      {:else}
        <p class="text-sm text-stone-600">Belum ada catatan tambahan.</p>
      {/if}
    </div>

    <div class="flex flex-col-reverse sm:flex-row sm:justify-between gap-2.5 pt-2 border-t border-stone-200">
      <button
        type="button"
        onclick={() => {
          const target = viewingTask;
          showDetailModal = false;
          openDeleteModal(target);
        }}
        class="min-h-[44px] px-4 py-2 text-sm font-semibold rounded-xl text-rose-800 border border-rose-200 hover:bg-rose-50 inline-flex items-center justify-center gap-1.5"
      >
        <Trash2 class="w-4 h-4" aria-hidden="true" />
        <span>Hapus</span>
      </button>

      <button
        type="button"
        onclick={() => {
          const target = viewingTask;
          showDetailModal = false;
          openEditModal(target);
        }}
        class="min-h-[44px] px-5 py-2 text-sm font-semibold rounded-xl bg-stone-900 text-white hover:bg-stone-800 inline-flex items-center justify-center gap-1.5"
      >
        <Pencil class="w-4 h-4" aria-hidden="true" />
        <span>Ubah Jadwal</span>
      </button>
    </div>
  {/if}
</ModalSheet>

<ConfirmDialog
  open={confirmState.open}
  title="Hapus jadwal ini?"
  message={confirmState.task ? `Jadwal "${confirmState.task.title}" akan dihapus permanen.` : ""}
  tone="danger"
  confirmLabel="Ya, Hapus"
  loading={confirmState.loading}
  onconfirm={handleDeleteTask}
  oncancel={() => (confirmState = { open: false, task: null, loading: false })}
/>

<style>
  @media print {
    :global(body) {
      background: white !important;
    }
  }
</style>
