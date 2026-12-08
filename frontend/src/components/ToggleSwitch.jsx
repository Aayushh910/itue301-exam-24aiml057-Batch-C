const ToggleSwitch = ({ checked, disabled = false, label, onChange }) => {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      aria-label={label}
      disabled={disabled}
      className="toggle-switch"
      onClick={onChange}
    >
      <span className={`toggle-switch__track ${checked ? 'toggle-switch__track--on' : ''}`}>
        <span className="toggle-switch__thumb" />
      </span>
      <span>{checked ? 'Operational' : 'Non-Operational'}</span>
    </button>
  );
};

export default ToggleSwitch;
