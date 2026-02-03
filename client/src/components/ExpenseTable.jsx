const ExpenseTable = ({ expenses }) => {
  return (
    <section className="card">
      <h4>Transactions</h4>
      <div className="table">
        <div className="table-head">
          <span>Description</span>
          <span>Payer</span>
          <span>Date</span>
          <span>Amount</span>
        </div>
        {expenses.map((expense) => (
          <div className="table-row" key={expense._id}>
            <span>{expense.description}</span>
            <span>{expense.payer?.name || ""}</span>
            <span>{new Date(expense.date).toLocaleDateString()}</span>
            <span>${expense.amount.toFixed(2)}</span>
          </div>
        ))}
      </div>
    </section>
  );
};

export default ExpenseTable;
