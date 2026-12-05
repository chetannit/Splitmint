import { useMemo } from "react";

const CATEGORY_COLORS = {
  "Food & Drink": "#b58e7f",
  Travel: "#7d938f",
  "Rent & Utilities": "#c8a27a",
  Entertainment: "#735747",
  Shopping: "#9c7a72",
  Other: "#bac2c0",
};

const SpendingCharts = ({ expenses = [], participants = [] }) => {
  // Filter out internal settlement payments to show true consumer spending
  const nonSettlementExpenses = useMemo(() => {
    return expenses.filter((e) => !e.isSettlement && e.category !== "Settlement");
  }, [expenses]);

  const totalGroupSpend = useMemo(() => {
    return nonSettlementExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);
  }, [nonSettlementExpenses]);

  // 1. Spending by Category breakdown
  const categoryStats = useMemo(() => {
    const stats = {};
    nonSettlementExpenses.forEach((exp) => {
      const cat = exp.category || "Other";
      stats[cat] = (stats[cat] || 0) + exp.amount;
    });

    const entries = Object.entries(stats).map(([category, amount]) => ({
      category,
      amount,
      pct: totalGroupSpend > 0 ? (amount / totalGroupSpend) * 100 : 0,
      color: CATEGORY_COLORS[category] || "#bac2c0",
    }));

    return entries.sort((a, b) => b.amount - a.amount);
  }, [nonSettlementExpenses, totalGroupSpend]);

  // 2. Member Contributions: Total Paid vs. Fair Share
  const memberContributions = useMemo(() => {
    const paidMap = {};
    const shareMap = {};

    participants.forEach((p) => {
      const id = p._id?.toString() || p.id?.toString();
      paidMap[id] = 0;
      shareMap[id] = 0;
    });

    nonSettlementExpenses.forEach((exp) => {
      const payerId = exp.payer?._id?.toString() || exp.payer?.toString();
      if (payerId && paidMap[payerId] !== undefined) {
        paidMap[payerId] += exp.amount;
      }

      // Calculate each participant's fair share for this expense
      const splits = exp.splits || [];
      if (exp.splitMode === "equal" && splits.length > 0) {
        const perPerson = exp.amount / splits.length;
        splits.forEach((s) => {
          const sId = s.participant?._id?.toString() || s.participant?.toString();
          if (sId && shareMap[sId] !== undefined) {
            shareMap[sId] += perPerson;
          }
        });
      } else if (exp.splitMode === "percentage") {
        splits.forEach((s) => {
          const sId = s.participant?._id?.toString() || s.participant?.toString();
          if (sId && shareMap[sId] !== undefined) {
            shareMap[sId] += (exp.amount * (s.percentage || 0)) / 100;
          }
        });
      } else {
        splits.forEach((s) => {
          const sId = s.participant?._id?.toString() || s.participant?.toString();
          if (sId && shareMap[sId] !== undefined) {
            shareMap[sId] += s.amount || 0;
          }
        });
      }
    });

    return participants.map((p) => {
      const id = p._id?.toString() || p.id?.toString();
      const paid = paidMap[id] || 0;
      const share = shareMap[id] || 0;
      const delta = paid - share;

      return {
        id,
        name: p.name,
        color: p.color || "#735747",
        paid,
        share,
        delta,
      };
    });
  }, [nonSettlementExpenses, participants]);

  // Donut chart SVG segments calculation
  const donutSegments = useMemo(() => {
    let accumulatedAngle = 0;
    const radius = 64;
    const circumference = 2 * Math.PI * radius;

    return categoryStats.map((item) => {
      const strokeLength = (item.pct / 100) * circumference;
      const strokeDashoffset = -accumulatedAngle;
      accumulatedAngle += strokeLength;

      return {
        ...item,
        strokeLength,
        strokeDashoffset,
        circumference,
      };
    });
  }, [categoryStats]);

  if (totalGroupSpend === 0) {
    return (
      <div className="card">
        <h4>Spending Analytics</h4>
        <p className="muted" style={{ margin: "12px 0 0" }}>
          Add your first expense to unlock category and contribution charts.
        </p>
      </div>
    );
  }

  return (
    <div className="spending-analytics-grid">
      {/* Category Breakdown Donut */}
      <section className="card spending-card">
        <div className="card-header-row">
          <h4>Spending by Category</h4>
          <span className="badge-pill">${totalGroupSpend.toFixed(2)} total</span>
        </div>

        <div className="donut-layout">
          <div className="donut-svg-wrapper">
            <svg width="160" height="160" viewBox="0 0 160 160" className="donut-svg">
              <circle
                cx="80"
                cy="80"
                r="64"
                fill="none"
                stroke="#eae0d5"
                strokeWidth="20"
              />
              {donutSegments.map((segment) => (
                <circle
                  key={segment.category}
                  cx="80"
                  cy="80"
                  r="64"
                  fill="none"
                  stroke={segment.color}
                  strokeWidth="20"
                  strokeDasharray={`${segment.strokeLength} ${segment.circumference - segment.strokeLength}`}
                  strokeDashoffset={segment.strokeDashoffset}
                  transform="rotate(-90 80 80)"
                  style={{ transition: "stroke-dashoffset 0.4s ease" }}
                />
              ))}
              {/* Inner Center Label */}
              <text
                x="80"
                y="74"
                textAnchor="middle"
                fontSize="11"
                fill="#7c6d65"
                fontWeight="600"
              >
                TOTAL SPENT
              </text>
              <text
                x="80"
                y="94"
                textAnchor="middle"
                fontSize="15"
                fill="#3b2b25"
                fontWeight="800"
              >
                ${totalGroupSpend.toFixed(0)}
              </text>
            </svg>
          </div>

          <div className="category-legend-list">
            {categoryStats.map((cat) => (
              <div className="category-legend-row" key={cat.category}>
                <span className="legend-dot" style={{ background: cat.color }} />
                <span className="category-legend-name">{cat.category}</span>
                <span className="category-legend-val">${cat.amount.toFixed(2)}</span>
                <span className="category-legend-pct">{cat.pct.toFixed(0)}%</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Member Contributions: Paid vs. Fair Share */}
      <section className="card spending-card">
        <div className="card-header-row">
          <h4>Member Contributions</h4>
          <span className="badge-pill">Paid vs. Fair Share</span>
        </div>

        <div className="contributions-list">
          {memberContributions.map((member) => {
            const maxVal = Math.max(
              ...memberContributions.map((m) => Math.max(m.paid, m.share)),
              1
            );
            const paidPct = Math.min(100, (member.paid / maxVal) * 100);
            const sharePct = Math.min(100, (member.share / maxVal) * 100);

            return (
              <div className="member-contribution-row" key={member.id}>
                <div className="member-stat-header">
                  <div className="member-name-group">
                    <span className="dot" style={{ background: member.color }} />
                    <span className="member-title">{member.name}</span>
                  </div>
                  <span
                    className={`member-delta-pill ${
                      member.delta >= 0 ? "overpaid" : "underpaid"
                    }`}
                  >
                    {member.delta >= 0
                      ? `+$${member.delta.toFixed(2)} ahead`
                      : `-$${Math.abs(member.delta).toFixed(2)} behind`}
                  </span>
                </div>

                {/* Comparative Dual Progress Bars */}
                <div className="comparative-bars">
                  <div className="bar-track">
                    <div
                      className="bar-fill paid"
                      style={{ width: `${paidPct}%`, background: member.color }}
                      title={`Paid: $${member.paid.toFixed(2)}`}
                    />
                  </div>
                  <div className="bar-labels">
                    <span className="muted">
                      Paid: <strong>${member.paid.toFixed(2)}</strong>
                    </span>
                    <span className="muted">
                      Fair Share: <strong>${member.share.toFixed(2)}</strong>
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

export default SpendingCharts;
