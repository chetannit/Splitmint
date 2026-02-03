import { Link } from "react-router-dom";

const GroupList = ({ groups }) => {
  if (!groups.length) {
    return <p className="muted">No groups yet. Create your first group.</p>;
  }

  return (
    <div className="group-list">
      {groups.map((group) => (
        <Link to={`/groups/${group.id}`} className="group-card" key={group.id}>
          <h3>{group.name}</h3>
          <p>${group.summary.totalSpent.toFixed(2)} spent</p>
        </Link>
      ))}
    </div>
  );
};

export default GroupList;
