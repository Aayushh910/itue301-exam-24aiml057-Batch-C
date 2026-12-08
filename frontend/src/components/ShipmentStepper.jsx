import { CheckIcon, ClockIcon, MapPinIcon, TruckIcon, XCircleIcon } from './Icons.jsx';

const LIFECYCLE_STEPS = [
  { key: 'booked', label: 'Booked', Icon: ClockIcon },
  { key: 'in_transit', label: 'In Transit', Icon: TruckIcon },
  { key: 'out_for_delivery', label: 'Out for Delivery', Icon: MapPinIcon },
  { key: 'delivered', label: 'Delivered', Icon: CheckIcon },
];

const formatTimestamp = (value) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const ShipmentStepper = ({ status, updatedAt }) => {
  const formattedTime = formatTimestamp(updatedAt);

  if (status === 'cancelled') {
    return (
      <div className="stepper" aria-label="Shipment lifecycle">
        <div className="stepper__cancelled" role="status">
          <XCircleIcon size={18} />
          <span>Shipment Cancelled</span>
        </div>
        {formattedTime && (
          <p className="stepper__timestamp">Last API update: {formattedTime}</p>
        )}
      </div>
    );
  }

  const activeIndex = Math.max(
    0,
    LIFECYCLE_STEPS.findIndex((step) => step.key === status)
  );

  return (
    <div className="stepper" aria-label="Shipment lifecycle">
      <div className="stepper__track">
        {LIFECYCLE_STEPS.map((step, index) => {
          const isCompleted = status === 'delivered' ? index <= activeIndex : index < activeIndex;
          const isCurrent = status !== 'delivered' && index === activeIndex;
          const Icon = step.Icon;

          return (
            <div
              key={step.key}
              className={`stepper__step ${isCompleted ? 'stepper__step--done' : ''} ${
                isCurrent ? 'stepper__step--current' : ''
              }`}
              aria-current={isCurrent ? 'step' : undefined}
            >
              <div className="stepper__bar" aria-hidden="true" />
              <div className="stepper__label-row">
                <Icon size={13} />
                <span>{step.label}</span>
              </div>
            </div>
          );
        })}
      </div>
      {formattedTime && (
        <p className="stepper__timestamp">Last API update: {formattedTime}</p>
      )}
    </div>
  );
};

export default ShipmentStepper;
