import { Sun, Sunset, Moon } from "lucide-react";
import { formatCurrency, formatSingleDate } from "../utils/formatters";
import { ActivityCard } from "./ActivityCard";
import { RouteSummaryCard } from "./RouteSummaryCard";

const TIME_SECTIONS = [
  { key: "morning_activities", label: "Morning", icon: Sun, badgeColor: "badge-warning" },
  { key: "afternoon_activities", label: "Afternoon", icon: Sunset, badgeColor: "badge-accent" },
  { key: "evening_activities", label: "Evening", icon: Moon, badgeColor: "badge-teal" },
];

export function ItineraryDayCard({ day, currency = "USD", onSavePlace, savingPlace = false }) {
  if (!day) return null;

  return (
    <section className="card card-pad fade-in">
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: "0.75rem",
          marginBottom: "1.15rem",
          paddingBottom: "1rem",
          borderBottom: "1px solid var(--border-subtle)",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
            <span className="badge badge-teal">Day {day.day_number}</span>
            {day.date && <span className="badge">{formatSingleDate(day.date)}</span>}
            {day.area_focus && <span className="badge badge-accent">{day.area_focus}</span>}
          </div>
          <h3 className="display-font" style={{ margin: "0.55rem 0 0", fontSize: "1.4rem" }}>
            {day.theme || `Day ${day.day_number} Exploration`}
          </h3>
        </div>

        {day.daily_budget && (
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>Est. Day Spend</div>
            <div style={{ fontWeight: 700, fontSize: "1.08rem", color: "var(--brand-primary)" }}>
              {formatCurrency(day.daily_budget.total, day.daily_budget.currency || currency)}
            </div>
          </div>
        )}
      </div>

      <RouteSummaryCard
        routeSummary={day.route_summary}
        transportationNotes={day.transportation_notes}
      />

      <div style={{ display: "flex", flexDirection: "column", gap: "1.4rem" }}>
        {TIME_SECTIONS.map(({ key, label, icon: Icon, badgeColor }) => {
          const activities = day[key] || [];
          return (
            <div key={key}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.65rem" }}>
                <span className={`badge ${badgeColor}`}>
                  <Icon size={13} />
                  {label}
                </span>
              </div>

              {activities.length === 0 ? (
                <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--text-muted)", paddingLeft: "0.5rem" }}>
                  Free time to explore at your own pace.
                </p>
              ) : (
                <div className="time-block" style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                  {activities.map((activity, idx) => (
                    <ActivityCard
                      key={`${key}-${activity.name}-${idx}`}
                      activity={activity}
                      currency={day.daily_budget?.currency || currency}
                      onSavePlace={onSavePlace}
                      savingPlace={savingPlace}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {day.notes && (
        <div className="alert alert-info" style={{ marginTop: "1.25rem" }}>
          <span>
            <strong>Day notes:</strong> {day.notes}
          </span>
        </div>
      )}
    </section>
  );
}
