import { useState } from 'react';

export default function OTPInput({ length = 6, value, onChange, disabled }) {
  const [focused, setFocused] = useState(0);

  const handleChange = (index, char) => {
    if (!/^\d*$/.test(char)) return;
    const newValue = value.split('');
    newValue[index] = char.slice(-1);
    const result = newValue.join('').slice(0, length);
    onChange(result);

    if (char && index < length - 1) {
      setFocused(index + 1);
      document.getElementById(`otp-${index + 1}`)?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !value[index] && index > 0) {
      setFocused(index - 1);
      document.getElementById(`otp-${index - 1}`)?.focus();
    }
  };

  return (
    <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
      {Array.from({ length }).map((_, i) => (
        <input
          key={i}
          id={`otp-${i}`}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={value[i] || ''}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onFocus={() => setFocused(i)}
          disabled={disabled}
          className="form-input"
          style={{
            width: '48px',
            height: '56px',
            textAlign: 'center',
            fontSize: '1.5rem',
            fontWeight: '700',
            borderColor: focused === i ? 'var(--primary)' : undefined,
          }}
        />
      ))}
    </div>
  );
}
