import { PackageIcon } from './Icons.jsx';

const EmptyState = ({ icon, title, description, action }) => {
  return (
    <div className="state-box">
      <div className="state-box__icon">{icon || <PackageIcon size={22} />}</div>
      <h3 className="state-box__title">{title}</h3>
      {description && <p className="state-box__description">{description}</p>}
      {action && <div className="state-box__action">{action}</div>}
    </div>
  );
};

export default EmptyState;
