import { AlertCircleIcon } from './Icons.jsx';

const ErrorMessage = ({ message, onRetry, retryLabel = 'Retry', onDismiss }) => {
  if (!message) return null;

  return (
    <div className="alert-banner" role="alert">
      <div className="alert-banner__body">
        <AlertCircleIcon size={18} />
        <p className="alert-banner__message">{message}</p>
      </div>
      <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
        {onRetry && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
            {retryLabel}
          </button>
        )}
        {onDismiss && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={onDismiss}>
            Dismiss
          </button>
        )}
      </div>
    </div>
  );
};

export default ErrorMessage;
