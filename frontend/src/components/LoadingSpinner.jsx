const LoadingSpinner = ({ size = 'md', label = 'Loading...', fullPage = false }) => {
  const sizeClass = size === 'sm' ? 'spinner--sm' : size === 'lg' ? 'spinner--lg' : '';

  return (
    <div
      className={`spinner-wrap ${fullPage ? 'spinner-wrap--page' : ''}`}
      role="status"
      aria-live="polite"
    >
      <span className={`spinner ${sizeClass}`} aria-hidden="true" />
      {label && <span>{label}</span>}
    </div>
  );
};

export default LoadingSpinner;
