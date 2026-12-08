const STATUS_CONFIG = {
  booked: 'Booked',
  in_transit: 'In Transit',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

const StatusBadge = ({ status }) => {
  const normalized = status || 'booked';
  const label = STATUS_CONFIG[normalized] || normalized.replace(/_/g, ' ');

  return (
    <span className={`status-badge status-badge--${normalized}`}>
      <span className="status-badge__dot" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
};

export default StatusBadge;
