const SummaryCards = ({ totals }) => {
  return (
    <section className="summary-grid">
      <div className="card">
        <p>Total Spent</p>
        <h3>${totals.totalSpent.toFixed(2)}</h3>
      </div>
      <div className="card">
        <p>Owed</p>
        <h3>${totals.owed.toFixed(2)}</h3>
      </div>
      <div className="card">
        <p>Owed To You</p>
        <h3>${totals.owedToYou.toFixed(2)}</h3>
      </div>
    </section>
  );
};

export default SummaryCards;
