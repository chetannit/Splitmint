import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { expenseApi, groupApi } from "../api/client.js";
import SummaryCards from "../components/SummaryCards.jsx";
import ParticipantList from "../components/ParticipantList.jsx";
import BalanceTable from "../components/BalanceTable.jsx";
import ExpenseTable from "../components/ExpenseTable.jsx";
import ExpenseForm from "../components/ExpenseForm.jsx";
import ExpenseFilters from "../components/ExpenseFilters.jsx";
import DebtGraph from "../components/DebtGraph.jsx";
import SpendingCharts from "../components/SpendingCharts.jsx";
import ActivityTimeline from "../components/ActivityTimeline.jsx";

const GroupDetail = () => {
  const { groupId } = useParams();
  const [group, setGroup] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [balances, setBalances] = useState({});
  const [settlements, setSettlements] = useState([]);
  const [rawDebts, setRawDebts] = useState([]);
  const [copiedShare, setCopiedShare] = useState(false);
  const [filters, setFilters] = useState({
    text: "",
    participantId: "",
    dateFrom: "",
    dateTo: "",
    minAmount: "",
    maxAmount: "",
  });
  const [error, setError] = useState("");

  const loadGroup = async () => {
    const data = await groupApi.get(groupId);
    setGroup(data);
  };

  const loadExpenses = async () => {
    const data = await expenseApi.list({ groupId, ...filters });
    setExpenses(data);
  };

  const loadBalances = async () => {
    const data = await expenseApi.balances(groupId);
    setBalances(data.balances || {});
    setSettlements(data.settlements || []);
    setRawDebts(data.rawDebts || []);
  };

  useEffect(() => {
    Promise.all([loadGroup(), loadExpenses(), loadBalances()]).catch((err) =>
      setError(err.message)
    );
  }, [groupId]);

  useEffect(() => {
    loadExpenses().catch((err) => setError(err.message));
  }, [filters]);

  const handleAddExpense = async (payload) => {
    setError("");
    try {
      await expenseApi.create({ ...payload, groupId });
      await Promise.all([loadGroup(), loadExpenses(), loadBalances()]);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSettle = async ({ fromParticipantId, toParticipantId, amount }) => {
    setError("");
    try {
      await expenseApi.settle({
        groupId,
        fromParticipantId,
        toParticipantId,
        amount,
      });
      await Promise.all([loadGroup(), loadExpenses(), loadBalances()]);
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const handleCopyShareLink = () => {
    if (!group?.shareToken) return;
    const shareUrl = `${window.location.origin}/share/${group.shareToken}`;
    navigator.clipboard.writeText(shareUrl).then(() => {
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 3000);
    });
  };

  const handleExportCsv = () => {
    if (!expenses.length) {
      alert("No expenses to export.");
      return;
    }

    const headers = ["Date", "Description", "Category", "Type", "Payer", "Amount ($)", "Split Mode"];
    const rows = expenses.map((e) => [
      new Date(e.date).toLocaleDateString(),
      `"${(e.description || "").replace(/"/g, '""')}"`,
      `"${(e.category || "Other").replace(/"/g, '""')}"`,
      e.isSettlement ? "Settlement" : "Expense",
      `"${(e.payer?.name || "Unknown").replace(/"/g, '""')}"`,
      Number(e.amount || 0).toFixed(2),
      e.splitMode || "equal",
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safeName = (group?.name || "group").toLowerCase().replace(/[^a-z0-9]/g, "_");
    link.setAttribute("href", url);
    link.setAttribute("download", `splitmint_${safeName}_report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  if (!group) {
    return (
      <div className="card loading-card">
        <p className="muted">Loading group details...</p>
      </div>
    );
  }

  const primary = group.participants.find((p) => p.isPrimary);
  const primaryBalance = primary ? balances[primary._id] || 0 : 0;
  const totals = {
    totalSpent: group.summary?.totalSpent || 0,
    owed: primaryBalance < 0 ? Math.abs(primaryBalance) : 0,
    owedToYou: primaryBalance > 0 ? primaryBalance : 0,
  };

  return (
    <div className="stack print-container">
      {/* Page Header with Action Toolbar */}
      <div className="page-head no-print">
        <div>
          <h2 style={{ margin: "0 0 4px" }}>{group.name}</h2>
          <span className="muted">
            {group.participants.length} member{group.participants.length !== 1 ? "s" : ""} • Group Ledger
          </span>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn ghost"
            onClick={handleCopyShareLink}
            title="Copy read-only public share link"
          >
            {copiedShare ? "✓ Copied Link!" : "🔗 Share"}
          </button>
          <button
            type="button"
            className="btn ghost"
            onClick={handleExportCsv}
            title="Download report in CSV format"
          >
            📥 CSV Export
          </button>
          <button
            type="button"
            className="btn ghost"
            onClick={handlePrint}
            title="Print or Save as PDF"
          >
            🖨️ Print
          </button>
        </div>
      </div>

      {copiedShare && (
        <div className="toast-banner no-print">
          Public read-only share link copied to clipboard! Anyone with the link can view live group balances.
        </div>
      )}

      {/* Printable Header (Visible only when printing) */}
      <div className="print-header">
        <h1>Splitmint.ai — {group.name} Expense Report</h1>
        <p>Generated on {new Date().toLocaleDateString()} • {group.participants.length} Participants</p>
      </div>

      {/* Summary Metrics */}
      <SummaryCards totals={totals} />

      {error ? <div className="error no-print">{error}</div> : null}

      {/* Interactive Debt Simplification Directed Graph */}
      <DebtGraph
        participants={group.participants}
        rawDebts={rawDebts}
        settlements={settlements}
      />

      {/* Spending Analytics (Category Donut & Member Contributions) */}
      <SpendingCharts
        expenses={expenses}
        participants={group.participants}
      />

      {/* Member Management & Add Expense Form */}
      <div className="grid two no-print">
        <ParticipantList participants={group.participants} />
        <ExpenseForm
          participants={group.participants}
          onSubmit={handleAddExpense}
        />
      </div>

      {/* Search & Filter Toolbar */}
      <div className="no-print">
        <ExpenseFilters
          filters={filters}
          participants={group.participants}
          onChange={setFilters}
        />
      </div>

      {/* Balances Ledger & Transactions Table */}
      <div className="grid two">
        <BalanceTable
          balances={balances}
          settlements={settlements}
          participants={group.participants}
          onSettle={handleSettle}
        />
        <ExpenseTable expenses={expenses} />
      </div>

      {/* Recent Activity Audit Feed */}
      <ActivityTimeline expenses={expenses} />
    </div>
  );
};

export default GroupDetail;
