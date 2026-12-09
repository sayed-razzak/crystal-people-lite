type WorkspaceSection = "dashboard" | "employees" | "profile" | "reviews" | "analytics" | "copilot";

const sectionNames: Record<WorkspaceSection, string> = {
  dashboard: "team overview", employees: "employee directory", profile: "performance history",
  reviews: "review workspace", analytics: "analytics and reports", copilot: "AI Copilot",
};

export function WorkspaceSkeleton({ section }: { section: WorkspaceSection }) {
  return <div className="workspace-skeleton" role="status" aria-label={`Loading ${sectionNames[section]}`}>
    <div className="skeleton-heading" aria-hidden="true"><i /><i /></div>
    <div className="skeleton-content" aria-hidden="true">
      {section === "dashboard" && <div className="card skeleton-cycle"><i /><i /></div>}
      {section === "profile" && <div className="card skeleton-profile"><i /><div><i /><i /></div></div>}
      {section === "reviews" && <div className="card skeleton-cycle"><i /><i /></div>}
      {(section === "dashboard" || section === "profile" || section === "analytics") &&
        <div className={section === "dashboard" ? "metrics-grid" : "metrics-grid three"}>
          {Array.from({ length: section === "dashboard" ? 4 : 3 }, (_, index) => <div className="card skeleton-metric" key={index}><i /><i /><i /></div>)}
        </div>}
      {section === "employees" || section === "profile" ? <div className="card skeleton-list">
        {Array.from({ length: 5 }, (_, index) => <div key={index}><i /><i /><i /></div>)}
      </div> : section === "copilot" ? <div className="card skeleton-chart"><i /><i /></div>
        : <div className="dashboard-grid"><div className="card skeleton-chart"><i /><i /></div><div className="card skeleton-list">
          {Array.from({ length: 3 }, (_, index) => <div key={index}><i /><i /><i /></div>)}
        </div></div>}
    </div>
  </div>;
}
