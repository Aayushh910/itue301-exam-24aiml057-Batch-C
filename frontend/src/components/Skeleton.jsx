export const StatSkeletonGrid = ({ count = 3 }) => (
  <div className="skeleton-grid-3" aria-busy="true" aria-label="Loading statistics">
    {Array.from({ length: count }).map((_, index) => (
      <div key={index} className="skeleton-card">
        <div className="skeleton skeleton--text" style={{ width: '60%' }} />
        <div className="skeleton skeleton--stat" />
        <div className="skeleton skeleton--text" style={{ width: '75%' }} />
      </div>
    ))}
  </div>
);

export const ParcelCardSkeletonGrid = ({ count = 6 }) => (
  <div className="skeleton-grid-3" aria-busy="true" aria-label="Loading parcels">
    {Array.from({ length: count }).map((_, index) => (
      <div key={index} className="skeleton-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
          <div className="skeleton skeleton--title" />
          <div className="skeleton skeleton--badge" />
        </div>
        <div className="skeleton skeleton--text" style={{ height: '38px' }} />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
          <div className="skeleton skeleton--text" />
          <div className="skeleton skeleton--text" />
        </div>
        <div className="skeleton skeleton--text" style={{ width: '40%' }} />
      </div>
    ))}
  </div>
);

export const ListSkeleton = ({ rows = 4 }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }} aria-busy="true">
    {Array.from({ length: rows }).map((_, index) => (
      <div key={index} className="skeleton-card" style={{ padding: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem' }}>
          <div className="skeleton skeleton--title" style={{ width: '45%' }} />
          <div className="skeleton skeleton--badge" />
        </div>
        <div className="skeleton skeleton--text" style={{ width: '75%' }} />
      </div>
    ))}
  </div>
);
