"use client";

import { useTranslations } from "next-intl";

export default function MessageInput({
  value,
  onChange,
  onSubmit,
  disabled,
  placeholder,
}) {
  const t = useTranslations('chat.message');
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!disabled && value.trim()) {
      onSubmit();
    }
  };

  return (
    <form onSubmit={handleSubmit} style={styles.inputForm}>
      <input
        type="text"
        placeholder={placeholder || t('input_placeholder')}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        style={styles.input}
      />
      <button
        type="submit"
        disabled={disabled || !value.trim()}
        style={{
          ...styles.sendButton,
          ...(disabled || !value.trim() ? styles.sendButtonDisabled : {}),
        }}
      >
        {disabled ? t('sending') : t('send')}
      </button>
    </form>
  );
}

const styles = {
  inputForm: {
    padding: "1.5rem 2rem",
    borderTop: "2px solid #e2e8f0",
    display: "flex",
    gap: "0.75rem",
  },
  input: {
    flex: 1,
    padding: "0.875rem 1rem",
    fontSize: "1rem",
    border: "2px solid #e2e8f0",
    borderRadius: "8px",
    outline: "none",
    transition: "border-color 0.2s",
  },
  sendButton: {
    padding: "0.875rem 2rem",
    fontSize: "1rem",
    fontWeight: "600",
    color: "#ffffff",
    backgroundColor: "#667eea",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    transition: "background-color 0.2s",
    whiteSpace: "nowrap",
  },
  sendButtonDisabled: {
    backgroundColor: "#cbd5e0",
    cursor: "not-allowed",
  },
};
