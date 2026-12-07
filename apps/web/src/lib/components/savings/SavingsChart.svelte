<script lang="ts">
  import { formatRupiah } from "@wedding/shared-utils";
  import { softReveal } from "$lib/utils/motion";

  interface ChartPoint {
    idx: number;
    monthStr: string;
    monthLabel: string;
    x: number;
    idealVal: number;
    actualVal: number | null;
    projectedVal: number | null;
    isLatestActual: boolean;
  }

  interface Props {
    chartData: {
      svgWidth: number;
      svgHeight: number;
      padLeft: number;
      padTop: number;
      padBottom: number;
      plotWidth: number;
      plotHeight: number;
      points: ChartPoint[];
      idealPath: string;
      actualPath: string;
      actualAreaPath: string;
      projectedPath: string;
      gridTiers: Array<{ val: number; y: number }>;
      getY: (val: number) => number;
    } | null;
  }

  let { chartData }: Props = $props();

  let selectedPoint = $state<ChartPoint | null>(null);

  function formatCompact(val: number): string {
    if (val >= 1_000_000_000) return `${(val / 1_000_000_000).toFixed(1)} M`;
    if (val >= 1_000_000) return `${Math.round(val / 1_000_000)} jt`;
    if (val >= 1_000) return `${Math.round(val / 1_000)} rb`;
    return String(val);
  }
</script>

{#if !chartData}
  <p class="text-sm text-stone-600 py-8 text-center">
    Grafik akan muncul setelah target tabungan dan tanggal mulai ditentukan.
  </p>
{:else}
  <div class="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h3 class="text-base font-bold text-stone-900">
          Apakah tabungan sesuai target hingga Hari H?
        </h3>
        <p class="text-xs text-stone-600 mt-0.5">
          Ketuk titik pada grafik untuk melihat rincian jumlah per bulan.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-4 text-xs text-stone-700">
        <span class="inline-flex items-center gap-1.5">
          <span class="w-3 h-0.5 bg-stone-500 inline-block border-t border-dashed border-stone-600"></span>
          <span>Target Ideal</span>
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span class="w-3 h-1 rounded bg-emerald-700 inline-block"></span>
          <span>Sudah Terkumpul</span>
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span class="w-3 h-1 rounded bg-[#735d33] inline-block"></span>
          <span>Perkiraan ke Depan</span>
        </span>
      </div>
    </div>

    <div class="w-full overflow-x-auto">
      <svg
        viewBox="0 0 {chartData.svgWidth} {chartData.svgHeight}"
        class="w-full min-w-[500px] h-auto select-none"
        role="img"
        aria-label="Grafik perkembangan tabungan menuju target pernikahan"
      >
        <!-- Grid lines -->
        {#each chartData.gridTiers as tier}
          <line
            x1={chartData.padLeft}
            y1={tier.y}
            x2={chartData.padLeft + chartData.plotWidth}
            y2={tier.y}
            stroke="#e5ded2"
            stroke-width="1"
          />
          <text
            x={chartData.padLeft - 10}
            y={tier.y + 4}
            text-anchor="end"
            fill="#5c5447"
            font-size="11"
          >
            {formatCompact(tier.val)}
          </text>
        {/each}

        <!-- Area fill -->
        {#if chartData.actualAreaPath}
          <path d={chartData.actualAreaPath} fill="#047857" opacity="0.08" />
        {/if}

        <!-- Ideal line -->
        <path
          d={chartData.idealPath}
          fill="none"
          stroke="#6b6152"
          stroke-width="2"
          stroke-dasharray="5 5"
        />

        <!-- Projected line -->
        {#if chartData.projectedPath}
          <path
            d={chartData.projectedPath}
            fill="none"
            stroke="#735d33"
            stroke-width="2.5"
            stroke-dasharray="4 4"
          />
        {/if}

        <!-- Actual line -->
        {#if chartData.actualPath}
          <path
            d={chartData.actualPath}
            fill="none"
            stroke="#047857"
            stroke-width="3"
          />
        {/if}

        <!-- X-axis labels & interactive points -->
        {#each chartData.points as pt, i}
          {@const showLabel =
            chartData.points.length <= 10 ||
            i === 0 ||
            i === chartData.points.length - 1 ||
            i % Math.ceil(chartData.points.length / 6) === 0}
          {#if showLabel}
            <text
              x={pt.x}
              y={chartData.svgHeight - 14}
              text-anchor="middle"
              fill="#5c5447"
              font-size="11"
            >
              {pt.monthLabel}
            </text>
          {/if}

          {@const activeVal = pt.actualVal ?? pt.projectedVal ?? pt.idealVal}
          {@const cy = chartData.getY(activeVal)}
          <g>
            <circle
              cx={pt.x}
              cy={cy}
              r={selectedPoint?.monthStr === pt.monthStr ? 7 : 5}
              fill={pt.actualVal !== null ? "#047857" : "#735d33"}
              stroke="#fefefe"
              stroke-width="2"
              class="cursor-pointer transition-[r,fill,opacity] duration-150 ease-out"
              role="button"
              tabindex="0"
              aria-label="Detail bulan {pt.monthLabel}"
              onclick={() => (selectedPoint = selectedPoint?.monthStr === pt.monthStr ? null : pt)}
              onkeydown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  selectedPoint = selectedPoint?.monthStr === pt.monthStr ? null : pt;
                }
              }}
            />
          </g>
        {/each}
      </svg>
    </div>

    {#if selectedPoint}
      <div
        in:softReveal={{ direction: "in", y: 6, duration: 180 }}
        out:softReveal={{ direction: "out", y: 4, duration: 140 }}
        class="p-3.5 rounded-xl bg-stone-50 border border-stone-200 flex flex-wrap items-center justify-between gap-3 text-xs"
      >
        <div class="font-bold text-stone-900">Bulan {selectedPoint.monthLabel}</div>
        <div class="flex flex-wrap items-center gap-4">
          <span class="text-stone-700">
            Target Ideal: <strong class="tabular-nums">{formatRupiah(selectedPoint.idealVal)}</strong>
          </span>
          {#if selectedPoint.actualVal !== null}
            <span class="text-emerald-800">
              Terkumpul: <strong class="tabular-nums">{formatRupiah(selectedPoint.actualVal)}</strong>
            </span>
          {:else if selectedPoint.projectedVal !== null}
            <span class="text-[#735d33]">
              Perkiraan: <strong class="tabular-nums">{formatRupiah(selectedPoint.projectedVal)}</strong>
            </span>
          {/if}
        </div>
      </div>
    {/if}
  </div>
{/if}
