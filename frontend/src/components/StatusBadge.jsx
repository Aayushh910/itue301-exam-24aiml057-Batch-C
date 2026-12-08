import {
  CheckCircleIcon,
  ClockIcon,
  MapPinIcon,
  TruckIcon,
  XCircleIcon,
} from './Icons.jsx';

const STATUS_META = {
  booked: {
    label: 'Booked',
    Icon: ClockIcon,
  },
  in_transit: {
    label: 'In Transit',
    Icon: TruckIcon,
  },
  out_for_delivery: {
    label: 'Out for Delivery',
    Icon: MapPinIcon,
  },
  delivered: {
    label: 'Delivered',
    Icon: CheckCircleIcon,
  },
  cancelled: {
    label: 'Cancelled',
    Icon: XCircleIcon,
  },
};

const StatusBadge = ({ status }) => {
  const normalized = status || 'booked';
  const meta = STATUS_META[normalized] || {
    label: normalized.replace(/_/g, ' '),
    Icon: ClockIcon,
  };
  const Icon = meta.Icon;

  return (
    <span className={`status-badge status-badge--${normalized}`}>
      <Icon size={13} />
      <span>{meta.label}</span>
    </span>
  );
};

export default StatusBadge;
