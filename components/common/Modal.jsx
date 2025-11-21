"use client";

import { useEffect } from "react";

export default function Modal({ isOpen, onClose, title, children }) {
  // Handle keyboard events
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      console.log("[Modal] Key pressed:", e.key, "Ctrl:", e.ctrlKey, "Meta:", e.metaKey);

      // Only close on Escape key
      if (e.key === 'Escape') {
        console.log("[Modal] ESC pressed, closing modal");
        onClose();
        return;
      }

      // Prevent modal close on Ctrl+C, Ctrl+V, Ctrl+X, etc.
      // These should work normally for copy/paste
      if (e.ctrlKey || e.metaKey) {
        console.log("[Modal] Ctrl/Cmd shortcut detected, allowing default behavior");
        e.stopPropagation(); // Don't let it bubble to modal close handlers
        return;
      }
    };

    // Add listener
    window.addEventListener('keydown', handleKeyDown, true); // Use capture phase

    // Cleanup
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div
        style={styles.modal}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()} // Prevent keyboard events from closing modal
      >
        <div style={styles.header}>
          <h2 style={styles.title}>{title}</h2>
          <button onClick={onClose} style={styles.closeButton}>
            ✕
          </button>
        </div>
        <div style={styles.content}>{children}</div>
      </div>
    </div>
  );
}

const styles = {
  overlay: {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1000,
    padding: "1rem",
    overflow: "auto",
  },
  modal: {
    backgroundColor: "#ffffff",
    borderRadius: "12px",
    maxWidth: "900px",
    width: "100%",
    maxHeight: "90vh",
    display: "flex",
    flexDirection: "column",
    boxShadow: "0 20px 60px rgba(0, 0, 0, 0.3)",
    margin: "auto",
  },
  header: {
    padding: "1.5rem",
    borderBottom: "2px solid #e2e8f0",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderTopLeftRadius: "12px",
    borderTopRightRadius: "12px",
    flexShrink: 0,
  },
  title: {
    fontSize: "1.5rem",
    fontWeight: "600",
    color: "#1a202c",
    margin: 0,
  },
  closeButton: {
    padding: "0.5rem",
    fontSize: "1.5rem",
    backgroundColor: "transparent",
    border: "none",
    color: "#718096",
    cursor: "pointer",
    lineHeight: 1,
    transition: "color 0.2s",
  },
  content: {
    padding: "1.5rem",
    overflowY: "auto",
    overflowX: "hidden",
    flex: 1,
    minHeight: 0,
  },
};
