import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { extractApiError } from '../services/api.js';
import { fetchMyParcels } from '../services/parcelService.js';
import StatusBadge from '../components/StatusBadge.jsx';
import ShipmentStepper from '../components/ShipmentStepper.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { ListSkeleton, StatSkeletonGrid } from '../components/Skeleton.jsx';
import { PackageIcon, SearchIcon, TruckIcon } from '../components/Icons.jsx';
import './CustomerDashboardPage.css';

const CustomerDashboardPage = () => {
  const { customer } = useAuth();

  const [parcels, setParcels] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [trackingQuery, setTrackingQuery] = useState('');
  const [selectedParcel, setSelectedParcel] = useState(null);
  const [trackNotice, setTrackNotice] = useState('');

  const loadParcels = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await fetchMyParcels('all');
      const list = Array.isArray(data) ? data : data?.parcels || [];
      setParcels(list);
      setSelectedParcel((prev) => {
        if (prev) {
          const updated = list.find((item) => item._id === prev._id);
          if (updated) return updated;
        }
        return list[0] || null;
      });
    } catch (err) {
      setParcels([]);
      setSelectedParcel(null);
      setError(extractApiError(err, 'Unable to load your parcel overview.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadParcels();
  }, [loadParcels]);

  const totalBooked = parcels.length;
  const inTransitCount = parcels.filter((p) => p.status === 'in_transit').length;
  const deliveredCount = parcels.filter((p) => p.status === 'delivered').length;
  const recentParcels = parcels.slice(0, 5);

  const handleQuickTrack = (e) => {
    e.preventDefault();
    const cleaned = trackingQuery.trim().toUpperCase();
    setTrackNotice('');

    if (!cleaned) {
      setTrackNotice('Enter a tracking ID from your bookings.');
      return;
    }

    const match = parcels.find((item) => item.trackingId?.toUpperCase() === cleaned);
    if (!match) {
      setTrackNotice(`No parcel with tracking ID "${cleaned}" was found in your bookings.`);
      return;
    }

    setSelectedParcel(match);
  };

  return (
    <section aria-labelledby="customer-dashboard-heading">
      <header className="page-header">
        <div>
          <span className="page-eyebrow">Customer Portal</span>
          <h1 id="customer-dashboard-heading" className="page-title">
            Welcome back, {customer?.name || 'Customer'}
          </h1>
          <p className="page-subtitle">
            Review your active shipments, track a waybill by ID, or book a new dispatch.
          </p>
        </div>

        <div className="page-header__actions">
          <Link to="/my-parcels" className="btn btn-secondary">
            My Parcels
          </Link>
          <Link to="/book" className="btn btn-primary">
            Book parcel
          </Link>
        </div>
      </header>

      {isLoading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-24)' }}>
          <StatSkeletonGrid count={3} />
          <ListSkeleton rows={4} />
        </div>
      ) : error ? (
        <ErrorMessage message={error} onRetry={loadParcels} />
      ) : (
        <>
          <div className="customer-metrics" aria-label="Shipment statistics">
            <article className="metric-card">
              <span className="metric-card__label">Total Booked</span>
              <span className="metric-card__value">{totalBooked}</span>
            </article>

            <article className="metric-card">
              <span className="metric-card__label">In Transit</span>
              <span className="metric-card__value">{inTransitCount}</span>
            </article>

            <article className="metric-card">
              <span className="metric-card__label">Delivered</span>
              <span className="metric-card__value">{deliveredCount}</span>
            </article>
          </div>

          <div className="customer-dashboard-grid">
            <section className="surface-card dashboard-panel" aria-labelledby="recent-bookings-title">
              <div className="dashboard-panel__header">
                <h2 id="recent-bookings-title" className="dashboard-panel__title">
                  Recent Bookings
                </h2>
                <Link to="/my-parcels" className="btn btn-ghost btn-sm">
                  View all
                </Link>
              </div>

              <div className="dashboard-panel__body">
                {recentParcels.length === 0 ? (
                  <EmptyState
                    icon={<PackageIcon size={22} />}
                    title="No shipments booked yet"
                    description="Book your first parcel from an active hub to start tracking deliveries here."
                    action={
                      <Link to="/book" className="btn btn-primary btn-sm">
                        Book parcel
                      </Link>
                    }
                  />
                ) : (
                  <div className="recent-parcel-list">
                    {recentParcels.map((parcel) => {
                      const isSelected = selectedParcel?._id === parcel._id;
                      return (
                        <button
                          key={parcel._id || parcel.trackingId}
                          type="button"
                          className={`recent-parcel-item ${
                            isSelected ? 'recent-parcel-item--selected' : ''
                          }`}
                          onClick={() => {
                            setSelectedParcel(parcel);
                            setTrackNotice('');
                          }}
                        >
                          <div>
                            <div className="recent-parcel-item__id">{parcel.trackingId}</div>
                            <div className="recent-parcel-item__meta">
                              {parcel.originHubId?.city ? `${parcel.originHubId.city} → ` : ''}
                              <strong>{parcel.destinationCity}</strong> &middot;{' '}
                              <span className="mono-text tabular-nums">{parcel.weightKg} kg</span>
                            </div>
                          </div>

                          <div className="recent-parcel-item__right">
                            <span className="recent-parcel-item__charge">₹{parcel.charge}</span>
                            <StatusBadge status={parcel.status} />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>

            <aside className="surface-card dashboard-panel" aria-labelledby="quick-tracking-title">
              <div className="dashboard-panel__header">
                <h2 id="quick-tracking-title" className="dashboard-panel__title">
                  Quick Tracking &amp; Stage Detail
                </h2>
                <TruckIcon size={18} />
              </div>

              <div className="dashboard-panel__body">
                <form className="quick-track-form" onSubmit={handleQuickTrack}>
                  <label htmlFor="quick-track-input" className="sr-only">
                    Tracking ID
                  </label>
                  <input
                    id="quick-track-input"
                    type="search"
                    className="form-control mono-text"
                    placeholder="Track by ID (e.g. SP-...)"
                    value={trackingQuery}
                    onChange={(e) => setTrackingQuery(e.target.value)}
                  />
                  <button type="submit" className="btn btn-secondary">
                    <SearchIcon size={16} />
                    <span>Track</span>
                  </button>
                </form>

                {trackNotice && (
                  <p className="form-hint" role="status">
                    {trackNotice}
                  </p>
                )}

                {selectedParcel ? (
                  <div className="detail-summary-box">
                    <div className="detail-summary-box__top">
                      <div>
                        <span className="detail-summary-label">Selected Waybill</span>
                        <strong className="mono-text" style={{ color: 'var(--color-primary)' }}>
                          {selectedParcel.trackingId}
                        </strong>
                      </div>
                      <StatusBadge status={selectedParcel.status} />
                    </div>

                    <ShipmentStepper
                      status={selectedParcel.status}
                      updatedAt={selectedParcel.updatedAt}
                    />

                    <div className="detail-summary-grid">
                      <div>
                        <span className="detail-summary-label">Origin Hub</span>
                        <span className="detail-summary-value">
                          {selectedParcel.originHubId?.name
                            ? `${selectedParcel.originHubId.name} (${selectedParcel.originHubId.city})`
                            : '—'}
                        </span>
                      </div>
                      <div>
                        <span className="detail-summary-label">Destination</span>
                        <span className="detail-summary-value">{selectedParcel.destinationCity}</span>
                      </div>
                      <div>
                        <span className="detail-summary-label">Weight &amp; Tier</span>
                        <span
                          className="detail-summary-value tabular-nums"
                          style={{ textTransform: 'capitalize' }}
                        >
                          <span className="mono-text">{selectedParcel.weightKg} kg</span> &middot;{' '}
                          {selectedParcel.serviceType}
                        </span>
                      </div>
                      <div>
                        <span className="detail-summary-label">Confirmed Charge</span>
                        <span className="detail-summary-value mono-text tabular-nums">
                          ₹{selectedParcel.charge}
                        </span>
                      </div>
                    </div>

                    <Link
                      to={`/my-parcels?tracking=${encodeURIComponent(selectedParcel.trackingId)}`}
                      className="btn btn-secondary btn-sm"
                    >
                      Manage in My Parcels
                    </Link>
                  </div>
                ) : (
                  <EmptyState
                    icon={<TruckIcon size={20} />}
                    title="No active waybill selected"
                    description="Book a parcel or enter a tracking ID above to inspect its transit stage."
                  />
                )}
              </div>
            </aside>
          </div>
        </>
      )}
    </section>
  );
};

export default CustomerDashboardPage;
