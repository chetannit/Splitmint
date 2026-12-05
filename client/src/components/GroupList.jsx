import { Link } from "react-router-dom";

const getInitials = (name) => {
  if (!name) return "?";
  const parts = name.trim().split(" ");
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const GroupList = ({ groups = [] }) => {
  if (!groups.length) {
    return (
      <div className="empty-state card">
        <p className="muted">No groups yet. Create your first group above to start splitting!</p>
      </div>
    );
  }

  return (
    <div className="group-list">
      {groups.map((group) => {
        const participants = group.participants || [];
        const maxVisible = 4;
        const visibleMembers = participants.slice(0, maxVisible);
        const overflowCount = participants.length - maxVisible;
        const totalSpent = group.summary?.totalSpent || 0;
        const settlementCount = group.summary?.settlements?.length || 0;

        return (
          <Link to={`/groups/${group.id}`} className="group-card-modern" key={group.id}>
            <div className="group-card-header">
              <div>
                <h3 className="group-card-title">{group.name}</h3>
                <span className="group-card-subtitle">
                  {participants.length} member{participants.length !== 1 ? "s" : ""}
                </span>
              </div>
              <span className="spent-badge">
                ${Number(totalSpent).toFixed(2)} spent
              </span>
            </div>

            <div className="group-card-footer">
              <div className="avatar-stack">
                {visibleMembers.map((participant, idx) => (
                  <div
                    key={participant._id || idx}
                    className="avatar-circle-sm"
                    style={{
                      background: participant.color || "#735747",
                      zIndex: maxVisible - idx,
                    }}
                    title={participant.name}
                  >
                    {getInitials(participant.name)}
                  </div>
                ))}
                {overflowCount > 0 && (
                  <div className="avatar-circle-sm overflow-badge" title={`${overflowCount} more members`}>
                    +{overflowCount}
                  </div>
                )}
              </div>

              <div className="settlement-status-badge">
                {settlementCount === 0 ? (
                  <span className="settled-pill">✓ Settled</span>
                ) : (
                  <span className="pending-pill">{settlementCount} pending</span>
                )}
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
};

export default GroupList;
