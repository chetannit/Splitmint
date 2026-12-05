import { useState } from "react";

const GroupForm = ({ onSubmit }) => {
  const [name, setName] = useState("");
  const [participants, setParticipants] = useState([{ name: "" }]);

  const updateParticipant = (index, value) => {
    const next = [...participants];
    next[index].name = value;
    setParticipants(next);
  };

  const addParticipant = () => {
    setParticipants([...participants, { name: "" }]);
  };

  const removeParticipant = (index) => {
    if (participants.length <= 1) return;
    setParticipants(participants.filter((_, i) => i !== index));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!name.trim()) return;
    onSubmit({
      name: name.trim(),
      participants: participants.filter((p) => p.name.trim()),
    });
    setName("");
    setParticipants([{ name: "" }]);
  };

  return (
    <form className="card" onSubmit={handleSubmit}>
      <div className="card-header-row">
        <h4>Create New Group</h4>
        <span className="badge-pill">{participants.length} member{participants.length > 1 ? "s" : ""}</span>
      </div>
      <p className="muted" style={{ marginTop: 0, marginBottom: 14 }}>
        You will automatically be added as the primary group owner.
      </p>

      <label className="field-label">Group Name</label>
      <input
        className="input"
        placeholder="e.g. Goa Trip 2026, Flat 402"
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
      />

      <label className="field-label">
        Group Members
        <span className="muted" style={{ fontWeight: 400, marginLeft: 6 }}>
          (Add as many friends as you need)
        </span>
      </label>
      <div className="participant-inputs-list">
        {participants.map((participant, index) => (
          <div className="participant-input-row" key={index}>
            <span className="participant-num-badge">{index + 1}</span>
            <input
              className="input mb-0"
              placeholder={`Member ${index + 1} name`}
              value={participant.name}
              onChange={(e) => updateParticipant(index, e.target.value)}
            />
            {participants.length > 1 && (
              <button
                type="button"
                className="btn-icon danger"
                title="Remove member"
                onClick={() => removeParticipant(index)}
              >
                ✕
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="form-actions" style={{ marginTop: 14 }}>
        <button type="button" className="btn ghost" onClick={addParticipant}>
          + Add another member
        </button>
        <button className="btn primary" type="submit" disabled={!name.trim()}>
          Create Group
        </button>
      </div>
    </form>
  );
};

export default GroupForm;
