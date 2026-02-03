const BalanceTable = ({ balances, participants }) => {
  const lookup = participants.reduce((acc, p) => {
    acc[p._id] = p;
    return acc;
  }, {});

  return (
    <section className="card">
      <h4>Balance Ledger</h4>
      <div className="table">
        <div className="table-head">
          <span>Participant</span>
          <span>Net Balance</span>
        </div>
        {Object.entries(balances).map(([id, amount]) => (
          <div className="table-row" key={id}>
            <span className="row-name">
              <span className="dot" style={{ background: lookup[id]?.color || "#94a3b8" }} />
              {lookup[id]?.name || "Unknown"}
            </span>
            <span className={amount >= 0 ? "pos" : "neg"}>${Number(amount).toFixed(2)}</span>
          </div>
        ))}
      </div>
    </section>
  );
};

export default BalanceTable;
