import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { extractApiError } from '../services/api.js';
import { cancelParcel, fetchMyParcels } from '../services/parcelService.js';
import ParcelCard from '../components/ParcelCard.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { PackageIcon } from '../components/Icons.jsx';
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
  const [searchParams, setSearchParams] = useSearchParams();
  const trackingFilter = searchParams.get('tracking') || '';

  const [selectedStatus, setSelectedStatus] = useState('all');
  const [parcels, setParcels] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [pendingCancelParcel, setPendingCancelParcel] = useState(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');

  const loadParcels = useCallback(async (statusFilter) => {
    setIsLoading(true);
    setError('');
    try {
      const data = await fetchMyParcels(statusFilter);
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
    loadParcels(selectedStatus);
  }, [selectedStatus, loadParcels]);

  const filteredParcels = parcels.filter((parcel) => {
    const matchesStatus = selectedStatus === 'all' || parcel.status === selectedStatus;
    const matchesTracking =
      !trackingFilter ||
      parcel.trackingId?.toLowerCase().includes(trackingFilter.trim().toLowerCase());
    return matchesStatus && matchesTracking;
  });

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
            ? { ...item, status: updated?.status || 'cancelled' }
            : item
        )
      );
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

  return (
    <section aria-labelledby="my-parcels-heading">
      <header className="page-header">
        <div>
          <span className="page-eyebrow">Shipment Ledger</span>
          <h1 id="my-parcels-heading" className="page-title">
            My Parcels
          </h1>
          <p className="page-subtitle">
            Track active bookings, filter shipments by dispatch stage, or cancel parcels still in
            booked status.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <Link to="/dashboard" className="btn btn-secondary">
            Dashboard
          </Link>
          <Link to="/book" className="btn btn-primary">
            Book New Parcel
          </Link>
        </div>
      </header>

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
            {filter.label}
          </button>
        ))}

        {trackingFilter && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ marginLeft: 'auto' }}
            onClick={() => setSearchParams({})}
          >
            Clear tracking filter ({trackingFilter})
          </button>
        )}
      </div>

      {cancelError && (
        <div style={{ marginBottom: '1.25rem' }}>
          <ErrorMessage message={cancelError} onDismiss={() => setCancelError('')} />
        </div>
      )}

      {isLoading ? (
        <LoadingSpinner fullPage label="Loading your parcel shipments..." />
      ) : error ? (
        <ErrorMessage message={error} onRetry={() => loadParcels(selectedStatus)} />
      ) : filteredParcels.length === 0 ? (
        <EmptyState
          icon={<PackageIcon size={22} />}
          title={
            selectedStatus === 'all' && !trackingFilter
              ? 'No Parcels Booked Yet'
              : `No Matching Parcels`
          }
          description={
            selectedStatus === 'all' && !trackingFilter
              ? 'Once you book a shipment from an operational hub, your waybills and live statuses will appear here.'
              : `No parcels found for status "${activeFilterLabel}"${
                  trackingFilter ? ` and tracking "${trackingFilter}"` : ''
                }.`
          }
          action={
            selectedStatus === 'all' && !trackingFilter ? (
              <Link to="/book" className="btn btn-primary">
                Book Your First Parcel
              </Link>
            ) : (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setSelectedStatus('all');
                  if (trackingFilter) setSearchParams({});
                }}
              >
                Show All Parcels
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
              destinationCity={parcel.destinationCity}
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
