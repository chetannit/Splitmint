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
    if (participants.length >= 3) return;
    setParticipants([...participants, { name: "" }]);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onSubmit({ name, participants: participants.filter((p) => p.name.trim()) });
    setName("");
    setParticipants([{ name: "" }]);
  };

  return (
    <form className="card" onSubmit={handleSubmit}>
      <h4>Create Group</h4>
      <input
        className="input"
        placeholder="Group name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <div className="participant-list">
        {participants.map((participant, index) => (
          <input
            className="input"
            key={index}
            placeholder={`Participant ${index + 1}`}
            value={participant.name}
            onChange={(e) => updateParticipant(index, e.target.value)}
          />
        ))}
      </div>
      <div className="form-actions">
        <button type="button" className="btn ghost" onClick={addParticipant}>
          Add participant
        </button>
        <button className="btn primary" type="submit">
          Save
        </button>
      </div>
    </form>
  );
};

export default GroupForm;
