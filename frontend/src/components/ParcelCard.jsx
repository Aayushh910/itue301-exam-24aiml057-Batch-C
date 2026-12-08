import { useState } from 'react';
import StatusBadge from './StatusBadge.jsx';
import { ArrowRightIcon, CheckIcon, CopyIcon, ZapIcon } from './Icons.jsx';
import './ParcelCard.css';

const formatBookingDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const ParcelCard = ({
  trackingId,
  originHub,
  destinationCity,
  createdAt,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
}) => {
  const [copied, setCopied] = useState(false);

  const isExpress = serviceType === 'express';
  const canCancel = status === 'booked';

  const originLabel =
    typeof originHub === 'string'
      ? originHub
      : originHub?.city
        ? `${originHub.name} (${originHub.city})`
        : originHub?.name || 'Origin Hub';

  const handleCopyTracking = async () => {
    if (!trackingId) return;
    try {
      await navigator.clipboard.writeText(trackingId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <article className="parcel-card">
      <header className="parcel-card__header">
        <div>
          <span className="parcel-card__tracking-label">Waybill ID</span>
          <div className="parcel-card__tracking-row">
            <span className="parcel-card__tracking-id">{trackingId}</span>
            <button
              type="button"
              className="parcel-card__copy-btn"
              onClick={handleCopyTracking}
              aria-label={`Copy tracking ID ${trackingId}`}
            >
              {copied ? <CheckIcon size={13} /> : <CopyIcon size={13} />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>
        <div className="parcel-card__badges">
          {isExpress && (
            <span className="parcel-card__express-tag">
              <ZapIcon size={12} />
              EXPRESS
            </span>
          )}
          <StatusBadge status={status} />
        </div>
      </header>

      <div className="parcel-card__body">
        <div className="parcel-card__route" aria-label="Shipment route">
          <span>{originLabel}</span>
          <span className="parcel-card__route-arrow" aria-hidden="true">
            <ArrowRightIcon size={14} />
          </span>
          <span>{destinationCity}</span>
        </div>

        <div className="parcel-card__field">
          <span className="parcel-card__label">Booked Date</span>
          <span className="parcel-card__value tabular-nums">{formatBookingDate(createdAt)}</span>
        </div>

        <div className="parcel-card__field">
          <span className="parcel-card__label">Weight &amp; Service</span>
          <span className="parcel-card__value tabular-nums" style={{ textTransform: 'capitalize' }}>
            <span className="mono-text">{weightKg} kg</span> &middot; {serviceType}
          </span>
        </div>
      </div>

      <footer className="parcel-card__footer">
        <div>
          <span className="parcel-card__label" style={{ display: 'block' }}>
            Total Charge
          </span>
          <span className="parcel-card__charge">₹{Math.round(Number(charge || 0))}</span>
        </div>

        {canCancel && onCancel && (
          <button
            type="button"
            className="btn btn-danger-outline btn-sm"
            onClick={() => onCancel(trackingId)}
          >
            Cancel
          </button>
        )}
      </footer>
    </article>
  );
};

export default ParcelCard;
