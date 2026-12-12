import { Wallet } from "lucide-react";
import { formatCurrency } from "../utils/formatters";

const CATEGORIES = [
  { key: "accommodation", label: "Accommodation" },
  { key: "food", label: "Food & Dining" },
  { key: "transportation", label: "Transportation" },
  { key: "activities", label: "Activities" },
  { key: "miscellaneous", label: "Miscellaneous" },
];

export function BudgetBreakdownCard({ budgetBreakdown, fallbackTotal, currency = "USD" }) {
  const effectiveCurrency = budgetBreakdown?.currency || currency;
  const total = budgetBreakdown?.total || fallbackTotal || 0;

  return (
    <div className="card card-pad">
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1rem" }}>
        <Wallet size={18} color="var(--brand-primary)" />
        <h3 className="display-font" style={{ margin: 0, fontSize: "1.18rem" }}>
          Estimated Budget Breakdown
        </h3>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
        {CATEGORIES.map(({ key, label }) => {
          const val = Number(budgetBreakdown?.[key] || 0);
          const pct = total > 0 ? Math.min(100, Math.round((val / total) * 100)) : 0;
          return (
            <div key={key}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.88rem", marginBottom: "0.25rem" }}>
                <span style={{ color: "var(--text-secondary)" }}>{label}</span>
                <span style={{ fontWeight: 600 }}>{formatCurrency(val, effectiveCurrency)}</span>
              </div>
              <div style={{ height: 6, borderRadius: 99, background: "var(--bg-subtle)", overflow: "hidden" }}>
                <div
                  style={{
                    width: `${pct}%`,
                    height: "100%",
                    background: "var(--brand-primary)",
                    borderRadius: 99,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div
        style={{
          marginTop: "1rem",
          paddingTop: "0.85rem",
          borderTop: "1px solid var(--border-subtle)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontWeight: 700,
        }}
      >
        <span>Total Planned Budget</span>
        <span style={{ color: "var(--brand-primary)", fontSize: "1.12rem" }}>
          {formatCurrency(total, effectiveCurrency)}
        </span>
      </div>

      {budgetBreakdown?.notes && (
        <p style={{ margin: "0.65rem 0 0", fontSize: "0.82rem", color: "var(--text-muted)" }}>
          {budgetBreakdown.notes}
        </p>
      )}
    </div>
  );
}
