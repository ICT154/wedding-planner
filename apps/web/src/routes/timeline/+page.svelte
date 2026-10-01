<script lang="ts">
	import { invalidateAll } from '$app/navigation';

	let { data } = $props();

	let showAddModal = $state(false);
	let milestoneFilter = $state('all');
	let errorMessage = $state('');

	// Add Task Form
	let title = $state('');
	let category = $state('Umum');
	let dueDate = $state('');
	let priority: 'high' | 'medium' | 'low' = $state('medium');
	let selectedDeps = $state<string[]>([]);
	let notes = $state('');
	let isSubmitting = $state(false);

	const columns = [
		{ id: 'todo', name: 'To Do', color: 'bg-stone-100 text-stone-700' },
		{ id: 'in_progress', name: 'In Progress', color: 'bg-amber-100 text-amber-800' },
		{ id: 'blocked', name: 'Blocked', color: 'bg-rose-100 text-rose-800' },
		{ id: 'done', name: 'Done', color: 'bg-emerald-100 text-emerald-800' },
	];

	const milestones = ['H-12', 'H-9', 'H-6', 'H-3', 'H-1M', 'H-1W', 'H-1D', 'H-Day'];

	async function updateTaskStatus(taskId: string, newStatus: string) {
		errorMessage = '';
		try {
			const res = await fetch(`/api/weddings/${data.weddingId}/tasks/${taskId}/status`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ status: newStatus }),
			});

			const json = await res.json();
			if (!res.ok) {
				errorMessage = json.error?.message || 'Gagal mengubah status task';
				return;
			}

			await invalidateAll();
		} catch (err: any) {
			errorMessage = 'Terjadi kesalahan sistem';
		}
	}

	async function handleCreateTask(e: SubmitEvent) {
		e.preventDefault();
		isSubmitting = true;
		errorMessage = '';

		try {
			const res = await fetch(`/api/weddings/${data.weddingId}/tasks`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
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
				title = '';
				dueDate = '';
				notes = '';
				selectedDeps = [];
				await invalidateAll();
			}
		} finally {
			isSubmitting = false;
		}
	}

	const filteredTasks = $derived(
		milestoneFilter === 'all'
			? data.tasks
			: data.tasks.filter((t: any) => t.milestoneLabel === milestoneFilter)
	);
</script>

<div class="space-y-6">
	<!-- Header -->
	<div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
		<div>
			<h1 class="text-2xl font-bold text-[#2d2a26]">Wedding Timeline & Kanban</h1>
			<p class="text-xs text-[#7a7267] mt-1">
				Kelola checklist persiapan relatif terhadap wedding date (H-12 bln s/d Hari H)
			</p>
		</div>

		<button
			onclick={() => (showAddModal = true)}
			class="px-4 py-2 bg-[#c29b38] hover:bg-[#a88229] text-xs font-semibold text-white rounded-lg shadow-2xs transition-colors cursor-pointer"
		>
			+ Tambah Task
		</button>
	</div>

	{#if errorMessage}
		<div class="p-3 bg-[#fdf2f0] border border-[#f5c6cb] text-[#c62828] text-xs rounded-lg flex justify-between items-center">
			<span>⚠️ {errorMessage}</span>
			<button onclick={() => (errorMessage = '')} class="text-[#c62828] font-bold text-sm cursor-pointer">&times;</button>
		</div>
	{/if}

	<!-- Milestone Filter Pills -->
	<div class="flex space-x-2 overflow-x-auto pb-2 scrollbar-none">
		<button
			onclick={() => (milestoneFilter = 'all')}
			class="px-3 py-1.5 text-xs font-semibold rounded-full whitespace-nowrap transition-colors {milestoneFilter === 'all'
				? 'bg-[#2d2a26] text-white'
				: 'bg-white text-[#6b645c] border border-[#ede6dd] hover:bg-[#f5f0e9]'}"
		>
			Semua Milestone ({data.tasks.length})
		</button>
		{#each milestones as ms}
			{@const count = data.tasks.filter((t: any) => t.milestoneLabel === ms).length}
			<button
				onclick={() => (milestoneFilter = ms)}
				class="px-3 py-1.5 text-xs font-semibold rounded-full whitespace-nowrap transition-colors {milestoneFilter === ms
					? 'bg-[#c29b38] text-white'
					: 'bg-white text-[#6b645c] border border-[#ede6dd] hover:bg-[#f5f0e9]'}"
			>
				{ms} ({count})
			</button>
		{/each}
	</div>

	<!-- Kanban Board 4 Columns -->
	<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
		{#each columns as col}
			{@const colTasks = filteredTasks.filter((t: any) => t.status === col.id)}
			<div class="bg-[#fcfbf9] rounded-2xl border border-[#ede6dd] p-3.5 flex flex-col min-h-[450px]">
				<div class="flex justify-between items-center pb-2.5 mb-3 border-b border-[#ede6dd]">
					<span class="text-xs font-bold px-2 py-0.5 rounded-md {col.color}">
						{col.name}
					</span>
					<span class="text-xs font-semibold text-[#8a8175]">{colTasks.length}</span>
				</div>

				<div class="space-y-3 flex-1 overflow-y-auto">
					{#if colTasks.length === 0}
						<div class="h-24 flex items-center justify-center text-xs text-[#b0a79a] italic">
							Kosong
						</div>
					{:else}
						{#each colTasks as task}
							<div class="bg-white rounded-xl p-3.5 border border-[#ede6dd] shadow-2xs hover:shadow-xs transition-shadow space-y-2">
								<div class="flex justify-between items-start">
									<h4 class="font-bold text-xs text-[#2d2a26] leading-snug">{task.title}</h4>
									{#if task.milestoneLabel}
										<span class="text-[9px] font-extrabold px-1.5 py-0.5 bg-[#f4ece1] text-[#8a6820] rounded">
											{task.milestoneLabel}
										</span>
									{/if}
								</div>

								{#if task.description}
									<p class="text-[11px] text-[#7a7267] line-clamp-2">{task.description}</p>
								{/if}

								<div class="flex items-center justify-between text-[10px] text-[#8a8175] pt-1 border-t border-[#f7f4ef]">
									<span>Due: {task.dueDate ? task.dueDate.split('T')[0] : '-'}</span>
									<span class="font-semibold capitalize px-1 rounded {task.priority === 'high' ? 'text-[#c62828] bg-rose-50' : 'text-[#7a7267]'}">
										{task.priority}
									</span>
								</div>

								{#if task.dependencies && task.dependencies.length > 0}
									<div class="text-[10px] text-[#c62828] bg-[#fdf2f0] px-1.5 py-0.5 rounded">
										🔒 Tergantung {task.dependencies.length} task lain
									</div>
								{/if}

								<!-- Fast Status Switch Buttons -->
								<div class="pt-2 flex justify-between gap-1 text-[10px]">
									{#if task.status !== 'todo'}
										<button
											onclick={() => updateTaskStatus(task.id, 'todo')}
											class="flex-1 py-1 rounded bg-[#f5f0e9] text-[#6b645c] hover:bg-[#ede6dd]"
										>
											&larr; To Do
										</button>
									{/if}
									{#if task.status !== 'in_progress'}
										<button
											onclick={() => updateTaskStatus(task.id, 'in_progress')}
											class="flex-1 py-1 rounded bg-amber-50 text-amber-800 hover:bg-amber-100"
										>
											Progress
										</button>
									{/if}
									{#if task.status !== 'done'}
										<button
											onclick={() => updateTaskStatus(task.id, 'done')}
											class="flex-1 py-1 rounded bg-emerald-50 text-emerald-800 hover:bg-emerald-100 font-bold"
										>
											Done &check;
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
	<div class="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
		<div class="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl">
			<h3 class="font-bold text-base text-[#2d2a26]">Tambah Task Baru</h3>
			<form onsubmit={handleCreateTask} class="space-y-3">
				<div>
					<label for="tTitle" class="block text-xs font-semibold text-[#4a453f] mb-1">Judul Task</label>
					<input id="tTitle" type="text" bind:value={title} required placeholder="cth. Booking Venue dan DP" class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]" />
				</div>
				<div class="grid grid-cols-2 gap-3">
					<div>
						<label for="tCat" class="block text-xs font-semibold text-[#4a453f] mb-1">Kategori</label>
						<input id="tCat" type="text" bind:value={category} placeholder="cth. Venue, Katering" class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]" />
					</div>
					<div>
						<label for="tPri" class="block text-xs font-semibold text-[#4a453f] mb-1">Prioritas</label>
						<select id="tPri" bind:value={priority} class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]">
							<option value="high">Tinggi (High)</option>
							<option value="medium">Sedang (Medium)</option>
							<option value="low">Rendah (Low)</option>
						</select>
					</div>
				</div>
				<div>
					<label for="tDue" class="block text-xs font-semibold text-[#4a453f] mb-1">Target Tanggal Selesai (Due Date)</label>
					<input id="tDue" type="date" bind:value={dueDate} class="w-full px-3 py-2 text-sm rounded-lg border border-[#d6cec3]" />
				</div>
				<div>
					<label for="tDep" class="block text-xs font-semibold text-[#4a453f] mb-1">Dependency (Task yang harus selesai duluan)</label>
					<select id="tDep" multiple bind:value={selectedDeps} class="w-full px-3 py-1.5 text-xs rounded-lg border border-[#d6cec3] h-20">
						{#each data.tasks as t}
							<option value={t.id}>{t.title} ({t.status})</option>
						{/each}
					</select>
					<span class="text-[10px] text-[#8a8175]">Tahan Ctrl (Windows) untuk memilih lebih dari satu</span>
				</div>
				<div>
					<label for="tNot" class="block text-xs font-semibold text-[#4a453f] mb-1">Catatan</label>
					<textarea id="tNot" bind:value={notes} rows="2" class="w-full px-3 py-1.5 text-xs rounded-lg border border-[#d6cec3]"></textarea>
				</div>
				<div class="flex justify-end space-x-2 pt-2">
					<button type="button" onclick={() => (showAddModal = false)} class="px-3 py-1.5 text-xs text-[#7a7267] rounded-lg border border-[#d6cec3]">Batal</button>
					<button type="submit" disabled={isSubmitting} class="px-4 py-1.5 text-xs font-semibold text-white bg-[#c29b38] rounded-lg">Simpan Task</button>
				</div>
			</form>
		</div>
	</div>
{/if}
