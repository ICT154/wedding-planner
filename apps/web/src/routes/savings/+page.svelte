<script lang="ts">
  import { formatRupiah } from "@wedding/shared-utils";
  import { invalidateAll } from "$app/navigation";
  import { softReveal } from "$lib/utils/motion";
  import PageHeader from "$lib/components/ui/PageHeader.svelte";
  import HelpHint from "$lib/components/ui/HelpHint.svelte";
  import ToastBanner from "$lib/components/ui/ToastBanner.svelte";
  import ConfirmDialog from "$lib/components/ui/ConfirmDialog.svelte";
  import StateView from "$lib/components/ui/StateView.svelte";
  import SavingsChart from "$lib/components/savings/SavingsChart.svelte";
  import SavingsTransactions from "$lib/components/savings/SavingsTransactions.svelte";
  import SavingsModals from "$lib/components/savings/SavingsModals.svelte";
  import Plus from "lucide-svelte/icons/plus";
  import Settings from "lucide-svelte/icons/settings";
  import CheckCircle2 from "lucide-svelte/icons/check-circle-2";
  import TrendingUp from "lucide-svelte/icons/trending-up";
  import Wallet from "lucide-svelte/icons/wallet";
  import Users from "lucide-svelte/icons/users";
  import List from "lucide-svelte/icons/list";

  let { data } = $props();
  const goalData = $derived(data.goalData);

  const SAVER_OPTIONS = [
    "Mempelai Bersama (CPP & CPW)",
    "Mempelai Pria (CPP)",
    "Mempelai Wanita (CPW)",
    "Keluarga Pria",
    "Keluarga Wanita",
    "Lainnya",
  ] as const;

  let activeTab = $state<"target" | "wallets" | "history">("target");
  let feedbackMsg = $state("");
  let feedbackTone: "success" | "error" = $state("success");

  // Modals state
  let showGoalModal = $state(false);
  let showTxModal = $state(false);
  let showEditModal = $state(false);
  let showHistoryModal = $state(false);
  let showDeletedModal = $state(false);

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

  // History & Deleted State
  let historyLoading = $state(false);
  let historyErrorMsg = $state("");
  let txHistoryData = $state<any>(null);

  let deletedLoading = $state(false);
  let deletedErrorMsg = $state("");
  let deletedLogs = $state<any[]>([]);
  let restoringLogId = $state<string | null>(null);

  // Goal Form
  let targetInput = $state(100000000);
  let currentInput = $state(10000000);
  let startDateInput = $state(new Date().toISOString().split("T")[0]);
  let goalErrorMsg = $state("");

  // Create Tx Form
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

  // Edit Tx Form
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

  let activeMonthFilter = $state(new Date().toISOString().slice(0, 7));
  let tableFilterType = $state<string>("all");
  let tableFilterInstrument = $state<string>("all");
  let tableFilterSaver = $state<string>("all");
  let isSubmitting = $state(false);

  const instrumentLabels: Record<string, string> = {
    bank: "Rekening Bank",
    gold: "Emas Batangan",
    mutual_fund: "Reksadana",
    deposit: "Deposito",
    cash: "Uang Tunai",
    other: "Lainnya",
  };

  const depositTypeBadges: Record<string, { label: string; class: string }> = {
    mandatory: {
      label: "Tabungan Rutin",
      class: "bg-stone-100 text-stone-800 border-stone-200",
    },
    extra: {
      label: "Tambahan / Bonus",
      class: "bg-emerald-50 text-emerald-900 border-emerald-200",
    },
    investment_gain: {
      label: "Kenaikan Nilai",
      class: "bg-teal-50 text-teal-900 border-teal-200",
    },
    investment_loss: {
      label: "Penurunan Nilai",
      class: "bg-rose-50 text-rose-900 border-rose-200",
    },
  };

  // Portfolio calculation
  const portfolio = $derived.by(() => {
    if (!goalData?.transactions) {
      return { total: 0, items: [], targetPercent: 0, remainingTarget: 0 };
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

    const total = Object.values(balances).reduce((sum, v) => sum + Math.max(0, v), 0);
    const target = goalData?.goal?.savingsTarget || 0;
    const targetPercent = target > 0 ? Math.min(100, Math.round((total / target) * 100)) : 0;
    const remainingTarget = Math.max(0, target - total);

    const items = ["bank", "mutual_fund", "gold", "deposit", "cash", "other"]
      .map((key) => {
        const amount = Math.max(0, balances[key] || 0);
        const percentage = total > 0 ? Math.round((amount / total) * 100) : 0;
        return { key, label: instrumentLabels[key], amount, percentage };
      })
      .filter((it) => it.amount > 0 || it.key !== "other");

    return { total, items, targetPercent, remainingTarget };
  });

  // Saver Breakdown
  const saverBreakdown = $derived.by(() => {
    if (!goalData?.transactions) return { items: [], total: 0 };
    const stats: Record<string, { total: number; count: number }> = {};
    for (const opt of SAVER_OPTIONS) stats[opt] = { total: 0, count: 0 };

    for (const tx of goalData.transactions) {
      const saver = tx.saver || "Mempelai Bersama (CPP & CPW)";
      if (!stats[saver]) stats[saver] = { total: 0, count: 0 };
      const amt = Number(tx.actualAmount) || 0;
      stats[saver].total += tx.depositType === "investment_loss" ? -amt : amt;
      stats[saver].count += 1;
    }

    const totalNet = portfolio.total;
    const items = Object.entries(stats)
      .map(([name, d]) => ({
        name,
        amount: Math.max(0, d.total),
        count: d.count,
        percentage: totalNet > 0 ? Math.round((Math.max(0, d.total) / totalNet) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    return { items, total: totalNet };
  });

  // Monthly Tracker
  const monthlyTracker = $derived.by(() => {
    if (!goalData?.goal) return null;
    const monthsRemaining = Math.max(1, goalData.calculation?.monthsRemaining ?? 1);
    const target = goalData.goal.savingsTarget || 0;
    const remainingToSave = Math.max(0, target - portfolio.total);
    const targetWajib = Math.ceil(remainingToSave / monthsRemaining);

    const allTxs = goalData.transactions || [];
    const monthTxs = allTxs.filter((t: any) => {
      const d =
        typeof t.transactionMonth === "string"
          ? t.transactionMonth.slice(0, 7)
          : new Date(t.transactionMonth).toISOString().slice(0, 7);
      return d === activeMonthFilter;
    });

    const mandatoryTxs = monthTxs.filter((t: any) => t.depositType === "mandatory");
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

    return {
      targetWajib,
      mandatoryDeposited,
      mandatoryRemaining,
      isFulfilled,
      percent,
      extraDeposited,
      mandatoryTxsCount: mandatoryTxs.length,
    };
  });

  // Chart Data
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
      if (timeline.length > 60) break;
    }
    if (timeline.length < 2) timeline.push(`${curY}-${String(curM).padStart(2, "0")}`);

    const totalTarget = goalData.goal.savingsTarget || 100000000;
    const avgMonthly =
      goalData.calculation?.averageMonthlySaving ||
      goalData.goal.monthlyTarget ||
      6000000;

    let latestTxMonth = startStr;
    for (const t of allTxs) {
      const d =
        typeof t.transactionMonth === "string"
          ? t.transactionMonth.slice(0, 7)
          : new Date(t.transactionMonth).toISOString().slice(0, 7);
      if (d > latestTxMonth) latestTxMonth = d;
    }

    const svgWidth = 840;
    const svgHeight = 280;
    const padLeft = 70;
    const padRight = 30;
    const padTop = 25;
    const padBottom = 45;
    const plotWidth = svgWidth - padLeft - padRight;
    const plotHeight = svgHeight - padTop - padBottom;

    let runningActual = 0;
    const points = timeline.map((mStr, idx) => {
      const [y, m] = mStr.split("-").map(Number);
      const monthLabel = new Date(y, m - 1, 1).toLocaleDateString("id-ID", {
        month: "short",
        year: "2-digit",
      });
      const idealVal = Math.round((totalTarget / (timeline.length - 1)) * idx);
      let actualVal: number | null = null;
      let projectedVal: number | null = null;

      if (mStr <= latestTxMonth) {
        const computed = allTxs
          .filter((t: any) => {
            const d =
              typeof t.transactionMonth === "string"
                ? t.transactionMonth.slice(0, 7)
                : new Date(t.transactionMonth).toISOString().slice(0, 7);
            return d <= mStr;
          })
          .reduce((sum: number, t: any) => {
            const amt = Number(t.actualAmount) || 0;
            return t.depositType === "investment_loss" ? sum - amt : sum + amt;
          }, 0);
        actualVal = computed;
        runningActual = computed;
      } else {
        const latestIdx = Math.max(0, timeline.indexOf(latestTxMonth));
        projectedVal = Math.round(runningActual + avgMonthly * (idx - latestIdx));
      }
      if (mStr === latestTxMonth) projectedVal = actualVal;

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

    const allVals = points.flatMap((p) => [p.idealVal, p.actualVal ?? 0, p.projectedVal ?? 0]);
    const maxVal = Math.max(totalTarget, ...allVals) * 1.08;
    const getY = (val: number) => padTop + plotHeight - (val / maxVal) * plotHeight;

    const idealPath = points
      .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${getY(p.idealVal).toFixed(1)}`)
      .join(" ");
    const actualPoints = points.filter((p) => p.actualVal !== null);
    const actualPath = actualPoints
      .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${getY(p.actualVal!).toFixed(1)}`)
      .join(" ");
    let actualAreaPath = "";
    if (actualPoints.length > 0) {
      const bottomY = padTop + plotHeight;
      actualAreaPath = `${actualPath} L ${actualPoints[actualPoints.length - 1].x.toFixed(1)} ${bottomY.toFixed(1)} L ${actualPoints[0].x.toFixed(1)} ${bottomY.toFixed(1)} Z`;
    }
    const projPoints = points.filter((p) => p.projectedVal !== null);
    const projectedPath = projPoints
      .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${getY(p.projectedVal!).toFixed(1)}`)
      .join(" ");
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
      idealPath,
      actualPath,
      actualAreaPath,
      projectedPath,
      gridTiers,
      getY,
    };
  });

  // Filtered Transactions (latest first)
  const filteredTransactions = $derived.by(() => {
    if (!goalData?.transactions) return [];
    return [...goalData.transactions]
      .filter((tx: any) => {
        if (tableFilterType !== "all" && tx.depositType !== tableFilterType) return false;
        if (tableFilterInstrument !== "all" && tx.instrument !== tableFilterInstrument)
          return false;
        if (
          tableFilterSaver !== "all" &&
          (tx.saver || "Mempelai Bersama (CPP & CPW)") !== tableFilterSaver
        )
          return false;
        return true;
      })
      .sort(
        (a: any, b: any) =>
          new Date(b.transactionMonth).getTime() - new Date(a.transactionMonth).getTime(),
      );
  });

  function openGoalSetupModal() {
    if (goalData?.goal) {
      targetInput = goalData.goal.savingsTarget;
      currentInput =
        portfolio.total > 0 ? portfolio.total : goalData.goal.currentSavings;
      if (goalData.goal.startDate) {
        startDateInput =
          typeof goalData.goal.startDate === "string"
            ? goalData.goal.startDate.split("T")[0]
            : new Date(goalData.goal.startDate).toISOString().split("T")[0];
      }
    }
    goalErrorMsg = "";
    showGoalModal = true;
  }

  function openAddTxModal() {
    txTarget = monthlyTracker?.targetWajib || 6000000;
    txActual = monthlyTracker
      ? monthlyTracker.mandatoryRemaining > 0
        ? monthlyTracker.mandatoryRemaining
        : 2000000
      : 6000000;
    txDepositType =
      monthlyTracker && monthlyTracker.isFulfilled ? "extra" : "mandatory";
    txInstrument = "bank";
    txNotes = "";
    txMonth = new Date().toISOString().split("T")[0];
    txErrorMsg = "";
    showTxModal = true;
  }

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
        feedbackTone = "success";
        feedbackMsg = "Target tabungan berhasil disimpan.";
        await invalidateAll();
      } else {
        goalErrorMsg =
          json?.error?.message ||
          json?.error?.details?.[0]?.message ||
          "Gagal menyimpan target tabungan.";
      }
    } catch (err: any) {
      goalErrorMsg = err?.message || "Terjadi kesalahan saat menyimpan.";
    } finally {
      isSubmitting = false;
    }
  }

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
        feedbackTone = "success";
        feedbackMsg = "Catatan tabungan berhasil ditambahkan.";
        await invalidateAll();
      } else {
        txErrorMsg =
          json?.error?.message ||
          json?.error?.details?.[0]?.message ||
          "Gagal mencatat tabungan.";
      }
    } catch (err: any) {
      txErrorMsg = err?.message || "Terjadi kesalahan koneksi.";
    } finally {
      isSubmitting = false;
    }
  }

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
        feedbackTone = "success";
        feedbackMsg = "Catatan tabungan berhasil diperbarui.";
        await invalidateAll();
      } else {
        editTxErrorMsg =
          json?.error?.message ||
          json?.error?.details?.[0]?.message ||
          "Gagal memperbarui catatan.";
      }
    } catch (err: any) {
      editTxErrorMsg = err?.message || "Terjadi kesalahan koneksi.";
    } finally {
      isSubmitting = false;
    }
  }

  function handleDeleteTx(tx: any) {
    askConfirm(
      "Hapus catatan tabungan ini?",
      `Nominal ${formatRupiah(tx.actualAmount)} akan dipindahkan ke arsip terhapus dan bisa dipulihkan kapan saja.`,
      "danger",
      "Ya, Hapus",
      async () => {
        const res = await fetch(
          `/api/weddings/${data.weddingId}/savings/transactions/${tx.id}`,
          { method: "DELETE" },
        );
        if (res.ok) {
          feedbackTone = "success";
          feedbackMsg = "Catatan tabungan dipindahkan ke arsip terhapus.";
          await invalidateAll();
        } else {
          feedbackTone = "error";
          feedbackMsg = "Gagal menghapus catatan tabungan.";
        }
      },
    );
  }

  async function openHistoryModal(tx: any) {
    showHistoryModal = true;
    historyLoading = true;
    historyErrorMsg = "";
    txHistoryData = null;
    try {
      const res = await fetch(
        `/api/weddings/${data.weddingId}/savings/transactions/${tx.id}/history`,
      );
      const json = await res.json().catch(() => null);
      if (res.ok && json?.data) {
        txHistoryData = json.data;
      } else {
        historyErrorMsg = json?.error?.message || "Gagal memuat riwayat.";
      }
    } catch (err: any) {
      historyErrorMsg = err?.message || "Terjadi kesalahan saat memuat riwayat.";
    } finally {
      historyLoading = false;
    }
  }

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
        deletedErrorMsg = json?.error?.message || "Gagal memuat arsip.";
      }
    } catch (err: any) {
      deletedErrorMsg = err?.message || "Terjadi kesalahan koneksi.";
    } finally {
      deletedLoading = false;
    }
  }

  function handleRestoreTx(logId: string) {
    askConfirm(
      "Pulihkan catatan tabungan?",
      "Catatan ini akan dikembalikan ke daftar tabungan aktif dan ikut dihitung ke total saldo.",
      "primary",
      "Ya, Pulihkan",
      async () => {
        restoringLogId = logId;
        try {
          const res = await fetch(
            `/api/weddings/${data.weddingId}/savings/deleted/${logId}/restore`,
            { method: "POST" },
          );
          if (res.ok) {
            deletedLogs = deletedLogs.filter((l) => l.id !== logId);
            feedbackTone = "success";
            feedbackMsg = "Catatan tabungan berhasil dipulihkan.";
            await invalidateAll();
          } else {
            const json = await res.json().catch(() => null);
            feedbackTone = "error";
            feedbackMsg = json?.error?.message || "Gagal memulihkan catatan.";
          }
        } finally {
          restoringLogId = null;
        }
      },
    );
  }

  function getFieldDiffs(oldVal: any, newVal: any) {
    if (!oldVal && !newVal) return [];
    const diffs: Array<{ label: string; oldFormatted: string; newFormatted: string }> = [];
    if (oldVal?.actualAmount !== undefined && newVal?.actualAmount !== undefined && Number(oldVal.actualAmount) !== Number(newVal.actualAmount)) {
      diffs.push({
        label: "Nominal",
        oldFormatted: formatRupiah(Number(oldVal.actualAmount)),
        newFormatted: formatRupiah(Number(newVal.actualAmount)),
      });
    }
    if (oldVal?.saver !== newVal?.saver) {
      diffs.push({
        label: "Penabung",
        oldFormatted: oldVal?.saver || "-",
        newFormatted: newVal?.saver || "-",
      });
    }
    if (oldVal?.instrument !== newVal?.instrument) {
      diffs.push({
        label: "Wadah",
        oldFormatted: instrumentLabels[oldVal?.instrument] || oldVal?.instrument || "-",
        newFormatted: instrumentLabels[newVal?.instrument] || newVal?.instrument || "-",
      });
    }
    if ((oldVal?.notes || "") !== (newVal?.notes || "")) {
      diffs.push({
        label: "Catatan",
        oldFormatted: oldVal?.notes || "(Kosong)",
        newFormatted: newVal?.notes || "(Kosong)",
      });
    }
    return diffs;
  }
</script>

<svelte:head>
  <title>Tabungan Pernikahan - Perencana Pernikahan</title>
</svelte:head>

<div class="space-y-6">
  <PageHeader
    title="Tabungan Persiapan Nikah"
    description="Pantau target nabung bulanan, tempat penyimpanan dana, dan kontribusi masing-masing pihak."
  >
    {#snippet actions()}
      <button
        type="button"
        onclick={openGoalSetupModal}
        class="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-white border border-stone-300 text-sm font-semibold text-stone-800 rounded-xl hover:bg-stone-50"
      >
        <Settings class="w-4 h-4 text-stone-700" aria-hidden="true" />
        <span>{goalData?.goal ? "Ubah Target" : "Atur Target"}</span>
      </button>

      {#if goalData?.goal}
        <button
          type="button"
          onclick={openAddTxModal}
          class="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-stone-900 hover:bg-stone-800 text-sm font-semibold text-white rounded-xl"
        >
          <Plus class="w-4 h-4" aria-hidden="true" />
          <span>Catat Tabungan</span>
        </button>
      {/if}
    {/snippet}
  </PageHeader>

  <ToastBanner message={feedbackMsg} tone={feedbackTone} ondismiss={() => (feedbackMsg = "")} />

  {#if !goalData?.goal}
    <StateView
      variant="empty"
      title="Target tabungan belum ditentukan"
      description="Tentukan total tabungan yang dibutuhkan hingga Hari H. Sistem akan menghitung berapa yang perlu disisihkan tiap bulan."
      actionLabel="Tentukan Target Sekarang"
      onaction={openGoalSetupModal}
    />
  {:else}
    <!-- Kartu Fokus Utama: Target Bulan Ini -->
    {#if monthlyTracker}
      <section class="bg-[#fefefe] rounded-2xl border border-stone-200 p-5 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
          <div class="space-y-1">
            <div class="flex items-center gap-2 flex-wrap">
              <h2 class="text-base sm:text-lg font-bold text-stone-900">
                Target Nabung Bulan Ini
              </h2>
              {#if monthlyTracker.isFulfilled}
                <span class="px-2.5 py-0.5 text-xs font-semibold bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-lg inline-flex items-center gap-1">
                  <CheckCircle2 class="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  Target Bulan Ini Tercapai
                </span>
              {:else}
                <span class="px-2.5 py-0.5 text-xs font-semibold bg-amber-50 text-amber-900 border border-amber-200 rounded-lg">
                  Perlu Ditabung
                </span>
              {/if}
            </div>
            <p class="text-sm text-stone-600">
              Bisa dicicil berkali-kali sepanjang bulan sampai target bulanan terpenuhi.
            </p>
          </div>

          <div class="flex items-center gap-2">
            <label for="monthFilter" class="text-sm font-semibold text-stone-700">Bulan:</label>
            <input
              id="monthFilter"
              type="month"
              bind:value={activeMonthFilter}
              class="min-h-[44px] px-3 py-2 text-sm font-medium border border-stone-300 rounded-xl bg-white text-stone-900"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div class="p-4 bg-stone-50 rounded-xl border border-stone-200">
            <div class="text-xs font-medium text-stone-600">Target Bulan Ini</div>
            <div class="text-xl font-bold text-stone-900 mt-1 tabular-nums">
              {formatRupiah(monthlyTracker.targetWajib)}
            </div>
          </div>
          <div class="p-4 bg-stone-50 rounded-xl border border-stone-200">
            <div class="text-xs font-medium text-emerald-900">Sudah Masuk Bulan Ini</div>
            <div class="text-xl font-bold text-emerald-800 mt-1 tabular-nums">
              {formatRupiah(monthlyTracker.mandatoryDeposited)}
            </div>
            <div class="text-xs text-stone-600 mt-0.5">
              {monthlyTracker.percent}% tercapai ({monthlyTracker.mandatoryTxsCount}x setor)
            </div>
          </div>
          <div class="p-4 bg-stone-50 rounded-xl border border-stone-200">
            <div class="text-xs font-medium text-stone-600">Masih Kurang Bulan Ini</div>
            <div class="text-xl font-bold mt-1 tabular-nums {monthlyTracker.mandatoryRemaining > 0 ? 'text-[#735d33]' : 'text-emerald-800'}">
              {formatRupiah(monthlyTracker.mandatoryRemaining)}
            </div>
          </div>
        </div>

        <div class="w-full bg-stone-100 h-2.5 rounded-full overflow-hidden">
          <div class="bg-emerald-700 h-full rounded-full" style="width: {monthlyTracker.percent}%"></div>
        </div>
      </section>
    {/if}

    <!-- Navigasi Tab Terstruktur -->
    <div role="tablist" aria-label="Bagian tabungan" class="flex flex-wrap gap-2">
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === "target"}
        onclick={() => (activeTab = "target")}
        class="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border transition-colors {activeTab === 'target'
          ? 'bg-stone-900 text-white border-stone-900'
          : 'bg-white text-stone-800 border-stone-300 hover:bg-stone-50'}"
      >
        <TrendingUp class="w-4 h-4" aria-hidden="true" />
        <span>Target & Grafik</span>
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={activeTab === "wallets"}
        onclick={() => (activeTab = "wallets")}
        class="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border transition-colors {activeTab === 'wallets'
          ? 'bg-stone-900 text-white border-stone-900'
          : 'bg-white text-stone-800 border-stone-300 hover:bg-stone-50'}"
      >
        <Wallet class="w-4 h-4" aria-hidden="true" />
        <span>Wadah & Penabung</span>
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={activeTab === "history"}
        onclick={() => (activeTab = "history")}
        class="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border transition-colors {activeTab === 'history'
          ? 'bg-stone-900 text-white border-stone-900'
          : 'bg-white text-stone-800 border-stone-300 hover:bg-stone-50'}"
      >
        <List class="w-4 h-4" aria-hidden="true" />
        <span>Riwayat Setoran ({(goalData.transactions || []).length})</span>
      </button>
    </div>

    <!-- Tab 1: Target Keseluruhan & Grafik -->
    {#if activeTab === "target"}
      <section in:softReveal={{ direction: "in", y: 6, duration: 180 }} class="space-y-5">
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div class="bg-[#fefefe] p-5 rounded-2xl border border-stone-200 space-y-1">
            <div class="text-sm font-medium text-stone-600">Total Tabungan Terkumpul</div>
            <div class="text-2xl font-bold text-emerald-800 tabular-nums">
              {formatRupiah(portfolio.total)}
            </div>
            <div class="text-xs text-stone-600">
              {portfolio.targetPercent}% dari target {formatRupiah(goalData.goal.savingsTarget)}
            </div>
          </div>

          <div class="bg-[#fefefe] p-5 rounded-2xl border border-stone-200 space-y-1">
            <div class="text-sm font-medium text-stone-600">Sisa Menuju Target</div>
            <div class="text-2xl font-bold text-stone-900 tabular-nums">
              {formatRupiah(portfolio.remainingTarget)}
            </div>
            <div class="text-xs text-stone-600">
              Waktu tersisa: {goalData.calculation?.monthsRemaining ?? 0} bulan lagi
            </div>
          </div>

          <div class="bg-[#fefefe] p-5 rounded-2xl border border-stone-200 space-y-1">
            <div class="text-sm font-medium text-stone-600">Rata-rata Tabungan / Bulan</div>
            <div class="text-2xl font-bold text-stone-900 tabular-nums">
              {formatRupiah(goalData.calculation?.averageMonthlySaving ?? 0)}
            </div>
            <div class="text-xs font-medium {(goalData.calculation?.projectedShortfall ?? 0) > 0 ? 'text-rose-800' : 'text-emerald-800'}">
              {(goalData.calculation?.projectedShortfall ?? 0) > 0
                ? `Perlu tambah kecepatan agar tidak kurang ${formatRupiah(goalData.calculation.projectedShortfall)}`
                : "Diperkirakan cukup hingga Hari H"}
            </div>
          </div>
        </div>

        <div class="bg-[#fefefe] rounded-2xl border border-stone-200 p-5">
          <SavingsChart {chartData} />
        </div>
      </section>

    <!-- Tab 2: Wadah Simpan & Kontribusi Penabung -->
    {:else if activeTab === "wallets"}
      <section in:softReveal={{ direction: "in", y: 6, duration: 180 }} class="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div class="bg-[#fefefe] rounded-2xl border border-stone-200 p-5 space-y-4">
          <div class="flex items-center justify-between pb-3 border-b border-stone-100">
            <h3 class="text-base font-bold text-stone-900 flex items-center gap-2">
              <Wallet class="w-4 h-4 text-[#735d33]" aria-hidden="true" />
              <span>Tempat Penyimpanan Dana</span>
            </h3>
            <span class="text-sm font-bold text-stone-900 tabular-nums">
              {formatRupiah(portfolio.total)}
            </span>
          </div>

          <div class="space-y-3">
            {#each portfolio.items as item}
              <div class="p-3.5 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
                <div class="flex justify-between items-center text-sm">
                  <span class="font-semibold text-stone-900">{item.label}</span>
                  <span class="font-bold text-stone-900 tabular-nums">
                    {formatRupiah(item.amount)} ({item.percentage}%)
                  </span>
                </div>
                <div class="w-full bg-stone-200 h-2 rounded-full overflow-hidden">
                  <div class="bg-stone-900 h-full rounded-full" style="width: {item.percentage}%"></div>
                </div>
              </div>
            {/each}
          </div>

          <HelpHint
            label="Kenapa perlu mencatat kenaikan/penurunan nilai?"
            text="Jika Anda menabung dalam bentuk Emas atau Reksadana, nilainya bisa naik atau turun mengikuti harga pasar. Anda bisa mencatat selisihnya lewat tombol Catat Tabungan agar saldo Anda selalu akurat."
          />
        </div>

        <div class="bg-[#fefefe] rounded-2xl border border-stone-200 p-5 space-y-4">
          <div class="flex items-center justify-between pb-3 border-b border-stone-100">
            <h3 class="text-base font-bold text-stone-900 flex items-center gap-2">
              <Users class="w-4 h-4 text-[#735d33]" aria-hidden="true" />
              <span>Kontribusi Pihak Penabung</span>
            </h3>
          </div>

          <div class="space-y-3">
            {#each saverBreakdown.items as s}
              <div class="p-3.5 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
                <div class="flex justify-between items-center gap-2 text-sm">
                  <span class="font-semibold text-stone-900">{s.name}</span>
                  <span class="font-bold text-stone-900 tabular-nums">
                    {formatRupiah(s.amount)} ({s.percentage}%)
                  </span>
                </div>
                <div class="w-full bg-stone-200 h-2 rounded-full overflow-hidden">
                  <div class="bg-emerald-700 h-full rounded-full transition-[width] duration-300 ease-out" style="width: {s.percentage}%"></div>
                </div>
                <div class="text-xs text-stone-600">{s.count} kali setoran tercatat</div>
              </div>
            {/each}
          </div>
        </div>
      </section>

    <!-- Tab 3: Riwayat Setoran -->
    {:else}
      <div in:softReveal={{ direction: "in", y: 6, duration: 180 }}>
        <SavingsTransactions
          transactions={filteredTransactions}
          saverOptions={SAVER_OPTIONS}
          {instrumentLabels}
          {depositTypeBadges}
          bind:tableFilterType
          bind:tableFilterInstrument
          bind:tableFilterSaver
          onEditTx={openEditModal}
          onDeleteTx={handleDeleteTx}
          onOpenHistory={openHistoryModal}
          onOpenDeleted={openDeletedModal}
          onAddTx={openAddTxModal}
        />
      </div>
    {/if}
  {/if}
</div>

<SavingsModals
  saverOptions={SAVER_OPTIONS}
  {isSubmitting}
  bind:showGoalModal
  bind:targetInput
  bind:currentInput
  bind:startDateInput
  {goalErrorMsg}
  onCloseGoal={() => (showGoalModal = false)}
  onSaveGoal={handleSaveGoal}
  bind:showTxModal
  bind:txDepositType
  bind:txInstrument
  bind:txSaver
  bind:txMonth
  bind:txActual
  bind:txNotes
  {txErrorMsg}
  onCloseTx={() => (showTxModal = false)}
  onSaveTx={handleSaveTx}
  bind:showEditModal
  bind:editTxDepositType
  bind:editTxInstrument
  bind:editTxSaver
  bind:editTxMonth
  bind:editTxActual
  bind:editTxNotes
  {editTxErrorMsg}
  onCloseEdit={() => (showEditModal = false)}
  onUpdateTx={handleUpdateTx}
  {showHistoryModal}
  {historyLoading}
  {historyErrorMsg}
  {txHistoryData}
  onCloseHistory={() => (showHistoryModal = false)}
  {getFieldDiffs}
  {showDeletedModal}
  {deletedLoading}
  {deletedErrorMsg}
  {deletedLogs}
  {restoringLogId}
  onCloseDeleted={() => (showDeletedModal = false)}
  onRestoreTx={handleRestoreTx}
/>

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
