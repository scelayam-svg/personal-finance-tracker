export function SkeletonDashboard() {
  return (
    <div>
      <div className="skeleton-stats-grid">
        {[1, 2, 3].map((i) => (
          <div key={i} className="skeleton-stat-card">
            <div className="skeleton skeleton-line-sm" />
            <div className="skeleton skeleton-line-lg" />
          </div>
        ))}
      </div>
      <div className="card">
        <div className="skeleton skeleton-chart-box" />
      </div>
    </div>
  );
}

export function SkeletonTable({ rows = 5 }: { rows?: number }) {
  return (
    <div className="data-table">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton-table-row">
          <div className="skeleton skeleton-line-sm" />
          <div className="skeleton skeleton-line-sm" />
          <div className="skeleton skeleton-line-sm" />
          <div className="skeleton skeleton-line-sm" />
          <div className="skeleton skeleton-line-sm" />
          <div className="skeleton skeleton-line-sm" style={{ width: "20px" }} />
        </div>
      ))}
    </div>
  );
}

export function SkeletonCards({ count = 3 }: { count?: number }) {
  return (
    <div className="skeleton-card-grid">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="skeleton-account-card">
          <div className="skeleton skeleton-line-sm" style={{ width: "40%" }} />
          <div className="skeleton skeleton-line-sm" style={{ width: "70%" }} />
          <div className="skeleton skeleton-line-lg" />
        </div>
      ))}
    </div>
  );
}