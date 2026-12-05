import { useState } from "react";
import { aiApi } from "../api/client.js";
import { parseSmartText } from "../utils/parser.js";
import { compressReceiptImage } from "../utils/imageCompress.js";
import { computeItemizedCustomSplits } from "../utils/receiptSplit.js";

export const CATEGORIES = [
  "Food & Drink",
  "Travel",
  "Rent & Utilities",
  "Shopping",
  "Entertainment",
  "Other",
];

const ExpenseForm = ({ participants, onSubmit }) => {
  const [activeTab, setActiveTab] = useState("standard"); // "standard" | "smart"
  const [smartInput, setSmartInput] = useState("");
  const [autoFilledNotice, setAutoFilledNotice] = useState("");
  const [scanLoading, setScanLoading] = useState(false);
  const [scanError, setScanError] = useState("");
  const [scannedReceipt, setScannedReceipt] = useState(null);
  const [itemAssignments, setItemAssignments] = useState({});
  const [itemMeta, setItemMeta] = useState({ unassignedCount: 0, extraCharges: 0 });

  const [form, setForm] = useState({
    description: "",
    amount: "",
    date: new Date().toISOString().split("T")[0],
    payerId: "",
    splitMode: "equal",
    category: "Food & Drink",
  });

  const [customSplits, setCustomSplits] = useState({});

  const applyItemizedSplits = (items, assignments, total) => {
    const { customSplits: nextSplits, unassignedCount, extraCharges } =
      computeItemizedCustomSplits({
        items,
        assignments,
        total,
        participants,
      });
    setCustomSplits(nextSplits);
    setItemMeta({ unassignedCount, extraCharges });
  };

  const update = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (field === "amount" && scannedReceipt?.items?.length && form.splitMode === "custom") {
      applyItemizedSplits(scannedReceipt.items, itemAssignments, value);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const splits = participants.map((participant) => {
      const value = customSplits[participant._id] || "";
      return {
        participant: participant._id,
        amount: form.splitMode === "custom" ? Number(value) : undefined,
        percentage: form.splitMode === "percentage" ? Number(value) : undefined,
      };
    });

    onSubmit({
      description: form.description.trim(),
      amount: Number(form.amount),
      date: form.date,
      payerId: form.payerId,
      splitMode: form.splitMode,
      category: form.category,
      splits,
    });

    setForm({
      description: "",
      amount: "",
      date: new Date().toISOString().split("T")[0],
      payerId: "",
      splitMode: "equal",
      category: "Food & Drink",
    });
    setCustomSplits({});
    setScannedReceipt(null);
    setItemAssignments({});
    setItemMeta({ unassignedCount: 0, extraCharges: 0 });
    setAutoFilledNotice("");
    setScanError("");
  };

  const handleApplySmartText = (textToParse) => {
    const parsed = parseSmartText(textToParse || smartInput, participants);
    if (!parsed) return;

    setForm((prev) => ({
      ...prev,
      description: parsed.description || prev.description,
      amount: parsed.amount || prev.amount,
      category: parsed.category || prev.category,
      payerId: parsed.payerId || prev.payerId,
      splitMode: parsed.splitMode || prev.splitMode,
    }));

    setActiveTab("standard");
    setAutoFilledNotice("Auto-populated fields from Smart Parser. Review and submit below.");
    setTimeout(() => setAutoFilledNotice(""), 5000);
  };

  const handleReceiptUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setScanError("");
    setScanLoading(true);
    try {
      const compressed = await compressReceiptImage(file);
      const receipt = await aiApi.scanReceipt(compressed);

      const allParticipantIds = participants.map((p) => p._id);
      const initialAssignments = {};
      (receipt.items || []).forEach((_, idx) => {
        initialAssignments[idx] = [...allParticipantIds];
      });

      const primary = participants.find((p) => p.isPrimary) || participants[0];
      const nextSplitMode = receipt.items?.length ? "custom" : "equal";

      setForm((prev) => ({
        ...prev,
        description: receipt.merchant || prev.description,
        amount: Number(receipt.total).toFixed(2),
        date: receipt.date || prev.date,
        category: receipt.category || prev.category,
        payerId: prev.payerId || primary?._id || "",
        splitMode: nextSplitMode,
      }));

      if (receipt.items?.length) {
        setScannedReceipt(receipt);
        setItemAssignments(initialAssignments);
        applyItemizedSplits(receipt.items, initialAssignments, receipt.total);
      } else {
        setScannedReceipt(null);
        setItemAssignments({});
      }

      setActiveTab("standard");
      setAutoFilledNotice(
        receipt.items?.length
          ? `Scanned ${receipt.merchant} (${receipt.items.length} items). Toggle who shared each item below.`
          : `Scanned ${receipt.merchant} ($${Number(receipt.total).toFixed(2)}). Review and submit below.`
      );
      setTimeout(() => setAutoFilledNotice(""), 6000);
    } catch (err) {
      setScanError(err.message || "Failed to scan receipt.");
    } finally {
      setScanLoading(false);
    }
  };

  const toggleItemParticipant = (itemIdx, participantId) => {
    const current = itemAssignments[itemIdx] || [];
    const exists = current.includes(participantId);
    const updatedList = exists
      ? current.filter((id) => id !== participantId)
      : [...current, participantId];

    const nextAssignments = {
      ...itemAssignments,
      [itemIdx]: updatedList,
    };
    setItemAssignments(nextAssignments);
    applyItemizedSplits(scannedReceipt.items, nextAssignments, form.amount);
  };

  const toggleAllForItem = (itemIdx) => {
    const allIds = participants.map((p) => p._id);
    const current = itemAssignments[itemIdx] || [];
    const isAllSelected = current.length === allIds.length;
    const nextAssignments = {
      ...itemAssignments,
      [itemIdx]: isAllSelected ? [] : allIds,
    };
    setItemAssignments(nextAssignments);
    applyItemizedSplits(scannedReceipt.items, nextAssignments, form.amount);
  };

  return (
    <form className="card" onSubmit={handleSubmit}>
      <div className="card-header-row">
        <h4>Add Expense</h4>
        <div className="segmented-toggle">
          <button
            type="button"
            className={`toggle-btn ${activeTab === "standard" ? "active" : ""}`}
            onClick={() => setActiveTab("standard")}
          >
            Standard Form
          </button>
          <button
            type="button"
            className={`toggle-btn ${activeTab === "smart" ? "active" : ""}`}
            onClick={() => setActiveTab("smart")}
          >
            Smart Fill / Scan
          </button>
        </div>
      </div>

      {autoFilledNotice && (
        <div className="toast-banner mb-12">{autoFilledNotice}</div>
      )}

      {/* TAB 1: SMART QUICK PARSE & AI RECEIPT SCANNER */}
      {activeTab === "smart" ? (
        <div className="smart-parser-tab">
          <p className="muted" style={{ margin: "0 0 10px", fontSize: "0.85rem" }}>
            Type shorthand or upload a receipt photo to extract line items, totals, and category automatically.
          </p>

          {scanError ? <div className="error">{scanError}</div> : null}

          <textarea
            className="input smart-textarea"
            rows="3"
            placeholder="e.g. Dinner at Olive Bistro 2450 paid by Rahul split equally"
            value={smartInput}
            onChange={(e) => setSmartInput(e.target.value)}
          />

          <div className="sample-prompts-row">
            <span className="muted" style={{ fontSize: "0.78rem" }}>
              Examples:
            </span>
            <button
              type="button"
              className="chip-prompt"
              onClick={() => {
                const prompt = `Dinner at Olive 2450 paid by ${participants[1]?.name || "Rahul"} split equally`;
                setSmartInput(prompt);
                handleApplySmartText(prompt);
              }}
            >
              Dinner at Olive ($2450)
            </button>
            <button
              type="button"
              className="chip-prompt"
              onClick={() => {
                const prompt = `Airport Taxi Cab 85 paid by ${participants[0]?.name || "Alex"} split equally`;
                setSmartInput(prompt);
                handleApplySmartText(prompt);
              }}
            >
              Airport Cab ($85)
            </button>
            <button
              type="button"
              className="chip-prompt"
              onClick={() => {
                const prompt = `Costco Pantry Groceries 210 paid by ${participants[0]?.name || "Alex"} split percentage`;
                setSmartInput(prompt);
                handleApplySmartText(prompt);
              }}
            >
              Groceries ($210)
            </button>
          </div>

          <div className="receipt-upload-row">
            <label className={`receipt-upload-box ${scanLoading ? "is-loading" : ""}`}>
              <span>{scanLoading ? "Scanning receipt..." : "Upload Receipt Image"}</span>
              <input
                type="file"
                accept="image/*"
                style={{ display: "none" }}
                disabled={scanLoading}
                onChange={handleReceiptUpload}
              />
            </label>
            <button
              type="button"
              className="btn primary"
              disabled={!smartInput.trim() || scanLoading}
              onClick={() => handleApplySmartText(smartInput)}
            >
              Parse & Auto-Fill
            </button>
          </div>
        </div>
      ) : null}

      {/* TAB 2: STANDARD ENTRY FORM */}
      <div className="grid two" style={{ marginTop: activeTab === "smart" ? 14 : 0 }}>
        <input
          className="input"
          placeholder="Description (e.g. Italian Dinner)"
          value={form.description}
          onChange={(e) => update("description", e.target.value)}
          required
        />
        <input
          className="input"
          type="number"
          step="0.01"
          min="0.01"
          placeholder="Amount ($)"
          value={form.amount}
          onChange={(e) => update("amount", e.target.value)}
          required
        />
        <select
          className="input"
          value={form.category}
          onChange={(e) => update("category", e.target.value)}
          required
        >
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        <select
          className="input"
          value={form.payerId}
          onChange={(e) => update("payerId", e.target.value)}
          required
        >
          <option value="">Paid by (Select person)</option>
          {participants.map((participant) => (
            <option key={participant._id} value={participant._id}>
              {participant.name}
            </option>
          ))}
        </select>
        <input
          className="input"
          type="date"
          value={form.date}
          onChange={(e) => update("date", e.target.value)}
          required
        />
        <select
          className="input"
          value={form.splitMode}
          onChange={(e) => update("splitMode", e.target.value)}
        >
          <option value="equal">Equal split (all members)</option>
          <option value="custom">Custom exact amounts</option>
          <option value="percentage">Percentage shares (%)</option>
        </select>
      </div>

      {/* ITEMIZED RECEIPT CHECKLIST */}
      {scannedReceipt?.items?.length && form.splitMode === "custom" ? (
        <div className="receipt-items-panel">
          <div className="receipt-items-header">
            <div>
              <strong>Itemized Split ({scannedReceipt.items.length} items)</strong>
              <span className="receipt-items-meta">
                {itemMeta.extraCharges !== 0
                  ? `Tax & tip ($${itemMeta.extraCharges.toFixed(2)}) allocated proportionally`
                  : "Tap people who shared each item"}
              </span>
            </div>
            <button
              type="button"
              className="btn ghost btn-sm"
              onClick={() => setScannedReceipt(null)}
            >
              Clear items
            </button>
          </div>

          {itemMeta.unassignedCount > 0 ? (
            <div className="receipt-unassigned-note">
              {itemMeta.unassignedCount} item{itemMeta.unassignedCount > 1 ? "s have" : " has"} no
              one selected and {itemMeta.unassignedCount > 1 ? "are" : "is"} split evenly.
            </div>
          ) : null}

          <div className="receipt-items-list">
            {scannedReceipt.items.map((item, idx) => {
              const selectedIds = itemAssignments[idx] || [];
              const isAll = selectedIds.length === participants.length;
              return (
                <div className="receipt-item-row" key={`${item.name}-${idx}`}>
                  <div className="receipt-item-top">
                    <span className="receipt-item-name">
                      {item.quantity > 1 ? `${item.quantity}x ` : ""}
                      {item.name}
                    </span>
                    <div className="receipt-item-right">
                      <span className="receipt-item-price">
                        ${Number(item.price).toFixed(2)}
                      </span>
                      <button
                        type="button"
                        className="receipt-all-btn"
                        onClick={() => toggleAllForItem(idx)}
                      >
                        {isAll ? "None" : "All"}
                      </button>
                    </div>
                  </div>
                  <div className="receipt-assignee-row">
                    {participants.map((p) => {
                      const active = selectedIds.includes(p._id);
                      return (
                        <button
                          key={p._id}
                          type="button"
                          className={`assignee-pill ${active ? "active" : ""}`}
                          onClick={() => toggleItemParticipant(idx, p._id)}
                        >
                          {p.name.split(" ")[0]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {form.splitMode !== "equal" ? (
        <div className="split-grid" style={{ marginTop: 8 }}>
          {participants.map((participant) => (
            <div className="split-row" key={participant._id}>
              <span>{participant.name}</span>
              <input
                className="input mb-0"
                type="number"
                step="0.01"
                placeholder={form.splitMode === "custom" ? "Amount ($)" : "Share (%)"}
                value={customSplits[participant._id] || ""}
                onChange={(e) =>
                  setCustomSplits((prev) => ({ ...prev, [participant._id]: e.target.value }))
                }
                style={{ width: 140 }}
              />
            </div>
          ))}
        </div>
      ) : null}

      <div className="form-actions" style={{ marginTop: 12 }}>
        <button className="btn primary" type="submit">
          Add Expense
        </button>
      </div>
    </form>
  );
};

export default ExpenseForm;
