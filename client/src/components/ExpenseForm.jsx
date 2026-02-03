import { useState } from "react";

const ExpenseForm = ({ participants, onSubmit }) => {
  const [form, setForm] = useState({
    description: "",
    amount: "",
    date: "",
    payerId: "",
    splitMode: "equal"
  });

  const [customSplits, setCustomSplits] = useState({});

  const update = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = (event) => {
    event.preventDefault();
    const splits = participants.map((participant) => {
      const value = customSplits[participant._id] || "";
      return {
        participant: participant._id,
        amount: form.splitMode === "custom" ? Number(value) : undefined,
        percentage: form.splitMode === "percentage" ? Number(value) : undefined
      };
    });

    onSubmit({
      description: form.description,
      amount: Number(form.amount),
      date: form.date,
      payerId: form.payerId,
      splitMode: form.splitMode,
      splits
    });

    setForm({ description: "", amount: "", date: "", payerId: "", splitMode: "equal" });
    setCustomSplits({});
  };

  return (
    <form className="card" onSubmit={handleSubmit}>
      <h4>Add Expense</h4>
      <div className="grid two">
        <input
          className="input"
          placeholder="Description"
          value={form.description}
          onChange={(e) => update("description", e.target.value)}
          required
        />
        <input
          className="input"
          type="number"
          placeholder="Amount"
          value={form.amount}
          onChange={(e) => update("amount", e.target.value)}
          required
        />
        <input
          className="input"
          type="date"
          value={form.date}
          onChange={(e) => update("date", e.target.value)}
          required
        />
        <select
          className="input"
          value={form.payerId}
          onChange={(e) => update("payerId", e.target.value)}
          required
        >
          <option value="">Select payer</option>
          {participants.map((participant) => (
            <option key={participant._id} value={participant._id}>
              {participant.name}
            </option>
          ))}
        </select>
      </div>
      <select className="input" value={form.splitMode} onChange={(e) => update("splitMode", e.target.value)}>
        <option value="equal">Equal split</option>
        <option value="custom">Custom amount</option>
        <option value="percentage">Percentage</option>
      </select>
      {form.splitMode !== "equal" ? (
        <div className="split-grid">
          {participants.map((participant) => (
            <div className="split-row" key={participant._id}>
              <span>{participant.name}</span>
              <input
                className="input"
                type="number"
                placeholder={form.splitMode === "custom" ? "Amount" : "%"}
                value={customSplits[participant._id] || ""}
                onChange={(e) =>
                  setCustomSplits((prev) => ({ ...prev, [participant._id]: e.target.value }))
                }
              />
            </div>
          ))}
        </div>
      ) : null}
      <div className="form-actions">
        <button className="btn primary" type="submit">
          Add expense
        </button>
      </div>
    </form>
  );
};

export default ExpenseForm;
