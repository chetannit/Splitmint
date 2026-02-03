import { useEffect, useState } from "react";
import { groupApi } from "../api/client.js";
import SummaryCards from "../components/SummaryCards.jsx";
import GroupForm from "../components/GroupForm.jsx";
import GroupList from "../components/GroupList.jsx";

const Dashboard = () => {
  const [groups, setGroups] = useState([]);
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const data = await groupApi.list();
      setGroups(data);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (payload) => {
    setError("");
    try {
      await groupApi.create(payload);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const totalSpent = groups.reduce((sum, group) => sum + (group.summary?.totalSpent || 0), 0);

  return (
    <div className="stack">
      <SummaryCards totals={{ totalSpent, owed: 0, owedToYou: 0 }} />
      {error ? <div className="error">{error}</div> : null}
      <div className="grid two">
        <GroupForm onSubmit={handleCreate} />
        <div className="card">
          <h4>Your Groups</h4>
          <GroupList groups={groups} />
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
