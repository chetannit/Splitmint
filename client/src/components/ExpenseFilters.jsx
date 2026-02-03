const ExpenseFilters = ({ filters, participants, onChange }) => {
  const update = (field, value) => onChange({ ...filters, [field]: value });

  return (
    <section className="filters">
      <input
        className="input"
        placeholder="Search expenses"
        value={filters.text}
        onChange={(e) => update("text", e.target.value)}
      />
      <select
        className="input"
        value={filters.participantId}
        onChange={(e) => update("participantId", e.target.value)}
      >
        <option value="">All participants</option>
        {participants.map((p) => (
          <option key={p._id} value={p._id}>
            {p.name}
          </option>
        ))}
      </select>
      <input
        className="input"
        type="date"
        value={filters.dateFrom}
        onChange={(e) => update("dateFrom", e.target.value)}
      />
      <input
        className="input"
        type="date"
        value={filters.dateTo}
        onChange={(e) => update("dateTo", e.target.value)}
      />
      <input
        className="input"
        type="number"
        placeholder="Min"
        value={filters.minAmount}
        onChange={(e) => update("minAmount", e.target.value)}
      />
      <input
        className="input"
        type="number"
        placeholder="Max"
        value={filters.maxAmount}
        onChange={(e) => update("maxAmount", e.target.value)}
      />
    </section>
  );
};

export default ExpenseFilters;
