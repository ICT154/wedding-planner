<script lang="ts">
  import { invalidateAll } from "$app/navigation";
  import RichTextEditor from "$lib/components/RichTextEditor.svelte";
  import Plus from "lucide-svelte/icons/plus";
  import AlertCircle from "lucide-svelte/icons/alert-circle";
  import AlertTriangle from "lucide-svelte/icons/alert-triangle";
  import Lock from "lucide-svelte/icons/lock";
  import Check from "lucide-svelte/icons/check";
  import Clock from "lucide-svelte/icons/clock";
  import Calendar from "lucide-svelte/icons/calendar";
  import CalendarDays from "lucide-svelte/icons/calendar-days";
  import Kanban from "lucide-svelte/icons/kanban";
  import List from "lucide-svelte/icons/list";
  import ChevronLeft from "lucide-svelte/icons/chevron-left";
  import ChevronRight from "lucide-svelte/icons/chevron-right";
  import Pencil from "lucide-svelte/icons/pencil";
  import Trash2 from "lucide-svelte/icons/trash-2";
  import Eye from "lucide-svelte/icons/eye";
  import Printer from "lucide-svelte/icons/printer";
  import CheckCircle2 from "lucide-svelte/icons/check-circle-2";
  import Sparkles from "lucide-svelte/icons/sparkles";
  import Search from "lucide-svelte/icons/search";
  import Filter from "lucide-svelte/icons/filter";
  import X from "lucide-svelte/icons/x";
  import Building2 from "lucide-svelte/icons/building-2";
  import ArrowLeft from "lucide-svelte/icons/arrow-left";
  import CalendarCheck from "lucide-svelte/icons/calendar-check";

  let { data } = $props();

  // Active View Tab: 'calendar' | 'kanban' | 'agenda'
  let activeView = $state<"calendar" | "kanban" | "agenda">("calendar");

  // Filters & Search
  let milestoneFilter = $state("all");
  let categoryFilter = $state("all");
  let priorityFilter = $state("all");
  let statusFilter = $state("all");
  let searchQuery = $state("");
  let errorMessage = $state("");

  // Wedding Reference
  const weddingDateStr = $derived(data.wedding?.weddingDate || null);
  const weddingDateObj = $derived(weddingDateStr ? new Date(weddingDateStr) : null);

  // Calendar State
  let calCurrent = $state(new Date());

  $effect(() => {
    if (weddingDateObj) {
      calCurrent = new Date(weddingDateObj.getFullYear(), weddingDateObj.getMonth(), 1);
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
    calCurrent = new Date();
  }

  function goToWeddingMonth() {
    if (weddingDateObj) {
      calCurrent = new Date(weddingDateObj.getFullYear(), weddingDateObj.getMonth(), 1);
    }
  }

  // Kanban Columns
  const columns = [
    {
      id: "todo",
      name: "To Do",
      color: "bg-stone-100 text-stone-700 border-stone-200",
      pillBg: "bg-stone-100 text-stone-700",
    },
    {
      id: "in_progress",
      name: "In Progress",
      color: "bg-amber-50 text-amber-800 border-amber-200",
      pillBg: "bg-amber-100 text-amber-900",
    },
    {
      id: "blocked",
      name: "Blocked",
      color: "bg-rose-50 text-rose-800 border-rose-200",
      pillBg: "bg-rose-100 text-rose-900",
    },
    {
      id: "done",
      name: "Done",
      color: "bg-emerald-50 text-emerald-800 border-emerald-200",
      pillBg: "bg-emerald-100 text-emerald-900",
    },
  ];

  const milestones = [
    "H-12", "H-9", "H-6", "H-3", "H-1M", "H-1W", "H-1D", "H-Day",
  ];

  // Helper: Overdue check
  function isTaskOverdue(task: any): boolean {
    if (task.status === "done" || !task.dueDate) return false;
    const due = new Date(task.dueDate.split("T")[0]);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    due.setHours(0, 0, 0, 0);
    return due < today;
  }

  // Helper: Relative deadline diff
  function getDeadlineDiffText(
    dueDateStr: string | null | undefined,
  ): { text: string; isPast: boolean; days: number } | null {
    if (!dueDateStr) return null;
    const due = new Date(dueDateStr.split("T")[0]);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    due.setHours(0, 0, 0, 0);
    const diffTime = due.getTime() - today.getTime();
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return { text: "Hari ini", isPast: false, days: 0 };
    if (diffDays === 1) return { text: "Besok", isPast: false, days: 1 };
    if (diffDays > 1) return { text: `Sisa ${diffDays} hari`, isPast: false, days: diffDays };
    return { text: `Terlewat ${Math.abs(diffDays)} hari`, isPast: true, days: diffDays };
  }

  // Categories list
  const availableCategories = $derived<string[]>([
    "all",
    ...Array.from(
      new Set<string>(
        (data.tasks || []).map((t: any) => (t.category || "Umum") as string),
      ),
    ),
  ]);

  // Derived: KPIs
  const totalTasksCount = $derived(data.tasks.length);
  const doneTasksCount = $derived(
    data.tasks.filter((t: any) => t.status === "done").length,
  );
  const inProgressTasksCount = $derived(
    data.tasks.filter((t: any) => t.status === "in_progress").length,
  );
  const overdueTasksCount = $derived(data.tasks.filter(isTaskOverdue).length);
  const progressPercent = $derived(
    totalTasksCount > 0 ? Math.round((doneTasksCount / totalTasksCount) * 100) : 0,
  );

  // Derived: Filtered Tasks
  const filteredTasks = $derived.by(() => {
    return (data.tasks || []).filter((t: any) => {
      if (milestoneFilter !== "all" && t.milestoneLabel !== milestoneFilter) {
        return false;
      }
      if (categoryFilter !== "all" && (t.category || "Umum") !== categoryFilter) {
        return false;
      }
      if (priorityFilter !== "all" && t.priority !== priorityFilter) {
        return false;
      }
      if (statusFilter !== "all") {
        if (statusFilter === "overdue") {
          if (!isTaskOverdue(t)) return false;
        } else if (t.status !== statusFilter) {
          return false;
        }
      }
      if (searchQuery.trim() !== "") {
        const q = searchQuery.toLowerCase();
        const matchTitle = t.title?.toLowerCase().includes(q);
        const matchDesc = t.description?.toLowerCase().includes(q);
        const matchCat = t.category?.toLowerCase().includes(q);
        if (!matchTitle && !matchDesc && !matchCat) return false;
      }
      return true;
    });
  });

  // Calendar Grid Days Derived
  interface CalendarDay {
    date: Date;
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

    // Monday=0 ... Sunday=6
    const startDayOfWeek = (firstDayOfMonth.getDay() + 6) % 7;
    const totalDaysInMonth = lastDayOfMonth.getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const todayStr = new Date().toISOString().split("T")[0];
    const wDayStr = weddingDateStr ? weddingDateStr.split("T")[0] : null;

    const days: CalendarDay[] = [];

    // Prev month days
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      const dNum = daysInPrevMonth - i;
      const d = new Date(year, month - 1, dNum);
      const dStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      days.push({
        date: d,
        dateStr: dStr,
        dayNumber: dNum,
        isCurrentMonth: false,
        isToday: dStr === todayStr,
        isWeddingDay: dStr === wDayStr,
        tasks: filteredTasks.filter(
          (t: any) => t.dueDate && t.dueDate.split("T")[0] === dStr,
        ),
      });
    }

    // Current month days
    for (let i = 1; i <= totalDaysInMonth; i++) {
      const d = new Date(year, month, i);
      const dStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(i).padStart(2, "0")}`;
      days.push({
        date: d,
        dateStr: dStr,
        dayNumber: i,
        isCurrentMonth: true,
        isToday: dStr === todayStr,
        isWeddingDay: dStr === wDayStr,
        tasks: filteredTasks.filter(
          (t: any) => t.dueDate && t.dueDate.split("T")[0] === dStr,
        ),
      });
    }

    // Next month padding to fill weeks (multiple of 7)
    const remaining = (7 - (days.length % 7)) % 7;
    for (let i = 1; i <= remaining; i++) {
      const d = new Date(year, month + 1, i);
      const dStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      days.push({
        date: d,
        dateStr: dStr,
        dayNumber: i,
        isCurrentMonth: false,
        isToday: dStr === todayStr,
        isWeddingDay: dStr === wDayStr,
        tasks: filteredTasks.filter(
          (t: any) => t.dueDate && t.dueDate.split("T")[0] === dStr,
        ),
      });
    }

    return days;
  });

  // Month Total Tasks in Calendar
  const currentMonthTasksCount = $derived(
    calendarDays
      .filter((d) => d.isCurrentMonth)
      .reduce((sum, d) => sum + d.tasks.length, 0),
  );

  // Agenda View Tasks sorted by dueDate ascending
  const agendaTasks = $derived.by(() => {
    return [...filteredTasks].sort((a: any, b: any) => {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    });
  });

  // ─── Status Update Function ───
  async function updateTaskStatus(taskId: string, newStatus: string) {
    errorMessage = "";
    try {
      const res = await fetch(
        `/api/weddings/${data.weddingId}/tasks/${taskId}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: newStatus }),
        },
      );

      const json = await res.json();
      if (!res.ok) {
        errorMessage = json.error?.message || "Gagal mengubah status task";
        return;
      }

      await invalidateAll();
    } catch {
      errorMessage = "Terjadi kesalahan sistem saat memperbarui status";
    }
  }

  async function toggleDone(task: any) {
    const nextStatus = task.status === "done" ? "todo" : "done";
    await updateTaskStatus(task.id, nextStatus);
  }

  // ─── Add Task Form State ───
  let showAddModal = $state(false);
  let title = $state("");
  let category = $state("Umum");
  let dueDate = $state("");
  let priority: "high" | "medium" | "low" = $state("medium");
  let vendorId = $state<string>("");
  let selectedDeps = $state<string[]>([]);
  let notes = $state("");
  let isSubmitting = $state(false);

  function openAddModal(prefilledDate?: string) {
    title = "";
    category = "Umum";
    dueDate = prefilledDate || "";
    priority = "medium";
    vendorId = "";
    selectedDeps = [];
    notes = "";
    showAddModal = true;
  }

  async function handleCreateTask(e: SubmitEvent) {
    e.preventDefault();
    isSubmitting = true;
    errorMessage = "";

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
        errorMessage = json.error?.message || "Gagal membuat task";
        return;
      }

      showAddModal = false;
      await invalidateAll();
    } catch {
      errorMessage = "Terjadi kesalahan sistem saat menyimpan task";
    } finally {
      isSubmitting = false;
    }
  }

  // ─── Edit Task State (User Request #2 & #4) ───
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
    showEditModal = true;
  }

  async function handleUpdateTask(e: SubmitEvent) {
    e.preventDefault();
    if (!editId) return;
    isEditing = true;
    errorMessage = "";

    try {
      const res = await fetch(
        `/api/weddings/${data.weddingId}/tasks/${editId}`,
        {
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
        },
      );

      const json = await res.json();
      if (!res.ok) {
        errorMessage = json.error?.message || "Gagal memperbarui task";
        return;
      }

      showEditModal = false;
      // Also update viewingTask if currently open
      if (viewingTask && viewingTask.id === editId) {
        viewingTask = {
          ...viewingTask,
          title: editTitle.trim(),
          category: editCategory.trim() || "Umum",
          dueDate: editDueDate || null,
          priority: editPriority,
          status: editStatus,
          vendorId: editVendorId || null,
          notes: editNotes,
          dependencies: editSelectedDeps,
        };
      }
      await invalidateAll();
    } catch {
      errorMessage = "Terjadi kesalahan sistem saat memperbarui task";
    } finally {
      isEditing = false;
    }
  }

  // ─── Delete Task State (User Request #2) ───
  let showDeleteModal = $state(false);
  let deletingTask = $state<any>(null);
  let isDeleting = $state(false);

  function openDeleteModal(task: any) {
    deletingTask = task;
    showDeleteModal = true;
  }

  async function handleDeleteTask() {
    if (!deletingTask) return;
    isDeleting = true;
    errorMessage = "";

    try {
      const res = await fetch(
        `/api/weddings/${data.weddingId}/tasks/${deletingTask.id}`,
        {
          method: "DELETE",
        },
      );

      const json = await res.json();
      if (!res.ok) {
        errorMessage = json.error?.message || "Gagal menghapus task";
        return;
      }

      showDeleteModal = false;
      if (viewingTask && viewingTask.id === deletingTask.id) {
        showDetailModal = false;
        viewingTask = null;
      }
      deletingTask = null;
      await invalidateAll();
    } catch {
      errorMessage = "Terjadi kesalahan sistem saat menghapus task";
    } finally {
      isDeleting = false;
    }
  }

  // ─── Detail Modal State ───
  let showDetailModal = $state(false);
  let viewingTask = $state<any>(null);

  function openDetailModal(task: any) {
    viewingTask = task;
    showDetailModal = true;
  }

  function handlePrint() {
    window.print();
  }
</script>

<svelte:head>
  <title>Timeline & Rundown - Personal Wedding Planner</title>
</svelte:head>

<div class="space-y-6">
  <!-- Header Bar -->
  <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 rounded-xl border border-stone-200 shadow-2xs">
    <div>
      <div class="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-700 text-[11px] font-medium mb-1.5">
        <CalendarCheck class="w-3.5 h-3.5 text-stone-600" />
        <span>Jadwal & Rundown Acara</span>
      </div>
      <div class="flex items-center gap-2 flex-wrap">
        <h1 class="text-xl sm:text-2xl font-bold tracking-tight text-stone-900">
          Timeline & Rundown Pernikahan
        </h1>
        {#if weddingDateStr}
          <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-900 border border-amber-300">
            <Sparkles class="w-3 h-3 text-amber-700" />
            Hari H: {weddingDateStr}
          </span>
        {/if}
      </div>
      <p class="text-xs text-stone-500 mt-1">
        Pantau jadwal persiapan, tenggat waktu vendor, kalender bulanan, dan milestone hitung mundur menuju hari bahagia
      </p>
    </div>

    <div class="flex items-center gap-2 w-full sm:w-auto justify-end">
      <!-- Print Rundown Button -->
      <button
        onclick={handlePrint}
        class="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-stone-50 text-stone-700 text-xs font-medium rounded-lg border border-stone-300 shadow-2xs transition-colors cursor-pointer"
        title="Cetak Jadwal / Rundown (Print)"
      >
        <Printer class="w-3.5 h-3.5 text-stone-600" />
        <span class="hidden md:inline">Cetak</span>
      </button>

      <!-- View Switcher Tabs -->
      <div class="inline-flex p-1 bg-stone-100 rounded-lg border border-stone-200">
        <button
          onclick={() => (activeView = "calendar")}
          class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer {activeView === 'calendar'
            ? 'bg-white text-stone-900 shadow-2xs font-semibold'
            : 'text-stone-600 hover:text-stone-900'}"
        >
          <CalendarDays class="w-3.5 h-3.5" />
          <span>Kalender</span>
        </button>
        <button
          onclick={() => (activeView = "kanban")}
          class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer {activeView === 'kanban'
            ? 'bg-white text-stone-900 shadow-2xs font-semibold'
            : 'text-stone-600 hover:text-stone-900'}"
        >
          <Kanban class="w-3.5 h-3.5" />
          <span>Kanban</span>
        </button>
        <button
          onclick={() => (activeView = "agenda")}
          class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer {activeView === 'agenda'
            ? 'bg-white text-stone-900 shadow-2xs font-semibold'
            : 'text-stone-600 hover:text-stone-900'}"
        >
          <List class="w-3.5 h-3.5" />
          <span>Agenda</span>
        </button>
      </div>

      <!-- Add Task Button -->
      <button
        onclick={() => openAddModal()}
        class="inline-flex items-center gap-1.5 px-3.5 py-2 bg-stone-900 hover:bg-stone-800 text-xs font-semibold text-white rounded-lg shadow-2xs transition-colors cursor-pointer shrink-0"
      >
        <Plus class="w-3.5 h-3.5" />
        <span>Tambah Task</span>
      </button>
    </div>
  </div>

  <!-- Error Alert -->
  {#if errorMessage}
    <div class="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-lg flex justify-between items-center">
      <div class="flex items-center gap-2">
        <AlertCircle class="w-4 h-4 shrink-0 text-rose-600" />
        <span>{errorMessage}</span>
      </div>
      <button
        onclick={() => (errorMessage = "")}
        class="text-rose-500 hover:text-rose-800 font-bold text-sm cursor-pointer"
      >
        &times;
      </button>
    </div>
  {/if}

  <!-- Progress Overview & Overdue Highlight Bar (Permintaan #3: Informatif) -->
  <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white p-3.5 rounded-xl border border-stone-200 shadow-2xs">
    <div class="space-y-1">
      <div class="flex justify-between items-center text-xs">
        <span class="text-stone-500 font-medium">Progres Checklist</span>
        <span class="font-bold text-stone-900">{progressPercent}%</span>
      </div>
      <div class="w-full bg-stone-100 rounded-full h-2 overflow-hidden">
        <div
          class="bg-emerald-600 h-2 rounded-full transition-all duration-500"
          style="width: {progressPercent}%"
        ></div>
      </div>
      <p class="text-[10px] text-stone-400">
        {doneTasksCount} dari {totalTasksCount} tugas selesai
      </p>
    </div>

    <div class="flex items-center gap-3 px-3 border-l border-stone-100">
      <div class="p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-700">
        <Clock class="w-4 h-4" />
      </div>
      <div>
        <p class="text-[11px] text-stone-500">In Progress</p>
        <p class="text-base font-bold text-stone-900">{inProgressTasksCount} <span class="text-xs font-normal text-stone-400">tugas</span></p>
      </div>
    </div>

    <div class="flex items-center gap-3 px-3 border-l border-stone-100">
      <div class="p-2 rounded-lg {overdueTasksCount > 0 ? 'bg-rose-50 border border-rose-200 text-rose-700' : 'bg-stone-50 border border-stone-200 text-stone-500'}">
        <AlertTriangle class="w-4 h-4" />
      </div>
      <div>
        <p class="text-[11px] text-stone-500">Tenggat Terlewat</p>
        <p class="text-base font-bold {overdueTasksCount > 0 ? 'text-rose-600' : 'text-stone-900'}">
          {overdueTasksCount} <span class="text-xs font-normal text-stone-400">tugas</span>
        </p>
      </div>
    </div>

    <div class="flex items-center gap-3 px-3 border-l border-stone-100">
      <div class="p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700">
        <CheckCircle2 class="w-4 h-4" />
      </div>
      <div>
        <p class="text-[11px] text-stone-500">Selesai</p>
        <p class="text-base font-bold text-emerald-700">{doneTasksCount} <span class="text-xs font-normal text-stone-400">tugas</span></p>
      </div>
    </div>
  </div>

  <!-- Search & Filter Controls -->
  <div class="flex flex-wrap items-center gap-2.5 bg-stone-50 p-2.5 rounded-xl border border-stone-200 text-xs">
    <!-- Search Box -->
    <div class="relative flex-1 min-w-[200px]">
      <Search class="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
      <input
        type="text"
        bind:value={searchQuery}
        placeholder="Cari tugas, kategori, catatan..."
        class="w-full pl-8 pr-3 py-1.5 text-xs bg-white rounded-lg border border-stone-300 focus:outline-none focus:ring-1 focus:ring-stone-800"
      />
      {#if searchQuery}
        <button
          onclick={() => (searchQuery = "")}
          class="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
        >
          <X class="w-3 h-3" />
        </button>
      {/if}
    </div>

    <!-- Category Filter -->
    <select
      bind:value={categoryFilter}
      class="px-2.5 py-1.5 bg-white rounded-lg border border-stone-300 text-stone-700 focus:outline-none"
    >
      <option value="all">Semua Kategori</option>
      {#each availableCategories.filter((c) => c !== "all") as cat}
        <option value={cat}>{cat}</option>
      {/each}
    </select>

    <!-- Priority Filter -->
    <select
      bind:value={priorityFilter}
      class="px-2.5 py-1.5 bg-white rounded-lg border border-stone-300 text-stone-700 focus:outline-none"
    >
      <option value="all">Semua Prioritas</option>
      <option value="high">Prioritas Tinggi</option>
      <option value="medium">Prioritas Sedang</option>
      <option value="low">Prioritas Rendah</option>
    </select>

    <!-- Status Filter -->
    <select
      bind:value={statusFilter}
      class="px-2.5 py-1.5 bg-white rounded-lg border border-stone-300 text-stone-700 focus:outline-none"
    >
      <option value="all">Semua Status</option>
      <option value="todo">To Do</option>
      <option value="in_progress">In Progress</option>
      <option value="blocked">Blocked</option>
      <option value="done">Done</option>
      <option value="overdue">Terlewat (Overdue)</option>
    </select>

    {#if milestoneFilter !== "all" || categoryFilter !== "all" || priorityFilter !== "all" || statusFilter !== "all" || searchQuery}
      <button
        onclick={() => {
          milestoneFilter = "all";
          categoryFilter = "all";
          priorityFilter = "all";
          statusFilter = "all";
          searchQuery = "";
        }}
        class="px-2 py-1.5 text-stone-500 hover:text-stone-900 font-medium cursor-pointer"
      >
        Reset Filter
      </button>
    {/if}
  </div>

  <!-- Milestone Filter Pills (Kanban & Agenda) -->
  {#if activeView !== "calendar"}
    <div class="flex space-x-1.5 overflow-x-auto pb-1 scrollbar-none">
      <button
        onclick={() => (milestoneFilter = "all")}
        class="px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer {milestoneFilter ===
        'all'
          ? 'bg-stone-900 text-white font-semibold shadow-2xs'
          : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50'}"
      >
        Semua Milestone ({data.tasks.length})
      </button>
      {#each milestones as ms}
        {@const count = data.tasks.filter((t: any) => t.milestoneLabel === ms).length}
        <button
          onclick={() => (milestoneFilter = ms)}
          class="px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer {milestoneFilter ===
          ms
            ? 'bg-stone-900 text-white font-semibold shadow-2xs'
            : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50'}"
        >
          {ms} ({count})
        </button>
      {/each}
    </div>
  {/if}

  <!-- ═══════════════════════════════════════════════════════════════════════ -->
  <!-- VIEW 1: MONTHLY CALENDAR (Permintaan #1)                               -->
  <!-- ═══════════════════════════════════════════════════════════════════════ -->
  {#if activeView === "calendar"}
    <div class="bg-white rounded-xl border border-stone-200 shadow-2xs overflow-hidden">
      <!-- Calendar Navigation Bar -->
      <div class="p-4 border-b border-stone-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-stone-50/60">
        <div class="flex items-center gap-3">
          <div class="flex items-center gap-1">
            <button
              onclick={prevMonth}
              class="p-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 text-stone-700 transition-colors cursor-pointer"
              title="Bulan Sebelumnya"
            >
              <ChevronLeft class="w-4 h-4" />
            </button>
            <button
              onclick={nextMonth}
              class="p-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 text-stone-700 transition-colors cursor-pointer"
              title="Bulan Berikutnya"
            >
              <ChevronRight class="w-4 h-4" />
            </button>
          </div>

          <h2 class="text-base font-bold text-stone-900">
            {MONTH_NAMES_ID[calCurrent.getMonth()]} {calCurrent.getFullYear()}
          </h2>

          <span class="text-xs px-2 py-0.5 rounded-md bg-stone-200/70 text-stone-700 font-medium">
            {currentMonthTasksCount} Jadwal
          </span>
        </div>

        <div class="flex items-center gap-2">
          <button
            onclick={goToToday}
            class="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-stone-200 bg-white hover:bg-stone-100 text-stone-700 transition-colors cursor-pointer"
          >
            Hari Ini
          </button>
          {#if weddingDateObj}
            <button
              onclick={goToWeddingMonth}
              class="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 transition-colors cursor-pointer inline-flex items-center gap-1"
            >
              <Sparkles class="w-3.5 h-3.5 text-amber-600" />
              <span>Bulan Hari H</span>
            </button>
          {/if}
        </div>
      </div>

      <!-- Days of Week Header -->
      <div class="grid grid-cols-7 border-b border-stone-200 bg-stone-100/70 text-center text-xs font-bold text-stone-600 py-2">
        {#each DAY_NAMES_ID as dName}
          <div>{dName}</div>
        {/each}
      </div>

      <!-- Calendar 7-Column Grid -->
      <div class="grid grid-cols-7 auto-rows-fr divide-x divide-y divide-stone-200 bg-stone-100/30">
        {#each calendarDays as day}
          <div
            class="min-h-[110px] p-1.5 flex flex-col justify-between transition-colors group relative {day.isCurrentMonth
              ? day.isWeddingDay
                ? 'bg-amber-50/60 ring-1 ring-inset ring-amber-300'
                : 'bg-white hover:bg-stone-50/80'
              : 'bg-stone-50/40 text-stone-400'}"
          >
            <!-- Day Top Bar -->
            <div class="flex justify-between items-start">
              <span
                class="text-xs font-semibold inline-flex items-center justify-center w-6 h-6 rounded-full {day.isToday
                  ? 'bg-stone-900 text-white font-bold shadow-2xs'
                  : day.isWeddingDay
                    ? 'bg-amber-500 text-white font-bold shadow-2xs'
                    : day.isCurrentMonth
                      ? 'text-stone-800'
                      : 'text-stone-400'}"
              >
                {day.dayNumber}
              </span>

              {#if day.isWeddingDay}
                <span class="text-[9px] font-bold text-amber-800 bg-amber-100 px-1 rounded border border-amber-300">
                  Hari H
                </span>
              {/if}

              <!-- Add button for this specific day -->
              <button
                onclick={() => openAddModal(day.dateStr)}
                class="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-stone-200 text-stone-600 transition-opacity cursor-pointer"
                title="Tambah task di tanggal {day.dateStr}"
              >
                <Plus class="w-3.5 h-3.5" />
              </button>
            </div>

            <!-- Task Chips in this Day -->
            <div class="space-y-1 my-1 flex-1 overflow-y-auto max-h-[85px] scrollbar-none">
              {#each day.tasks as task}
                {@const isOverdue = isTaskOverdue(task)}
                <div
                  onclick={() => openDetailModal(task)}
                  onkeydown={(e) => e.key === "Enter" && openDetailModal(task)}
                  role="button"
                  tabindex="0"
                  class="w-full text-left p-1 rounded text-[10px] leading-tight font-medium border truncate transition-all cursor-pointer shadow-2xs flex items-center justify-between gap-1 {task.status ===
                  'done'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200 line-through opacity-75'
                    : isOverdue
                      ? 'bg-rose-50 text-rose-800 border-rose-300 font-semibold'
                      : task.status === 'in_progress'
                        ? 'bg-amber-50 text-amber-900 border-amber-200'
                        : task.status === 'blocked'
                          ? 'bg-rose-50 text-rose-800 border-rose-200'
                          : 'bg-stone-100 text-stone-800 border-stone-200 hover:bg-stone-200'}"
                  title="{task.title} ({task.status}) - Klik untuk melihat detail & edit"
                >
                  <span class="truncate flex items-center gap-1">
                    {#if task.priority === "high"}
                      <span class="w-1.5 h-1.5 rounded-full bg-rose-600 shrink-0"></span>
                    {/if}
                    {task.title}
                  </span>
                  {#if task.status === "done"}
                    <Check class="w-2.5 h-2.5 text-emerald-600 shrink-0" />
                  {/if}
                </div>
              {/each}
            </div>

            <div class="text-[9px] text-stone-400 text-right">
              {#if day.tasks.length > 0}
                {day.tasks.length} task
              {/if}
            </div>
          </div>
        {/each}
      </div>
    </div>

  <!-- ═══════════════════════════════════════════════════════════════════════ -->
  <!-- VIEW 2: KANBAN BOARD                                                   -->
  <!-- ═══════════════════════════════════════════════════════════════════════ -->
  {:else if activeView === "kanban"}
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {#each columns as col}
        {@const colTasks = filteredTasks.filter((t: any) => t.status === col.id)}
        <div class="bg-stone-100/60 rounded-xl border border-stone-200 p-3.5 flex flex-col min-h-[500px]">
          <div class="flex justify-between items-center pb-2.5 mb-3 border-b border-stone-200">
            <span class="text-xs font-semibold px-2 py-0.5 rounded border {col.color}">
              {col.name}
            </span>
            <span class="text-xs font-medium text-stone-500 tabular-nums">
              {colTasks.length}
            </span>
          </div>

          <div class="space-y-2.5 flex-1 overflow-y-auto">
            {#if colTasks.length === 0}
              <div class="h-28 flex items-center justify-center text-xs text-stone-400 italic">
                Tidak ada task
              </div>
            {:else}
              {#each colTasks as task}
                {@const isOverdue = isTaskOverdue(task)}
                {@const diffInfo = getDeadlineDiffText(task.dueDate)}
                <div class="bg-white rounded-lg p-3.5 border border-stone-200 shadow-2xs hover:border-stone-300 transition-all space-y-2 relative group">
                  <!-- Top Row: Title & Actions -->
                  <div class="flex justify-between items-start gap-2">
                    <div class="flex items-start gap-1.5 flex-1">
                      <!-- 1-Click Complete Toggle -->
                      <button
                        type="button"
                        onclick={() => toggleDone(task)}
                        class="mt-0.5 w-4 h-4 rounded border flex items-center justify-center transition-colors cursor-pointer shrink-0 {task.status ===
                        'done'
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-stone-300 hover:border-stone-500 bg-white'}"
                        title={task.status === "done" ? "Tandai belum selesai" : "Tandai selesai"}
                      >
                        {#if task.status === "done"}
                          <Check class="w-3 h-3 stroke-[3]" />
                        {/if}
                      </button>

                      <button
                        type="button"
                        onclick={() => openDetailModal(task)}
                        class="text-left font-medium text-xs text-stone-900 leading-snug hover:text-stone-600 cursor-pointer {task.status ===
                        'done'
                          ? 'line-through text-stone-400'
                          : ''}"
                      >
                        {task.title}
                      </button>
                    </div>

                    <!-- Action Buttons: Edit & Delete (Permintaan #2) -->
                    <div class="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onclick={() => openEditModal(task)}
                        class="p-1 rounded hover:bg-stone-100 text-stone-500 hover:text-stone-800 transition-colors cursor-pointer"
                        title="Edit Task"
                      >
                        <Pencil class="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onclick={() => openDeleteModal(task)}
                        class="p-1 rounded hover:bg-rose-50 text-stone-400 hover:text-rose-600 transition-colors cursor-pointer"
                        title="Hapus Task"
                      >
                        <Trash2 class="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  <!-- Category & Milestone Badges -->
                  <div class="flex flex-wrap items-center gap-1.5">
                    {#if task.milestoneLabel}
                      <span class="text-[9px] font-bold px-1.5 py-0.5 bg-stone-100 text-stone-700 rounded border border-stone-200">
                        {task.milestoneLabel}
                      </span>
                    {/if}
                    <span class="text-[9px] px-1.5 py-0.5 bg-stone-50 text-stone-600 rounded border border-stone-200">
                      {task.category || "Umum"}
                    </span>
                    {#if task.priority === "high"}
                      <span class="text-[9px] font-bold px-1.5 py-0.5 bg-rose-50 text-rose-700 rounded border border-rose-200">
                        Tinggi
                      </span>
                    {/if}
                  </div>

                  <!-- WYSIWYG Notes Preview if available -->
                  {#if task.notes}
                    <div class="text-[11px] text-stone-500 line-clamp-2 prose-vendor bg-stone-50/60 p-1.5 rounded border border-stone-100">
                      {@html task.notes}
                    </div>
                  {/if}

                  <!-- Due Date & Relative Countdown Info -->
                  <div class="flex items-center justify-between text-[10px] text-stone-400 pt-1 border-t border-stone-100">
                    <span class="flex items-center gap-1">
                      <Clock class="w-3 h-3 text-stone-400 shrink-0" />
                      <span>{task.dueDate ? task.dueDate.split("T")[0] : "-"}</span>
                    </span>

                    {#if diffInfo && task.status !== "done"}
                      <span class="font-semibold px-1 rounded {diffInfo.isPast ? 'text-rose-700 bg-rose-50 border border-rose-200' : 'text-amber-800 bg-amber-50'}">
                        {diffInfo.text}
                      </span>
                    {/if}
                  </div>

                  <!-- Dependency Lock Alert -->
                  {#if task.dependencies && task.dependencies.length > 0}
                    <div class="text-[10px] text-rose-700 bg-rose-50/70 border border-rose-200 px-2 py-1 rounded flex items-center gap-1.5">
                      <Lock class="w-3 h-3 shrink-0" />
                      <span>Menunggu {task.dependencies.length} task sebelumnya</span>
                    </div>
                  {/if}

                  <!-- Fast Status Switch Buttons -->
                  <div class="pt-1.5 flex justify-between gap-1 text-[10px]">
                    {#if task.status !== "todo"}
                      <button
                        type="button"
                        onclick={() => updateTaskStatus(task.id, "todo")}
                        class="flex-1 py-1 rounded bg-stone-100 text-stone-600 hover:bg-stone-200 transition-colors inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <ArrowLeft class="w-2.5 h-2.5" />
                        <span>To Do</span>
                      </button>
                    {/if}
                    {#if task.status !== "in_progress"}
                      <button
                        type="button"
                        onclick={() => updateTaskStatus(task.id, "in_progress")}
                        class="flex-1 py-1 rounded bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200 transition-colors cursor-pointer"
                      >
                        Progress
                      </button>
                    {/if}
                    {#if task.status !== "done"}
                      <button
                        type="button"
                        onclick={() => updateTaskStatus(task.id, "done")}
                        class="flex-1 py-1 rounded bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200 font-semibold transition-colors inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Check class="w-3 h-3" />
                        <span>Done</span>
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

  <!-- ═══════════════════════════════════════════════════════════════════════ -->
  <!-- VIEW 3: AGENDA / CHRONOLOGICAL LIST                                   -->
  <!-- ═══════════════════════════════════════════════════════════════════════ -->
  {:else if activeView === "agenda"}
    <div class="bg-white rounded-xl border border-stone-200 shadow-2xs overflow-hidden">
      <div class="p-4 border-b border-stone-200 flex justify-between items-center bg-stone-50/50">
        <div>
          <h2 class="text-sm font-bold text-stone-900">Agenda Kronologis Persiapan</h2>
          <p class="text-xs text-stone-500">Urutan tugas terdekat berdasarkan batas waktu pelaksanaan</p>
        </div>
        <span class="text-xs font-semibold px-2 py-0.5 rounded bg-stone-200 text-stone-700">
          {agendaTasks.length} Tugas Terdaftar
        </span>
      </div>

      {#if agendaTasks.length === 0}
        <div class="p-8 text-center text-xs text-stone-400 italic">
          Tidak ada tugas yang sesuai dengan kriteria filter saat ini.
        </div>
      {:else}
        <div class="divide-y divide-stone-100">
          {#each agendaTasks as task}
            {@const isOverdue = isTaskOverdue(task)}
            {@const diffInfo = getDeadlineDiffText(task.dueDate)}
            <div class="p-3.5 hover:bg-stone-50/80 transition-colors flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 group">
              <!-- Checkbox & Main Info -->
              <div class="flex items-start gap-3 flex-1">
                <button
                  type="button"
                  onclick={() => toggleDone(task)}
                  class="mt-0.5 w-4 h-4 rounded border flex items-center justify-center transition-colors cursor-pointer shrink-0 {task.status ===
                  'done'
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'border-stone-300 hover:border-stone-500 bg-white'}"
                >
                  {#if task.status === "done"}
                    <Check class="w-3 h-3 stroke-[3]" />
                  {/if}
                </button>

                <div class="space-y-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onclick={() => openDetailModal(task)}
                      class="text-left text-xs font-semibold text-stone-900 hover:text-stone-600 cursor-pointer {task.status ===
                      'done'
                        ? 'line-through text-stone-400'
                        : ''}"
                    >
                      {task.title}
                    </button>

                    {#if task.milestoneLabel}
                      <span class="text-[9px] font-bold px-1.5 py-0.5 bg-stone-100 text-stone-700 rounded border border-stone-200">
                        {task.milestoneLabel}
                      </span>
                    {/if}

                    <span class="text-[9px] px-1.5 py-0.5 bg-stone-50 text-stone-600 rounded border border-stone-200">
                      {task.category || "Umum"}
                    </span>

                    {#if task.priority === "high"}
                      <span class="text-[9px] font-bold px-1.5 py-0.5 bg-rose-50 text-rose-700 rounded border border-rose-200">
                        Prioritas Tinggi
                      </span>
                    {/if}
                  </div>

                  {#if task.notes}
                    <div class="text-[11px] text-stone-500 line-clamp-1 prose-vendor">
                      {@html task.notes}
                    </div>
                  {/if}
                </div>
              </div>

              <!-- Status, Due Date & Actions -->
              <div class="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end shrink-0 text-xs">
                <!-- Status Badge -->
                <span class="text-[10px] font-semibold px-2 py-0.5 rounded border {task.status === 'done' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : task.status === 'in_progress' ? 'bg-amber-50 text-amber-800 border-amber-200' : task.status === 'blocked' ? 'bg-rose-50 text-rose-800 border-rose-200' : 'bg-stone-100 text-stone-700 border-stone-200'}">
                  {task.status.toUpperCase()}
                </span>

                <!-- Due date & Countdown -->
                <div class="text-right">
                  <span class="text-[11px] font-medium text-stone-700 block">
                    {task.dueDate ? task.dueDate.split("T")[0] : "-"}
                  </span>
                  {#if diffInfo && task.status !== "done"}
                    <span class="text-[10px] font-semibold {diffInfo.isPast ? 'text-rose-600' : 'text-amber-800'}">
                      {diffInfo.text}
                    </span>
                  {/if}
                </div>

                <!-- Action Buttons -->
                <div class="flex items-center gap-1">
                  <button
                    type="button"
                    onclick={() => openDetailModal(task)}
                    class="p-1.5 rounded hover:bg-stone-200 text-stone-600 transition-colors cursor-pointer"
                    title="Lihat Detail"
                  >
                    <Eye class="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onclick={() => openEditModal(task)}
                    class="p-1.5 rounded hover:bg-stone-200 text-stone-600 transition-colors cursor-pointer"
                    title="Edit Task"
                  >
                    <Pencil class="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onclick={() => openDeleteModal(task)}
                    class="p-1.5 rounded hover:bg-rose-100 text-stone-400 hover:text-rose-600 transition-colors cursor-pointer"
                    title="Hapus Task"
                  >
                    <Trash2 class="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          {/each}
        </div>
      {/if}
    </div>
  {/if}
</div>

<!-- ═══════════════════════════════════════════════════════════════════════ -->
<!-- MODAL: TAMBAH TASK BARU (Dengan WYSIWYG Notes - Permintaan #4)         -->
<!-- ═══════════════════════════════════════════════════════════════════════ -->
{#if showAddModal}
  <div class="fixed inset-0 bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
    <div class="bg-white rounded-xl max-w-lg w-full p-6 space-y-4 shadow-xl border border-stone-200 my-8">
      <div class="flex justify-between items-center pb-2 border-b border-stone-100">
        <h3 class="font-bold text-sm text-stone-900">Tambah Task Persiapan Baru</h3>
        <button
          onclick={() => (showAddModal = false)}
          class="p-1 rounded-md text-stone-400 hover:text-stone-700 cursor-pointer"
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      <form onsubmit={handleCreateTask} class="space-y-3.5">
        <div>
          <label for="tTitle" class="block text-xs font-medium text-stone-700 mb-1">
            Judul Task <span class="text-rose-500">*</span>
          </label>
          <input
            id="tTitle"
            type="text"
            bind:value={title}
            required
            placeholder="cth. Booking Venue & Pembayaran DP"
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 focus:outline-none focus:ring-1 focus:ring-stone-800"
          />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label for="tCat" class="block text-xs font-medium text-stone-700 mb-1">
              Kategori
            </label>
            <input
              id="tCat"
              type="text"
              bind:value={category}
              placeholder="cth. Venue, Katering, Busana"
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 focus:outline-none focus:ring-1 focus:ring-stone-800"
            />
          </div>

          <div>
            <label for="tPri" class="block text-xs font-medium text-stone-700 mb-1">
              Prioritas
            </label>
            <select
              id="tPri"
              bind:value={priority}
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 focus:outline-none bg-white"
            >
              <option value="high">Tinggi (High Priority)</option>
              <option value="medium">Sedang (Medium)</option>
              <option value="low">Rendah (Low)</option>
            </select>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label for="tDue" class="block text-xs font-medium text-stone-700 mb-1">
              Batas Waktu (Due Date)
            </label>
            <input
              id="tDue"
              type="date"
              bind:value={dueDate}
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 focus:outline-none bg-white"
            />
          </div>

          <div>
            <label for="tVen" class="block text-xs font-medium text-stone-700 mb-1">
              Hubungkan ke Vendor (Opsional)
            </label>
            <select
              id="tVen"
              bind:value={vendorId}
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 focus:outline-none bg-white"
            >
              <option value="">-- Tanpa Vendor --</option>
              {#each data.vendors || [] as v}
                <option value={v.id}>{v.name} ({v.category})</option>
              {/each}
            </select>
          </div>
        </div>

        <div>
          <label for="tDep" class="block text-xs font-medium text-stone-700 mb-1">
            Dependensi (Task yang harus selesai sebelum ini)
          </label>
          <select
            id="tDep"
            multiple
            bind:value={selectedDeps}
            class="w-full px-3 py-1.5 text-xs rounded-lg border border-stone-300 h-20 focus:outline-none bg-white"
          >
            {#each data.tasks as t}
              <option value={t.id}>{t.title} ({t.status})</option>
            {/each}
          </select>
          <span class="text-[10px] text-stone-400">
            Tahan Ctrl (Windows) / Cmd (Mac) untuk memilih lebih dari satu
          </span>
        </div>

        <!-- WYSIWYG Notes (Permintaan #4) -->
        <div>
          <label for="tNot" class="block text-xs font-medium text-stone-700 mb-1">
            Catatan Tambahan & Instruksi Teknis (WYSIWYG Editor)
          </label>
          <RichTextEditor
            bind:value={notes}
            placeholder="Tulis rincian PIC, instruksi teknis, dokumen yang diperlukan, nomor kontak darurat..."
            minHeight="100px"
            maxHeight="220px"
          />
        </div>

        <div class="flex justify-end space-x-2 pt-3 border-t border-stone-100">
          <button
            type="button"
            onclick={() => (showAddModal = false)}
            class="px-3.5 py-1.5 text-xs text-stone-600 rounded-lg border border-stone-200 hover:bg-stone-50 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            class="px-4 py-1.5 text-xs font-semibold text-white bg-stone-900 hover:bg-stone-800 rounded-lg transition-colors cursor-pointer shadow-2xs"
          >
            {isSubmitting ? "Menyimpan..." : "Simpan Task"}
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}

<!-- ═══════════════════════════════════════════════════════════════════════ -->
<!-- MODAL: EDIT TASK (Permintaan #2 & #4)                                  -->
<!-- ═══════════════════════════════════════════════════════════════════════ -->
{#if showEditModal}
  <div class="fixed inset-0 bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
    <div class="bg-white rounded-xl max-w-lg w-full p-6 space-y-4 shadow-xl border border-stone-200 my-8">
      <div class="flex justify-between items-center pb-2 border-b border-stone-100">
        <div>
          <h3 class="font-bold text-sm text-stone-900">Edit Task Persiapan</h3>
          <p class="text-[11px] text-stone-500">Perbarui jadwal, status, PIC, dan rincian catatan</p>
        </div>
        <button
          onclick={() => (showEditModal = false)}
          class="p-1 rounded-md text-stone-400 hover:text-stone-700 cursor-pointer"
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      <form onsubmit={handleUpdateTask} class="space-y-3.5">
        <div>
          <label for="editTTitle" class="block text-xs font-medium text-stone-700 mb-1">
            Judul Task <span class="text-rose-500">*</span>
          </label>
          <input
            id="editTTitle"
            type="text"
            bind:value={editTitle}
            required
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 focus:outline-none focus:ring-1 focus:ring-stone-800"
          />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label for="editTCat" class="block text-xs font-medium text-stone-700 mb-1">
              Kategori
            </label>
            <input
              id="editTCat"
              type="text"
              bind:value={editCategory}
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 focus:outline-none focus:ring-1 focus:ring-stone-800"
            />
          </div>

          <div>
            <label for="editTPri" class="block text-xs font-medium text-stone-700 mb-1">
              Prioritas
            </label>
            <select
              id="editTPri"
              bind:value={editPriority}
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 focus:outline-none bg-white"
            >
              <option value="high">Tinggi (High Priority)</option>
              <option value="medium">Sedang (Medium)</option>
              <option value="low">Rendah (Low)</option>
            </select>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label for="editTStat" class="block text-xs font-medium text-stone-700 mb-1">
              Status Pengerjaan
            </label>
            <select
              id="editTStat"
              bind:value={editStatus}
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 focus:outline-none bg-white font-medium"
            >
              <option value="todo">To Do (Belum Mulai)</option>
              <option value="in_progress">In Progress (Sedang Dikerjakan)</option>
              <option value="blocked">Blocked (Terkendala)</option>
              <option value="done">Done (Selesai)</option>
            </select>
          </div>

          <div>
            <label for="editTDue" class="block text-xs font-medium text-stone-700 mb-1">
              Batas Waktu (Due Date)
            </label>
            <input
              id="editTDue"
              type="date"
              bind:value={editDueDate}
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 focus:outline-none bg-white"
            />
          </div>
        </div>

        <div>
          <label for="editTVen" class="block text-xs font-medium text-stone-700 mb-1">
            Hubungkan ke Vendor (Opsional)
          </label>
          <select
            id="editTVen"
            bind:value={editVendorId}
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 focus:outline-none bg-white"
          >
            <option value="">-- Tanpa Vendor --</option>
            {#each data.vendors || [] as v}
              <option value={v.id}>{v.name} ({v.category})</option>
            {/each}
          </select>
        </div>

        <div>
          <label for="editTDep" class="block text-xs font-medium text-stone-700 mb-1">
            Dependensi (Task yang harus selesai sebelum ini)
          </label>
          <select
            id="editTDep"
            multiple
            bind:value={editSelectedDeps}
            class="w-full px-3 py-1.5 text-xs rounded-lg border border-stone-300 h-20 focus:outline-none bg-white"
          >
            {#each data.tasks.filter((t: any) => t.id !== editId) as t}
              <option value={t.id}>{t.title} ({t.status})</option>
            {/each}
          </select>
          <span class="text-[10px] text-stone-400">
            Tahan Ctrl / Cmd untuk memilih beberapa tugas prasyarat
          </span>
        </div>

        <!-- WYSIWYG Editor untuk Catatan Tambahan (Permintaan #4) -->
        <div>
          <label for="editTNot" class="block text-xs font-medium text-stone-700 mb-1">
            Catatan Tambahan & Instruksi Teknis (WYSIWYG Editor)
          </label>
          <RichTextEditor
            bind:value={editNotes}
            placeholder="Tulis rincian PIC, instruksi teknis, kontak vendor, rundown detail..."
            minHeight="110px"
            maxHeight="240px"
          />
        </div>

        <div class="flex justify-between items-center pt-3 border-t border-stone-100">
          <button
            type="button"
            onclick={() => {
              showEditModal = false;
              openDeleteModal({ id: editId, title: editTitle });
            }}
            class="px-3 py-1.5 text-xs font-medium text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1"
          >
            <Trash2 class="w-3.5 h-3.5" />
            <span>Hapus Task</span>
          </button>

          <div class="flex items-center gap-2">
            <button
              type="button"
              onclick={() => (showEditModal = false)}
              class="px-3.5 py-1.5 text-xs text-stone-600 rounded-lg border border-stone-200 hover:bg-stone-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isEditing}
              class="px-4 py-1.5 text-xs font-semibold text-white bg-stone-900 hover:bg-stone-800 rounded-lg transition-colors cursor-pointer shadow-2xs"
            >
              {isEditing ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
          </div>
        </div>
      </form>
    </div>
  </div>
{/if}

<!-- ═══════════════════════════════════════════════════════════════════════ -->
<!-- MODAL: DETAIL TASK                                                     -->
<!-- ═══════════════════════════════════════════════════════════════════════ -->
{#if showDetailModal && viewingTask}
  {@const diffInfo = getDeadlineDiffText(viewingTask.dueDate)}
  {@const linkedVendor = (data.vendors || []).find((v: any) => v.id === viewingTask.vendorId)}
  <div class="fixed inset-0 bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
    <div class="bg-white rounded-xl max-w-lg w-full p-6 space-y-4 shadow-xl border border-stone-200 my-8">
      <div class="flex justify-between items-start pb-2 border-b border-stone-100">
        <div>
          <div class="flex items-center gap-2 flex-wrap">
            <span class="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border {viewingTask.status === 'done' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : viewingTask.status === 'in_progress' ? 'bg-amber-50 text-amber-800 border-amber-200' : viewingTask.status === 'blocked' ? 'bg-rose-50 text-rose-800 border-rose-200' : 'bg-stone-100 text-stone-700 border-stone-200'}">
              {viewingTask.status.toUpperCase()}
            </span>
            {#if viewingTask.milestoneLabel}
              <span class="text-[10px] font-bold px-2 py-0.5 bg-stone-100 text-stone-700 rounded border border-stone-200">
                Milestone {viewingTask.milestoneLabel}
              </span>
            {/if}
            {#if viewingTask.priority === "high"}
              <span class="text-[10px] font-bold px-2 py-0.5 bg-rose-50 text-rose-700 rounded border border-rose-200">
                Prioritas Tinggi
              </span>
            {/if}
          </div>
          <h3 class="font-bold text-base text-stone-900 mt-2">
            {viewingTask.title}
          </h3>
        </div>
        <button
          onclick={() => (showDetailModal = false)}
          class="p-1 rounded-md text-stone-400 hover:text-stone-700 cursor-pointer"
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      <!-- Quick Details Grid -->
      <div class="grid grid-cols-2 gap-3 text-xs bg-stone-50 p-3 rounded-lg border border-stone-200">
        <div>
          <span class="text-stone-400 block text-[10px]">Kategori</span>
          <span class="font-medium text-stone-800">{viewingTask.category || "Umum"}</span>
        </div>
        <div>
          <span class="text-stone-400 block text-[10px]">Batas Waktu (Due Date)</span>
          <span class="font-medium text-stone-800">
            {viewingTask.dueDate ? viewingTask.dueDate.split("T")[0] : "-"}
            {#if diffInfo}
              <span class="text-[10px] font-semibold ml-1 {diffInfo.isPast ? 'text-rose-600' : 'text-amber-800'}">
                ({diffInfo.text})
              </span>
            {/if}
          </span>
        </div>
        {#if linkedVendor}
          <div class="col-span-2 flex items-center gap-1.5 pt-1 border-t border-stone-200">
            <Building2 class="w-3.5 h-3.5 text-stone-500" />
            <span class="text-stone-700">Vendor Terkait: <strong>{linkedVendor.name}</strong> ({linkedVendor.category})</span>
          </div>
        {/if}
      </div>

      <!-- Notes Content Formatted with WYSIWYG -->
      <div>
        <h4 class="text-xs font-bold text-stone-800 mb-1.5">
          Catatan & Instruksi Teknis
        </h4>
        {#if viewingTask.notes}
          <div class="p-3 bg-stone-50/80 rounded-lg border border-stone-200 text-xs text-stone-800 prose-vendor overflow-y-auto max-h-52">
            {@html viewingTask.notes}
          </div>
        {:else}
          <p class="text-xs text-stone-400 italic">Belum ada catatan tambahan.</p>
        {/if}
      </div>

      <div class="flex justify-between items-center pt-3 border-t border-stone-100">
        <div class="flex items-center gap-1.5">
          <button
            type="button"
            onclick={() => {
              showDetailModal = false;
              openEditModal(viewingTask);
            }}
            class="px-3 py-1.5 text-xs font-semibold rounded-lg bg-stone-900 text-white hover:bg-stone-800 transition-colors inline-flex items-center gap-1 cursor-pointer"
          >
            <Pencil class="w-3 h-3" />
            <span>Edit Task</span>
          </button>
          <button
            type="button"
            onclick={() => {
              showDetailModal = false;
              openDeleteModal(viewingTask);
            }}
            class="px-3 py-1.5 text-xs font-medium rounded-lg text-rose-600 hover:bg-rose-50 transition-colors inline-flex items-center gap-1 cursor-pointer"
          >
            <Trash2 class="w-3 h-3" />
            <span>Hapus</span>
          </button>
        </div>

        <button
          type="button"
          onclick={() => (showDetailModal = false)}
          class="px-3 py-1.5 text-xs text-stone-600 rounded-lg border border-stone-200 hover:bg-stone-50 cursor-pointer"
        >
          Tutup
        </button>
      </div>
    </div>
  </div>
{/if}

<!-- ═══════════════════════════════════════════════════════════════════════ -->
<!-- MODAL: HAPUS TASK (Permintaan #2)                                      -->
<!-- ═══════════════════════════════════════════════════════════════════════ -->
{#if showDeleteModal && deletingTask}
  <div class="fixed inset-0 bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
    <div class="bg-white rounded-xl max-w-sm w-full p-5 space-y-4 shadow-xl border border-stone-200">
      <div class="flex items-start gap-3">
        <div class="p-2 rounded-full bg-rose-50 border border-rose-200 text-rose-600 shrink-0">
          <Trash2 class="w-5 h-5" />
        </div>
        <div class="space-y-1">
          <h3 class="font-bold text-sm text-stone-900">Hapus Task Ini?</h3>
          <p class="text-xs text-stone-500">
            Tugas <strong>"{deletingTask.title}"</strong> akan dihapus permanen dari timeline.
          </p>
        </div>
      </div>

      <div class="flex justify-end gap-2 pt-2 border-t border-stone-100">
        <button
          type="button"
          onclick={() => {
            showDeleteModal = false;
            deletingTask = null;
          }}
          class="px-3 py-1.5 text-xs text-stone-600 rounded-lg border border-stone-200 hover:bg-stone-50 cursor-pointer"
        >
          Batal
        </button>
        <button
          type="button"
          disabled={isDeleting}
          onclick={handleDeleteTask}
          class="px-3.5 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors cursor-pointer shadow-2xs"
        >
          {isDeleting ? "Menghapus..." : "Ya, Hapus"}
        </button>
      </div>
    </div>
  </div>
{/if}

<style>
  @media print {
    :global(body) {
      background: white !important;
    }
  }
</style>
