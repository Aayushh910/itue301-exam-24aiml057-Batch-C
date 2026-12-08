import { useCallback, useEffect, useState } from 'react';
import { extractApiError } from '../services/api.js';
import { fetchHubs, updateHubOperationalStatus } from '../services/hubService.js';
import { lookupParcelForAgent, updateParcelStatus } from '../services/parcelService.js';
import StatusBadge from '../components/StatusBadge.jsx';
import ShipmentStepper from '../components/ShipmentStepper.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ToggleSwitch from '../components/ToggleSwitch.jsx';
import { ListSkeleton } from '../components/Skeleton.jsx';
import { useToast } from '../components/Toast.jsx';
import { SearchIcon, TruckIcon, WarehouseIcon } from '../components/Icons.jsx';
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
  const { showToast } = useToast();

  // Parcel lookup & status transition state
  const [lookupInput, setLookupInput] = useState('');
  const [activeParcel, setActiveParcel] = useState(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [statusUpdateLoading, setStatusUpdateLoading] = useState(false);

  // Hub management state
  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [hubsError, setHubsError] = useState('');
  const [hubActionError, setHubActionError] = useState('');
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

    try {
      const response = await updateParcelStatus(activeParcel._id, nextStatus);
      const updated = response?.parcel || response;
      setActiveParcel(updated);
      showToast(
        `${updated.trackingId} marked as ${STATUS_LABELS[updated.status] || updated.status}`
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
      showToast(
        `${hub.name} marked ${nextOperational ? 'Operational' : 'Non-Operational'}`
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
            Scan or enter a tracking ID to advance parcel delivery stages, and control hub
            operational availability.
          </p>
        </div>
      </header>

      {/* Fast Operational Lookup Bar */}
      <div className="surface-card agent-lookup-banner">
        <form className="agent-lookup-form" onSubmit={handleParcelLookup}>
          <div className="agent-lookup-input-wrap">
            <span className="agent-lookup-icon" aria-hidden="true">
              <SearchIcon size={18} />
            </span>
            <label htmlFor="agent-parcel-lookup" className="sr-only">
              Tracking ID or Parcel ID
            </label>
            <input
              id="agent-parcel-lookup"
              type="search"
              autoFocus
              className="form-control agent-lookup-input"
              placeholder="Scan or enter Tracking ID (e.g. SP-...) or Parcel ID and press Enter"
              value={lookupInput}
              onChange={(e) => setLookupInput(e.target.value)}
              disabled={lookupLoading}
            />
          </div>
          <button
            type="submit"
            className={`btn btn-secondary ${lookupLoading ? 'btn--loading' : ''}`}
            disabled={lookupLoading}
          >
            {lookupLoading ? 'Searching...' : 'Look Up Parcel'}
          </button>
        </form>
      </div>

      <div className="agent-sections">
        {/* Left: Parcel Lookup Result & Transition */}
        <section className="surface-card agent-panel-card" aria-labelledby="parcel-ops-heading">
          <div className="agent-panel-card__header">
            <div>
              <h2 id="parcel-ops-heading" className="agent-panel-card__title">
                <TruckIcon size={19} />
                <span>Parcel Operations</span>
              </h2>
              <p className="agent-panel-card__subtitle">
                Allowed sequence: Booked &rarr; In Transit &rarr; Out for Delivery &rarr; Delivered
              </p>
            </div>
          </div>

          <div className="agent-panel-card__body">
            {lookupError && (
              <ErrorMessage message={lookupError} onDismiss={() => setLookupError('')} />
            )}

            {lookupLoading ? (
              <ListSkeleton rows={2} />
            ) : !activeParcel ? (
              <EmptyState
                icon={<TruckIcon size={22} />}
                title="Ready for parcel lookup"
                description="Enter a tracking ID or MongoDB parcel ID above and press Enter to inspect its details."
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

                <ShipmentStepper
                  status={activeParcel.status}
                  updatedAt={activeParcel.updatedAt}
                />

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
                    <span
                      className="agent-detail-item__value tabular-nums"
                      style={{ textTransform: 'capitalize' }}
                    >
                      <span className="mono-text">{activeParcel.weightKg} kg</span> &middot;{' '}
                      {activeParcel.serviceType}
                    </span>
                  </div>
                  <div>
                    <span className="agent-detail-item__label">Confirmed Charge</span>
                    <span className="agent-detail-item__value mono-text tabular-nums">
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
                    <span className="agent-detail-item__label">Next Status Transition</span>
                    <div style={{ fontSize: 'var(--text-14)' }}>
                      Current:{' '}
                      <strong>{STATUS_LABELS[activeParcel.status] || activeParcel.status}</strong>
                    </div>
                  </div>

                  {nextStatus ? (
                    <button
                      type="button"
                      className={`btn btn-primary ${statusUpdateLoading ? 'btn--loading' : ''}`}
                      disabled={statusUpdateLoading}
                      onClick={handleAdvanceStatus}
                    >
                      {statusUpdateLoading
                        ? 'Updating...'
                        : `Mark as ${STATUS_LABELS[nextStatus]}`}
                    </button>
                  ) : (
                    <button type="button" className="btn btn-secondary" disabled>
                      Final State Reached
                    </button>
                  )}
                </div>
              </article>
            )}
          </div>
        </section>

        {/* Right: Hub List with Accessible Toggle Switches */}
        <section className="surface-card agent-panel-card" aria-labelledby="hub-mgmt-heading">
          <div className="agent-panel-card__header">
            <div>
              <h2 id="hub-mgmt-heading" className="agent-panel-card__title">
                <WarehouseIcon size={19} />
                <span>Hub Availability</span>
              </h2>
              <p className="agent-panel-card__subtitle">
                Switch hubs operational or non-operational.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={loadHubs}
              disabled={hubsLoading}
            >
              Refresh
            </button>
          </div>

          <div className="agent-panel-card__body">
            {hubActionError && (
              <ErrorMessage message={hubActionError} onDismiss={() => setHubActionError('')} />
            )}

            {hubsLoading ? (
              <ListSkeleton rows={3} />
            ) : hubsError ? (
              <ErrorMessage message={hubsError} onRetry={loadHubs} />
            ) : hubs.length === 0 ? (
              <EmptyState
                icon={<WarehouseIcon size={22} />}
                title="No hubs found"
                description="No dispatch hubs were returned by the server."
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
                      </div>

                      <div className="agent-row__controls">
                        <span className="agent-row__meta" style={{ marginTop: 0 }}>
                          {hub.isOperational
                            ? 'Accepting new parcel bookings'
                            : 'Paused from new bookings'}
                        </span>
                        <ToggleSwitch
                          checked={hub.isOperational}
                          disabled={isUpdating}
                          label={`Toggle operational status for ${hub.name}`}
                          onChange={() => handleToggleHubStatus(hub)}
                        />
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
