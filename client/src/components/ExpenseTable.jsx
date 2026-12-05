const getCategoryBadgeClass = (category, isSettlement) => {
  if (isSettlement) return "category-badge settlement";
  switch (category) {
    case "Food & Drink":
      return "category-badge food";
    case "Travel":
      return "category-badge travel";
    case "Rent & Utilities":
      return "category-badge utilities";
    case "Entertainment":
      return "category-badge entertainment";
    case "Shopping":
      return "category-badge shopping";
    default:
      return "category-badge other";
  }
};

const ExpenseTable = ({ expenses = [] }) => {
  if (!expenses.length) {
    return (
      <section className="card">
        <h4>Transactions</h4>
        <p className="muted" style={{ margin: "16px 0 0" }}>
          No transactions found for the selected criteria.
        </p>
      </section>
    );
  }

  return (
    <section className="card">
      <div className="card-header-row">
        <h4>Transactions ({expenses.length})</h4>
      </div>
      <div className="table">
        <div className="table-head">
          <span>Description</span>
          <span>Payer</span>
          <span>Date</span>
          <span style={{ textAlign: "right" }}>Amount</span>
        </div>
        {expenses.map((expense) => (
          <div
            className={`table-row ${expense.isSettlement ? "settlement-row" : ""}`}
            key={expense._id}
          >
            <div className="expense-desc-cell">
              <span className="expense-title">{expense.description}</span>
              <span className={getCategoryBadgeClass(expense.category, expense.isSettlement)}>
                {expense.isSettlement ? "✓ Settlement" : expense.category || "General"}
              </span>
            </div>
            <span className="muted-dark">{expense.payer?.name || "Unknown"}</span>
            <span className="muted">{new Date(expense.date).toLocaleDateString()}</span>
            <span
              className={`expense-amount-val ${expense.isSettlement ? "settlement-amount" : ""}`}
              style={{ textAlign: "right" }}
            >
              ${Number(expense.amount).toFixed(2)}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
};

export default ExpenseTable;
