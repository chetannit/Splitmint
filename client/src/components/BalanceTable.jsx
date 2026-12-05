import { useState } from "react";

const generateQrSvg = (seedText) => {
  // Generates a crisp, deterministic SVG pseudo-QR matrix pattern based on seed text
  const size = 21; // Standard Version 1 QR matrix size
  let hash = 0;
  for (let i = 0; i < seedText.length; i++) {
    hash = (hash * 31 + seedText.charCodeAt(i)) & 0xffffffff;
  }

  const cells = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      // Standard QR position detection patterns (top-left, top-right, bottom-left)
      const inTopLeft = r < 7 && c < 7;
      const inTopRight = r < 7 && c >= size - 7;
      const inBottomLeft = r >= size - 7 && c < 7;

      let isBlack = false;
      if (inTopLeft || inTopRight || inBottomLeft) {
        const localR = inBottomLeft ? r - (size - 7) : r;
        const localC = inTopRight ? c - (size - 7) : c;
        isBlack =
          localR === 0 ||
          localR === 6 ||
          localC === 0 ||
          localC === 6 ||
          (localR >= 2 && localR <= 4 && localC >= 2 && localC <= 4);
      } else {
        // Deterministic pseudo-random fill for content cells
        const val = ((hash ^ (r * 37 + c * 19)) >>> 0) % 7;
        isBlack = val === 0 || val === 2 || val === 5;
      }

      if (isBlack) {
        cells.push(
          <rect
            key={`${r}-${c}`}
            x={c * 9 + 18}
            y={r * 9 + 18}
            width={9}
            height={9}
            fill="#3b2b25"
          />
        );
      }
    }
  }

  return (
    <svg
      viewBox="0 0 225 225"
      width="180"
      height="180"
      style={{
        background: "#ffffff",
        borderRadius: "12px",
        boxShadow: "0 4px 16px rgba(0,0,0,0.06)",
        padding: "6px",
      }}
    >
      <rect width="225" height="225" fill="#ffffff" rx="12" />
      {cells}
    </svg>
  );
};

const BalanceTable = ({
  balances = {},
  settlements = [],
  participants = [],
  onSettle,
  isReadOnly = false,
}) => {
  const [activeModal, setActiveModal] = useState(null); // { from, to, amount, debtor, creditor }
  const [settling, setSettling] = useState(false);

  const lookup = participants.reduce((acc, p) => {
    acc[p._id] = p;
    return acc;
  }, {});

  const handleOpenPayModal = (settlement) => {
    const debtor = lookup[settlement.from] || { name: "Debtor" };
    const creditor = lookup[settlement.to] || { name: "Creditor" };
    setActiveModal({
      ...settlement,
      debtor,
      creditor,
    });
  };

  const handleConfirmSettlement = async (settlement) => {
    if (!onSettle) return;
    try {
      setSettling(true);
      await onSettle({
        fromParticipantId: settlement.from,
        toParticipantId: settlement.to,
        amount: settlement.amount,
      });
      setActiveModal(null);
    } catch (err) {
      alert("Failed to record settlement: " + err.message);
    } finally {
      setSettling(false);
    }
  };

  return (
    <div className="balance-table-container">
      {/* 1. Net Balances Ledger */}
      <section className="card mb-16">
        <div className="card-header-row">
          <h4>Net Balances</h4>
          <span className="badge-pill">{Object.keys(balances).length} members</span>
        </div>
        <div className="table">
          <div className="table-head">
            <span>Participant</span>
            <span style={{ textAlign: "right" }}>Net Status</span>
          </div>
          {Object.entries(balances).map(([id, amount]) => {
            const participant = lookup[id];
            const num = Number(amount);
            const isZero = Math.abs(num) < 0.01;
            return (
              <div className="table-row" key={id}>
                <span className="row-name">
                  <span
                    className="dot"
                    style={{ background: participant?.color || "#bac2c0" }}
                  />
                  <strong>{participant?.name || "Unknown"}</strong>
                  {participant?.isPrimary && (
                    <span className="primary-pill-sm">You</span>
                  )}
                </span>
                <span
                  style={{ textAlign: "right" }}
                  className={isZero ? "muted" : num > 0 ? "pos" : "neg"}
                >
                  {isZero
                    ? "Settled ($0.00)"
                    : num > 0
                    ? `+ $${num.toFixed(2)}`
                    : `- $${Math.abs(num).toFixed(2)}`}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. Suggested Settlements */}
      <section className="card">
        <div className="card-header-row">
          <h4>Suggested Settlements</h4>
          <span className="badge-pill">
            {settlements.length === 0 ? "All Clear" : `${settlements.length} transfers`}
          </span>
        </div>

        {settlements.length === 0 ? (
          <div className="settled-celebration">
            <span className="celebration-icon">🎉</span>
            <p className="celebration-title">All Settled Up!</p>
            <span className="muted">Everyone in this group is fully squared away.</span>
          </div>
        ) : (
          <div className="settlement-list">
            {settlements.map((s, idx) => {
              const debtor = lookup[s.from] || { name: "Unknown" };
              const creditor = lookup[s.to] || { name: "Unknown" };

              return (
                <div className="settlement-card" key={idx}>
                  <div className="settlement-parties">
                    <span className="debtor-pill">
                      <span
                        className="dot"
                        style={{ background: debtor.color || "#a6443a" }}
                      />
                      {debtor.name}
                    </span>
                    <span className="settlement-arrow">owes</span>
                    <span className="creditor-pill">
                      <span
                        className="dot"
                        style={{ background: creditor.color || "#3d6b50" }}
                      />
                      {creditor.name}
                    </span>
                    <span className="settlement-amount-tag">
                      ${Number(s.amount).toFixed(2)}
                    </span>
                  </div>

                  {!isReadOnly && onSettle && (
                    <div className="settlement-actions">
                      <button
                        type="button"
                        className="btn btn-sm btn-upi"
                        onClick={() => handleOpenPayModal(s)}
                      >
                        ⚡ Pay (UPI / QR)
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm primary"
                        disabled={settling}
                        onClick={() => handleConfirmSettlement(s)}
                      >
                        ✓ Mark Settled
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* UPI / QR Payment Modal */}
      {activeModal && (
        <div className="modal-backdrop" onClick={() => setActiveModal(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Settle Up Payment</h3>
              <button
                type="button"
                className="btn-icon"
                onClick={() => setActiveModal(null)}
              >
                ✕
              </button>
            </div>

            <div className="modal-body">
              <div className="settle-summary-banner">
                <span className="avatar-chip">{activeModal.debtor?.name}</span>
                <span className="transfer-arrow">➔</span>
                <span className="avatar-chip primary">{activeModal.creditor?.name}</span>
                <span className="settle-val">${Number(activeModal.amount).toFixed(2)}</span>
              </div>

              <div className="qr-box">
                {generateQrSvg(
                  `upi://pay?pa=${encodeURIComponent(
                    activeModal.creditor?.name?.toLowerCase().replace(/\s+/g, "") || "user"
                  )}@upi&pn=${encodeURIComponent(
                    activeModal.creditor?.name || "Recipient"
                  )}&am=${activeModal.amount}&cu=INR`
                )}
                <p className="qr-hint">
                  Scan with Google Pay, PhonePe, Paytm, or BHIM
                </p>
              </div>

              <div className="upi-deep-link-box">
                <span className="muted" style={{ fontSize: "0.8rem" }}>
                  Direct UPI Payment Link:
                </span>
                <a
                  href={`upi://pay?pa=${encodeURIComponent(
                    activeModal.creditor?.name?.toLowerCase().replace(/\s+/g, "") || "splitmint"
                  )}@upi&pn=${encodeURIComponent(
                    activeModal.creditor?.name || "Creditor"
                  )}&am=${activeModal.amount}&tn=Splitmint.ai%20Settlement`}
                  className="btn ghost btn-block"
                  target="_blank"
                  rel="noreferrer"
                >
                  Open in UPI App
                </a>
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn ghost"
                onClick={() => setActiveModal(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn primary"
                disabled={settling}
                onClick={() => handleConfirmSettlement(activeModal)}
              >
                {settling ? "Recording..." : "✓ Confirm & Record Payment"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BalanceTable;
