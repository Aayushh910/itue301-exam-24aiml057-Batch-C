import { useCallback, useEffect, useState } from 'react';
import { extractApiError } from '../services/api.js';
import { fetchHubs, updateHubOperationalStatus } from '../services/hubService.js';
import { fetchAgentParcels, updateParcelStatus } from '../services/parcelService.js';
import StatusBadge from '../components/StatusBadge.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { TruckIcon, WarehouseIcon } from '../components/Icons.jsx';
import './AgentPanelPage.css';

const PARCEL_STATUS_OPTIONS = [
  { value: 'booked', label: 'Booked' },
  { value: 'in_transit', label: 'In Transit' },
  { value: 'out_for_delivery', label: 'Out for Delivery' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

const AgentPanelPage = () => {
  // Parcel Operations state
  const [parcels, setParcels] = useState([]);
  const [parcelsLoading, setParcelsLoading] = useState(true);
  const [parcelsError, setParcelsError] = useState('');
  const [parcelActionError, setParcelActionError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [draftStatuses, setDraftStatuses] = useState({});
  const [updatingTrackingId, setUpdatingTrackingId] = useState('');

  // Hub Management state
  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [hubsError, setHubsError] = useState('');
  const [hubActionError, setHubActionError] = useState('');
  const [updatingHubId, setUpdatingHubId] = useState('');

  const loadParcels = useCallback(async () => {
    setParcelsLoading(true);
    setParcelsError('');
    try {
      const data = await fetchAgentParcels();
      const list = Array.isArray(data) ? data : data?.parcels || [];
      setParcels(list);
    } catch (error) {
      setParcels([]);
      setParcelsError(
        extractApiError(
          error,
          'Unable to load parcels for dispatch operations. Backend parcel endpoints will be connected in Phase 2.'
        )
      );
    } finally {
      setParcelsLoading(false);
    }
  }, []);

  const loadHubs = useCallback(async () => {
    setHubsLoading(true);
    setHubsError('');
    try {
      const data = await fetchHubs();
      const list = Array.isArray(data) ? data : data?.hubs || [];
      setHubs(list);
    } catch (error) {
      setHubs([]);
      setHubsError(
        extractApiError(
          error,
          'Unable to load dispatch hubs. Backend hub endpoints will be connected in Phase 2.'
        )
      );
    } finally {
      setHubsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadParcels();
    loadHubs();
  }, [loadParcels, loadHubs]);

  const handleStatusDraftChange = (trackingId, nextStatus) => {
    setDraftStatuses((prev) => ({ ...prev, [trackingId]: nextStatus }));
  };

  const handleParcelStatusUpdate = async (parcel) => {
    const trackingId = parcel.trackingId;
    const nextStatus = draftStatuses[trackingId] || parcel.status;
    if (!nextStatus || nextStatus === parcel.status || updatingTrackingId) return;

    setUpdatingTrackingId(trackingId);
    setParcelActionError('');

    try {
      const response = await updateParcelStatus(trackingId, nextStatus);
      const updatedParcel = response?.parcel || response;
      setParcels((prev) =>
        prev.map((item) =>
          item.trackingId === trackingId
            ? { ...item, status: updatedParcel?.status || nextStatus }
            : item
        )
      );
    } catch (error) {
      setParcelActionError(
        extractApiError(error, `Failed to update status for waybill ${trackingId}.`)
      );
    } finally {
      setUpdatingTrackingId('');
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
    } catch (error) {
      setHubActionError(
        extractApiError(error, `Failed to update operational state for ${hub.name}.`)
      );
    } finally {
      setUpdatingHubId('');
    }
  };

  const filteredParcels = parcels.filter((parcel) => {
    const matchesStatus = statusFilter === 'all' || parcel.status === statusFilter;
    const query = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !query ||
      parcel.trackingId?.toLowerCase().includes(query) ||
      parcel.destinationCity?.toLowerCase().includes(query);
    return matchesStatus && matchesQuery;
  });

  return (
    <section aria-labelledby="agent-panel-heading">
      <header className="page-header">
        <div>
          <span className="page-eyebrow">Operations &amp; Dispatch</span>
          <h1 id="agent-panel-heading" className="page-title">
            Agent Dispatch Console
          </h1>
          <p className="page-subtitle">
            Manage active parcel transit milestones and control regional hub operational
            availability.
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
                Update parcel transit stages across the delivery lifecycle.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={loadParcels}
              disabled={parcelsLoading}
            >
              Refresh Queue
            </button>
          </div>

          <div className="agent-panel-card__body">
            <div className="agent-toolbar">
              <div className="agent-toolbar__search">
                <label htmlFor="agent-parcel-search" className="form-label" style={{ display: 'none' }}>
                  Search parcels
                </label>
                <input
                  id="agent-parcel-search"
                  type="search"
                  className="form-control"
                  placeholder="Search waybill ID or destination city..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="agent-toolbar__filter">
                <label htmlFor="agent-status-filter" className="form-label" style={{ display: 'none' }}>
                  Filter by status
                </label>
                <select
                  id="agent-status-filter"
                  className="form-control"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="all">All Statuses</option>
                  {PARCEL_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {parcelActionError && (
              <ErrorMessage
                message={parcelActionError}
                onDismiss={() => setParcelActionError('')}
              />
            )}

            {parcelsLoading ? (
              <LoadingSpinner label="Loading dispatch queue..." />
            ) : parcelsError ? (
              <ErrorMessage message={parcelsError} onRetry={loadParcels} />
            ) : filteredParcels.length === 0 ? (
              <EmptyState
                icon={<TruckIcon size={22} />}
                title="No Parcels in Dispatch Queue"
                description={
                  parcels.length === 0
                    ? 'No booked parcels are currently available from the backend.'
                    : 'No parcels match the current search or status filter.'
                }
              />
            ) : (
              <div className="agent-list">
                {filteredParcels.map((parcel) => {
                  const currentDraft = draftStatuses[parcel.trackingId] || parcel.status;
                  const isUpdating = updatingTrackingId === parcel.trackingId;
                  const unchanged = currentDraft === parcel.status;

                  return (
                    <article key={parcel.trackingId || parcel._id} className="agent-row">
                      <div className="agent-row__top">
                        <div>
                          <div className="agent-row__id">{parcel.trackingId}</div>
                          <div className="agent-row__meta">
                            Destination: <strong>{parcel.destinationCity}</strong> &middot;{' '}
                            <span className="mono-text">{parcel.weightKg} kg</span> &middot;{' '}
                            <span style={{ textTransform: 'capitalize' }}>
                              {parcel.serviceType}
                            </span>
                          </div>
                        </div>
                        <StatusBadge status={parcel.status} />
                      </div>

                      <div className="agent-row__controls">
                        <div className="agent-status-form">
                          <select
                            aria-label={`Update status for ${parcel.trackingId}`}
                            className="form-control agent-status-select"
                            value={currentDraft}
                            disabled={isUpdating}
                            onChange={(e) =>
                              handleStatusDraftChange(parcel.trackingId, e.target.value)
                            }
                          >
                            {PARCEL_STATUS_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={isUpdating || unchanged}
                            onClick={() => handleParcelStatusUpdate(parcel)}
                          >
                            {isUpdating ? 'Updating...' : 'Update Status'}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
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
