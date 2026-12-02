export default function Loading() {
  return (
    <main
      id="main"
      className="route-loading container section"
      role="status"
      aria-label="Loading page"
      aria-busy="true"
    >
      <span className="route-progress" />
      <div className="skeleton skeleton-title" />
      <div className="skeleton skeleton-copy" />
      <div className="loading-cards">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="loading-card">
            <div className="skeleton skeleton-image" />
            <div className="skeleton skeleton-copy" />
            <div className="skeleton skeleton-copy" />
          </div>
        ))}
      </div>
      <span className="sr-only">Loading page…</span>
    </main>
  );
}
