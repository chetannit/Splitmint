import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { expenseApi, groupApi } from "../api/client.js";
import SummaryCards from "../components/SummaryCards.jsx";
import ParticipantList from "../components/ParticipantList.jsx";
import BalanceTable from "../components/BalanceTable.jsx";
import ExpenseTable from "../components/ExpenseTable.jsx";
import ExpenseForm from "../components/ExpenseForm.jsx";
import ExpenseFilters from "../components/ExpenseFilters.jsx";

const GroupDetail = () => {
  const { groupId } = useParams();
  const [group, setGroup] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [balances, setBalances] = useState({});
  const [filters, setFilters] = useState({
    text: "",
    participantId: "",
    dateFrom: "",
    dateTo: "",
    minAmount: "",
    maxAmount: ""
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
  };

  useEffect(() => {
    Promise.all([loadGroup(), loadExpenses(), loadBalances()]).catch((err) => setError(err.message));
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

  if (!group) {
    return <div className="card">Loading...</div>;
  }

  const primary = group.participants.find((participant) => participant.isPrimary);
  const primaryBalance = primary ? balances[primary._id] || 0 : 0;
  const totals = {
    totalSpent: group.summary?.totalSpent || 0,
    owed: primaryBalance < 0 ? Math.abs(primaryBalance) : 0,
    owedToYou: primaryBalance > 0 ? primaryBalance : 0
  };

  return (
    <div className="stack">
      <div className="page-head">
        <h2>{group.name}</h2>
      </div>
      <SummaryCards totals={totals} />
      {error ? <div className="error">{error}</div> : null}
      <div className="grid two">
        <ParticipantList participants={group.participants} />
        <ExpenseForm participants={group.participants} onSubmit={handleAddExpense} />
      </div>
      <ExpenseFilters filters={filters} participants={group.participants} onChange={setFilters} />
      <div className="grid two">
        <BalanceTable balances={balances} participants={group.participants} />
        <ExpenseTable expenses={expenses} />
      </div>
    </div>
  );
};

export default GroupDetail;
