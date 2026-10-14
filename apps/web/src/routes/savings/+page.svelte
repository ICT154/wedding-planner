<script lang="ts">
  import {
    formatRupiah,
    calculateMonthlyDeviation,
  } from "@wedding/shared-utils";
  import { invalidateAll } from "$app/navigation";
  import CurrencyInput from "$lib/components/CurrencyInput.svelte";
  import Target from "lucide-svelte/icons/target";
  import TrendingUp from "lucide-svelte/icons/trending-up";
  import TrendingDown from "lucide-svelte/icons/trending-down";
  import Plus from "lucide-svelte/icons/plus";
  import Settings from "lucide-svelte/icons/settings";
  import AlertCircle from "lucide-svelte/icons/alert-circle";
  import CheckCircle2 from "lucide-svelte/icons/check-circle-2";
  import Pencil from "lucide-svelte/icons/pencil";
  import Trash2 from "lucide-svelte/icons/trash-2";
  import Coins from "lucide-svelte/icons/coins";
  import Wallet from "lucide-svelte/icons/wallet";
  import Building2 from "lucide-svelte/icons/building-2";
  import Calendar from "lucide-svelte/icons/calendar";
  import Sparkles from "lucide-svelte/icons/sparkles";
  import Info from "lucide-svelte/icons/info";
  import ArrowUpRight from "lucide-svelte/icons/arrow-up-right";
  import ArrowDownRight from "lucide-svelte/icons/arrow-down-right";
  import ShieldCheck from "lucide-svelte/icons/shield-check";
  import Users from "lucide-svelte/icons/users";
  import User from "lucide-svelte/icons/user";
  import HeartHandshake from "lucide-svelte/icons/heart-handshake";
  import ArrowUpDown from "lucide-svelte/icons/arrow-up-down";
  import ArrowUp from "lucide-svelte/icons/arrow-up";
  import ArrowDown from "lucide-svelte/icons/arrow-down";
  import X from "lucide-svelte/icons/x";
  import History from "lucide-svelte/icons/history";
  import Globe from "lucide-svelte/icons/globe";
  import Monitor from "lucide-svelte/icons/monitor";
  import Smartphone from "lucide-svelte/icons/smartphone";
  import Tablet from "lucide-svelte/icons/tablet";
  import ArrowRight from "lucide-svelte/icons/arrow-right";
  import Clock from "lucide-svelte/icons/clock";
  import RotateCcw from "lucide-svelte/icons/rotate-ccw";
  import { parseUserAgent } from "$lib/utils/userAgent";

  let { data } = $props();
  const goalData = $derived(data.goalData);

  // Standarisasi Pilihan Pihak Penabung
  const SAVER_OPTIONS = [
    "Mempelai Bersama (CPP & CPW)",
    "Mempelai Pria (CPP)",
    "Mempelai Wanita (CPW)",
    "Keluarga Pria",
    "Keluarga Wanita",
    "Lainnya",
  ] as const;

  // Modals state
  let showGoalModal = $state(false);
  let showTxModal = $state(false);
  let showEditModal = $state(false);
  let showDeleteModal = $state(false);
  let showHistoryModal = $state(false);
  let showDeletedModal = $state(false);

  // History state
  let historyLoading = $state(false);
  let historyErrorMsg = $state("");
  let selectedTxForHistory = $state<any>(null);
  let txHistoryData = $state<{
    transaction: any;
    logs: Array<{
      id: string;
      weddingId: string;
      userId: string;
      userName: string | null;
      userEmail: string | null;
      action: string;
      entityType: string;
      entityId: string;
      oldValues: any;
      newValues: any;
      ipAddress: string | null;
      userAgent: string | null;
      createdAt: string;
    }>;
  } | null>(null);

  // Deleted Transactions state
  let deletedLoading = $state(false);
  let deletedErrorMsg = $state("");
  let deletedLogs = $state<any[]>([]);
  let restoringLogId = $state<string | null>(null);

  // Goal Form
  let targetInput = $state(100000000);
  let currentInput = $state(10000000);
  let startDateInput = $state(new Date().toISOString().split("T")[0]);
  let goalErrorMsg = $state("");

  // Create Transaction Form
  let txMonth = $state(new Date().toISOString().slice(0, 10));
  let txTarget = $state(0);
  let txActual = $state(0);
  let txDepositType = $state<
    "mandatory" | "extra" | "investment_gain" | "investment_loss"
  >("mandatory");
  let txInstrument = $state<
    "bank" | "gold" | "mutual_fund" | "deposit" | "cash" | "other"
  >("bank");
  let txSaver = $state<string>("Mempelai Bersama (CPP & CPW)");
  let txNotes = $state("");
  let txErrorMsg = $state("");

  // Edit Transaction Form
  let editTxId = $state("");
  let editTxMonth = $state("");
  let editTxTarget = $state(0);
  let editTxActual = $state(0);
  let editTxDepositType = $state<
    "mandatory" | "extra" | "investment_gain" | "investment_loss"
  >("mandatory");
  let editTxInstrument = $state<
    "bank" | "gold" | "mutual_fund" | "deposit" | "cash" | "other"
  >("bank");
  let editTxSaver = $state<string>("Mempelai Bersama (CPP & CPW)");
  let editTxNotes = $state("");
  let editTxErrorMsg = $state("");

  // Delete Transaction Target
  let deletingTx = $state<any>(null);

  // Active Month Filter for Mandatory Tracker (defaults to current month: YYYY-MM)
  let activeMonthFilter = $state(new Date().toISOString().slice(0, 7));

  // Filter & Search in Table
  let tableFilterType = $state<string>("all");
  let tableFilterInstrument = $state<string>("all");
  let tableFilterSaver = $state<string>("all");

  let isSubmitting = $state(false);

  // Tooltip state for SVG Line Chart
  let hoveredPoint = $state<{
    x: number;
    y: number;
    monthLabel: string;
    actualVal: number | null;
    projectedVal: number | null;
    idealVal: number;
    deviation: number | null;
    isProjected: boolean;
  } | null>(null);

  // Derived: Asset Portfolio Distribution
  const portfolio = $derived.by(() => {
    if (!goalData?.transactions) {
      return {
        total: 0,
        items: [],
        liquidTotal: 0,
        liquidPercentage: 0,
        investmentTotal: 0,
        investmentPercentage: 0,
        activeCount: 0,
        targetPercent: 0,
        remainingTarget: 0,
      };
    }
    const balances: Record<string, number> = {
      bank: 0,
      gold: 0,
      mutual_fund: 0,
      deposit: 0,
      cash: 0,
      other: 0,
    };

    for (const tx of goalData.transactions) {
      const inst = tx.instrument || "bank";
      const amt = Number(tx.actualAmount) || 0;
      if (tx.depositType === "investment_loss") {
        balances[inst] = (balances[inst] || 0) - amt;
      } else {
        balances[inst] = (balances[inst] || 0) + amt;
      }
    }

    const total = Object.values(balances).reduce(
      (sum, v) => sum + Math.max(0, v),
      0,
    );

    const liquidTotal = (balances.bank || 0) + (balances.cash || 0) + (balances.deposit || 0);
    const investmentTotal = (balances.gold || 0) + (balances.mutual_fund || 0) + (balances.other || 0);
    const liquidPercentage = total > 0 ? (liquidTotal / total) * 100 : 0;
    const investmentPercentage = total > 0 ? (investmentTotal / total) * 100 : 0;

    const activeCount = Object.values(balances).filter((v) => v > 0).length;
    const target = goalData?.goal?.savingsTarget || 0;
    const targetPercent = target > 0 ? Math.min(100, Math.round((total / target) * 100)) : 0;
    const remainingTarget = Math.max(0, target - total);

    const meta: Record<
      string,
      { label: string; shortDesc: string; color: string; bg: string; border: string; barBg: string }
    > = {
      bank: {
        label: "Rekening Bank",
        shortDesc: "Kas Likuid",
        color: "text-stone-200",
        bg: "bg-stone-800",
        border: "border-stone-700",
        barBg: "bg-stone-400",
      },
      mutual_fund: {
        label: "Reksadana (RDPU)",
        shortDesc: "Pasar Uang Stabil",
        color: "text-emerald-400",
        bg: "bg-emerald-950/40",
        border: "border-emerald-800/60",
        barBg: "bg-emerald-400",
      },
      gold: {
        label: "Emas Batangan",
        shortDesc: "Lindung Nilai",
        color: "text-amber-400",
        bg: "bg-amber-950/40",
        border: "border-amber-800/60",
        barBg: "bg-amber-400",
      },
      deposit: {
        label: "Deposito",
        shortDesc: "Bunga Berjangka",
        color: "text-sky-400",
        bg: "bg-sky-950/40",
        border: "border-sky-800/60",
        barBg: "bg-sky-400",
      },
      cash: {
        label: "Kas / Tunai",
        shortDesc: "Uang Kas Fisik",
        color: "text-violet-400",
        bg: "bg-violet-950/40",
        border: "border-violet-800/60",
        barBg: "bg-violet-400",
      },
      other: {
        label: "Lainnya",
        shortDesc: "Aset Lain",
        color: "text-stone-400",
        bg: "bg-stone-900",
        border: "border-stone-800",
        barBg: "bg-stone-500",
      },
    };

    const items = ["bank", "mutual_fund", "gold", "deposit", "cash"].map((key) => {
      const safeVal = Math.max(0, balances[key] || 0);
      const pct = total > 0 ? (safeVal / total) * 100 : 0;
      return {
        key,
        amount: safeVal,
        percentage: pct,
        ...meta[key],
      };
    });

    return {
      total,
      items,
      liquidTotal,
      liquidPercentage,
      investmentTotal,
      investmentPercentage,
      activeCount,
      targetPercent,
      remainingTarget,
    };
  });

  // Derived: Saver / Contributor Breakdown (Pemisahan Siapa yang Nabung & Total Masing-Masing)
  const saverBreakdown = $derived.by(() => {
    if (!goalData?.transactions) {
      return {
        items: [],
        total: 0,
        activeContributorsCount: 0,
      };
    }

    const saverMeta: Record<
      string,
      {
        label: string;
        shortRole: string;
        color: string;
        bg: string;
        border: string;
        barBg: string;
        badgeClass: string;
        iconType: "both" | "groom" | "bride" | "family_groom" | "family_bride" | "other";
      }
    > = {
      "Mempelai Bersama (CPP & CPW)": {
        label: "Mempelai Bersama (CPP & CPW)",
        shortRole: "Tabungan Bersama Pasangan",
        color: "text-amber-400",
        bg: "bg-amber-950/40",
        border: "border-amber-800/60",
        barBg: "bg-amber-500",
        badgeClass: "bg-amber-50 text-amber-900 border-amber-200",
        iconType: "both",
      },
      "Mempelai Pria (CPP)": {
        label: "Mempelai Pria (CPP)",
        shortRole: "Kontribusi Pribadi Calon Suami",
        color: "text-sky-400",
        bg: "bg-sky-950/40",
        border: "border-sky-800/60",
        barBg: "bg-sky-500",
        badgeClass: "bg-sky-50 text-sky-900 border-sky-200",
        iconType: "groom",
      },
      "Mempelai Wanita (CPW)": {
        label: "Mempelai Wanita (CPW)",
        shortRole: "Kontribusi Pribadi Calon Istri",
        color: "text-rose-400",
        bg: "bg-rose-950/40",
        border: "border-rose-800/60",
        barBg: "bg-rose-500",
        badgeClass: "bg-rose-50 text-rose-900 border-rose-200",
        iconType: "bride",
      },
      "Keluarga Pria": {
        label: "Keluarga Pria",
        shortRole: "Dukungan Keluarga Pihak CPP",
        color: "text-indigo-400",
        bg: "bg-indigo-950/40",
        border: "border-indigo-800/60",
        barBg: "bg-indigo-500",
        badgeClass: "bg-indigo-50 text-indigo-900 border-indigo-200",
        iconType: "family_groom",
      },
      "Keluarga Wanita": {
        label: "Keluarga Wanita",
        shortRole: "Dukungan Keluarga Pihak CPW",
        color: "text-purple-400",
        bg: "bg-purple-950/40",
        border: "border-purple-800/60",
        barBg: "bg-purple-500",
        badgeClass: "bg-purple-50 text-purple-900 border-purple-200",
        iconType: "family_bride",
      },
      "Lainnya": {
        label: "Lainnya",
        shortRole: "Pihak / Sumber Donatur Lain",
        color: "text-stone-400",
        bg: "bg-stone-900",
        border: "border-stone-800",
        barBg: "bg-stone-500",
        badgeClass: "bg-stone-100 text-stone-700 border-stone-200",
        iconType: "other",
      },
    };

    const stats: Record<
      string,
      {
        total: number;
        count: number;
        mandatoryTotal: number;
        extraTotal: number;
      }
    > = {};

    for (const opt of SAVER_OPTIONS) {
      stats[opt] = { total: 0, count: 0, mandatoryTotal: 0, extraTotal: 0 };
    }

    for (const tx of goalData.transactions) {
      const saver = tx.saver || "Mempelai Bersama (CPP & CPW)";
      if (!stats[saver]) {
        stats[saver] = { total: 0, count: 0, mandatoryTotal: 0, extraTotal: 0 };
      }
      const amt = Number(tx.actualAmount) || 0;
      if (tx.depositType === "investment_loss") {
        stats[saver].total -= amt;
      } else {
        stats[saver].total += amt;
        if (tx.depositType === "mandatory") {
          stats[saver].mandatoryTotal += amt;
        } else {
          stats[saver].extraTotal += amt;
        }
      }
      stats[saver].count += 1;
    }

    const totalNet =
      portfolio.total > 0
        ? portfolio.total
        : Object.values(stats).reduce(
            (acc, s) => acc + Math.max(0, s.total),
            0,
          );

    const items = Object.entries(stats).map(([name, data]) => {
      const safeAmt = Math.max(0, data.total);
      const percentage = totalNet > 0 ? (safeAmt / totalNet) * 100 : 0;
      const meta = saverMeta[name] || {
        label: name,
        shortRole: "Pihak Penabung",
        color: "text-stone-300",
        bg: "bg-stone-800",
        border: "border-stone-700",
        barBg: "bg-stone-400",
        badgeClass: "bg-stone-100 text-stone-700 border-stone-200",
        iconType: "other" as const,
      };

      return {
        name,
        amount: safeAmt,
        count: data.count,
        mandatoryTotal: data.mandatoryTotal,
        extraTotal: data.extraTotal,
        percentage,
        ...meta,
      };
    });

    items.sort((a, b) => b.amount - a.amount);
    const activeContributorsCount = items.filter(
      (it) => it.amount > 0 || it.count > 0,
    ).length;

    return {
      items,
      total: totalNet,
      activeContributorsCount,
    };
  });

  // Derived: Monthly mandatory calculations for selected month (Dynamically based on real portfolio net worth)
  const monthlyTracker = $derived.by(() => {
    if (!goalData?.goal) return null;
    const monthsRemaining = Math.max(1, goalData.calculation?.monthsRemaining ?? 1);
    const target = goalData.goal.savingsTarget || 0;
    const remainingToSave = Math.max(0, target - portfolio.total);
    const targetWajib = monthsRemaining > 0 ? Math.ceil(remainingToSave / monthsRemaining) : remainingToSave;

    const allTxs = goalData.transactions || [];

    // Filter txs in activeMonthFilter (format 'YYYY-MM')
    const monthTxs = allTxs.filter((t: any) => {
      const d =
        typeof t.transactionMonth === "string"
          ? t.transactionMonth.slice(0, 7)
          : new Date(t.transactionMonth).toISOString().slice(0, 7);
      return d === activeMonthFilter;
    });

    const mandatoryTxs = monthTxs.filter(
      (t: any) => t.depositType === "mandatory",
    );
    const extraTxs = monthTxs.filter((t: any) => t.depositType !== "mandatory");

    const mandatoryDeposited = mandatoryTxs.reduce(
      (sum: number, t: any) => sum + Number(t.actualAmount),
      0,
    );
    const extraDeposited = extraTxs.reduce((sum: number, t: any) => {
      const amt = Number(t.actualAmount);
      return t.depositType === "investment_loss" ? sum - amt : sum + amt;
    }, 0);

    const mandatoryRemaining = Math.max(0, targetWajib - mandatoryDeposited);
    const isFulfilled = mandatoryDeposited >= targetWajib;
    const percent =
      targetWajib > 0
        ? Math.min(100, Math.round((mandatoryDeposited / targetWajib) * 100))
        : 100;

    // Kelebihan tabungan wajib + pemasukan lain/extra
    const mandatoryOverflow = Math.max(0, mandatoryDeposited - targetWajib);
    const totalExtraSurplus = mandatoryOverflow + extraDeposited;

    return {
      targetWajib,
      mandatoryDeposited,
      mandatoryRemaining,
      isFulfilled,
      percent,
      totalExtraSurplus,
      monthTxsCount: monthTxs.length,
      mandatoryTxsCount: mandatoryTxs.length,
      extraTxsCount: extraTxs.length,
    };
  });

  // Derived: Projection Line Chart Coordinates and Points
  const chartData = $derived.by(() => {
    if (!goalData?.goal) return null;

    const startStr =
      typeof goalData.goal.startDate === "string"
        ? goalData.goal.startDate.slice(0, 7)
        : new Date(goalData.goal.startDate).toISOString().slice(0, 7);

    const weddingStr = goalData.weddingDate
      ? typeof goalData.weddingDate === "string"
        ? goalData.weddingDate.slice(0, 7)
        : new Date(goalData.weddingDate).toISOString().slice(0, 7)
      : "2027-07";

    const allTxs = goalData.transactions || [];

    // Generate month timeline from start to wedding
    const timeline: string[] = [];
    const [startYear, startMonth] = startStr.split("-").map(Number);
    const [endYear, endMonth] = weddingStr.split("-").map(Number);

    let curY = startYear;
    let curM = startMonth;
    while (curY < endYear || (curY === endYear && curM <= endMonth)) {
      timeline.push(`${curY}-${String(curM).padStart(2, "0")}`);
      curM++;
      if (curM > 12) {
        curM = 1;
        curY++;
      }
    }

    if (timeline.length < 2) {
      timeline.push(`${curY}-${String(curM).padStart(2, "0")}`);
    }

    const totalTarget = goalData.goal.savingsTarget || 100000000;
    const avgMonthly =
      goalData.calculation?.averageMonthlySaving ||
      goalData.goal.monthlyTarget ||
      6000000;
    const currentActualTotal = goalData.goal.currentSavings || 0;

    // Find the latest month that has actual transactions recorded
    let latestTxMonth = startStr;
    for (const t of allTxs) {
      const d =
        typeof t.transactionMonth === "string"
          ? t.transactionMonth.slice(0, 7)
          : new Date(t.transactionMonth).toISOString().slice(0, 7);
      if (d > latestTxMonth) latestTxMonth = d;
    }

    // Chart dimensions
    const svgWidth = 840;
    const svgHeight = 280;
    const padLeft = 70;
    const padRight = 30;
    const padTop = 30;
    const padBottom = 45;
    const plotWidth = svgWidth - padLeft - padRight;
    const plotHeight = svgHeight - padTop - padBottom;

    // Build cumulative data points
    let runningActual = 0;
    let hasActualData = true;

    const points = timeline.map((mStr, idx) => {
      const [y, m] = mStr.split("-").map(Number);
      const dateObj = new Date(y, m - 1, 1);
      const monthLabel = dateObj.toLocaleDateString("id-ID", {
        month: "short",
        year: "2-digit",
      });

      // Ideal benchmark: linear progression towards totalTarget
      const idealVal = Math.round((totalTarget / (timeline.length - 1)) * idx);

      // Actual cumulative calculation
      let actualVal: number | null = null;
      let projectedVal: number | null = null;

      if (mStr <= latestTxMonth) {
        // Compute cumulative from all txs up to this month
        const txsUpToNow = allTxs.filter((t: any) => {
          const d =
            typeof t.transactionMonth === "string"
              ? t.transactionMonth.slice(0, 7)
              : new Date(t.transactionMonth).toISOString().slice(0, 7);
          return d <= mStr;
        });
        const computedActual = txsUpToNow.reduce((sum: number, t: any) => {
          const amt = Number(t.actualAmount) || 0;
          return t.depositType === "investment_loss" ? sum - amt : sum + amt;
        }, 0);
        actualVal = computedActual;
        runningActual = computedActual;
      } else {
        // Future projection starting from latest actual month
        const latestIdx = timeline.indexOf(latestTxMonth);
        const steps = idx - latestIdx;
        projectedVal = Math.round(runningActual + avgMonthly * steps);
      }

      // If at the transition point, connect projected
      if (mStr === latestTxMonth) {
        projectedVal = actualVal;
      }

      const x = padLeft + (idx / (timeline.length - 1)) * plotWidth;

      return {
        idx,
        monthStr: mStr,
        monthLabel,
        x,
        idealVal,
        actualVal,
        projectedVal,
        isLatestActual: mStr === latestTxMonth,
      };
    });

    // Calculate maximum Y scale
    const allVals = points.flatMap((p) => [
      p.idealVal,
      p.actualVal ?? 0,
      p.projectedVal ?? 0,
    ]);
    const maxVal = Math.max(totalTarget, ...allVals) * 1.08;

    const getY = (val: number) =>
      padTop + plotHeight - (val / maxVal) * plotHeight;

    // Generate Path strings
    // 1. Ideal line
    const idealPath = points
      .map(
        (p, i) =>
          `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${getY(p.idealVal).toFixed(1)}`,
      )
      .join(" ");

    // 2. Actual line
    const actualPoints = points.filter((p) => p.actualVal !== null);
    const actualPath = actualPoints
      .map(
        (p, i) =>
          `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${getY(p.actualVal!).toFixed(1)}`,
      )
      .join(" ");

    // 3. Actual area fill
    let actualAreaPath = "";
    if (actualPoints.length > 0) {
      const firstX = actualPoints[0].x;
      const lastX = actualPoints[actualPoints.length - 1].x;
      const bottomY = padTop + plotHeight;
      actualAreaPath = `${actualPath} L ${lastX.toFixed(1)} ${bottomY.toFixed(1)} L ${firstX.toFixed(1)} ${bottomY.toFixed(1)} Z`;
    }

    // 4. Projected line
    const projPoints = points.filter((p) => p.projectedVal !== null);
    const projectedPath = projPoints
      .map(
        (p, i) =>
          `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${getY(p.projectedVal!).toFixed(1)}`,
      )
      .join(" ");

    // Gridlines at 0%, 25%, 50%, 75%, 100% of maxVal
    const gridTiers = [0, 0.25, 0.5, 0.75, 1].map((pct) => {
      const val = Math.round(maxVal * pct);
      return { val, y: getY(val) };
    });

    return {
      svgWidth,
      svgHeight,
      padLeft,
      padTop,
      padBottom,
      plotWidth,
      plotHeight,
      points,
      actualPoints,
      projPoints,
      idealPath,
      actualPath,
      actualAreaPath,
      projectedPath,
      gridTiers,
      maxVal,
      getY,
      latestTxMonth,
    };
  });

  // Derived: Filtered transactions table
  const filteredTransactions = $derived.by(() => {
    if (!goalData?.transactions) return [];
    return goalData.transactions.filter((tx: any) => {
      if (tableFilterType !== "all" && tx.depositType !== tableFilterType)
        return false;
      if (
        tableFilterInstrument !== "all" &&
        tx.instrument !== tableFilterInstrument
      )
        return false;
      if (
        tableFilterSaver !== "all" &&
        (tx.saver || "Mempelai Bersama (CPP & CPW)") !== tableFilterSaver
      )
        return false;
      return true;
    });
  });

  // Action: Save Goal
  async function handleSaveGoal(e: SubmitEvent) {
    e.preventDefault();
    isSubmitting = true;
    goalErrorMsg = "";
    try {
      const res = await fetch(`/api/weddings/${data.weddingId}/savings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          savingsTarget: Number(targetInput),
          currentSavings: Number(currentInput),
          startDate: startDateInput,
        }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && !json?.error) {
        showGoalModal = false;
        await invalidateAll();
      } else {
        goalErrorMsg =
          json?.error?.message ||
          (json?.error?.details && json?.error?.details[0]?.message) ||
          "Gagal menyimpan target tabungan";
      }
    } catch (err: any) {
      goalErrorMsg = err?.message || "Terjadi kesalahan saat menyimpan target";
    } finally {
      isSubmitting = false;
    }
  }

  // Action: Create Transaction
  async function handleSaveTx(e: SubmitEvent) {
    e.preventDefault();
    isSubmitting = true;
    txErrorMsg = "";
    try {
      const res = await fetch(
        `/api/weddings/${data.weddingId}/savings/transactions`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            transactionMonth: txMonth,
            targetAmount: Number(txTarget),
            actualAmount: Number(txActual),
            depositType: txDepositType,
            instrument: txInstrument,
            saver: txSaver,
            notes: txNotes || undefined,
          }),
        },
      );
      const json = await res.json().catch(() => null);
      if (res.ok && !json?.error) {
        showTxModal = false;
        txNotes = "";
        txSaver = "Mempelai Bersama (CPP & CPW)";
        await invalidateAll();
      } else {
        txErrorMsg =
          json?.error?.message ||
          (json?.error?.details && json?.error?.details[0]?.message) ||
          "Gagal mencatat transaksi tabungan";
      }
    } catch (err: any) {
      txErrorMsg = err?.message || "Terjadi kesalahan saat mencatat transaksi";
    } finally {
      isSubmitting = false;
    }
  }

  // Action: Edit Transaction
  function openEditModal(tx: any) {
    editTxId = tx.id;
    editTxMonth =
      typeof tx.transactionMonth === "string"
        ? tx.transactionMonth.split("T")[0]
        : new Date(tx.transactionMonth).toISOString().split("T")[0];
    editTxTarget = tx.targetAmount;
    editTxActual = tx.actualAmount;
    editTxDepositType = tx.depositType || "mandatory";
    editTxInstrument = tx.instrument || "bank";
    editTxSaver = tx.saver || "Mempelai Bersama (CPP & CPW)";
    editTxNotes = tx.notes || "";
    editTxErrorMsg = "";
    showEditModal = true;
  }

  async function handleUpdateTx(e: SubmitEvent) {
    e.preventDefault();
    isSubmitting = true;
    editTxErrorMsg = "";
    try {
      const res = await fetch(
        `/api/weddings/${data.weddingId}/savings/transactions/${editTxId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            transactionMonth: editTxMonth,
            targetAmount: Number(editTxTarget),
            actualAmount: Number(editTxActual),
            depositType: editTxDepositType,
            instrument: editTxInstrument,
            saver: editTxSaver,
            notes: editTxNotes || undefined,
          }),
        },
      );
      const json = await res.json().catch(() => null);
      if (res.ok && !json?.error) {
        showEditModal = false;
        await invalidateAll();
      } else {
        editTxErrorMsg =
          json?.error?.message ||
          (json?.error?.details && json?.error?.details[0]?.message) ||
          "Gagal memperbarui transaksi";
      }
    } catch (err: any) {
      editTxErrorMsg =
        err?.message || "Terjadi kesalahan saat memperbarui transaksi";
    } finally {
      isSubmitting = false;
    }
  }

  // Action: Delete Transaction
  function openDeleteModal(tx: any) {
    deletingTx = tx;
    showDeleteModal = true;
  }

  async function confirmDeleteTx() {
    if (!deletingTx) return;
    isSubmitting = true;
    try {
      const res = await fetch(
        `/api/weddings/${data.weddingId}/savings/transactions/${deletingTx.id}`,
        {
          method: "DELETE",
        },
      );
      if (res.ok) {
        showDeleteModal = false;
        deletingTx = null;
        await invalidateAll();
      }
    } catch (err) {
      console.error("Gagal menghapus transaksi", err);
    } finally {
      isSubmitting = false;
    }
  }

  // Helper labels for instruments and types
  const instrumentLabels: Record<string, string> = {
    bank: "Rekening Bank",
    gold: "Emas Batangan",
    mutual_fund: "Reksadana",
    deposit: "Deposito",
    cash: "Kas / Tunai",
    other: "Lainnya",
  };

  const depositTypeBadges: Record<string, { label: string; class: string }> = {
    mandatory: {
      label: "Cicilan Wajib",
      class: "bg-stone-100 text-stone-800 border-stone-200",
    },
    extra: {
      label: "Pemasukan Lain",
      class: "bg-emerald-50 text-emerald-800 border-emerald-200",
    },
    investment_gain: {
      label: "Apresiasi Nilai (Gain)",
      class: "bg-teal-50 text-teal-800 border-teal-200",
    },
    investment_loss: {
      label: "Koreksi Nilai (Loss)",
      class: "bg-rose-50 text-rose-800 border-rose-200",
    },
  };

  const saverBadgeMeta: Record<
    string,
    { label: string; class: string; iconClass: string }
  > = {
    "Mempelai Bersama (CPP & CPW)": {
      label: "Mempelai Bersama",
      class: "bg-amber-50 text-amber-900 border-amber-200",
      iconClass: "text-amber-700",
    },
    "Mempelai Pria (CPP)": {
      label: "Mempelai Pria (CPP)",
      class: "bg-sky-50 text-sky-900 border-sky-200",
      iconClass: "text-sky-700",
    },
    "Mempelai Wanita (CPW)": {
      label: "Mempelai Wanita (CPW)",
      class: "bg-rose-50 text-rose-900 border-rose-200",
      iconClass: "text-rose-700",
    },
    "Keluarga Pria": {
      label: "Keluarga Pria",
      class: "bg-indigo-50 text-indigo-900 border-indigo-200",
      iconClass: "text-indigo-700",
    },
    "Keluarga Wanita": {
      label: "Keluarga Wanita",
      class: "bg-purple-50 text-purple-900 border-purple-200",
      iconClass: "text-purple-700",
    },
    "Lainnya": {
      label: "Lainnya",
      class: "bg-stone-100 text-stone-800 border-stone-200",
      iconClass: "text-stone-600",
    },
  };

  // Action: Open Deleted Transactions Modal
  async function openDeletedModal() {
    showDeletedModal = true;
    deletedLoading = true;
    deletedErrorMsg = "";
    try {
      const res = await fetch(`/api/weddings/${data.weddingId}/savings/deleted`);
      const json = await res.json().catch(() => null);
      if (res.ok && json?.data) {
        deletedLogs = json.data;
      } else {
        deletedErrorMsg =
          json?.error?.message || "Gagal memuat log transaksi yang dihapus";
      }
    } catch (err: any) {
      deletedErrorMsg =
        err?.message || "Terjadi kesalahan saat memuat log penghapusan";
    } finally {
      deletedLoading = false;
    }
  }

  async function handleRestoreTx(logId: string) {
    if (!confirm("Pulihkan transaksi ini kembali ke portofolio tabungan aktif?")) return;
    restoringLogId = logId;
    try {
      const res = await fetch(
        `/api/weddings/${data.weddingId}/savings/deleted/${logId}/restore`,
        {
          method: "POST",
        }
      );
      const json = await res.json().catch(() => null);
      if (res.ok) {
        deletedLogs = deletedLogs.filter((l) => l.id !== logId);
        await invalidateAll();
      } else {
        alert(json?.error?.message || "Gagal memulihkan transaksi");
      }
    } catch (err: any) {
      alert(err?.message || "Terjadi kesalahan saat memulihkan transaksi");
    } finally {
      restoringLogId = null;
    }
  }

  // Action: Open History & Audit Log Modal
  async function openHistoryModal(tx: any) {
    selectedTxForHistory = tx;
    showHistoryModal = true;
    historyLoading = true;
    historyErrorMsg = "";
    txHistoryData = null;

    try {
      const res = await fetch(
        `/api/weddings/${data.weddingId}/savings/transactions/${tx.id}/history`
      );
      const json = await res.json().catch(() => null);
      if (res.ok && json?.data) {
        txHistoryData = json.data;
      } else {
        historyErrorMsg =
          json?.error?.message || "Gagal memuat riwayat perubahan transaksi";
      }
    } catch (err: any) {
      historyErrorMsg =
        err?.message || "Terjadi kesalahan saat memuat riwayat transaksi";
    } finally {
      historyLoading = false;
    }
  }

  function getFieldDiffs(oldVal: any, newVal: any) {
    if (!oldVal && !newVal) return [];
    const diffs: Array<{ label: string; oldFormatted: string; newFormatted: string }> = [];

    // 1. Nominal
    const oldAmt = oldVal?.actualAmount !== undefined ? Number(oldVal.actualAmount) : null;
    const newAmt = newVal?.actualAmount !== undefined ? Number(newVal.actualAmount) : null;
    if (oldAmt !== null && newAmt !== null && oldAmt !== newAmt) {
      diffs.push({
        label: "Nominal Setoran",
        oldFormatted: formatRupiah(oldAmt),
        newFormatted: formatRupiah(newAmt),
      });
    }

    // 2. Tanggal Transaksi
    if (oldVal?.transactionMonth && newVal?.transactionMonth) {
      const oldD = new Date(oldVal.transactionMonth).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
      const newD = new Date(newVal.transactionMonth).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
      if (oldD !== newD) {
        diffs.push({
          label: "Tanggal / Bulan",
          oldFormatted: oldD,
          newFormatted: newD,
        });
      }
    }

    // 3. Pihak Penabung
    if (oldVal?.saver !== undefined && newVal?.saver !== undefined && oldVal.saver !== newVal.saver) {
      diffs.push({
        label: "Pihak Penabung",
        oldFormatted: oldVal.saver || "Mempelai Bersama (CPP & CPW)",
        newFormatted: newVal.saver || "Mempelai Bersama (CPP & CPW)",
      });
    }

    // 4. Instrumen Aset
    if (oldVal?.instrument !== undefined && newVal?.instrument !== undefined && oldVal.instrument !== newVal.instrument) {
      diffs.push({
        label: "Instrumen Aset",
        oldFormatted: instrumentLabels[oldVal.instrument] || oldVal.instrument,
        newFormatted: instrumentLabels[newVal.instrument] || newVal.instrument,
      });
    }

    // 5. Tipe Setoran
    if (oldVal?.depositType !== undefined && newVal?.depositType !== undefined && oldVal.depositType !== newVal.depositType) {
      diffs.push({
        label: "Tipe Setoran",
        oldFormatted: depositTypeBadges[oldVal.depositType]?.label || oldVal.depositType,
        newFormatted: depositTypeBadges[newVal.depositType]?.label || newVal.depositType,
      });
    }

    // 6. Catatan
    const oldNote = oldVal?.notes ? oldVal.notes.trim() : "";
    const newNote = newVal?.notes ? newVal.notes.trim() : "";
    if (oldNote !== newNote) {
      diffs.push({
        label: "Catatan / Keterangan",
        oldFormatted: oldNote || "(Kosong)",
        newFormatted: newNote || "(Kosong)",
      });
    }

    return diffs;
  }

  // Sorting State for Riwayat Transaksi Table
  type TxSortKey =
    | "no"
    | "date"
    | "saver"
    | "instrument"
    | "type"
    | "amount"
    | "notes";
  let txSortKey = $state<TxSortKey>("date");
  let txSortDirection = $state<"asc" | "desc">("desc");

  function toggleTxSort(key: TxSortKey) {
    if (txSortKey === key) {
      txSortDirection = txSortDirection === "asc" ? "desc" : "asc";
    } else {
      txSortKey = key;
      txSortDirection = key === "amount" || key === "date" ? "desc" : "asc";
    }
  }

  // Derived: Filtered & Sorted transactions table
  const sortedTransactions = $derived.by(() => {
    const list = [...filteredTransactions];
    return list.sort((a: any, b: any) => {
      let cmp = 0;
      if (txSortKey === "no") {
        const rawList = goalData?.transactions || [];
        const idxA = rawList.indexOf(a);
        const idxB = rawList.indexOf(b);
        cmp = idxA - idxB;
      } else if (txSortKey === "date") {
        const timeA = new Date(a.transactionMonth).getTime();
        const timeB = new Date(b.transactionMonth).getTime();
        cmp = timeA - timeB;
      } else if (txSortKey === "saver") {
        const sA = (a.saver || "Mempelai Bersama (CPP & CPW)").toLowerCase();
        const sB = (b.saver || "Mempelai Bersama (CPP & CPW)").toLowerCase();
        cmp = sA.localeCompare(sB, "id");
      } else if (txSortKey === "instrument") {
        const iA = (
          instrumentLabels[a.instrument] ||
          a.instrument ||
          ""
        ).toLowerCase();
        const iB = (
          instrumentLabels[b.instrument] ||
          b.instrument ||
          ""
        ).toLowerCase();
        cmp = iA.localeCompare(iB, "id");
      } else if (txSortKey === "type") {
        const tA = (
          depositTypeBadges[a.depositType]?.label ||
          a.depositType ||
          ""
        ).toLowerCase();
        const tB = (
          depositTypeBadges[b.depositType]?.label ||
          b.depositType ||
          ""
        ).toLowerCase();
        cmp = tA.localeCompare(tB, "id");
      } else if (txSortKey === "amount") {
        const valA =
          a.depositType === "investment_loss"
            ? -Number(a.actualAmount || 0)
            : Number(a.actualAmount || 0);
        const valB =
          b.depositType === "investment_loss"
            ? -Number(b.actualAmount || 0)
            : Number(b.actualAmount || 0);
        cmp = valA - valB;
      } else if (txSortKey === "notes") {
        const nA = (a.notes || "").toLowerCase();
        const nB = (b.notes || "").toLowerCase();
        cmp = nA.localeCompare(nB, "id");
      }
      return txSortDirection === "asc" ? cmp : -cmp;
    });
  });
</script>

<svelte:head>
  <title>Tabungan Pernikahan - Personal Wedding Planner</title>
</svelte:head>

<div class="space-y-6 max-w-7xl mx-auto pb-16">
  <!-- Header -->
  <div
    class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 rounded-xl border border-stone-200 shadow-2xs"
  >
    <div>
      <div
        class="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-700 text-[11px] font-medium mb-1.5"
      >
        <Target class="w-3.5 h-3.5 text-stone-600" />
        <span>Manajemen Tabungan Pernikahan</span>
      </div>
      <h1 class="text-xl sm:text-2xl font-bold tracking-tight text-stone-900">
        Tabungan & Target Bulanan
      </h1>
      <p class="text-xs text-stone-500 mt-1">
        Simulasi proyeksi, cicilan tabungan wajib berkala, dan pelacak
        portofolio aset pernikahan
      </p>
    </div>

    <div class="flex flex-wrap items-center gap-2 w-full sm:w-auto">
      <button
        onclick={() => {
          if (goalData?.goal) {
            targetInput = goalData.goal.savingsTarget;
            currentInput = portfolio.total > 0 ? portfolio.total : goalData.goal.currentSavings;
            if (goalData.goal.startDate) {
              startDateInput =
                typeof goalData.goal.startDate === "string"
                  ? goalData.goal.startDate.split("T")[0]
                  : new Date(goalData.goal.startDate)
                      .toISOString()
                      .split("T")[0];
            }
          }
          goalErrorMsg = "";
          showGoalModal = true;
        }}
        class="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-stone-200 text-xs font-semibold text-stone-700 rounded-lg shadow-2xs hover:bg-stone-50 transition-colors cursor-pointer"
      >
        <Settings class="w-3.5 h-3.5 text-stone-500" />
        <span>{goalData?.goal ? "Ubah Target" : "Atur Target"}</span>
      </button>

      {#if goalData?.goal}
        <!-- Tombol Penyesuaian Nilai Investasi (Emas & Reksadana) -->
        <button
          onclick={() => {
            txTarget = 0;
            txActual = 500000;
            txDepositType = "investment_gain";
            txInstrument = "gold";
            txNotes = "Penyesuaian kenaikan harga pasar Emas Antam";
            txMonth = new Date().toISOString().split("T")[0];
            txErrorMsg = "";
            showTxModal = true;
          }}
          class="inline-flex items-center gap-1.5 px-3 py-2 bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900 hover:bg-amber-100 rounded-lg shadow-2xs transition-colors cursor-pointer"
          title="Catat kenaikan atau penurunan nilai investasi emas & reksadana"
        >
          <Sparkles class="w-3.5 h-3.5 text-amber-700" />
          <span>Sesuaikan Nilai Pasar</span>
        </button>

        <!-- Tombol Catat Setoran / Cicilan -->
        <button
          onclick={() => {
            txTarget = monthlyTracker?.targetWajib || 6000000;
            txActual = monthlyTracker
              ? monthlyTracker.mandatoryRemaining > 0
                ? monthlyTracker.mandatoryRemaining
                : 2000000
              : 6000000;
            txDepositType =
              monthlyTracker && monthlyTracker.isFulfilled
                ? "extra"
                : "mandatory";
            txInstrument = "bank";
            txNotes = "";
            txMonth = new Date().toISOString().split("T")[0];
            txErrorMsg = "";
            showTxModal = true;
          }}
          class="inline-flex items-center gap-1.5 px-4 py-2 bg-stone-900 hover:bg-stone-800 text-xs font-semibold text-white rounded-lg shadow-2xs transition-colors cursor-pointer"
        >
          <Plus class="w-3.5 h-3.5" />
          <span>Catat Setoran / Cicilan</span>
        </button>
      {/if}
    </div>
  </div>

  {#if !goalData?.goal}
    <!-- Blank State -->
    <div
      class="bg-white rounded-xl p-12 text-center border border-stone-200 max-w-lg mx-auto shadow-2xs"
    >
      <div
        class="w-12 h-12 rounded-xl bg-stone-100 flex items-center justify-center text-stone-600 mx-auto mb-3"
      >
        <Target class="w-6 h-6" />
      </div>
      <h2 class="text-base font-bold text-stone-900">
        Target Tabungan Belum Dikonfigurasi
      </h2>
      <p class="text-xs text-stone-500 mt-1.5 mb-6 leading-relaxed">
        Tentukan target total dana yang ingin dikumpulkan dan sistem akan
        memproyeksikan tabungan wajib bulanan serta jalur pencapaian secara
        otomatis.
      </p>
      <button
        onclick={() => {
          goalErrorMsg = "";
          showGoalModal = true;
        }}
        class="px-5 py-2.5 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-lg shadow-xs cursor-pointer inline-flex items-center gap-1.5"
      >
        <Plus class="w-4 h-4" />
        <span>Tentukan Target Tabungan Sekarang</span>
      </button>
    </div>
  {:else}
    {@const calc = goalData.calculation}

    <!-- 1. WIDGET TABUNGAN WAJIB BULANAN (Permintaan #1 & #2) -->
    <div
      class="bg-white rounded-xl border border-stone-200 shadow-2xs p-5 space-y-4"
    >
      <div
        class="flex flex-col sm:flex-row justify-between sm:items-center gap-3 pb-3 border-b border-stone-100"
      >
        <div class="flex items-center gap-2.5">
          <div
            class="w-8 h-8 rounded-lg bg-stone-100 flex items-center justify-center text-stone-700"
          >
            <Calendar class="w-4 h-4" />
          </div>
          <div>
            <h2
              class="font-bold text-sm text-stone-900 flex items-center gap-2"
            >
              Kewajiban Tabungan Bulanan
              {#if monthlyTracker?.isFulfilled}
                <span
                  class="px-2 py-0.5 text-[10px] font-semibold bg-emerald-100 text-emerald-800 rounded-full inline-flex items-center gap-1"
                >
                  <CheckCircle2 class="w-3 h-3 text-emerald-600" />
                  Target Wajib Lunas
                </span>
              {:else}
                <span
                  class="px-2 py-0.5 text-[10px] font-semibold bg-amber-100 text-amber-800 rounded-full"
                >
                  Perlu Dicicil
                </span>
              {/if}
            </h2>
            <p class="text-[11px] text-stone-500 mt-0.5">
              Setoran wajib per bulan dapat dicicil berkali-kali sampai batas
              jatuh tempo akhir bulan.
            </p>
          </div>
        </div>

        <!-- Month Filter Selector -->
        <div class="flex items-center gap-2">
          <label for="monthFilter" class="text-xs text-stone-500 font-medium"
            >Bulan:</label
          >
          <input
            id="monthFilter"
            type="month"
            bind:value={activeMonthFilter}
            class="px-2.5 py-1.5 text-xs font-medium border border-stone-300 rounded-lg bg-stone-50 focus:bg-white text-stone-800 cursor-pointer"
          />
        </div>
      </div>

      {#if monthlyTracker}
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <!-- Col 1: Target Wajib Bulan Ini -->
          <div class="p-3.5 bg-stone-50 rounded-lg border border-stone-100">
            <span class="text-[11px] font-medium text-stone-500 block"
              >Target Tabungan Wajib</span
            >
            <span
              class="text-base font-bold text-stone-900 block mt-1 tabular-nums"
            >
              {formatRupiah(monthlyTracker.targetWajib)}
            </span>
            <span class="text-[10px] text-stone-400 mt-0.5 block"
              >Kewajiban per bulan</span
            >
          </div>

          <!-- Col 2: Realisasi Terkumpul -->
          <div class="p-3.5 bg-stone-50 rounded-lg border border-stone-100">
            <span class="text-[11px] font-medium text-emerald-700 block"
              >Terkumpul Bulan Ini</span
            >
            <span
              class="text-base font-bold text-emerald-700 block mt-1 tabular-nums"
            >
              {formatRupiah(monthlyTracker.mandatoryDeposited)}
            </span>
            <span class="text-[10px] text-stone-500 mt-0.5 block font-medium">
              {monthlyTracker.percent}% dari target ({monthlyTracker.mandatoryTxsCount}
              kali setor)
            </span>
          </div>

          <!-- Col 3: Sisa Kewajiban -->
          <div class="p-3.5 bg-stone-50 rounded-lg border border-stone-100">
            <span
              class="text-[11px] font-medium {monthlyTracker.mandatoryRemaining >
              0
                ? 'text-amber-700'
                : 'text-stone-500'} block"
            >
              Sisa Kewajiban Bulan Ini
            </span>
            <span
              class="text-base font-bold {monthlyTracker.mandatoryRemaining > 0
                ? 'text-amber-700'
                : 'text-stone-900'} block mt-1 tabular-nums"
            >
              {monthlyTracker.mandatoryRemaining > 0
                ? formatRupiah(monthlyTracker.mandatoryRemaining)
                : "Rp 0 (Lunas!)"}
            </span>
            <span class="text-[10px] text-stone-400 mt-0.5 block">
              {monthlyTracker.mandatoryRemaining > 0
                ? "Bisa dicicil kapan saja via tombol Catat Setoran"
                : "Target wajib terpenuhi"}
            </span>
          </div>
        </div>

        <!-- Progress Bar -->
        <div class="space-y-1.5">
          <div class="flex justify-between text-xs text-stone-500 font-medium">
            <span>Kemajuan Tabungan Wajib: {monthlyTracker.percent}%</span>
            <span>Target: {formatRupiah(monthlyTracker.targetWajib)}</span>
          </div>
          <div class="w-full h-2.5 bg-stone-100 rounded-full overflow-hidden">
            <div
              class="h-full rounded-full transition-all duration-500 {monthlyTracker.isFulfilled
                ? 'bg-emerald-600'
                : 'bg-amber-500'}"
              style="width: {monthlyTracker.percent}%"
            ></div>
          </div>
        </div>

        <!-- Highlight Kelebihan / Pemasukan Tambahan (Permintaan #2) -->
        {#if monthlyTracker.totalExtraSurplus > 0}
          <div
            class="p-3 bg-emerald-50/70 border border-emerald-200/80 rounded-lg flex items-start gap-2.5"
          >
            <CheckCircle2 class="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <div class="text-xs">
              <span class="font-bold text-emerald-900">
                Pemasukan Tambahan / Surplus Bulan Ini: +{formatRupiah(
                  monthlyTracker.totalExtraSurplus,
                )}
              </span>
              <p class="text-emerald-800/90 mt-0.5">
                Kebutuhan tabungan wajib bulan ini sudah terpenuhi. Seluruh
                kelebihan setoran dicatat sebagai <strong
                  >pemasukan tambahan / tabungan sukarela</strong
                > yang langsung mempercepat target total pernikahan, tanpa mengurangi
                kewajiban menabung di bulan berikutnya.
              </p>
            </div>
          </div>
        {/if}
      {/if}
    </div>

    <!-- 2. HIGHLIGHT CARD: TOTAL NILAI KESELURUHAN DARI SEMUA INSTRUMEN -->
    <div
      class="relative overflow-hidden bg-gradient-to-br from-stone-900 via-stone-900 to-stone-950 text-white rounded-2xl border border-stone-800 shadow-md p-6 sm:p-7 space-y-6"
    >
      <!-- Decorative background blur -->
      <div
        class="absolute -right-20 -top-20 w-72 h-72 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"
      ></div>
      <div
        class="absolute -left-20 -bottom-20 w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"
      ></div>

      <!-- Top Header Row -->
      <div
        class="relative flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-stone-800/80 pb-5"
      >
        <div class="flex items-center gap-3">
          <div
            class="w-10 h-10 rounded-xl bg-stone-800/90 border border-stone-700/80 flex items-center justify-center text-amber-400 shrink-0 shadow-inner"
          >
            <ShieldCheck class="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <div
              class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-stone-800 border border-stone-700 text-[10px] font-semibold text-stone-300 uppercase tracking-wider"
            >
              Konsolidasi Multi-Instrumen
            </div>
            <h2
              class="text-lg sm:text-xl font-bold tracking-tight text-white mt-1"
            >
              Total Nilai Keseluruhan Portofolio Tabungan
            </h2>
            <p class="text-xs text-stone-400 mt-0.5">
              Konsolidasi saldo nyata yang terkumpul dari seluruh instrumen (Bank, Emas, Reksadana, Deposito & Kas)
            </p>
          </div>
        </div>

        <div
          class="flex items-center gap-3 self-stretch sm:self-auto justify-between sm:justify-end"
        >
          <div class="text-left sm:text-right">
            <span class="text-[11px] text-stone-400 block font-medium"
              >Status Portofolio</span
            >
            <span
              class="text-xs font-semibold text-emerald-400 inline-flex items-center gap-1.5"
            >
              <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"
              ></span>
              {portfolio.activeCount} Instrumen Aktif
            </span>
          </div>

          <button
            onclick={() => {
              txTarget = 0;
              txActual = 500000;
              txDepositType = "investment_gain";
              txInstrument = "gold";
              txNotes = "Penyesuaian kenaikan harga pasar emas Antam";
              txMonth = new Date().toISOString().split("T")[0];
              txErrorMsg = "";
              showTxModal = true;
            }}
            class="px-3 py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-semibold rounded-lg border border-stone-700/80 transition-colors cursor-pointer inline-flex items-center gap-1.5 shadow-2xs"
          >
            <Sparkles class="w-3.5 h-3.5 text-amber-400" />
            <span>Update Nilai Pasar</span>
          </button>
        </div>
      </div>

      <!-- Main Balance & Hero Metrics -->
      <div
        class="relative grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
      >
        <!-- Big Number Left (7 cols) -->
        <div class="lg:col-span-7 space-y-3">
          <div
            class="text-xs font-medium text-stone-400 uppercase tracking-wider flex items-center gap-2"
          >
            <span>Total Saldo Bersih Seluruh Aset</span>
            <span
              class="px-2 py-0.5 rounded text-[10px] bg-stone-800 text-stone-300 font-mono"
              >Net Worth</span
            >
          </div>
          <div
            class="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white tabular-nums"
          >
            {formatRupiah(portfolio.total)}
          </div>

          <div class="flex flex-wrap items-center gap-2.5 pt-1">
            <span
              class="px-2.5 py-1 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-xs font-bold tabular-nums"
            >
              {portfolio.targetPercent}% dari Target Total
            </span>
            <span class="text-xs text-stone-400 font-medium">
              Target: <strong class="text-stone-200"
                >{formatRupiah(calc.savingsTarget)}</strong
              >
            </span>
            <span class="text-xs text-stone-600">•</span>
            <span class="text-xs text-stone-400 font-medium">
              Sisa Kebutuhan: <strong class="text-amber-300"
                >{formatRupiah(portfolio.remainingTarget)}</strong
              >
            </span>
          </div>
        </div>

        <!-- Two Pillars Right (5 cols): Likuid vs Bertumbuh -->
        <div class="lg:col-span-5 grid grid-cols-2 gap-3">
          <!-- Pillar 1: Kas Likuid -->
          <div
            class="bg-stone-800/80 rounded-xl p-3.5 border border-stone-700/60 space-y-1"
          >
            <div class="flex items-center justify-between text-xs">
              <span class="text-stone-400 font-medium">Kas Likuid</span>
              <span class="text-[11px] font-bold text-stone-300 tabular-nums">
                {Math.round(portfolio.liquidPercentage)}%
              </span>
            </div>
            <div class="text-base font-bold text-white tabular-nums">
              {formatRupiah(portfolio.liquidTotal)}
            </div>
            <p class="text-[10px] text-stone-400 leading-tight">
              Bank, Deposito & Tunai (Siap bayar DP / vendor kapan saja)
            </p>
          </div>

          <!-- Pillar 2: Aset Bertumbuh -->
          <div
            class="bg-stone-800/80 rounded-xl p-3.5 border border-stone-700/60 space-y-1"
          >
            <div class="flex items-center justify-between text-xs">
              <span class="text-amber-400 font-medium">Aset Bertumbuh</span>
              <span class="text-[11px] font-bold text-amber-300 tabular-nums">
                {Math.round(portfolio.investmentPercentage)}%
              </span>
            </div>
            <div class="text-base font-bold text-amber-300 tabular-nums">
              {formatRupiah(portfolio.investmentTotal)}
            </div>
            <p class="text-[10px] text-stone-400 leading-tight">
              Reksadana & Emas (Imbal hasil stabil & proteksi inflasi)
            </p>
          </div>
        </div>
      </div>

      <!-- Multi-Segment Visual Proportional Bar -->
      <div class="relative space-y-2">
        <div
          class="flex justify-between items-center text-xs text-stone-400 font-medium"
        >
          <span>Proporsi Alokasi Antar Instrumen</span>
          <span class="text-[11px] text-stone-400"
            >{portfolio.items.length} Instrumen Terdaftar</span
          >
        </div>
        <div
          class="w-full h-3 bg-stone-800 rounded-full overflow-hidden flex p-0.5 border border-stone-700/60 shadow-inner"
        >
          {#each portfolio.items as item}
            {#if item.percentage > 0}
              <div
                class="{item.barBg} h-full rounded-full transition-all duration-500 first:rounded-l-full last:rounded-r-full"
                style="width: {item.percentage}%"
                title="{item.label}: {formatRupiah(item.amount)} ({Math.round(
                  item.percentage,
                )}%)"
              ></div>
            {/if}
          {/each}
        </div>
      </div>

      <!-- Sub-cards for Each Instrument -->
      <div
        class="relative grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-1"
      >
        {#each portfolio.items as item}
          <div
            class="bg-stone-800/70 rounded-xl p-3 border border-stone-700/60 hover:border-stone-600 transition-all space-y-1.5"
          >
            <div class="flex items-center justify-between">
              <div
                class="inline-flex items-center gap-1.5 text-xs font-bold text-stone-200"
              >
                {#if item.key === "gold"}
                  <Coins class="w-3.5 h-3.5 text-amber-400" />
                {:else if item.key === "mutual_fund"}
                  <TrendingUp class="w-3.5 h-3.5 text-emerald-400" />
                {:else if item.key === "deposit"}
                  <Wallet class="w-3.5 h-3.5 text-sky-400" />
                {:else if item.key === "cash"}
                  <Wallet class="w-3.5 h-3.5 text-violet-400" />
                {:else}
                  <Building2 class="w-3.5 h-3.5 text-stone-300" />
                {/if}
                <span class="truncate">{item.label}</span>
              </div>
              <span class="text-[10px] font-bold text-stone-400 tabular-nums">
                {Math.round(item.percentage)}%
              </span>
            </div>

            <div class="text-sm font-bold text-white tabular-nums">
              {formatRupiah(item.amount)}
            </div>

            <div
              class="flex items-center justify-between text-[10px] text-stone-400 pt-0.5"
            >
              <span>{item.shortDesc}</span>
            </div>
          </div>
        {/each}
      </div>
    </div>

    <!-- 2B. PEMISAHAN TABUNGAN MENURUT PIHAK YANG MENABUNG (KONTRIBUSI TABUNGAN) -->
    <div
      class="bg-white rounded-xl border border-stone-200 shadow-2xs p-5 sm:p-6 space-y-5"
    >
      <div
        class="flex flex-col sm:flex-row justify-between sm:items-center gap-3 pb-3 border-b border-stone-100"
      >
        <div class="flex items-center gap-2.5">
          <div
            class="w-8 h-8 rounded-lg bg-stone-100 flex items-center justify-center text-stone-700 shrink-0"
          >
            <Users class="w-4 h-4 text-stone-700" />
          </div>
          <div>
            <h2 class="font-bold text-sm text-stone-900 flex items-center gap-2">
              Pemisahan Pihak yang Menabung
              <span
                class="px-2 py-0.5 text-[10px] font-semibold bg-stone-100 text-stone-700 rounded-full"
              >
                {saverBreakdown.activeContributorsCount} Pihak Berkontribusi
              </span>
            </h2>
            <p class="text-[11px] text-stone-500 mt-0.5">
              Rincian akumulasi tabungan dari masing-masing pihak (CPP, CPW, Tabungan Bersama, maupun Keluarga)
            </p>
          </div>
        </div>

        <div class="text-left sm:text-right">
          <span class="text-[11px] text-stone-400 block font-medium"
            >Total Tabungan Terkumpul</span
          >
          <span class="text-base font-bold text-stone-900 tabular-nums">
            {formatRupiah(saverBreakdown.total)}
          </span>
        </div>
      </div>

      <!-- Multi-Segment Visual Proportional Bar Kontribusi -->
      <div class="space-y-1.5">
        <div
          class="flex justify-between items-center text-xs text-stone-500 font-medium"
        >
          <span>Proporsi Kontribusi Antar Pihak</span>
          <span class="text-[11px] text-stone-400">Total 100% Porsi Tabungan</span>
        </div>
        <div
          class="w-full h-3 bg-stone-100 rounded-full overflow-hidden flex shadow-inner"
        >
          {#each saverBreakdown.items as item}
            {#if item.percentage > 0}
              <div
                class="{item.barBg} h-full transition-all duration-500 first:rounded-l-full last:rounded-r-full"
                style="width: {item.percentage}%"
                title="{item.name}: {formatRupiah(item.amount)} ({Math.round(
                  item.percentage,
                )}%)"
              ></div>
            {/if}
          {/each}
        </div>
      </div>

      <!-- Grid Cards untuk Setiap Pihak Penabung -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {#each saverBreakdown.items as item}
          <div
            class="p-4 rounded-xl border transition-all {item.amount > 0
              ? 'bg-stone-50/70 border-stone-200 shadow-2xs'
              : 'bg-stone-50/20 border-dashed border-stone-200/60 opacity-60'} space-y-2.5"
          >
            <div class="flex items-start justify-between gap-2">
              <div class="flex items-center gap-2">
                <div
                  class="w-7 h-7 rounded-lg flex items-center justify-center border {item.badgeClass}"
                >
                  {#if item.iconType === "both"}
                    <HeartHandshake class="w-3.5 h-3.5" />
                  {:else if item.iconType === "groom" || item.iconType === "bride"}
                    <User class="w-3.5 h-3.5" />
                  {:else}
                    <Users class="w-3.5 h-3.5" />
                  {/if}
                </div>
                <div>
                  <h3 class="font-bold text-xs text-stone-900 leading-tight">
                    {item.name}
                  </h3>
                  <span class="text-[10px] text-stone-400 block leading-tight">
                    {item.shortRole}
                  </span>
                </div>
              </div>

              <span
                class="px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums border {item.badgeClass}"
              >
                {Math.round(item.percentage)}%
              </span>
            </div>

            <div>
              <div
                class="text-base sm:text-lg font-bold text-stone-900 tabular-nums"
              >
                {formatRupiah(item.amount)}
              </div>
              <div
                class="flex items-center justify-between text-[10px] text-stone-500 mt-1"
              >
                <span
                  >{item.count > 0
                    ? `${item.count} kali setoran`
                    : "Belum ada setoran"}</span
                >
                {#if item.mandatoryTotal > 0 && item.extraTotal > 0}
                  <span class="text-stone-400">
                    Wajib: {formatRupiah(item.mandatoryTotal)}
                  </span>
                {/if}
              </div>
            </div>

            <!-- Mini Progress Bar per Kartu -->
            <div class="w-full h-1.5 bg-stone-200/70 rounded-full overflow-hidden">
              <div
                class="{item.barBg} h-full rounded-full transition-all duration-300"
                style="width: {item.percentage}%"
              ></div>
            </div>
          </div>
        {/each}
      </div>
    </div>

    <!-- 3. METRIC KPI CARDS -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
        <div class="text-[11px] text-stone-500 font-medium">
          Target Total Dana
        </div>
        <div class="text-lg font-bold text-stone-900 mt-1 tabular-nums">
          {formatRupiah(calc.savingsTarget)}
        </div>
        <div class="text-[10px] text-stone-400 mt-0.5">
          Sisa target: {formatRupiah(calc.remainingTarget)}
        </div>
      </div>

      <div class="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
        <div class="text-[11px] text-emerald-700 font-medium">
          Total Terkumpul Saat Ini
        </div>
        <div class="text-lg font-bold text-emerald-700 mt-1 tabular-nums">
          {formatRupiah(calc.currentSavings)}
        </div>
        <div class="text-[10px] text-stone-400 mt-0.5">
          {calc.savingsTarget > 0
            ? Math.round((calc.currentSavings / calc.savingsTarget) * 100)
            : 0}% dari pagu target
        </div>
      </div>

      <div class="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
        <div class="text-[11px] text-stone-500 font-medium">
          Kebutuhan Rata-Rata / Bulan
        </div>
        <div class="text-lg font-bold text-stone-900 mt-1 tabular-nums">
          {formatRupiah(calc.requiredMonthlySaving)}
        </div>
        <div class="text-[10px] text-stone-400 mt-0.5">
          Sisa durasi: {calc.monthsRemaining} bulan ke hari H
        </div>
      </div>

      <div class="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
        <div
          class="text-[11px] {calc.projectedShortfall > 0
            ? 'text-rose-700 font-medium'
            : 'text-stone-500 font-medium'}"
        >
          Estimasi Saldo di Hari H
        </div>
        <div
          class="text-lg font-bold {calc.projectedShortfall > 0
            ? 'text-rose-700'
            : 'text-stone-900'} mt-1 tabular-nums"
        >
          {formatRupiah(calc.projectedFinalSavings)}
        </div>
        <div
          class="text-[10px] font-semibold mt-0.5 {calc.projectedShortfall > 0
            ? 'text-rose-600'
            : 'text-emerald-700'}"
        >
          {calc.projectedShortfall > 0
            ? `Defisit ${formatRupiah(calc.projectedShortfall)}`
            : `Surplus ${formatRupiah(calc.projectedSurplus)}`}
        </div>
      </div>
    </div>

    <!-- 3. GRAFIK LINE CHART PROYEKSI TABUNGAN (Permintaan #4) -->
    <div
      class="bg-white rounded-xl border border-stone-200 shadow-2xs p-5 space-y-4"
    >
      <div
        class="flex flex-col sm:flex-row justify-between sm:items-center gap-3"
      >
        <div>
          <h2 class="font-bold text-sm text-stone-900 flex items-center gap-2">
            <TrendingUp class="w-4 h-4 text-stone-700" />
            Grafik Proyeksi Tabungan & Benchmark Menuju Hari Pernikahan
          </h2>
          <p class="text-xs text-stone-500 mt-0.5">
            Perbandingan lintasan target ideal, akumulasi aktual di lapangan,
            dan simulasi proyeksi saldo di hari H
          </p>
        </div>

        <!-- Legend -->
        <div class="flex flex-wrap items-center gap-3 text-xs">
          <div class="flex items-center gap-1.5">
            <span class="w-3.5 h-0.5 border-t-2 border-dashed border-stone-400"
            ></span>
            <span class="text-stone-500 text-[11px]"
              >Target Ideal Benchmark</span
            >
          </div>
          <div class="flex items-center gap-1.5">
            <span class="w-3.5 h-1 bg-emerald-600 rounded-full"></span>
            <span class="text-stone-700 font-medium text-[11px]"
              >Realisasi Aktual</span
            >
          </div>
          <div class="flex items-center gap-1.5">
            <span class="w-3.5 h-0.5 border-t-2 border-dashed border-amber-500"
            ></span>
            <span class="text-amber-800 font-medium text-[11px]"
              >Proyeksi Tren Masa Depan</span
            >
          </div>
        </div>
      </div>

      {#if chartData}
        <!-- Interactive SVG Line Chart -->
        <div
          class="relative w-full overflow-x-auto bg-stone-50/50 rounded-lg p-2 border border-stone-100"
        >
          <svg
            viewBox="0 0 {chartData.svgWidth} {chartData.svgHeight}"
            class="w-full min-w-[700px] h-[260px] overflow-visible select-none"
          >
            <defs>
              <linearGradient id="actualGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#059669" stop-opacity="0.25" />
                <stop offset="100%" stop-color="#059669" stop-opacity="0.01" />
              </linearGradient>
            </defs>

            <!-- Horizontal Gridlines & Y-Axis Labels -->
            {#each chartData.gridTiers as tier}
              <line
                x1={chartData.padLeft}
                y1={tier.y}
                x2={chartData.svgWidth - 30}
                y2={tier.y}
                stroke="#e5ded2"
                stroke-dasharray="3,3"
                stroke-width="1"
              />
              <text
                x={chartData.padLeft - 8}
                y={tier.y + 4}
                font-size="10"
                text-anchor="end"
                fill="#7e7362"
                font-family="monospace"
              >
                {tier.val >= 1000000
                  ? `${Math.round(tier.val / 1000000)} Jt`
                  : formatRupiah(tier.val)}
              </text>
            {/each}

            <!-- 1. Ideal Target Benchmark Line (Gray dashed) -->
            <path
              d={chartData.idealPath}
              fill="none"
              stroke="#a79c8a"
              stroke-width="2"
              stroke-dasharray="5,4"
            />

            <!-- 2. Actual Realized Area Gradient Fill -->
            {#if chartData.actualAreaPath}
              <path d={chartData.actualAreaPath} fill="url(#actualGradient)" />
            {/if}

            <!-- 3. Actual Realized Line (Solid Emerald) -->
            <path
              d={chartData.actualPath}
              fill="none"
              stroke="#059669"
              stroke-width="3"
              stroke-linecap="round"
              stroke-linejoin="round"
            />

            <!-- 4. Future Projection Line (Gold dashed) -->
            <path
              d={chartData.projectedPath}
              fill="none"
              stroke="#8f7440"
              stroke-width="2.5"
              stroke-dasharray="6,4"
              stroke-linecap="round"
            />

            <!-- X-Axis Labels -->
            {#each chartData.points as pt}
              <text
                x={pt.x}
                y={chartData.svgHeight - 12}
                font-size="10"
                text-anchor="middle"
                fill={pt.monthStr === activeMonthFilter ? "#15211b" : "#7e7362"}
                font-weight={pt.monthStr === activeMonthFilter ? "700" : "500"}
              >
                {pt.monthLabel}
              </text>
            {/each}

            <!-- Dots & Interactive Touchpoints -->
            {#each chartData.points as pt}
              {@const isProj = pt.actualVal === null}
              {@const displayVal = pt.actualVal ?? pt.projectedVal ?? 0}
              {@const dotY = chartData.getY(displayVal)}
              {@const dev = displayVal - pt.idealVal}

              <!-- Visual Dot -->
              <circle
                cx={pt.x}
                cy={dotY}
                r={pt.monthStr === activeMonthFilter ? 5.5 : 4}
                fill={isProj ? "#8f7440" : "#059669"}
                stroke="#fefefe"
                stroke-width="2"
                class="transition-all hover:scale-125 cursor-pointer"
              />

              <!-- Hit Area for Tooltip -->
              <!-- svelte-ignore a11y_no_static_element_interactions -->
              <rect
                x={pt.x - 20}
                y={chartData.padTop}
                width={40}
                height={chartData.plotHeight}
                fill="transparent"
                class="cursor-pointer"
                onmouseenter={() => {
                  hoveredPoint = {
                    x: pt.x,
                    y: dotY,
                    monthLabel: pt.monthLabel,
                    actualVal: pt.actualVal,
                    projectedVal: pt.projectedVal,
                    idealVal: pt.idealVal,
                    deviation: dev,
                    isProjected: isProj,
                  };
                }}
                onmouseleave={() => {
                  hoveredPoint = null;
                }}
              />
            {/each}
          </svg>

          <!-- Floating Tooltip -->
          {#if hoveredPoint}
            <div
              class="absolute z-20 pointer-events-none bg-stone-900 text-white rounded-lg px-3 py-2 text-xs shadow-xl border border-stone-700 min-w-[190px]"
              style="left: {Math.min(
                hoveredPoint.x,
                chartData.svgWidth - 210,
              )}px; top: {Math.max(10, hoveredPoint.y - 75)}px;"
            >
              <div
                class="font-bold border-b border-stone-700 pb-1 flex justify-between items-center"
              >
                <span>{hoveredPoint.monthLabel}</span>
                <span
                  class="text-[9px] px-1.5 py-0.2 rounded font-normal {hoveredPoint.isProjected
                    ? 'bg-amber-900/60 text-amber-200'
                    : 'bg-emerald-900/60 text-emerald-200'}"
                >
                  {hoveredPoint.isProjected ? "Proyeksi" : "Realisasi"}
                </span>
              </div>
              <div class="pt-1.5 space-y-1 text-[11px]">
                <div class="flex justify-between gap-2">
                  <span class="text-stone-400"
                    >{hoveredPoint.isProjected ? "Proyeksi" : "Aktual"}:</span
                  >
                  <span class="font-semibold tabular-nums">
                    {formatRupiah(
                      (hoveredPoint.actualVal ?? hoveredPoint.projectedVal) ||
                        0,
                    )}
                  </span>
                </div>
                <div class="flex justify-between gap-2">
                  <span class="text-stone-400">Target Ideal:</span>
                  <span class="text-stone-300 tabular-nums"
                    >{formatRupiah(hoveredPoint.idealVal)}</span
                  >
                </div>
                <div
                  class="flex justify-between gap-2 pt-0.5 border-t border-stone-800"
                >
                  <span class="text-stone-400">Deviasi:</span>
                  <span
                    class="font-bold tabular-nums {hoveredPoint.deviation !==
                      null && hoveredPoint.deviation >= 0
                      ? 'text-emerald-400'
                      : 'text-rose-400'}"
                  >
                    {hoveredPoint.deviation !== null &&
                    hoveredPoint.deviation >= 0
                      ? `+${formatRupiah(hoveredPoint.deviation)}`
                      : formatRupiah(hoveredPoint.deviation ?? 0)}
                  </span>
                </div>
              </div>
            </div>
          {/if}
        </div>

        <div
          class="flex flex-col sm:flex-row justify-between items-start sm:items-center text-xs text-stone-500 pt-1 gap-2"
        >
          <div class="flex items-center gap-1.5">
            <Info class="w-3.5 h-3.5 text-stone-400" />
            <span>
              Arah proyeksi dihitung dari rata-rata tabungan aktual: <strong
                >{formatRupiah(calc.averageMonthlySaving)}/bulan</strong
              >
            </span>
          </div>
          <div>
            {#if calc.projectedShortfall > 0}
              <span
                class="font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200"
              >
                Perlu akselerasi tabungan sebesar {formatRupiah(
                  Math.ceil(calc.projectedShortfall / calc.monthsRemaining),
                )}/bln
              </span>
            {:else}
              <span
                class="font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200"
              >
                Lintasan tabungan aman (Surplus {formatRupiah(
                  calc.projectedSurplus,
                )} di hari H)
              </span>
            {/if}
          </div>
        </div>
      {/if}
    </div>

    <!-- 4. PORTOFOLIO ASET TABUNGAN: EMAS, REKSADANA & BANK (Permintaan #5) -->
    <div
      class="bg-white rounded-xl border border-stone-200 shadow-2xs p-5 space-y-4"
    >
      <div
        class="flex flex-col sm:flex-row justify-between sm:items-center gap-3"
      >
        <div>
          <h2 class="font-bold text-sm text-stone-900 flex items-center gap-2">
            <Coins class="w-4 h-4 text-amber-600" />
            Alokasi Portofolio Aset Tabungan (Bank, Emas & Reksadana)
          </h2>
          <p class="text-xs text-stone-500 mt-0.5">
            Diversifikasi instrumen simpanan pernikahan untuk mengoptimalkan
            imbal hasil dan menjaga likuiditas
          </p>
        </div>

        <button
          onclick={() => {
            txTarget = 0;
            txActual = 500000;
            txDepositType = "investment_gain";
            txInstrument = "gold";
            txNotes = "Penyesuaian nilai pasar emas batangan";
            txMonth = new Date().toISOString().split("T")[0];
            showTxModal = true;
          }}
          class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
        >
          <Sparkles class="w-3.5 h-3.5 text-amber-600" />
          <span>Sesuaikan Nilai Pasar (Gain/Loss)</span>
        </button>
      </div>

      <!-- Multi-segment Proportional Bar -->
      <div class="space-y-1.5">
        <div class="w-full h-3 bg-stone-100 rounded-full overflow-hidden flex">
          {#each portfolio.items as item}
            {#if item.percentage > 0}
              <div
                class="{item.bg} h-full transition-all duration-300"
                style="width: {item.percentage}%"
                title="{item.label}: {formatRupiah(item.amount)} ({Math.round(
                  item.percentage,
                )}%)"
              ></div>
            {/if}
          {/each}
        </div>
        <div
          class="flex flex-wrap items-center gap-4 text-xs text-stone-600 pt-1"
        >
          {#each portfolio.items as item}
            <div class="flex items-center gap-1.5">
              <span class="w-2.5 h-2.5 rounded-full {item.bg}"></span>
              <span class="font-medium text-stone-800">{item.label}:</span>
              <span class="tabular-nums font-semibold"
                >{formatRupiah(item.amount)}</span
              >
              <span class="text-stone-400 text-[11px]"
                >({Math.round(item.percentage)}%)</span
              >
            </div>
          {/each}
        </div>
      </div>

      <!-- Educational Card: Karakteristik Emas & Reksadana -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
        <div
          class="p-3.5 rounded-lg bg-amber-50/60 border border-amber-200/80 space-y-1.5"
        >
          <div class="flex items-center gap-2 text-amber-900 font-bold text-xs">
            <Coins class="w-4 h-4 text-amber-600" />
            <span>Emas Logam Mulia (Antam / Pegadaian)</span>
          </div>
          <p class="text-[11px] text-amber-900/80 leading-relaxed">
            Emas efektif melindungi nilai uang dari inflasi untuk rencana nikah
            di atas 1-2 tahun. Namun perlu diperhatikan adanya selisih harga
            jual-kembali (spread buyback). Catat kenaikan atau penurunan harga
            pasar secara periodik dengan tipe <strong
              >Apresiasi / Koreksi Nilai</strong
            > agar saldo selalu akurat.
          </p>
        </div>

        <div
          class="p-3.5 rounded-lg bg-emerald-50/60 border border-emerald-200/80 space-y-1.5"
        >
          <div
            class="flex items-center gap-2 text-emerald-950 font-bold text-xs"
          >
            <TrendingUp class="w-4 h-4 text-emerald-700" />
            <span>Reksadana Pasar Uang (RDPU)</span>
          </div>
          <p class="text-[11px] text-emerald-900/80 leading-relaxed">
            Sangat direkomendasikan untuk tabungan nikah jangka pendek (6-18
            bulan). Imbal hasil stabil harian (~4-6% p.a.), bebas pajak, risiko
            penurunan nilai mendekati 0%, serta sangat likuid (bisa dicairkan
            dalam 1-2 hari kerja saat jatuh tempo pembayaran vendor).
          </p>
        </div>
      </div>
    </div>

    <!-- 5. TABEL RIWAYAT TRANSAKSI DENGAN EDIT & DELETE (Permintaan #3) -->
    <div
      class="bg-white rounded-xl border border-stone-200 shadow-2xs overflow-hidden"
    >
      <div
        class="bg-stone-50 px-5 py-3.5 border-b border-stone-200 flex flex-col sm:flex-row justify-between sm:items-center gap-3"
      >
        <div>
          <h2 class="font-bold text-xs tracking-tight text-stone-900 uppercase">
            Riwayat Setoran, Cicilan & Penyesuaian Nilai
          </h2>
          <span class="text-xs text-stone-500">
            Total {filteredTransactions.length} entri transaksi tercatat
          </span>
        </div>

        <!-- Filter Bar -->
        <div class="flex flex-wrap items-center gap-2">
          <!-- Filter Pihak Penabung -->
          <select
            bind:value={tableFilterSaver}
            class="px-2.5 py-1 text-xs border border-stone-300 rounded-lg bg-white text-stone-700 cursor-pointer"
          >
            <option value="all">Semua Pihak Penabung</option>
            {#each SAVER_OPTIONS as opt}
              <option value={opt}>{opt}</option>
            {/each}
          </select>

          <!-- Filter Tipe -->
          <select
            bind:value={tableFilterType}
            class="px-2.5 py-1 text-xs border border-stone-300 rounded-lg bg-white text-stone-700 cursor-pointer"
          >
            <option value="all">Semua Tipe Setoran</option>
            <option value="mandatory">Cicilan Wajib</option>
            <option value="extra">Pemasukan Lain</option>
            <option value="investment_gain">Gain / Kenaikan Nilai</option>
            <option value="investment_loss">Loss / Koreksi Nilai</option>
          </select>

          <!-- Filter Instrumen -->
          <select
            bind:value={tableFilterInstrument}
            class="px-2.5 py-1 text-xs border border-stone-300 rounded-lg bg-white text-stone-700 cursor-pointer"
          >
            <option value="all">Semua Instrumen</option>
            <option value="bank">Rekening Bank</option>
            <option value="gold">Emas Logam Mulia</option>
            <option value="mutual_fund">Reksadana</option>
            <option value="deposit">Deposito</option>
            <option value="cash">Tunai / Kas</option>
          </select>

          <!-- Tombol Log Riwayat Dihapus -->
          <button
            type="button"
            onclick={openDeletedModal}
            class="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs border border-stone-200 text-stone-600 hover:text-stone-900 hover:border-stone-400 bg-white hover:bg-stone-50 rounded-lg transition-colors cursor-pointer"
            title="Lihat riwayat dan audit log transaksi yang pernah dihapus"
          >
            <Trash2 class="w-3.5 h-3.5 text-stone-400" />
            <span>Riwayat Dihapus</span>
          </button>
        </div>
      </div>

      {#if filteredTransactions.length === 0}
        <div class="p-10 text-center text-xs text-stone-400">
          Belum ada transaksi tabungan yang sesuai dengan filter yang dipilih.
        </div>
      {:else}
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead
              class="bg-stone-50/60 text-stone-500 border-b border-stone-100 uppercase text-[10px]"
            >
              <tr>
                <!-- 0. No -->
                <th
                  onclick={() => toggleTxSort("no")}
                  class="w-14 px-3 py-3 font-semibold text-center cursor-pointer hover:bg-stone-100/80 transition-colors select-none"
                  title="Urutkan berdasarkan Nomor"
                >
                  <div class="inline-flex items-center justify-center gap-1">
                    <span>No</span>
                    {#if txSortKey === "no"}
                      {#if txSortDirection === "asc"}
                        <ArrowUp class="w-3 h-3 text-[#8f7440]" />
                      {:else}
                        <ArrowDown class="w-3 h-3 text-[#8f7440]" />
                      {/if}
                    {:else}
                      <ArrowUpDown class="w-2.5 h-2.5 text-stone-400 opacity-60" />
                    {/if}
                  </div>
                </th>

                <!-- 1. Tanggal & Bulan -->
                <th
                  onclick={() => toggleTxSort("date")}
                  class="px-5 py-3 font-semibold cursor-pointer hover:bg-stone-100/80 transition-colors select-none"
                  title="Urutkan berdasarkan Tanggal"
                >
                  <div class="inline-flex items-center gap-1.5">
                    <span>Tanggal & Bulan</span>
                    {#if txSortKey === "date"}
                      {#if txSortDirection === "asc"}
                        <ArrowUp class="w-3 h-3 text-[#8f7440]" />
                      {:else}
                        <ArrowDown class="w-3 h-3 text-[#8f7440]" />
                      {/if}
                    {:else}
                      <ArrowUpDown class="w-2.5 h-2.5 text-stone-400 opacity-60" />
                    {/if}
                  </div>
                </th>

                <!-- 2. Yang Menabung -->
                <th
                  onclick={() => toggleTxSort("saver")}
                  class="px-4 py-3 font-semibold cursor-pointer hover:bg-stone-100/80 transition-colors select-none"
                  title="Urutkan berdasarkan Yang Menabung"
                >
                  <div class="inline-flex items-center gap-1.5">
                    <span>Yang Menabung</span>
                    {#if txSortKey === "saver"}
                      {#if txSortDirection === "asc"}
                        <ArrowUp class="w-3 h-3 text-[#8f7440]" />
                      {:else}
                        <ArrowDown class="w-3 h-3 text-[#8f7440]" />
                      {/if}
                    {:else}
                      <ArrowUpDown class="w-2.5 h-2.5 text-stone-400 opacity-60" />
                    {/if}
                  </div>
                </th>

                <!-- 3. Instrumen Aset -->
                <th
                  onclick={() => toggleTxSort("instrument")}
                  class="px-4 py-3 font-semibold cursor-pointer hover:bg-stone-100/80 transition-colors select-none"
                  title="Urutkan berdasarkan Instrumen Aset"
                >
                  <div class="inline-flex items-center gap-1.5">
                    <span>Instrumen Aset</span>
                    {#if txSortKey === "instrument"}
                      {#if txSortDirection === "asc"}
                        <ArrowUp class="w-3 h-3 text-[#8f7440]" />
                      {:else}
                        <ArrowDown class="w-3 h-3 text-[#8f7440]" />
                      {/if}
                    {:else}
                      <ArrowUpDown class="w-2.5 h-2.5 text-stone-400 opacity-60" />
                    {/if}
                  </div>
                </th>

                <!-- 4. Tipe Setoran -->
                <th
                  onclick={() => toggleTxSort("type")}
                  class="px-4 py-3 font-semibold cursor-pointer hover:bg-stone-100/80 transition-colors select-none"
                  title="Urutkan berdasarkan Tipe Setoran"
                >
                  <div class="inline-flex items-center gap-1.5">
                    <span>Tipe Setoran</span>
                    {#if txSortKey === "type"}
                      {#if txSortDirection === "asc"}
                        <ArrowUp class="w-3 h-3 text-[#8f7440]" />
                      {:else}
                        <ArrowDown class="w-3 h-3 text-[#8f7440]" />
                      {/if}
                    {:else}
                      <ArrowUpDown class="w-2.5 h-2.5 text-stone-400 opacity-60" />
                    {/if}
                  </div>
                </th>

                <!-- 5. Nominal -->
                <th
                  onclick={() => toggleTxSort("amount")}
                  class="px-4 py-3 font-semibold text-right cursor-pointer hover:bg-stone-100/80 transition-colors select-none"
                  title="Urutkan berdasarkan Nominal"
                >
                  <div class="inline-flex items-center justify-end gap-1.5 w-full">
                    <span>Nominal</span>
                    {#if txSortKey === "amount"}
                      {#if txSortDirection === "asc"}
                        <ArrowUp class="w-3 h-3 text-[#8f7440]" />
                      {:else}
                        <ArrowDown class="w-3 h-3 text-[#8f7440]" />
                      {/if}
                    {:else}
                      <ArrowUpDown class="w-2.5 h-2.5 text-stone-400 opacity-60" />
                    {/if}
                  </div>
                </th>

                <!-- 6. Keterangan / Catatan -->
                <th
                  onclick={() => toggleTxSort("notes")}
                  class="px-4 py-3 font-semibold cursor-pointer hover:bg-stone-100/80 transition-colors select-none"
                  title="Urutkan berdasarkan Keterangan / Catatan"
                >
                  <div class="inline-flex items-center gap-1.5">
                    <span>Keterangan / Catatan</span>
                    {#if txSortKey === "notes"}
                      {#if txSortDirection === "asc"}
                        <ArrowUp class="w-3 h-3 text-[#8f7440]" />
                      {:else}
                        <ArrowDown class="w-3 h-3 text-[#8f7440]" />
                      {/if}
                    {:else}
                      <ArrowUpDown class="w-2.5 h-2.5 text-stone-400 opacity-60" />
                    {/if}
                  </div>
                </th>

                <!-- 7. Aksi -->
                <th class="px-4 py-3 font-semibold text-center">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-stone-100">
              {#each sortedTransactions as tx, idx}
                {@const badge =
                  depositTypeBadges[tx.depositType] ||
                  depositTypeBadges.mandatory}
                {@const isLoss = tx.depositType === "investment_loss"}
                {@const saverKey = tx.saver || "Mempelai Bersama (CPP & CPW)"}
                {@const sMeta =
                  saverBadgeMeta[saverKey] || saverBadgeMeta["Lainnya"]}
                {@const isModified = Boolean(tx.isEdited || (tx.editCount && tx.editCount > 0))}
                <tr class="hover:bg-stone-50/70 transition-colors">
                  <!-- No -->
                  <td
                    class="w-14 px-3 py-3 text-center text-stone-500 font-mono text-[11px]"
                  >
                    {idx + 1}
                  </td>

                  <!-- Tanggal & Bulan -->
                  <td
                    class="px-5 py-3 font-medium text-stone-900 whitespace-nowrap"
                  >
                    <div class="font-semibold">
                      {new Date(tx.transactionMonth).toLocaleDateString(
                        "id-ID",
                        {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        },
                      )}
                    </div>
                    <div class="flex items-center gap-1.5 flex-wrap">
                      <span class="text-[10px] text-stone-400">
                        Bulan: {new Date(tx.transactionMonth).toLocaleDateString(
                          "id-ID",
                          { month: "long", year: "numeric" },
                        )}
                      </span>
                      {#if tx.isEdited || (tx.editCount && tx.editCount > 0)}
                        <span class="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[9px] font-semibold bg-[#faf6ed] text-[#8f7440] border border-[#8f7440]/30 shadow-2xs">
                          <History class="w-2.5 h-2.5" />
                          <span>Diedit</span>
                        </span>
                      {/if}
                    </div>
                  </td>

                  <!-- Yang Menabung -->
                  <td class="px-4 py-3 whitespace-nowrap">
                    <div
                      class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium border {sMeta.class}"
                    >
                      {#if saverKey.includes("Bersama")}
                        <HeartHandshake class="w-3 h-3 {sMeta.iconClass}" />
                      {:else if saverKey.includes("Keluarga")}
                        <Users class="w-3 h-3 {sMeta.iconClass}" />
                      {:else}
                        <User class="w-3 h-3 {sMeta.iconClass}" />
                      {/if}
                      <span>{sMeta.label}</span>
                    </div>
                  </td>

                  <!-- Instrumen -->
                  <td class="px-4 py-3 whitespace-nowrap">
                    <div
                      class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium bg-stone-100 text-stone-800 border border-stone-200"
                    >
                      {#if tx.instrument === "gold"}
                        <Coins class="w-3 h-3 text-amber-600" />
                      {:else if tx.instrument === "mutual_fund"}
                        <TrendingUp class="w-3 h-3 text-emerald-600" />
                      {:else if tx.instrument === "deposit"}
                        <Wallet class="w-3 h-3 text-sky-600" />
                      {:else}
                        <Building2 class="w-3 h-3 text-stone-600" />
                      {/if}
                      <span>{instrumentLabels[tx.instrument] || "Bank"}</span>
                    </div>
                  </td>

                  <!-- Tipe Setoran -->
                  <td class="px-4 py-3 whitespace-nowrap">
                    <span
                      class="px-2 py-0.5 rounded text-[10px] font-semibold border {badge.class}"
                    >
                      {badge.label}
                    </span>
                  </td>

                  <!-- Nominal -->
                  <td
                    class="px-4 py-3 font-bold tabular-nums text-right whitespace-nowrap {isLoss
                      ? 'text-rose-700'
                      : 'text-emerald-700'}"
                  >
                    {isLoss
                      ? `-${formatRupiah(tx.actualAmount)}`
                      : `+${formatRupiah(tx.actualAmount)}`}
                  </td>

                  <!-- Catatan -->
                  <td class="px-4 py-3 text-stone-600 max-w-xs truncate">
                    {tx.notes || "-"}
                  </td>

                  <!-- Aksi: Riwayat, Edit & Hapus -->
                  <td class="px-4 py-3 text-center whitespace-nowrap">
                    <div class="inline-flex items-center gap-1.5">
                      <button
                        onclick={() => openHistoryModal(tx)}
                        class="relative inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs transition-all cursor-pointer select-none {isModified
                          ? 'bg-[#faf6ed] text-[#8f7440] border border-[#8f7440]/40 font-semibold shadow-2xs hover:bg-[#8f7440]/15 hover:border-[#8f7440]/70 hover:text-[#2c3834]'
                          : 'text-stone-400 hover:text-stone-700 hover:bg-stone-100 border border-transparent'}"
                        title={isModified
                          ? `Transaksi telah diubah ${tx.editCount || 1} kali. Klik untuk melihat riwayat audit lengkap.`
                          : "Belum pernah diubah. Klik untuk melihat riwayat data awal."}
                      >
                        <History class="w-3.5 h-3.5 {isModified ? 'text-[#8f7440]' : 'text-stone-400'}" />
                        {#if isModified}
                          <span class="text-[10px] font-bold text-[#8f7440] flex items-center gap-1">
                            <span>Diedit</span>
                            {#if (tx.editCount || 0) > 1}
                              <span class="text-[9px] px-1 py-0.2 bg-[#8f7440] text-white rounded-full leading-none">
                                {tx.editCount}x
                              </span>
                            {/if}
                          </span>
                          <!-- Indikator Dot Aktif -->
                          <span class="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                            <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-60"></span>
                            <span class="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#8f7440]"></span>
                          </span>
                        {/if}
                      </button>

                      <button
                        onclick={() => openEditModal(tx)}
                        class="p-1 text-stone-500 hover:text-stone-900 hover:bg-stone-100 rounded transition-colors cursor-pointer"
                        title="Edit transaksi"
                      >
                        <Pencil class="w-3.5 h-3.5" />
                      </button>
                      <button
                        onclick={() => openDeleteModal(tx)}
                        class="p-1 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                        title="Hapus transaksi"
                      >
                        <Trash2 class="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {/if}
    </div>
  {/if}
</div>

<!-- ============================================================ -->
<!-- MODAL: TARGET TABUNGAN                                       -->
<!-- ============================================================ -->
{#if showGoalModal}
  <div
    class="fixed inset-0 bg-stone-900/40 flex items-center justify-center p-4 z-50"
  >
    <div
      class="bg-white rounded-xl max-w-sm w-full p-6 space-y-4 shadow-xl border border-stone-200"
    >
      <div class="flex justify-between items-center">
        <h3 class="font-bold text-sm text-stone-900">
          Konfigurasi Target Tabungan
        </h3>
        <button
          onclick={() => (showGoalModal = false)}
          class="text-stone-400 hover:text-stone-600 cursor-pointer"
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      {#if goalErrorMsg}
        <div
          class="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2"
        >
          <AlertCircle class="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
          <span>{goalErrorMsg}</span>
        </div>
      {/if}

      <form onsubmit={handleSaveGoal} class="space-y-3">
        <div>
          <label
            for="gTarget"
            class="block text-xs font-medium text-stone-700 mb-1"
          >
            Target Total Tabungan (Rp)
          </label>
          <CurrencyInput id="gTarget" bind:value={targetInput} required />
        </div>
        <div>
          <label
            for="gCurrent"
            class="block text-xs font-medium text-stone-700 mb-1"
          >
            Saldo Terkumpul Saat Ini (Rp)
          </label>
          <CurrencyInput id="gCurrent" bind:value={currentInput} required />
        </div>
        <div>
          <label
            for="gStart"
            class="block text-xs font-medium text-stone-700 mb-1"
          >
            Tanggal Mulai Menabung
          </label>
          <input
            id="gStart"
            type="date"
            bind:value={startDateInput}
            required
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          />
        </div>
        <div class="flex justify-end space-x-2 pt-2">
          <button
            type="button"
            onclick={() => (showGoalModal = false)}
            class="px-3 py-1.5 text-xs text-stone-600 rounded-lg border border-stone-200 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            class="px-4 py-1.5 text-xs font-semibold text-white bg-stone-900 hover:bg-stone-800 rounded-lg cursor-pointer"
          >
            Simpan Target
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}

<!-- ============================================================ -->
<!-- MODAL: CATAT SETORAN BARU                                    -->
<!-- ============================================================ -->
{#if showTxModal}
  <div
    class="fixed inset-0 bg-stone-900/40 flex items-center justify-center p-4 z-50"
  >
    <div
      class="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl border border-stone-200"
    >
      <div class="flex justify-between items-center">
        <h3 class="font-bold text-sm text-stone-900">
          Catat Setoran / Penyesuaian Nilai
        </h3>
        <button
          onclick={() => (showTxModal = false)}
          class="text-stone-400 hover:text-stone-600 cursor-pointer"
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      {#if txErrorMsg}
        <div
          class="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2"
        >
          <AlertCircle class="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
          <span>{txErrorMsg}</span>
        </div>
      {/if}

      <form onsubmit={handleSaveTx} class="space-y-3.5">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label
              for="txType"
              class="block text-xs font-medium text-stone-700 mb-1"
            >
              Tipe Setoran
            </label>
            <select
              id="txType"
              bind:value={txDepositType}
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 bg-white"
            >
              <option value="mandatory">Cicilan Wajib</option>
              <option value="extra">Pemasukan Lain / Bonus</option>
              <option value="investment_gain">Apresiasi Nilai (Gain)</option>
              <option value="investment_loss">Koreksi Nilai (Loss)</option>
            </select>
          </div>

          <div>
            <label
              for="txInst"
              class="block text-xs font-medium text-stone-700 mb-1"
            >
              Instrumen Aset
            </label>
            <select
              id="txInst"
              bind:value={txInstrument}
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 bg-white"
            >
              <option value="bank">Rekening Bank</option>
              <option value="gold">Emas Batangan</option>
              <option value="mutual_fund">Reksadana</option>
              <option value="deposit">Deposito Bank</option>
              <option value="cash">Tunai / Kas</option>
              <option value="other">Lainnya</option>
            </select>
          </div>
        </div>

        <div>
          <label
            for="txSaver"
            class="block text-xs font-medium text-stone-700 mb-1"
          >
            Pihak yang Menabung
          </label>
          <select
            id="txSaver"
            bind:value={txSaver}
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 bg-white"
          >
            {#each SAVER_OPTIONS as opt}
              <option value={opt}>{opt}</option>
            {/each}
          </select>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label
              for="txM"
              class="block text-xs font-medium text-stone-700 mb-1"
            >
              Tanggal Transaksi
            </label>
            <input
              id="txM"
              type="date"
              bind:value={txMonth}
              required
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            />
          </div>

          <div>
            <label
              for="txA"
              class="block text-xs font-medium text-stone-700 mb-1"
            >
              Nominal Setor (Rp)
            </label>
            <CurrencyInput id="txA" bind:value={txActual} required />
          </div>
        </div>

        <div>
          <label
            for="txN"
            class="block text-xs font-medium text-stone-700 mb-1"
          >
            Catatan Transaksi
          </label>
          <input
            id="txN"
            type="text"
            bind:value={txNotes}
            placeholder="cth. Cicilan 1 Gaji Oktober / Dividen Reksadana"
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          />
        </div>

        <div class="flex justify-end space-x-2 pt-2">
          <button
            type="button"
            onclick={() => (showTxModal = false)}
            class="px-3 py-1.5 text-xs text-stone-600 rounded-lg border border-stone-200 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            class="px-4 py-1.5 text-xs font-semibold text-white bg-stone-900 hover:bg-stone-800 rounded-lg cursor-pointer"
          >
            Simpan Setoran
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}

<!-- ============================================================ -->
<!-- MODAL: EDIT TRANSAKSI (Permintaan #3)                        -->
<!-- ============================================================ -->
{#if showEditModal}
  <div
    class="fixed inset-0 bg-stone-900/40 flex items-center justify-center p-4 z-50"
  >
    <div
      class="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl border border-stone-200"
    >
      <div class="flex justify-between items-center">
        <h3 class="font-bold text-sm text-stone-900">Edit Riwayat Setoran</h3>
        <button
          onclick={() => (showEditModal = false)}
          class="text-stone-400 hover:text-stone-600 cursor-pointer"
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      {#if editTxErrorMsg}
        <div
          class="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2"
        >
          <AlertCircle class="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
          <span>{editTxErrorMsg}</span>
        </div>
      {/if}

      <form onsubmit={handleUpdateTx} class="space-y-3.5">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label
              for="eTxType"
              class="block text-xs font-medium text-stone-700 mb-1"
            >
              Tipe Setoran
            </label>
            <select
              id="eTxType"
              bind:value={editTxDepositType}
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 bg-white"
            >
              <option value="mandatory">Cicilan Wajib</option>
              <option value="extra">Pemasukan Lain / Bonus</option>
              <option value="investment_gain">Apresiasi Nilai (Gain)</option>
              <option value="investment_loss">Koreksi Nilai (Loss)</option>
            </select>
          </div>

          <div>
            <label
              for="eTxInst"
              class="block text-xs font-medium text-stone-700 mb-1"
            >
              Instrumen Aset
            </label>
            <select
              id="eTxInst"
              bind:value={editTxInstrument}
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 bg-white"
            >
              <option value="bank">Rekening Bank</option>
              <option value="gold">Emas Batangan</option>
              <option value="mutual_fund">Reksadana</option>
              <option value="deposit">Deposito Bank</option>
              <option value="cash">Tunai / Kas</option>
              <option value="other">Lainnya</option>
            </select>
          </div>
        </div>

        <div>
          <label
            for="eTxSaver"
            class="block text-xs font-medium text-stone-700 mb-1"
          >
            Pihak yang Menabung
          </label>
          <select
            id="eTxSaver"
            bind:value={editTxSaver}
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 bg-white"
          >
            {#each SAVER_OPTIONS as opt}
              <option value={opt}>{opt}</option>
            {/each}
          </select>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label
              for="eTxM"
              class="block text-xs font-medium text-stone-700 mb-1"
            >
              Tanggal Transaksi
            </label>
            <input
              id="eTxM"
              type="date"
              bind:value={editTxMonth}
              required
              class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
            />
          </div>

          <div>
            <label
              for="eTxA"
              class="block text-xs font-medium text-stone-700 mb-1"
            >
              Nominal Setor (Rp)
            </label>
            <CurrencyInput id="eTxA" bind:value={editTxActual} required />
          </div>
        </div>

        <div>
          <label
            for="eTxN"
            class="block text-xs font-medium text-stone-700 mb-1"
          >
            Catatan
          </label>
          <input
            id="eTxN"
            type="text"
            bind:value={editTxNotes}
            class="w-full px-3 py-2 text-xs rounded-lg border border-stone-300"
          />
        </div>

        <div class="flex justify-end space-x-2 pt-2">
          <button
            type="button"
            onclick={() => (showEditModal = false)}
            class="px-3 py-1.5 text-xs text-stone-600 rounded-lg border border-stone-200 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            class="px-4 py-1.5 text-xs font-semibold text-white bg-stone-900 hover:bg-stone-800 rounded-lg cursor-pointer"
          >
            Simpan Perubahan
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}

<!-- ============================================================ -->
<!-- MODAL: KONFIRMASI HAPUS TRANSAKSI (Permintaan #3)           -->
<!-- ============================================================ -->
{#if showDeleteModal && deletingTx}
  <div
    class="fixed inset-0 bg-stone-900/40 flex items-center justify-center p-4 z-50"
  >
    <div
      class="bg-white rounded-xl max-w-sm w-full p-6 space-y-4 shadow-xl border border-stone-200"
    >
      <div
        class="w-10 h-10 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center mx-auto"
      >
        <Trash2 class="w-5 h-5" />
      </div>
      <div class="text-center space-y-1">
        <h3 class="font-bold text-sm text-stone-900">
          Hapus Transaksi Tabungan?
        </h3>
        <p class="text-xs text-stone-500">
          Setoran sebesar <strong
            >{formatRupiah(deletingTx.actualAmount)}</strong
          >
          pada tanggal{" "}
          <strong>
            {new Date(deletingTx.transactionMonth).toLocaleDateString("id-ID", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </strong>{" "}
          akan dihapus dan saldo tabungan terkumpul akan dihitung ulang secara otomatis.
        </p>
      </div>

      <div class="flex justify-end space-x-2 pt-2">
        <button
          type="button"
          onclick={() => {
            showDeleteModal = false;
            deletingTx = null;
          }}
          class="w-1/2 py-2 text-xs font-medium text-stone-600 rounded-lg border border-stone-200 cursor-pointer hover:bg-stone-50"
        >
          Batal
        </button>
        <button
          type="button"
          disabled={isSubmitting}
          onclick={confirmDeleteTx}
          class="w-1/2 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer"
        >
          Hapus Transaksi
        </button>
      </div>
    </div>
  </div>
{/if}

<!-- ============================================================ -->
<!-- MODAL: RIWAYAT PERUBAHAN & AUDIT TRAIL TRANSAKSI             -->
<!-- ============================================================ -->
{#if showHistoryModal}
  <div
    class="fixed inset-0 bg-[#15211b]/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto"
    role="dialog"
    aria-modal="true"
  >
    <div
      class="bg-[#fefefe] rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-2xl border border-[#8f7440]/20 max-h-[90vh] flex flex-col"
    >
      <!-- Header Modal -->
      <div class="flex items-start justify-between pb-3 border-b border-stone-200">
        <div class="flex items-center gap-3">
          <div
            class="w-10 h-10 rounded-xl bg-[#faf6ed] text-[#8f7440] flex items-center justify-center border border-[#8f7440]/30 shadow-xs"
          >
            <History class="w-5 h-5" />
          </div>
          <div>
            <h3 class="font-bold text-base text-[#2c3834]">
              Riwayat Perubahan Transaksi
            </h3>
            {#if selectedTxForHistory}
              <p class="text-xs text-stone-500">
                Setoran <strong class="text-stone-800">{formatRupiah(selectedTxForHistory.actualAmount)}</strong> • {new Date(
                  selectedTxForHistory.transactionMonth
                ).toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </p>
            {/if}
          </div>
        </div>
        <button
          type="button"
          onclick={() => {
            showHistoryModal = false;
            selectedTxForHistory = null;
            txHistoryData = null;
          }}
          class="p-1.5 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-lg cursor-pointer transition-colors"
          title="Tutup riwayat"
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Content Area -->
      <div class="flex-1 overflow-y-auto pr-1 space-y-4">
        {#if historyLoading}
          <div class="py-12 flex flex-col items-center justify-center text-center space-y-3">
            <div
              class="w-8 h-8 border-3 border-[#8f7440]/30 border-t-[#8f7440] rounded-full animate-spin"
            ></div>
            <p class="text-xs text-stone-500 font-medium">
              Memuat data riwayat perubahan & audit trail...
            </p>
          </div>
        {:else if historyErrorMsg}
          <div
            class="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2"
          >
            <AlertCircle class="w-4 h-4 shrink-0" />
            <span>{historyErrorMsg}</span>
          </div>
        {:else if txHistoryData}
          {@const updateLogs = txHistoryData.logs.filter(
            (l) => l.action === "savings_transaction.update"
          )}
          {@const createLog = txHistoryData.logs.find(
            (l) => l.action === "savings_transaction.create"
          )}

          <!-- Ringkasan Log Status -->
          <div
            class="bg-[#faf6ed] rounded-xl p-3.5 border border-[#8f7440]/25 flex flex-wrap items-center justify-between gap-2.5 text-xs"
          >
            <div class="flex items-center gap-2">
              <span class="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#8f7440] text-white text-[11px] font-bold">
                {updateLogs.length}
              </span>
              <span class="text-[#2c3834] font-medium">
                {#if updateLogs.length === 0}
                  Transaksi belum pernah diedit
                {:else}
                  Total {updateLogs.length} kali perubahan tercatat
                {/if}
              </span>
            </div>
            <div class="text-[11px] text-stone-500 font-mono">
              ID: {txHistoryData.transaction.id}
            </div>
          </div>

          <!-- Timeline Perubahan -->
          <div class="relative pl-7 space-y-6 before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-stone-200">
            <!-- 1. Daftar Perubahan Edit (Newest First) -->
            {#each updateLogs as log, idx}
              {@const revNumber = updateLogs.length - idx}
              {@const parsedUa = parseUserAgent(log.userAgent)}
              {@const diffs = getFieldDiffs(log.oldValues, log.newValues)}

              <div class="relative group">
                <!-- Marker Icon -->
                <div
                  class="absolute -left-7 top-1 w-6 h-6 rounded-full bg-[#2c3834] text-white flex items-center justify-center text-[10px] font-bold border-2 border-white shadow-xs"
                >
                  {revNumber}
                </div>

                <!-- Kartu Log Detail -->
                <div
                  class="bg-white rounded-xl border border-stone-200/90 p-4 shadow-xs space-y-3 hover:border-[#8f7440]/40 transition-colors"
                >
                  <!-- Baris Header Revisi -->
                  <div
                    class="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-stone-100 text-xs"
                  >
                    <div class="flex items-center gap-2">
                      <span
                        class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#faf6ed] text-[#8f7440] border border-[#8f7440]/30"
                      >
                        Perubahan #{revNumber}
                      </span>
                      <span class="text-stone-400">•</span>
                      <div class="inline-flex items-center gap-1 text-stone-600 text-[11px]">
                        <Clock class="w-3.5 h-3.5 text-stone-400" />
                        <span>
                          {new Date(log.createdAt).toLocaleString("id-ID", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                            second: "2-digit",
                          })} WIB
                        </span>
                      </div>
                    </div>

                    <div class="inline-flex items-center gap-1.5 text-stone-700 text-xs">
                      <User class="w-3.5 h-3.5 text-stone-400" />
                      <span class="font-semibold">{log.userName || "Pengguna"}</span>
                      {#if log.userEmail}
                        <span class="text-[10px] text-stone-400">({log.userEmail})</span>
                      {/if}
                    </div>
                  </div>

                  <!-- Info Audit IP & Perangkat (Device) -->
                  <div
                    class="p-2.5 rounded-lg bg-[#faf6ed]/60 border border-[#8f7440]/15 space-y-2 text-xs"
                  >
                    <div class="flex flex-wrap items-center gap-2">
                      <!-- IP Address Badge -->
                      <div
                        class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-stone-200 font-mono text-[11px] text-stone-800 shadow-2xs"
                      >
                        <Globe class="w-3.5 h-3.5 text-[#8f7440]" />
                        <span>IP: <strong>{log.ipAddress || "127.0.0.1"}</strong></span>
                      </div>

                      <!-- Perangkat / Device Badge -->
                      <div
                        class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-stone-200 text-[11px] text-stone-800 shadow-2xs"
                      >
                        {#if parsedUa.deviceType === "Mobile"}
                          <Smartphone class="w-3.5 h-3.5 text-sky-600" />
                        {:else if parsedUa.deviceType === "Tablet"}
                          <Tablet class="w-3.5 h-3.5 text-amber-600" />
                        {:else}
                          <Monitor class="w-3.5 h-3.5 text-emerald-600" />
                        {/if}
                        <span class="font-medium">{parsedUa.summary}</span>
                      </div>
                    </div>

                    <!-- User Agent Raw Dropdown -->
                    <details class="text-[11px] text-stone-500 cursor-pointer pt-1 border-t border-stone-200/50">
                      <summary class="hover:text-stone-800 select-none font-medium text-[10px]">
                        Detail User-Agent & Header Perangkat
                      </summary>
                      <div
                        class="mt-1.5 p-2 bg-stone-100/90 rounded text-[10px] font-mono break-all text-stone-700 select-all border border-stone-200/60"
                      >
                        {log.userAgent || "Tidak ada User-Agent tercatat"}
                      </div>
                    </details>
                  </div>

                  <!-- Komparasi Perubahan (Field Diff) -->
                  <div class="space-y-1.5">
                    <div class="text-[10px] font-bold text-stone-500 uppercase tracking-wider">
                      Detail Perubahan Nilai:
                    </div>
                    {#if diffs.length > 0}
                      <div class="space-y-1.5">
                        {#each diffs as diff}
                          <div
                            class="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-2 p-2 rounded-lg bg-stone-50/80 border border-stone-200 text-xs"
                          >
                            <span class="font-medium text-stone-700 shrink-0">
                              {diff.label}:
                            </span>
                            <div class="flex items-center gap-1.5 flex-wrap">
                              <span
                                class="line-through text-rose-700 bg-rose-50 px-2 py-0.5 rounded text-[11px] border border-rose-200"
                              >
                                {diff.oldFormatted}
                              </span>
                              <ArrowRight class="w-3 h-3 text-stone-400 shrink-0" />
                              <span
                                class="font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded text-[11px] border border-emerald-200"
                              >
                                {diff.newFormatted}
                              </span>
                            </div>
                          </div>
                        {/each}
                      </div>
                    {:else}
                      <div class="text-[11px] text-stone-400 italic bg-stone-50 p-2 rounded-lg border border-stone-200">
                        Pembaruan transaksi tercatat tanpa perubahan pada data utama.
                      </div>
                    {/if}
                  </div>
                </div>
              </div>
            {/each}

            <!-- 2. Titik Pencatatan Awal Transaksi (Original Creation) -->
            <div class="relative group">
              <!-- Marker Icon Creation -->
              <div
                class="absolute -left-7 top-1 w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold border-2 border-white shadow-xs"
              >
                <CheckCircle2 class="w-3.5 h-3.5" />
              </div>

              <!-- Kartu Pencatatan Awal -->
              <div
                class="bg-stone-50/70 rounded-xl border border-stone-200 p-4 space-y-2.5 text-xs text-stone-600"
              >
                <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-stone-200/70">
                  <div class="flex items-center gap-2">
                    <span
                      class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200"
                    >
                      Pencatatan Pertama
                    </span>
                    <span class="text-stone-400">•</span>
                    <div class="inline-flex items-center gap-1 text-stone-600 text-[11px]">
                      <Clock class="w-3.5 h-3.5 text-stone-400" />
                      <span>
                        {new Date(txHistoryData.transaction.createdAt).toLocaleString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })} WIB
                      </span>
                    </div>
                  </div>

                  <div class="inline-flex items-center gap-1.5 text-stone-700">
                    <User class="w-3.5 h-3.5 text-stone-400" />
                    <span>Dicatat oleh: <strong>{txHistoryData.transaction.creatorName || "Pengguna"}</strong></span>
                  </div>
                </div>

                <!-- Info Perangkat saat dibuat jika ada log create -->
                {#if createLog}
                  {@const cUa = parseUserAgent(createLog.userAgent)}
                  <div class="flex flex-wrap items-center gap-2 pt-0.5">
                    <div
                      class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-stone-200 font-mono text-[10px] text-stone-700"
                    >
                      <Globe class="w-3 h-3 text-[#8f7440]" />
                      <span>IP: {createLog.ipAddress || "127.0.0.1"}</span>
                    </div>
                    <div
                      class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-stone-200 text-[10px] text-stone-700"
                    >
                      <Monitor class="w-3 h-3 text-stone-500" />
                      <span>{cUa.summary}</span>
                    </div>
                  </div>
                {/if}

                <!-- Nilai Awal Transaksi -->
                <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px]">
                  <div class="p-2 rounded bg-white border border-stone-200">
                    <span class="text-[10px] text-stone-400 block">Nominal</span>
                    <strong class="text-stone-800">{formatRupiah(txHistoryData.transaction.actualAmount)}</strong>
                  </div>
                  <div class="p-2 rounded bg-white border border-stone-200">
                    <span class="text-[10px] text-stone-400 block">Instrumen</span>
                    <span class="text-stone-800 font-medium">
                      {instrumentLabels[txHistoryData.transaction.instrument] || txHistoryData.transaction.instrument}
                    </span>
                  </div>
                  <div class="p-2 rounded bg-white border border-stone-200">
                    <span class="text-[10px] text-stone-400 block">Pihak Penabung</span>
                    <span class="text-stone-800 font-medium truncate block">
                      {txHistoryData.transaction.saver || "Mempelai Bersama"}
                    </span>
                  </div>
                  <div class="p-2 rounded bg-white border border-stone-200">
                    <span class="text-[10px] text-stone-400 block">Tipe Setoran</span>
                    <span class="text-stone-800 font-medium">
                      {depositTypeBadges[txHistoryData.transaction.depositType]?.label || txHistoryData.transaction.depositType}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        {/if}
      </div>

      <!-- Footer Modal -->
      <div class="pt-3 border-t border-stone-200 flex justify-end">
        <button
          type="button"
          onclick={() => {
            showHistoryModal = false;
            selectedTxForHistory = null;
            txHistoryData = null;
          }}
          class="px-5 py-2 text-xs font-semibold text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-lg cursor-pointer transition-colors"
        >
          Tutup
        </button>
      </div>
    </div>
  </div>
{/if}

<!-- ============================================================ -->
<!-- MODAL: RIWAYAT TRANSAKSI DIHAPUS (ARSIP & PEMULIHAN)        -->
<!-- ============================================================ -->
{#if showDeletedModal}
  <div
    class="fixed inset-0 bg-[#15211b]/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto"
    role="dialog"
    aria-modal="true"
  >
    <div
      class="bg-[#fefefe] rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-2xl border border-rose-200/60 max-h-[90vh] flex flex-col"
    >
      <!-- Header Modal -->
      <div class="flex items-start justify-between pb-3 border-b border-stone-200">
        <div class="flex items-center gap-3">
          <div
            class="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center border border-rose-200 shadow-xs"
          >
            <Trash2 class="w-5 h-5" />
          </div>
          <div>
            <h3 class="font-bold text-base text-[#2c3834]">
              Riwayat Transaksi yang Dihapus
            </h3>
            <p class="text-xs text-stone-500">
              Audit log arsip transaksi yang pernah dihapus dari portofolio tabungan.
            </p>
          </div>
        </div>
        <button
          type="button"
          onclick={() => {
            showDeletedModal = false;
          }}
          class="p-1.5 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-lg cursor-pointer transition-colors"
          title="Tutup riwayat"
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Content Area -->
      <div class="flex-1 overflow-y-auto pr-1 space-y-3.5">
        {#if deletedLoading}
          <div class="py-12 flex flex-col items-center justify-center text-center space-y-3">
            <div
              class="w-8 h-8 border-3 border-rose-300 border-t-rose-600 rounded-full animate-spin"
            ></div>
            <p class="text-xs text-stone-500 font-medium">
              Memuat riwayat transaksi yang dihapus...
            </p>
          </div>
        {:else if deletedErrorMsg}
          <div
            class="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2"
          >
            <AlertCircle class="w-4 h-4 shrink-0" />
            <span>{deletedErrorMsg}</span>
          </div>
        {:else if deletedLogs.length === 0}
          <div class="py-12 text-center space-y-2">
            <ShieldCheck class="w-10 h-10 text-emerald-600 mx-auto opacity-70" />
            <div class="font-bold text-stone-800 text-sm">Tidak Ada Transaksi yang Dihapus</div>
            <p class="text-xs text-stone-500 max-w-sm mx-auto">
              Semua transaksi tabungan yang pernah dibuat masih tersimpan rapi dan aktif di portofolio tabungan Anda.
            </p>
          </div>
        {:else}
          <div class="text-xs text-stone-500 font-medium mb-1">
            Ditemukan {deletedLogs.length} transaksi yang pernah dihapus:
          </div>
          {#each deletedLogs as log}
            {@const parsedUa = parseUserAgent(log.userAgent)}
            {@const old = log.oldValues || {}}
            <div
              class="bg-white rounded-xl border border-rose-100/90 hover:border-rose-300 p-4 shadow-xs space-y-3 transition-colors"
            >
              <!-- Header Card -->
              <div class="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-stone-100 text-xs">
                <div class="flex items-center gap-2">
                  <span class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                    Dihapus
                  </span>
                  <span class="text-stone-400">•</span>
                  <div class="inline-flex items-center gap-1 text-stone-600 text-[11px]">
                    <Clock class="w-3.5 h-3.5 text-stone-400" />
                    <span>
                      {new Date(log.createdAt).toLocaleString("id-ID", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })} WIB
                    </span>
                  </div>
                </div>

                <div class="inline-flex items-center gap-1.5 text-stone-700 text-xs">
                  <User class="w-3.5 h-3.5 text-stone-400" />
                  <span>Dihapus oleh: <strong>{log.userName || "Pengguna"}</strong></span>
                  {#if log.userEmail}
                    <span class="text-[10px] text-stone-400">({log.userEmail})</span>
                  {/if}
                </div>
              </div>

              <!-- Info Audit IP & Perangkat (Device) -->
              <div class="p-2.5 rounded-lg bg-stone-50 border border-stone-200/80 space-y-1.5 text-xs">
                <div class="flex flex-wrap items-center gap-2">
                  <div class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-white border border-stone-200 font-mono text-[11px] text-stone-800">
                    <Globe class="w-3 h-3 text-[#8f7440]" />
                    <span>IP: <strong>{log.ipAddress || "127.0.0.1"}</strong></span>
                  </div>

                  <div class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-white border border-stone-200 text-[11px] text-stone-800">
                    {#if parsedUa.deviceType === "Mobile"}
                      <Smartphone class="w-3 h-3 text-sky-600" />
                    {:else if parsedUa.deviceType === "Tablet"}
                      <Tablet class="w-3 h-3 text-amber-600" />
                    {:else}
                      <Monitor class="w-3 h-3 text-emerald-600" />
                    {/if}
                    <span>{parsedUa.summary}</span>
                  </div>
                </div>

                <details class="text-[11px] text-stone-500 cursor-pointer pt-1 border-t border-stone-200/60">
                  <summary class="hover:text-stone-800 select-none text-[10px] font-medium">Detail User-Agent</summary>
                  <div class="mt-1 p-2 bg-stone-100 rounded text-[10px] font-mono break-all text-stone-700 select-all border border-stone-200/60">
                    {log.userAgent || "Tidak ada User-Agent"}
                  </div>
                </details>
              </div>

              <!-- Snapshot Data Transaksi Asli yang Dihapus -->
              <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] p-2.5 bg-rose-50/40 rounded-lg border border-rose-100">
                <div>
                  <span class="text-[10px] text-stone-500 block">Nominal Terhapus</span>
                  <strong class="text-rose-700 text-xs">{formatRupiah(old.actualAmount || 0)}</strong>
                </div>
                <div>
                  <span class="text-[10px] text-stone-500 block">Tanggal / Bulan</span>
                  <span class="text-stone-800 font-medium">
                    {old.transactionMonth
                      ? new Date(old.transactionMonth).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })
                      : "-"}
                  </span>
                </div>
                <div>
                  <span class="text-[10px] text-stone-500 block">Pihak Penabung</span>
                  <span class="text-stone-800 font-medium truncate block">
                    {old.saver || "Mempelai Bersama"}
                  </span>
                </div>
                <div>
                  <span class="text-[10px] text-stone-500 block">Instrumen Aset</span>
                  <span class="text-stone-800 font-medium">
                    {instrumentLabels[old.instrument] || old.instrument || "Bank"}
                  </span>
                </div>
              </div>

              {#if old.notes}
                <div class="text-[11px] text-stone-600 px-1">
                  <span class="font-medium text-stone-500">Catatan:</span> {old.notes}
                </div>
              {/if}

              <!-- Tombol Pulihkan (Restore) -->
              <div class="flex justify-end pt-1">
                <button
                  type="button"
                  disabled={restoringLogId === log.id}
                  onclick={() => handleRestoreTx(log.id)}
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-lg cursor-pointer transition-colors disabled:opacity-50"
                >
                  <RotateCcw class="w-3.5 h-3.5 {restoringLogId === log.id ? 'animate-spin' : ''}" />
                  <span>{restoringLogId === log.id ? "Memulihkan..." : "Pulihkan Transaksi"}</span>
                </button>
              </div>
            </div>
          {/each}
        {/if}
      </div>

      <!-- Footer Modal -->
      <div class="pt-3 border-t border-stone-200 flex justify-end">
        <button
          type="button"
          onclick={() => {
            showDeletedModal = false;
          }}
          class="px-5 py-2 text-xs font-semibold text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-lg cursor-pointer transition-colors"
        >
          Tutup
        </button>
      </div>
    </div>
  </div>
{/if}


