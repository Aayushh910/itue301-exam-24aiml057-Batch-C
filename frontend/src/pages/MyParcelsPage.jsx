import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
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
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [parcels, setParcels] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [pendingCancelId, setPendingCancelId] = useState(null);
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

  const filteredParcels =
    selectedStatus === 'all'
      ? parcels
      : parcels.filter((parcel) => parcel.status === selectedStatus);

  const handleRequestCancel = (trackingId) => {
    setCancelError('');
    setPendingCancelId(trackingId);
  };

  const handleConfirmCancel = async () => {
    if (!pendingCancelId || isCancelling) return;
    setIsCancelling(true);
    setCancelError('');

    try {
      const response = await cancelParcel(pendingCancelId);
      const updated = response?.parcel || response;
      setParcels((prev) =>
        prev.map((item) =>
          item.trackingId === pendingCancelId
            ? { ...item, status: updated?.status || 'cancelled' }
            : item
        )
      );
      setPendingCancelId(null);
    } catch (err) {
      setCancelError(extractApiError(err, 'Failed to cancel parcel. Please try again.'));
      setPendingCancelId(null);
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

        <Link to="/book" className="btn btn-primary">
          Book New Parcel
        </Link>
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
            selectedStatus === 'all'
              ? 'No Parcels Booked Yet'
              : `No ${activeFilterLabel} Parcels`
          }
          description={
            selectedStatus === 'all'
              ? 'Once you book a shipment from an operational hub, your waybills and live statuses will appear here.'
              : `You currently have no parcels with status "${activeFilterLabel}".`
          }
          action={
            selectedStatus === 'all' ? (
              <Link to="/book" className="btn btn-primary">
                Book Your First Parcel
              </Link>
            ) : (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setSelectedStatus('all')}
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
        isOpen={Boolean(pendingCancelId)}
        title="Cancel Parcel Booking?"
        message={`Are you sure you want to cancel waybill ${pendingCancelId}? This action cannot be undone once confirmed.`}
        confirmLabel="Cancel Parcel"
        cancelLabel="Keep Booking"
        isLoading={isCancelling}
        onConfirm={handleConfirmCancel}
        onCancel={() => setPendingCancelId(null)}
      />
    </section>
  );
};

export default MyParcelsPage;
