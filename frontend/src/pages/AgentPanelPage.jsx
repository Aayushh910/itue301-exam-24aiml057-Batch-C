import { useCallback, useEffect, useState } from 'react';
import { extractApiError } from '../services/api.js';
import { fetchHubs, updateHubOperationalStatus } from '../services/hubService.js';
import { lookupParcelForAgent, updateParcelStatus } from '../services/parcelService.js';
import StatusBadge from '../components/StatusBadge.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { TruckIcon, WarehouseIcon } from '../components/Icons.jsx';
import './AgentPanelPage.css';

const NEXT_PERMITTED_STATUS = {
  booked: 'in_transit',
  in_transit: 'out_for_delivery',
  out_for_delivery: 'delivered',
};

const STATUS_LABELS = {
  booked: 'Booked',
  in_transit: 'In Transit',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

const AgentPanelPage = () => {
  // Parcel lookup & status transition state
  const [lookupInput, setLookupInput] = useState('');
  const [activeParcel, setActiveParcel] = useState(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [statusUpdateLoading, setStatusUpdateLoading] = useState(false);
  const [parcelSuccess, setParcelSuccess] = useState('');

  // Hub management state
  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [hubsError, setHubsError] = useState('');
  const [hubActionError, setHubActionError] = useState('');
  const [hubActionSuccess, setHubActionSuccess] = useState('');
  const [updatingHubId, setUpdatingHubId] = useState('');

  const loadHubs = useCallback(async () => {
    setHubsLoading(true);
    setHubsError('');
    try {
      const data = await fetchHubs();
      const list = Array.isArray(data) ? data : data?.hubs || [];
      setHubs(list);
    } catch (error) {
      setHubs([]);
      setHubsError(extractApiError(error, 'Unable to load dispatch hubs.'));
    } finally {
      setHubsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHubs();
  }, [loadHubs]);

  const handleParcelLookup = async (e) => {
    e.preventDefault();
    const trimmed = lookupInput.trim();
    setLookupError('');
    setParcelSuccess('');

    if (!trimmed) {
      setLookupError('Enter a tracking ID (e.g., SP-...) or parcel ID to look up.');
      setActiveParcel(null);
      return;
    }

    setLookupLoading(true);
    try {
      const data = await lookupParcelForAgent(trimmed);
      setActiveParcel(data?.parcel || data);
    } catch (error) {
      setActiveParcel(null);
      setLookupError(extractApiError(error, `No parcel found for "${trimmed}".`));
    } finally {
      setLookupLoading(false);
    }
  };

  const nextStatus = activeParcel ? NEXT_PERMITTED_STATUS[activeParcel.status] || null : null;

  const handleAdvanceStatus = async () => {
    if (!activeParcel || !nextStatus || statusUpdateLoading) return;

    setStatusUpdateLoading(true);
    setLookupError('');
    setParcelSuccess('');

    try {
      const response = await updateParcelStatus(activeParcel._id, nextStatus);
      const updated = response?.parcel || response;
      setActiveParcel(updated);
      setParcelSuccess(
        `Waybill ${updated.trackingId} transitioned to "${STATUS_LABELS[updated.status] || updated.status}".`
      );
    } catch (error) {
      setLookupError(
        extractApiError(error, `Failed to update status for waybill ${activeParcel.trackingId}.`)
      );
    } finally {
      setStatusUpdateLoading(false);
    }
  };

  const handleToggleHubStatus = async (hub) => {
    if (updatingHubId) return;
    const nextOperational = !hub.isOperational;

    setUpdatingHubId(hub._id);
    setHubActionError('');
    setHubActionSuccess('');

    try {
      const response = await updateHubOperationalStatus(hub._id, nextOperational);
      const updatedHub = response?.hub || response;
      setHubs((prev) =>
        prev.map((item) =>
          item._id === hub._id
            ? {
                ...item,
                isOperational:
                  typeof updatedHub?.isOperational === 'boolean'
                    ? updatedHub.isOperational
                    : nextOperational,
              }
            : item
        )
      );
      setHubActionSuccess(
        `${hub.name} is now marked as ${nextOperational ? 'Operational' : 'Non-Operational'}.`
      );
    } catch (error) {
      setHubActionError(
        extractApiError(error, `Failed to update operational state for ${hub.name}.`)
      );
    } finally {
      setUpdatingHubId('');
    }
  };

  return (
    <section aria-labelledby="agent-panel-heading">
      <header className="page-header">
        <div>
          <span className="page-eyebrow">Operations &amp; Dispatch</span>
          <h1 id="agent-panel-heading" className="page-title">
            Agent Dispatch Console
          </h1>
          <p className="page-subtitle">
            Look up shipments by tracking ID or parcel ID to advance delivery milestones, and
            manage hub operational status.
          </p>
        </div>
      </header>

      <div className="agent-sections">
        {/* Parcel Operations Section */}
        <section className="surface-card agent-panel-card" aria-labelledby="parcel-ops-heading">
          <div className="agent-panel-card__header">
            <div>
              <h2 id="parcel-ops-heading" className="agent-panel-card__title">
                <TruckIcon size={19} />
                <span>Parcel Operations</span>
              </h2>
              <p className="agent-panel-card__subtitle">
                Allowed lifecycle: Booked &rarr; In Transit &rarr; Out for Delivery &rarr; Delivered
              </p>
            </div>
          </div>

          <div className="agent-panel-card__body">
            <form className="agent-lookup-form" onSubmit={handleParcelLookup}>
              <label htmlFor="agent-parcel-lookup" className="form-label" style={{ display: 'none' }}>
                Tracking ID or Parcel ID
              </label>
              <input
                id="agent-parcel-lookup"
                type="search"
                className="form-control mono-text"
                placeholder="Enter Tracking ID (SP-...) or Parcel ID..."
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                disabled={lookupLoading}
              />
              <button type="submit" className="btn btn-primary" disabled={lookupLoading}>
                {lookupLoading ? 'Searching...' : 'Find Parcel'}
              </button>
            </form>

            {lookupError && (
              <ErrorMessage message={lookupError} onDismiss={() => setLookupError('')} />
            )}

            {parcelSuccess && (
              <div className="agent-feedback-success" role="status">
                {parcelSuccess}
              </div>
            )}

            {lookupLoading ? (
              <LoadingSpinner label="Looking up parcel record..." />
            ) : !activeParcel ? (
              <EmptyState
                icon={<TruckIcon size={22} />}
                title="Lookup a Parcel to Update Status"
                description="Enter a valid tracking ID or MongoDB parcel ID above to inspect shipment details and advance its delivery stage."
              />
            ) : (
              <article className="agent-parcel-detail">
                <div className="agent-parcel-detail__head">
                  <div>
                    <span className="agent-detail-item__label">Waybill Tracking ID</span>
                    <span className="agent-row__id">{activeParcel.trackingId}</span>
                  </div>
                  <StatusBadge status={activeParcel.status} />
                </div>

                <div className="agent-parcel-detail__grid">
                  <div>
                    <span className="agent-detail-item__label">Origin Hub</span>
                    <span className="agent-detail-item__value">
                      {activeParcel.originHubId
                        ? `${activeParcel.originHubId.name} (${activeParcel.originHubId.city})`
                        : '—'}
                    </span>
                  </div>
                  <div>
                    <span className="agent-detail-item__label">Destination City</span>
                    <span className="agent-detail-item__value">{activeParcel.destinationCity}</span>
                  </div>
                  <div>
                    <span className="agent-detail-item__label">Weight &amp; Service</span>
                    <span className="agent-detail-item__value">
                      <span className="mono-text">{activeParcel.weightKg} kg</span> &middot;{' '}
                      <span style={{ textTransform: 'capitalize' }}>
                        {activeParcel.serviceType}
                      </span>
                    </span>
                  </div>
                  <div>
                    <span className="agent-detail-item__label">Charge</span>
                    <span className="agent-detail-item__value mono-text">
                      ₹{activeParcel.charge}
                    </span>
                  </div>
                  {activeParcel.customerId && (
                    <div style={{ gridColumn: '1 / -1' }}>
                      <span className="agent-detail-item__label">Customer</span>
                      <span className="agent-detail-item__value">
                        {activeParcel.customerId.name} ({activeParcel.customerId.email})
                      </span>
                    </div>
                  )}
                </div>

                <div className="agent-transition-box">
                  <div>
                    <span className="agent-detail-item__label">Status Transition Control</span>
                    <div style={{ fontSize: '0.875rem', marginTop: '2px' }}>
                      Current:{' '}
                      <strong>{STATUS_LABELS[activeParcel.status] || activeParcel.status}</strong>
                      {' · '}
                      Next Permitted:{' '}
                      <strong>
                        {nextStatus
                          ? STATUS_LABELS[nextStatus]
                          : 'None (Final state reached)'}
                      </strong>
                    </div>
                  </div>

                  {nextStatus ? (
                    <button
                      type="button"
                      className="btn btn-accent"
                      disabled={statusUpdateLoading}
                      onClick={handleAdvanceStatus}
                    >
                      {statusUpdateLoading
                        ? 'Updating...'
                        : `Advance to ${STATUS_LABELS[nextStatus]}`}
                    </button>
                  ) : (
                    <button type="button" className="btn btn-secondary" disabled>
                      Final State Locked
                    </button>
                  )}
                </div>
              </article>
            )}
          </div>
        </section>

        {/* Hub Management Section */}
        <section className="surface-card agent-panel-card" aria-labelledby="hub-mgmt-heading">
          <div className="agent-panel-card__header">
            <div>
              <h2 id="hub-mgmt-heading" className="agent-panel-card__title">
                <WarehouseIcon size={19} />
                <span>Hub Management</span>
              </h2>
              <p className="agent-panel-card__subtitle">
                Toggle hub operational status for customer bookings.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={loadHubs}
              disabled={hubsLoading}
            >
              Refresh Hubs
            </button>
          </div>

          <div className="agent-panel-card__body">
            {hubActionError && (
              <ErrorMessage message={hubActionError} onDismiss={() => setHubActionError('')} />
            )}

            {hubActionSuccess && (
              <div className="agent-feedback-success" role="status">
                {hubActionSuccess}
              </div>
            )}

            {hubsLoading ? (
              <LoadingSpinner label="Loading regional hubs..." />
            ) : hubsError ? (
              <ErrorMessage message={hubsError} onRetry={loadHubs} />
            ) : hubs.length === 0 ? (
              <EmptyState
                icon={<WarehouseIcon size={22} />}
                title="No Hubs Found"
                description="No dispatch hubs were returned by the backend server."
              />
            ) : (
              <div className="agent-list">
                {hubs.map((hub) => {
                  const isUpdating = updatingHubId === hub._id;
                  return (
                    <article key={hub._id} className="agent-row">
                      <div className="agent-row__top">
                        <div>
                          <div className="agent-row__id">{hub.name}</div>
                          <div className="agent-row__meta">
                            {hub.city} &middot; Pincode{' '}
                            <span className="mono-text">{hub.pincode}</span>
                          </div>
                        </div>
                        <span
                          className={`hub-status-pill ${
                            hub.isOperational
                              ? 'hub-status-pill--active'
                              : 'hub-status-pill--inactive'
                          }`}
                        >
                          {hub.isOperational ? 'Operational' : 'Non-Operational'}
                        </span>
                      </div>

                      <div className="agent-row__controls">
                        <span className="agent-row__meta">
                          {hub.isOperational
                            ? 'Available for customer origin selection'
                            : 'Suspended from new parcel bookings'}
                        </span>
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            hub.isOperational ? 'btn-danger-outline' : 'btn-primary'
                          }`}
                          disabled={isUpdating}
                          onClick={() => handleToggleHubStatus(hub)}
                        >
                          {isUpdating
                            ? 'Saving...'
                            : hub.isOperational
                              ? 'Mark Non-Operational'
                              : 'Mark Operational'}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </section>
  );
};

export default AgentPanelPage;
