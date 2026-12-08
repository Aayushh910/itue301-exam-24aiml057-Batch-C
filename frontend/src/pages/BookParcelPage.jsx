import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { extractApiError } from '../services/api.js';
import { fetchHubs } from '../services/hubService.js';
import { createParcel } from '../services/parcelService.js';
import FormInput from '../components/FormInput.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { WarehouseIcon } from '../components/Icons.jsx';
import './BookParcelPage.css';

const BASE_CHARGE = 50;
const PER_KG_RATE = 20;
const MIN_WEIGHT_KG = 0.1;
const MAX_WEIGHT_KG = 30;

const BookParcelPage = () => {
  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [hubsError, setHubsError] = useState('');

  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [serviceType, setServiceType] = useState('standard');

  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [bookedParcel, setBookedParcel] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
          'Unable to load dispatch hubs from the server. Ensure the backend hub API is available.'
        )
      );
    } finally {
      setHubsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHubs();
  }, [loadHubs]);

  const operationalHubs = hubs.filter((hub) => hub.isOperational);
  const selectedHub = operationalHubs.find((hub) => hub._id === originHubId) || null;

  // Live charge calculation derived directly during render (no separate charge state)
  const parsedWeight = Number.parseFloat(weightKg);
  const hasValidWeight =
    Number.isFinite(parsedWeight) &&
    parsedWeight >= MIN_WEIGHT_KG &&
    parsedWeight <= MAX_WEIGHT_KG;
  const multiplier = serviceType === 'express' ? 1.5 : 1;
  const weightFee = hasValidWeight ? PER_KG_RATE * parsedWeight : 0;
  const subtotal = hasValidWeight ? BASE_CHARGE + weightFee : 0;
  const estimatedCharge = hasValidWeight ? Math.round(subtotal * multiplier) : 0;

  const validateForm = () => {
    const errors = {};
    const trimmedCity = destinationCity.trim();

    if (!originHubId) {
      errors.originHubId = 'Please select an operational origin hub.';
    } else if (!selectedHub) {
      errors.originHubId = 'Selected hub is not operational.';
    }

    if (!trimmedCity) {
      errors.destinationCity = 'Destination city cannot be empty.';
    } else if (trimmedCity.length < 2) {
      errors.destinationCity = 'Enter a valid destination city name.';
    }

    if (weightKg === '' || weightKg === null) {
      errors.weightKg = 'Parcel weight is required.';
    } else if (!Number.isFinite(parsedWeight)) {
      errors.weightKg = 'Enter a valid numeric weight.';
    } else if (parsedWeight < MIN_WEIGHT_KG || parsedWeight > MAX_WEIGHT_KG) {
      errors.weightKg = `Weight must be between ${MIN_WEIGHT_KG} and ${MAX_WEIGHT_KG} kg.`;
    }

    if (serviceType !== 'standard' && serviceType !== 'express') {
      errors.serviceType = 'Select either Standard or Express service.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setSubmitError('');
    setBookedParcel(null);

    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      const response = await createParcel({
        originHubId,
        destinationCity: destinationCity.trim(),
        weightKg: parsedWeight,
        serviceType,
      });

      const created = response?.parcel || response;
      setBookedParcel(created);
      setOriginHubId('');
      setDestinationCity('');
      setWeightKg('');
      setServiceType('standard');
      setFieldErrors({});
    } catch (error) {
      setSubmitError(
        extractApiError(error, 'Failed to submit booking. Please check backend connectivity.')
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section aria-labelledby="book-parcel-heading">
      <header className="page-header">
        <div>
          <span className="page-eyebrow">New Shipment</span>
          <h1 id="book-parcel-heading" className="page-title">
            Book a Parcel
          </h1>
          <p className="page-subtitle">
            Select an operational origin hub, enter destination details, and review the live
            weight-based courier tariff before dispatch.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <Link to="/dashboard" className="btn btn-secondary">
            Dashboard
          </Link>
          <Link to="/my-parcels" className="btn btn-secondary">
            View My Parcels
          </Link>
        </div>
      </header>

      <div className="booking-grid">
        <div className="surface-card booking-form-card">
          {bookedParcel?.trackingId && (
            <div className="booking-success-box" role="status" style={{ marginBottom: '1.25rem' }}>
              <div>
                Parcel booked successfully. Waybill ID:{' '}
                <strong className="mono-text">{bookedParcel.trackingId}</strong> &middot; Confirmed
                Charge: <strong className="mono-text">₹{bookedParcel.charge}</strong>
              </div>
              <div style={{ marginTop: '0.6rem' }}>
                <Link to="/my-parcels" className="btn btn-secondary btn-sm">
                  Go to My Parcels
                </Link>
              </div>
            </div>
          )}

          {submitError && (
            <div style={{ marginBottom: '1.25rem' }}>
              <ErrorMessage message={submitError} onDismiss={() => setSubmitError('')} />
            </div>
          )}

          <form className="booking-form" onSubmit={handleSubmit} noValidate>
            <div>
              <h2 className="booking-section-title">Dispatch Details</h2>
              <p className="booking-section-desc">
                Only active operational hubs can accept outgoing parcels.
              </p>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="originHubId">
                Origin Hub
                <span className="form-required" aria-hidden="true">
                  *
                </span>
              </label>

              {hubsLoading ? (
                <div className="surface-panel" style={{ padding: '0.85rem 1rem' }}>
                  <LoadingSpinner size="sm" label="Fetching operational dispatch hubs..." />
                </div>
              ) : hubsError ? (
                <ErrorMessage message={hubsError} onRetry={loadHubs} retryLabel="Reload Hubs" />
              ) : operationalHubs.length === 0 ? (
                <EmptyState
                  icon={<WarehouseIcon size={20} />}
                  title="No Operational Hubs Available"
                  description="There are currently no operational hubs accepting bookings. Please try again later."
                  action={
                    <button type="button" className="btn btn-secondary btn-sm" onClick={loadHubs}>
                      Refresh Hubs
                    </button>
                  }
                />
              ) : (
                <>
                  <select
                    id="originHubId"
                    name="originHubId"
                    value={originHubId}
                    onChange={(e) => {
                      setOriginHubId(e.target.value);
                      if (fieldErrors.originHubId) {
                        setFieldErrors((prev) => ({ ...prev, originHubId: '' }));
                      }
                    }}
                    disabled={isSubmitting}
                    aria-invalid={Boolean(fieldErrors.originHubId)}
                    className={`form-control ${
                      fieldErrors.originHubId ? 'form-control--error' : ''
                    }`}
                  >
                    <option value="">Select an operational origin hub...</option>
                    {hubs.map((hub) => (
                      <option
                        key={hub._id}
                        value={hub._id}
                        disabled={!hub.isOperational}
                      >
                        {hub.name} — {hub.city} ({hub.pincode})
                        {!hub.isOperational ? ' [Non-Operational]' : ''}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.originHubId && (
                    <p className="form-error" role="alert">
                      {fieldErrors.originHubId}
                    </p>
                  )}
                </>
              )}
            </div>

            <FormInput
              name="destinationCity"
              label="Destination City"
              type="text"
              value={destinationCity}
              onChange={(e) => {
                setDestinationCity(e.target.value);
                if (fieldErrors.destinationCity) {
                  setFieldErrors((prev) => ({ ...prev, destinationCity: '' }));
                }
              }}
              placeholder="e.g., Pune, Hyderabad, Jaipur"
              required
              disabled={isSubmitting}
              error={fieldErrors.destinationCity}
            />

            <FormInput
              name="weightKg"
              label="Parcel Weight (kg)"
              type="number"
              min={MIN_WEIGHT_KG}
              max={MAX_WEIGHT_KG}
              step="0.1"
              value={weightKg}
              onChange={(e) => {
                setWeightKg(e.target.value);
                if (fieldErrors.weightKg) {
                  setFieldErrors((prev) => ({ ...prev, weightKg: '' }));
                }
              }}
              placeholder="Enter weight between 0.1 and 30 kg"
              hint={`Accepted range: ${MIN_WEIGHT_KG} kg to ${MAX_WEIGHT_KG} kg`}
              required
              disabled={isSubmitting}
              error={fieldErrors.weightKg}
            />

            <div className="form-field">
              <span className="form-label">
                Service Type
                <span className="form-required" aria-hidden="true">
                  *
                </span>
              </span>
              <div className="service-tier-grid" role="radiogroup" aria-label="Service Type">
                <label
                  className={`service-tier-option ${
                    serviceType === 'standard' ? 'service-tier-option--selected' : ''
                  }`}
                >
                  <input
                    type="radio"
                    name="serviceType"
                    value="standard"
                    checked={serviceType === 'standard'}
                    onChange={(e) => setServiceType(e.target.value)}
                    disabled={isSubmitting}
                  />
                  <div className="service-tier-option__top">
                    <span className="service-tier-option__name">Standard Courier</span>
                    <span className="service-tier-option__mult">1.0×</span>
                  </div>
                  <p className="service-tier-option__desc">
                    Regular hub-to-hub surface transit with scheduled delivery.
                  </p>
                </label>

                <label
                  className={`service-tier-option ${
                    serviceType === 'express' ? 'service-tier-option--selected' : ''
                  }`}
                >
                  <input
                    type="radio"
                    name="serviceType"
                    value="express"
                    checked={serviceType === 'express'}
                    onChange={(e) => setServiceType(e.target.value)}
                    disabled={isSubmitting}
                  />
                  <div className="service-tier-option__top">
                    <span className="service-tier-option__name">Express Dispatch</span>
                    <span className="service-tier-option__mult">1.5×</span>
                  </div>
                  <p className="service-tier-option__desc">
                    Priority line-haul routing and expedited last-mile handover.
                  </p>
                </label>
              </div>
              {fieldErrors.serviceType && (
                <p className="form-error" role="alert">
                  {fieldErrors.serviceType}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-accent btn-block"
              disabled={isSubmitting || hubsLoading || operationalHubs.length === 0}
            >
              {isSubmitting ? 'Submitting Booking...' : 'Confirm Parcel Booking'}
            </button>
          </form>
        </div>

        <aside className="surface-card fare-summary" aria-label="Live Fare Breakdown">
          <div className="fare-summary__header">
            <span className="fare-summary__eyebrow">Waybill Estimate</span>
            <h2 className="fare-summary__title">Live Charge Breakdown</h2>
          </div>

          <div className="fare-summary__body">
            <div className="fare-summary__route">
              <div className="fare-summary__route-row">
                <span className="fare-summary__route-label">Origin Hub</span>
                <span className="fare-summary__route-value">
                  {selectedHub ? `${selectedHub.name} (${selectedHub.city})` : 'Not selected'}
                </span>
              </div>
              <div className="fare-summary__route-row">
                <span className="fare-summary__route-label">Destination</span>
                <span className="fare-summary__route-value">
                  {destinationCity.trim() || 'Not entered'}
                </span>
              </div>
              <div className="fare-summary__route-row">
                <span className="fare-summary__route-label">Service Tier</span>
                <span
                  className="fare-summary__route-value"
                  style={{ textTransform: 'capitalize' }}
                >
                  {serviceType}
                </span>
              </div>
            </div>

            <ul className="fare-breakdown-list">
              <li className="fare-breakdown-row">
                <span>Base Dispatch Fee</span>
                <strong>₹{BASE_CHARGE}</strong>
              </li>
              <li className="fare-breakdown-row">
                <span>
                  Weight Fee ({hasValidWeight ? `${parsedWeight} kg × ₹${PER_KG_RATE}` : '—'})
                </span>
                <strong>{hasValidWeight ? `₹${weightFee.toFixed(2)}` : '—'}</strong>
              </li>
              <li className="fare-breakdown-row">
                <span>Service Multiplier</span>
                <strong>×{multiplier}</strong>
              </li>
            </ul>

            <div className="fare-summary__total">
              <span className="fare-summary__total-label">Estimated Payable</span>
              <span className="fare-summary__total-amount">
                {hasValidWeight ? `₹${estimatedCharge}` : '₹0'}
              </span>
            </div>

            <p className="fare-summary__formula">
              Formula: round((50 + 20 × weight) × {multiplier})
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
};

export default BookParcelPage;
