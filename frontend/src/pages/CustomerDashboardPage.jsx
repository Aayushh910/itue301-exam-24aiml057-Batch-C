import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { extractApiError } from '../services/api.js';
import { fetchMyParcels } from '../services/parcelService.js';
import StatusBadge from '../components/StatusBadge.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { PackageIcon, TruckIcon } from '../components/Icons.jsx';
import './CustomerDashboardPage.css';

const CustomerDashboardPage = () => {
  const { customer } = useAuth();

  const [parcels, setParcels] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [trackingQuery, setTrackingQuery] = useState('');
  const [trackedParcel, setTrackedParcel] = useState(null);
  const [trackMessage, setTrackMessage] = useState('');

  const loadParcels = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await fetchMyParcels('all');
      const list = Array.isArray(data) ? data : data?.parcels || [];
      setParcels(list);
    } catch (err) {
      setParcels([]);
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
    setTrackMessage('');

    if (!cleaned) {
      setTrackedParcel(null);
      setTrackMessage('Enter a waybill tracking ID to check its status.');
      return;
    }

    const match = parcels.find((item) => item.trackingId?.toUpperCase() === cleaned);
    if (!match) {
      setTrackedParcel(null);
      setTrackMessage(`No parcel with tracking ID "${cleaned}" was found in your bookings.`);
      return;
    }

    setTrackedParcel(match);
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
            Monitor your active shipments, track a waybill by ID, or schedule a new courier
            dispatch.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <Link to="/my-parcels" className="btn btn-secondary">
            My Parcels
          </Link>
          <Link to="/book" className="btn btn-accent">
            Book New Parcel
          </Link>
        </div>
      </header>

      {isLoading ? (
        <LoadingSpinner fullPage label="Loading your dispatch summary..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={loadParcels} />
      ) : (
        <>
          <div className="customer-metrics" aria-label="Shipment Statistics">
            <article className="metric-card">
              <span className="metric-card__label">Total Parcels Booked</span>
              <span className="metric-card__value">{totalBooked}</span>
              <p className="metric-card__hint">All shipments under your account</p>
            </article>

            <article className="metric-card">
              <span className="metric-card__label">Currently In Transit</span>
              <span className="metric-card__value">{inTransitCount}</span>
              <p className="metric-card__hint">Active line-haul dispatches</p>
            </article>

            <article className="metric-card">
              <span className="metric-card__label">Parcels Delivered</span>
              <span className="metric-card__value">{deliveredCount}</span>
              <p className="metric-card__hint">Completed deliveries</p>
            </article>
          </div>

          <div className="customer-dashboard-grid">
            <section className="surface-card dashboard-panel" aria-labelledby="recent-bookings-title">
              <div className="dashboard-panel__header">
                <h2 id="recent-bookings-title" className="dashboard-panel__title">
                  Recent Parcel Bookings
                </h2>
                <Link to="/my-parcels" className="btn btn-secondary btn-sm">
                  View All
                </Link>
              </div>

              <div className="dashboard-panel__body">
                {recentParcels.length === 0 ? (
                  <EmptyState
                    icon={<PackageIcon size={22} />}
                    title="No Bookings Yet"
                    description="Create your first parcel booking from an operational hub to track it here."
                    action={
                      <Link to="/book" className="btn btn-primary btn-sm">
                        Book a Parcel
                      </Link>
                    }
                  />
                ) : (
                  <div className="recent-parcel-list">
                    {recentParcels.map((parcel) => (
                      <article key={parcel._id || parcel.trackingId} className="recent-parcel-item">
                        <div>
                          <div className="recent-parcel-item__id">{parcel.trackingId}</div>
                          <div className="recent-parcel-item__meta">
                            {parcel.originHubId?.city ? `${parcel.originHubId.city} → ` : ''}
                            <strong>{parcel.destinationCity}</strong> &middot;{' '}
                            <span className="mono-text">{parcel.weightKg} kg</span> &middot;{' '}
                            <span style={{ textTransform: 'capitalize' }}>
                              {parcel.serviceType}
                            </span>
                          </div>
                        </div>

                        <div className="recent-parcel-item__right">
                          <span className="mono-text" style={{ fontWeight: 600 }}>
                            ₹{parcel.charge}
                          </span>
                          <StatusBadge status={parcel.status} />
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </section>

            <aside className="surface-card dashboard-panel" aria-labelledby="quick-tracking-title">
              <div className="dashboard-panel__header">
                <h2 id="quick-tracking-title" className="dashboard-panel__title">
                  Quick Tracking &amp; Actions
                </h2>
                <TruckIcon size={18} />
              </div>

              <div className="dashboard-panel__body">
                <form className="quick-track-form" onSubmit={handleQuickTrack}>
                  <label htmlFor="quick-track-input" className="form-label" style={{ display: 'none' }}>
                    Tracking ID
                  </label>
                  <input
                    id="quick-track-input"
                    type="search"
                    className="form-control mono-text"
                    placeholder="Enter Tracking ID (e.g. SP-...)"
                    value={trackingQuery}
                    onChange={(e) => setTrackingQuery(e.target.value)}
                  />
                  <button type="submit" className="btn btn-primary">
                    Track
                  </button>
                </form>

                {trackMessage && <p className="form-hint">{trackMessage}</p>}

                {trackedParcel && (
                  <div className="quick-track-result">
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '0.5rem',
                      }}
                    >
                      <strong className="mono-text">{trackedParcel.trackingId}</strong>
                      <StatusBadge status={trackedParcel.status} />
                    </div>
                    <div className="recent-parcel-item__meta">
                      Origin: <strong>{trackedParcel.originHubId?.name || 'Origin Hub'}</strong>
                      <br />
                      Destination: <strong>{trackedParcel.destinationCity}</strong>
                      <br />
                      Weight &amp; Charge:{' '}
                      <span className="mono-text">
                        {trackedParcel.weightKg} kg &middot; ₹{trackedParcel.charge}
                      </span>
                    </div>
                    <Link
                      to={`/my-parcels?tracking=${encodeURIComponent(trackedParcel.trackingId)}`}
                      className="btn btn-secondary btn-sm"
                    >
                      Manage in My Parcels
                    </Link>
                  </div>
                )}

                <div className="quick-actions-stack">
                  <Link to="/book" className="btn btn-accent btn-block">
                    Book a New Parcel
                  </Link>
                  <Link to="/my-parcels" className="btn btn-secondary btn-block">
                    Open Full Parcel History
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        </>
      )}
    </section>
  );
};

export default CustomerDashboardPage;
