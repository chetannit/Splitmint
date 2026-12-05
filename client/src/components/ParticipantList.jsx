const getInitials = (name) => {
  if (!name) return "?";
  const parts = name.trim().split(" ");
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const ParticipantList = ({ participants = [] }) => {
  return (
    <section className="card">
      <div className="card-header-row">
        <h4>Participants ({participants.length})</h4>
        <span className="badge-pill">{participants.length} Active</span>
      </div>
      <div className="participant-flex-wrap">
        {participants.map((participant) => {
          const color = participant.color || "#735747";
          return (
            <div className="participant-chip" key={participant._id}>
              <div
                className="avatar-circle"
                style={{
                  background: color,
                  boxShadow: `0 2px 8px ${color}40`,
                }}
              >
                {getInitials(participant.name)}
              </div>
              <div className="participant-chip-info">
                <span className="participant-name">{participant.name}</span>
                <span className={`participant-role ${participant.isPrimary ? "primary-tag" : "member-tag"}`}>
                  {participant.isPrimary ? "Owner" : "Member"}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default ParticipantList;
