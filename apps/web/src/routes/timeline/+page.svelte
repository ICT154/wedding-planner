<script lang="ts">
  import { invalidateAll } from "$app/navigation";
  	import Plus from 'lucide-svelte/icons/plus';
	import AlertCircle from 'lucide-svelte/icons/alert-circle';
	import Lock from 'lucide-svelte/icons/lock';
	import Check from 'lucide-svelte/icons/check';
	import Clock from 'lucide-svelte/icons/clock';
	import Calendar from 'lucide-svelte/icons/calendar';
	import ArrowRight from 'lucide-svelte/icons/arrow-right';
	import ArrowLeft from 'lucide-svelte/icons/arrow-left';

  let { data } = $props();

  let showAddModal = $state(false);
  let milestoneFilter = $state("all");
  let errorMessage = $state("");

  // Add Task Form
  let title = $state("");
  let category = $state("Umum");
  let dueDate = $state("");
  let priority: "high" | "medium" | "low" = $state("medium");
  let selectedDeps = $state<string[]>([]);
  let notes = $state("");
  let isSubmitting = $state(false);

  const columns = [
    {
      id: "todo",
      name: "To Do",
      color: "bg-stone-100 text-stone-700 border-stone-200",
    },
    {
      id: "in_progress",
      name: "In Progress",
      color: "bg-amber-50 text-amber-800 border-amber-200",
    },
    {
      id: "blocked",
      name: "Blocked",
      color: "bg-rose-50 text-rose-800 border-rose-200",
    },
    {
      id: "done",
      name: "Done",
      color: "bg-emerald-50 text-emerald-800 border-emerald-200",
    },
  ];

  const milestones = [
    "H-12",
    "H-9",
    "H-6",
    "H-3",
    "H-1M",
    "H-1W",
    "H-1D",
    "H-Day",
  ];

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
    } catch (err: any) {
      errorMessage = "Terjadi kesalahan sistem";
    }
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
          title,
          category,
          dueDate: dueDate || undefined,
          priority,
          notes: notes || undefined,
          dependencies: selectedDeps,
        }),
      });

      if (res.ok) {
        showAddModal = false;
        title = "";
        dueDate = "";
        notes = "";
        selectedDeps = [];
        await invalidateAll();
      }
    } finally {
      isSubmitting = false;
    }
  }

  const filteredTasks = $derived(
    milestoneFilter === "all"
      ? data.tasks
      : data.tasks.filter((t: any) => t.milestoneLabel === milestoneFilter),
  );
</script>

<div class="space-y-6">
  <!-- Header -->
  <div
    class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
  >
    <div>
      <h1 class="text-2xl font-bold tracking-tight text-stone-900">
        Checklist & Timeline Persiapan
      </h1>
      <p class="text-xs text-stone-500 mt-1">
        Papan Kanban terstruktur berdasarkan milestone hitung mundur (H-12 bln
        s/d Hari H)
      </p>
    </div>

    <button
      onclick={() => (showAddModal = true)}
      class="inline-flex items-center gap-1.5 px-4 py-2 bg-stone-900 hover:bg-stone-800 text-xs font-semibold text-white rounded-lg shadow-2xs transition-colors cursor-pointer"
    >
      <Plus class="w-3.5 h-3.5" />
      <span>Tambah Task Baru</span>
    </button>
  </div>

  {#if errorMessage}
    <div
      class="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-lg flex justify-between items-center"
    >
      <div class="flex items-center gap-2">
        <AlertCircle class="w-4 h-4 shrink-0 text-rose-600" />
        <span>{errorMessage}</span>
      </div>
      <button
        onclick={() => (errorMessage = "")}
        class="text-rose-500 hover:text-rose-800 font-bold text-sm cursor-pointer"
        >&times;</button
      >
    </div>
  {/if}

  <!-- Milestone Filter Pills -->
  <div class="flex space-x-1.5 overflow-x-auto pb-1.5 scrollbar-none">
    <button
      onclick={() => (milestoneFilter = "all")}
      class="px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors {milestoneFilter ===
      'all'
        ? 'bg-stone-900 text-white'
        : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50'}"
    >
      Semua Milestone ({data.tasks.length})
    </button>
    {#each milestones as ms}
      {@const count = data.tasks.filter(
        (t: any) => t.milestoneLabel === ms,
      ).length}
      <button
        onclick={() => (milestoneFilter = ms)}
        class="px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors {milestoneFilter ===
        ms
          ? 'bg-stone-900 text-white'
          : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50'}"
      >
        {ms} ({count})
      </button>
    {/each}
  </div>

  <!-- Kanban Board 4 Columns -->
  <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
    {#each columns as col}
      {@const colTasks = filteredTasks.filter((t: any) => t.status === col.id)}
      <div
        class="bg-stone-100/60 rounded-xl border border-stone-200 p-3.5 flex flex-col min-h-[480px]"
      >
        <div
          class="flex justify-between items-center pb-2.5 mb-3 border-b border-stone-200"
        >
          <span
            class="text-xs font-semibold px-2 py-0.5 rounded border {col.color}"
          >
            {col.name}
          </span>
          <span class="text-xs font-medium text-stone-500 tabular-nums"
            >{colTasks.length}</span
          >
        </div>

        <div class="space-y-2.5 flex-1 overflow-y-auto">
          {#if colTasks.length === 0}
            <div
              class="h-24 flex items-center justify-center text-xs text-stone-400 italic"
            >
              Tidak ada task
            </div>
          {:else}
            {#each colTasks as task}
              <div
                class="bg-white rounded-lg p-3.5 border border-stone-200 shadow-2xs hover:border-stone-300 transition-colors space-y-2"
              >
                <div class="flex justify-between items-start gap-2">
                  <h4 class="font-medium text-xs text-stone-900 leading-snug">
                    {task.title}
                  </h4>
                  {#if task.milestoneLabel}
                    <span
                      class="text-[9px] font-bold px-1.5 py-0.5 bg-stone-100 text-stone-600 rounded shrink-0 border border-stone-200"
                    >
                      {task.milestoneLabel}
                    </span>
                  {/if}
                </div>

                {#if task.description}
                  <p class="text-[11px] text-stone-500 line-clamp-2">
                    {task.description}
                  </p>
                {/if}

                <div
                  class="flex items-center justify-between text-[10px] text-stone-400 pt-1 border-t border-stone-100"
                >
                  <span
                    >Due: {task.dueDate
                      ? task.dueDate.split("T")[0]
                      : "-"}</span
                  >
                  <span
                    class="font-medium uppercase tracking-wider px-1 rounded {task.priority ===
                    'high'
                      ? 'text-rose-700 bg-rose-50'
                      : 'text-stone-500'}"
                  >
                    {task.priority}
                  </span>
                </div>

                {#if task.dependencies && task.dependencies.length > 0}
                  <div
                    class="text-[10px] text-rose-700 bg-rose-50/70 border border-rose-200 px-2 py-1 rounded flex items-center gap-1.5"
                  >
                    <Lock class="w-3 h-3 shrink-0" />
                    <span
                      >Menunggu {task.dependencies.length} task sebelumnya</span
                    >
                  </div>
                {/if}

                <!-- Fast Status Switch Buttons -->
                <div class="pt-2 flex justify-between gap-1 text-[10px]">
                  {#if task.status !== "todo"}
                    <button
                      onclick={() => updateTaskStatus(task.id, "todo")}
                      class="flex-1 py-1 rounded bg-stone-100 text-stone-600 hover:bg-stone-200 transition-colors inline-flex items-center justify-center gap-1"
                    >
                      <ArrowLeft class="w-2.5 h-2.5" />
                      <span>To Do</span>
                    </button>
                  {/if}
                  {#if task.status !== "in_progress"}
                    <button
                      onclick={() => updateTaskStatus(task.id, "in_progress")}
                      class="flex-1 py-1 rounded bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200 transition-colors"
                    >
                      Progress
                    </button>
                  {/if}
                  {#if task.status !== "done"}
                    <button
                      onclick={() => updateTaskStatus(task.id, "done")}
                      class="flex-1 py-1 rounded bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200 font-semibold transition-colors inline-flex items-center justify-center gap-1"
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
</div>

<!-- Modal Add Task -->
{#if showAddModal}
  <div
    class="fixed inset-0 bg-stone-900/40 flex items-center justify-center p-4 z-50"
  >
    <div
      class="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl border border-stone-200"
    >
      <h3 class="font-bold text-sm text-stone-900">Tambah Task Baru</h3>
      <form onsubmit={handleCreateTask} class="space-y-3">
        <div>
          <label
            for="tTitle"
            class="block text-xs font-medium text-stone-700 mb-1"
            >Judul Task</label
          >
          <input
            id="tTitle"
            type="text"
            bind:value={title}
            required
            placeholder="cth. Booking Venue dan DP"
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label
              for="tCat"
              class="block text-xs font-medium text-stone-700 mb-1"
              >Kategori</label
            >
            <input
              id="tCat"
              type="text"
              bind:value={category}
              placeholder="cth. Venue, Katering"
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            />
          </div>
          <div>
            <label
              for="tPri"
              class="block text-xs font-medium text-stone-700 mb-1"
              >Prioritas</label
            >
            <select
              id="tPri"
              bind:value={priority}
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            >
              <option value="high">Tinggi (High)</option>
              <option value="medium">Sedang (Medium)</option>
              <option value="low">Rendah (Low)</option>
            </select>
          </div>
        </div>
        <div>
          <label
            for="tDue"
            class="block text-xs font-medium text-stone-700 mb-1"
            >Batas Waktu (Due Date)</label
          >
          <input
            id="tDue"
            type="date"
            bind:value={dueDate}
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          />
        </div>
        <div>
          <label
            for="tDep"
            class="block text-xs font-medium text-stone-700 mb-1"
            >Dependensi (Task yang harus selesai sebelum ini)</label
          >
          <select
            id="tDep"
            multiple
            bind:value={selectedDeps}
            class="w-full px-3 py-1.5 text-xs rounded-lg border border-stone-300 h-20"
          >
            {#each data.tasks as t}
              <option value={t.id}>{t.title} ({t.status})</option>
            {/each}
          </select>
          <span class="text-[10px] text-stone-400"
            >Tahan Ctrl / Cmd untuk memilih beberapa</span
          >
        </div>
        <div>
          <label
            for="tNot"
            class="block text-xs font-medium text-stone-700 mb-1"
            >Catatan Tambahan</label
          >
          <textarea
            id="tNot"
            bind:value={notes}
            rows="2"
            class="w-full px-3 py-1.5 text-xs rounded-lg border border-stone-300"
          ></textarea>
        </div>
        <div class="flex justify-end space-x-2 pt-2">
          <button
            type="button"
            onclick={() => (showAddModal = false)}
            class="px-3 py-1.5 text-xs text-stone-600 rounded-lg border border-stone-200"
            >Batal</button
          >
          <button
            type="submit"
            disabled={isSubmitting}
            class="px-4 py-1.5 text-xs font-semibold text-white bg-stone-900 hover:bg-stone-800 rounded-lg"
            >Simpan Task</button
          >
        </div>
      </form>
    </div>
  </div>
{/if}
