const getCategoryEmoji = (category, isSettlement) => {
  if (isSettlement) return "🤝";
  switch (category) {
    case "Food & Drink":
      return "🍔";
    case "Travel":
      return "✈️";
    case "Rent & Utilities":
      return "⚡";
    case "Entertainment":
      return "🎬";
    case "Shopping":
      return "🛍️";
    default:
      return "💳";
  }
};

const ActivityTimeline = ({ expenses = [] }) => {
  if (!expenses.length) {
    return (
      <section className="card">
        <h4>Recent Activity</h4>
        <p className="muted" style={{ margin: "12px 0 0" }}>
          No activity recorded yet.
        </p>
      </section>
    );
  }

  // Display top 8 recent transactions
  const recentActivities = expenses.slice(0, 8);

  return (
    <section className="card">
      <div className="card-header-row">
        <h4>Recent Activity Feed</h4>
        <span className="badge-pill">{expenses.length} events</span>
      </div>

      <div className="timeline-list">
        {recentActivities.map((item) => {
          const isSettlement = item.isSettlement || item.category === "Settlement";
          const emoji = getCategoryEmoji(item.category, isSettlement);

          return (
            <div
              className={`timeline-item ${isSettlement ? "settlement-event" : ""}`}
              key={item._id}
            >
              <div className="timeline-icon-box">{emoji}</div>
              <div className="timeline-content">
                <div className="timeline-title-row">
                  <span className="timeline-title">{item.description}</span>
                  <span className={`timeline-amount ${isSettlement ? "settled-text" : ""}`}>
                    ${Number(item.amount).toFixed(2)}
                  </span>
                </div>
                <div className="timeline-meta-row">
                  <span className="muted">
                    {isSettlement
                      ? `Settled by ${item.payer?.name || "Member"}`
                      : `Paid by ${item.payer?.name || "Member"} • ${item.splitMode} split`}
                  </span>
                  <span className="timeline-date">
                    {new Date(item.date).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default ActivityTimeline;
