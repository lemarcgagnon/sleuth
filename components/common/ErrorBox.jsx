"use client";

export default function ErrorBox({ message, onClose }) {
  if (!message) return null;

  return (
    <div style={styles.errorBox}>
      <span style={styles.errorIcon}>⚠️</span>
      <span style={styles.errorMessage}>{message}</span>
      {onClose && (
        <button onClick={onClose} style={styles.closeButton}>
          ✕
        </button>
      )}
    </div>
  );
}

const styles = {
  errorBox: {
    margin: "0 1.5rem",
    padding: "1rem",
    backgroundColor: "#fed7d7",
    color: "#c53030",
    borderRadius: "8px",
    display: "flex",
    alignItems: "center",
    gap: "0.5rem",
    fontSize: "0.95rem",
  },
  errorIcon: {
    fontSize: "1.25rem",
  },
  errorMessage: {
    flex: 1,
  },
  closeButton: {
    padding: "0.25rem",
    backgroundColor: "transparent",
    border: "none",
    color: "#c53030",
    cursor: "pointer",
    fontSize: "1.25rem",
    lineHeight: 1,
  },
};
