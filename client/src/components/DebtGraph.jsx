import { useState, useMemo } from "react";

const getInitials = (name) => {
  if (!name) return "?";
  const parts = name.trim().split(" ");
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const DebtGraph = ({
  participants = [],
  rawDebts = [],
  settlements = [],
}) => {
  const [viewMode, setViewMode] = useState("simplified"); // "simplified" | "raw"
  const [hoveredNode, setHoveredNode] = useState(null);
  const [hoveredEdge, setHoveredEdge] = useState(null);

  const activeEdges = viewMode === "simplified" ? settlements : rawDebts;
  const rawCount = rawDebts.length;
  const simplifiedCount = settlements.length;
  const savedCount = Math.max(0, rawCount - simplifiedCount);

  // Layout node coordinates in a circular arrangement
  const { nodeMap, nodes } = useMemo(() => {
    const map = {};
    const width = 560;
    const height = 360;
    const cx = width / 2;
    const cy = height / 2;
    const radius = Math.min(cx, cy) - 55;
    const count = participants.length;

    const list = participants.map((p, idx) => {
      let x = cx;
      let y = cy;
      if (count > 1) {
        const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / count;
        x = cx + radius * Math.cos(angle);
        y = cy + radius * Math.sin(angle);
      }
      const nodeObj = {
        id: p._id?.toString() || p.id?.toString(),
        name: p.name,
        color: p.color || "#735747",
        isPrimary: p.isPrimary,
        x,
        y,
      };
      map[nodeObj.id] = nodeObj;
      return nodeObj;
    });

    return { nodeMap: map, nodes: list };
  }, [participants]);

  // Compute curved paths and midpoints for debt arrows
  const edgesWithGeometry = useMemo(() => {
    const nodeRadius = 20;

    return activeEdges
      .map((edge, idx) => {
        const fromId = edge.from?.toString();
        const toId = edge.to?.toString();
        const source = nodeMap[fromId];
        const target = nodeMap[toId];

        if (!source || !target || source === target) return null;

        const dx = target.x - source.x;
        const dy = target.y - source.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist === 0) return null;

        // Offset from center of nodes
        const startX = source.x + (dx / dist) * nodeRadius;
        const startY = source.y + (dy / dist) * nodeRadius;
        const endX = target.x - (dx / dist) * (nodeRadius + 8);
        const endY = target.y - (dy / dist) * (nodeRadius + 8);

        // Curvature to avoid overlap and give an organic flow
        const curveOffset = 24;
        const midX = (startX + endX) / 2 - (dy / dist) * curveOffset;
        const midY = (startY + endY) / 2 + (dx / dist) * curveOffset;

        return {
          id: `${fromId}-${toId}-${idx}`,
          from: fromId,
          to: toId,
          source,
          target,
          amount: edge.amount,
          startX,
          startY,
          midX,
          midY,
          endX,
          endY,
          pathD: `M ${startX} ${startY} Q ${midX} ${midY} ${endX} ${endY}`,
        };
      })
      .filter(Boolean);
  }, [activeEdges, nodeMap]);

  return (
    <section className="card debt-graph-card">
      <div className="debt-graph-header">
        <div>
          <h4>Interactive Debt Flow</h4>
          <p className="muted" style={{ margin: "2px 0 0", fontSize: "0.85rem" }}>
            Visualizes directional debts between members. Hover over nodes to inspect ties.
          </p>
        </div>

        {/* View Mode Toggle Switch */}
        <div className="graph-controls">
          <div className="segmented-toggle">
            <button
              type="button"
              className={`toggle-btn ${viewMode === "raw" ? "active" : ""}`}
              onClick={() => setViewMode("raw")}
            >
              Raw Debts ({rawCount})
            </button>
            <button
              type="button"
              className={`toggle-btn ${viewMode === "simplified" ? "active" : ""}`}
              onClick={() => setViewMode("simplified")}
            >
              Simplified ({simplifiedCount})
            </button>
          </div>
        </div>
      </div>

      {/* Savings & Algorithm Summary Banner */}
      <div className="graph-savings-banner">
        {viewMode === "simplified" ? (
          savedCount > 0 ? (
            <span className="savings-highlight">
              ⚡ <strong>Multi-Party Simplification:</strong> Reduced {rawCount} payments down to {simplifiedCount}{" "}
              <span className="saved-badge">Saved {savedCount} transaction{savedCount > 1 ? "s" : ""}</span>
            </span>
          ) : (
            <span>
              ✓ <strong>Optimal State:</strong> {simplifiedCount === 0 ? "All settled up!" : `${simplifiedCount} direct settlements needed.`}
            </span>
          )
        ) : (
          <span className="raw-notice">
            ⚠️ Showing <strong>{rawCount} unsimplified bilateral debts</strong> before greedy debt reduction.
          </span>
        )}
      </div>

      {/* SVG Directed Graph Canvas */}
      <div className="svg-canvas-wrapper">
        <svg
          viewBox="0 0 560 360"
          className="debt-svg"
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            {/* Arrowhead marker */}
            <marker
              id="arrowhead-simplified"
              markerWidth="10"
              markerHeight="7"
              refX="8"
              refY="3.5"
              orient="auto"
            >
              <polygon points="0 0, 10 3.5, 0 7" fill="#735747" />
            </marker>
            <marker
              id="arrowhead-raw"
              markerWidth="10"
              markerHeight="7"
              refX="8"
              refY="3.5"
              orient="auto"
            >
              <polygon points="0 0, 10 3.5, 0 7" fill="#b58e7f" />
            </marker>
            <marker
              id="arrowhead-highlight"
              markerWidth="10"
              markerHeight="7"
              refX="8"
              refY="3.5"
              orient="auto"
            >
              <polygon points="0 0, 10 3.5, 0 7" fill="#a6443a" />
            </marker>

            {/* Subtle glow filter */}
            <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="2" stdDeviation="4" floodOpacity="0.12" />
            </filter>
          </defs>

          {/* Background Grid Pattern */}
          <rect width="560" height="360" fill="#f7f3ee" rx="16" />

          {/* Directed Debt Curved Edges */}
          {edgesWithGeometry.map((edge) => {
            const isHighlighted =
              hoveredNode === edge.from ||
              hoveredNode === edge.to ||
              hoveredEdge === edge.id;
            const isFaded =
              (hoveredNode && hoveredNode !== edge.from && hoveredNode !== edge.to) ||
              (hoveredEdge && hoveredEdge !== edge.id);

            const strokeColor = isHighlighted
              ? "#a6443a"
              : viewMode === "simplified"
              ? "#735747"
              : "#b58e7f";
            const markerType = isHighlighted
              ? "url(#arrowhead-highlight)"
              : viewMode === "simplified"
              ? "url(#arrowhead-simplified)"
              : "url(#arrowhead-raw)";

            return (
              <g
                key={edge.id}
                className="debt-edge-group"
                onMouseEnter={() => setHoveredEdge(edge.id)}
                onMouseLeave={() => setHoveredEdge(null)}
                style={{
                  opacity: isFaded ? 0.2 : 1,
                  transition: "opacity 0.2s ease",
                }}
              >
                {/* Invisible wider path for easy hover targeting */}
                <path
                  d={edge.pathD}
                  fill="none"
                  stroke="transparent"
                  strokeWidth="18"
                  style={{ cursor: "pointer" }}
                />

                {/* Visible curved debt arrow */}
                <path
                  d={edge.pathD}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={isHighlighted ? 3 : 2}
                  strokeDasharray={viewMode === "raw" ? "4 4" : "none"}
                  markerEnd={markerType}
                />

                {/* Amount Pill at Curve Midpoint */}
                <g transform={`translate(${edge.midX}, ${edge.midY})`}>
                  <rect
                    x="-26"
                    y="-11"
                    width="52"
                    height="22"
                    rx="11"
                    fill="#ffffff"
                    stroke={strokeColor}
                    strokeWidth="1.5"
                    filter="url(#glow)"
                  />
                  <text
                    x="0"
                    y="4"
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="700"
                    fill={strokeColor}
                    style={{ pointerEvents: "none" }}
                  >
                    ${Number(edge.amount).toFixed(0)}
                  </text>
                </g>
              </g>
            );
          })}

          {/* Participant Nodes */}
          {nodes.map((node) => {
            const isConnected =
              hoveredEdge &&
              edgesWithGeometry.some(
                (e) =>
                  e.id === hoveredEdge && (e.from === node.id || e.to === node.id)
              );
            const isSelfHovered = hoveredNode === node.id;
            const isHighlighted = isSelfHovered || isConnected;
            const isFaded =
              (hoveredNode && !isSelfHovered) || (hoveredEdge && !isConnected);

            return (
              <g
                key={node.id}
                className="graph-node-group"
                transform={`translate(${node.x}, ${node.y})`}
                onMouseEnter={() => setHoveredNode(node.id)}
                onMouseLeave={() => setHoveredNode(null)}
                style={{
                  cursor: "pointer",
                  opacity: isFaded ? 0.35 : 1,
                  transition: "all 0.2s ease",
                }}
              >
                {/* Node Outer Ring */}
                <circle
                  r={isHighlighted ? 24 : 20}
                  fill={node.color}
                  stroke="#ffffff"
                  strokeWidth="3"
                  filter="url(#glow)"
                />

                {/* Initials */}
                <text
                  x="0"
                  y="4"
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="10"
                  fontWeight="800"
                  style={{ pointerEvents: "none", letterSpacing: "-0.5px" }}
                >
                  {getInitials(node.name)}
                </text>

                {/* Participant Label below node */}
                <text
                  x="0"
                  y="34"
                  textAnchor="middle"
                  fill="#3b2b25"
                  fontSize="11"
                  fontWeight={isHighlighted ? "700" : "600"}
                  style={{ pointerEvents: "none" }}
                >
                  {node.name.length > 12 ? `${node.name.slice(0, 10)}…` : node.name}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="graph-legend">
        <div className="legend-item">
          <span className="legend-indicator node" />
          <span>Member Node</span>
        </div>
        <div className="legend-item">
          <span className="legend-indicator simplified" />
          <span>Simplified Settlement ({simplifiedCount})</span>
        </div>
        <div className="legend-item">
          <span className="legend-indicator raw" />
          <span>Raw Bilateral Debt ({rawCount})</span>
        </div>
      </div>
    </section>
  );
};

export default DebtGraph;
