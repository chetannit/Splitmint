const ParticipantList = ({ participants }) => {
  return (
    <section className="card">
      <h4>Participants</h4>
      <div className="participant-grid">
        {participants.map((participant) => (
          <div className="participant-tile" key={participant._id}>
            <span className="dot" style={{ background: participant.color || "#94a3b8" }} />
            <div>
              <p>{participant.name}</p>
              <span className="muted">{participant.isPrimary ? "Primary" : "Member"}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default ParticipantList;
