import StatusBadge from './StatusBadge.jsx';
import { ZapIcon } from './Icons.jsx';
import './ParcelCard.css';

const ParcelCard = ({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
}) => {
  const isExpress = serviceType === 'express';
  const canCancel = status === 'booked';

  return (
    <article className="parcel-card">
      <header className="parcel-card__header">
        <div>
          <span className="parcel-card__tracking-label">Waybill ID</span>
          <span className="parcel-card__tracking-id">{trackingId}</span>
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
        <div className="parcel-card__field parcel-card__field--full">
          <span className="parcel-card__label">Destination City</span>
          <span className="parcel-card__value">{destinationCity}</span>
        </div>

        <div className="parcel-card__field">
          <span className="parcel-card__label">Weight</span>
          <span className="parcel-card__value mono-text">{weightKg} kg</span>
        </div>

        <div className="parcel-card__field">
          <span className="parcel-card__label">Service Tier</span>
          <span className="parcel-card__value" style={{ textTransform: 'capitalize' }}>
            {serviceType}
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
