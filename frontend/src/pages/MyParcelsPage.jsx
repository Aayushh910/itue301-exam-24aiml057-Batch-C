import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { extractApiError } from '../services/api.js';
import { cancelParcel, fetchMyParcels } from '../services/parcelService.js';
import ParcelCard from '../components/ParcelCard.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { ParcelCardSkeletonGrid } from '../components/Skeleton.jsx';
import { useToast } from '../components/Toast.jsx';
import { PackageIcon, SearchIcon } from '../components/Icons.jsx';
import './MyParcelsPage.css';

const STATUS_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'booked', label: 'Booked' },
  { value: 'in_transit', label: 'In Transit' },
  { value: 'out_for_delivery', label: 'Out for Delivery' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

const MyParcelsPage = () => {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTracking = searchParams.get('tracking') || '';

  const [selectedStatus, setSelectedStatus] = useState('all');
  const [searchQuery, setSearchQuery] = useState(initialTracking);
  const [parcels, setParcels] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [pendingCancelParcel, setPendingCancelParcel] = useState(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');

  useEffect(() => {
    const paramTracking = searchParams.get('tracking') || '';
    if (paramTracking) {
      setSearchQuery(paramTracking);
    }
  }, [searchParams]);

  const loadParcels = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await fetchMyParcels('all');
      const list = Array.isArray(data) ? data : data?.parcels || [];
      setParcels(list);
    } catch (err) {
      setParcels([]);
      setError(
        extractApiError(
          err,
          'Unable to load your parcels. Please ensure the backend parcel API is running.'
        )
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadParcels();
  }, [loadParcels]);

  const statusCounts = useMemo(() => {
    const counts = {
      all: parcels.length,
      booked: 0,
      in_transit: 0,
      out_for_delivery: 0,
      delivered: 0,
      cancelled: 0,
    };
    for (const parcel of parcels) {
      if (counts[parcel.status] !== undefined) {
        counts[parcel.status] += 1;
      }
    }
    return counts;
  }, [parcels]);

  const filteredParcels = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return parcels.filter((parcel) => {
      const matchesStatus = selectedStatus === 'all' || parcel.status === selectedStatus;
      const matchesQuery =
        !query ||
        parcel.trackingId?.toLowerCase().includes(query) ||
        parcel.destinationCity?.toLowerCase().includes(query) ||
        parcel.originHubId?.city?.toLowerCase().includes(query) ||
        parcel.originHubId?.name?.toLowerCase().includes(query);
      return matchesStatus && matchesQuery;
    });
  }, [parcels, selectedStatus, searchQuery]);

  const handleRequestCancel = (trackingId) => {
    const target = parcels.find((item) => item.trackingId === trackingId);
    if (!target) return;
    setCancelError('');
    setPendingCancelParcel(target);
  };

  const handleConfirmCancel = async () => {
    if (!pendingCancelParcel || isCancelling) return;
    setIsCancelling(true);
    setCancelError('');

    try {
      const response = await cancelParcel(pendingCancelParcel._id);
      const updated = response?.parcel || response;
      setParcels((prev) =>
        prev.map((item) =>
          item._id === pendingCancelParcel._id
            ? { ...item, status: updated?.status || 'cancelled', updatedAt: updated?.updatedAt }
            : item
        )
      );
      showToast(`Cancelled parcel ${pendingCancelParcel.trackingId}`);
      setPendingCancelParcel(null);
    } catch (err) {
      setCancelError(extractApiError(err, 'Failed to cancel parcel. Please try again.'));
      setPendingCancelParcel(null);
    } finally {
      setIsCancelling(false);
    }
  };

  const activeFilterLabel =
    STATUS_FILTERS.find((item) => item.value === selectedStatus)?.label || 'All';

  const clearFilters = () => {
    setSelectedStatus('all');
    setSearchQuery('');
    if (searchParams.has('tracking')) {
      setSearchParams({});
    }
  };

  return (
    <section aria-labelledby="my-parcels-heading">
      <header className="page-header">
        <div>
          <span className="page-eyebrow">Shipment Ledger</span>
          <h1 id="my-parcels-heading" className="page-title">
            My Parcels
          </h1>
          <p className="page-subtitle">
            Filter shipments by stage, search by waybill or destination city, and cancel bookings
            before transit.
          </p>
        </div>

        <div className="page-header__actions">
          <Link to="/dashboard" className="btn btn-secondary">
            Dashboard
          </Link>
          <Link to="/book" className="btn btn-primary">
            Book parcel
          </Link>
        </div>
      </header>

      <div className="parcels-controls">
        <div className="filter-bar" role="tablist" aria-label="Filter parcels by status">
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              role="tab"
              aria-selected={selectedStatus === filter.value}
              className={`filter-pill ${
                selectedStatus === filter.value ? 'filter-pill--active' : ''
              }`}
              onClick={() => setSelectedStatus(filter.value)}
            >
              <span>{filter.label}</span>
              <span className="filter-pill__count">{statusCounts[filter.value] ?? 0}</span>
            </button>
          ))}
        </div>

        <div className="parcels-search-row">
          <div className="parcels-search-box">
            <span className="parcels-search-icon" aria-hidden="true">
              <SearchIcon size={17} />
            </span>
            <label htmlFor="my-parcels-search" className="sr-only">
              Search parcels by tracking ID or city
            </label>
            <input
              id="my-parcels-search"
              type="search"
              className="form-control parcels-search-input"
              placeholder="Search by tracking ID, origin hub, or destination city..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {(selectedStatus !== 'all' || searchQuery.trim() !== '') && (
            <button type="button" className="btn btn-secondary" onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>
      </div>

      {cancelError && (
        <div style={{ marginBottom: 'var(--space-16)' }}>
          <ErrorMessage message={cancelError} onDismiss={() => setCancelError('')} />
        </div>
      )}

      {isLoading ? (
        <ParcelCardSkeletonGrid count={6} />
      ) : error ? (
        <ErrorMessage message={error} onRetry={loadParcels} />
      ) : filteredParcels.length === 0 ? (
        <EmptyState
          icon={<PackageIcon size={22} />}
          title={parcels.length === 0 ? 'No parcels booked yet' : 'No matching parcels'}
          description={
            parcels.length === 0
              ? 'Book a shipment from an operational hub to view and manage your waybills here.'
              : `No parcels match "${activeFilterLabel}"${
                  searchQuery.trim() ? ` with query "${searchQuery.trim()}"` : ''
                }.`
          }
          action={
            parcels.length === 0 ? (
              <Link to="/book" className="btn btn-primary">
                Book your first parcel
              </Link>
            ) : (
              <button type="button" className="btn btn-secondary" onClick={clearFilters}>
                Show all parcels
              </button>
            )
          }
        />
      ) : (
        <div className="parcels-grid">
          {filteredParcels.map((parcel) => (
            <ParcelCard
              key={parcel.trackingId || parcel._id}
              trackingId={parcel.trackingId}
              originHub={parcel.originHubId}
              destinationCity={parcel.destinationCity}
              createdAt={parcel.createdAt}
              weightKg={parcel.weightKg}
              serviceType={parcel.serviceType}
              status={parcel.status}
              charge={parcel.charge}
              onCancel={handleRequestCancel}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(pendingCancelParcel)}
        title="Cancel Parcel Booking?"
        message={`Are you sure you want to cancel waybill ${pendingCancelParcel?.trackingId}? This action cannot be undone once confirmed.`}
        confirmLabel="Cancel Parcel"
        cancelLabel="Keep Booking"
        isLoading={isCancelling}
        onConfirm={handleConfirmCancel}
        onCancel={() => setPendingCancelParcel(null)}
      />
    </section>
  );
};

export default MyParcelsPage;
