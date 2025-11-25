"use client";

import { useTranslations } from "next-intl";

export default function Loading({ text }) {
  const t = useTranslations("common");
  const displayText = text || t("actions.loading");

  return (
    <div style={styles.loadingContainer}>
      <div style={styles.spinner}></div>
      <p style={styles.loadingText}>{displayText}</p>
      <style jsx>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

const styles = {
  loadingContainer: {
    textAlign: "center",
    padding: "3rem 0",
  },
  spinner: {
    width: "40px",
    height: "40px",
    border: "4px solid #e2e8f0",
    borderTop: "4px solid #667eea",
    borderRadius: "50%",
    margin: "0 auto 1rem",
    animation: "spin 1s linear infinite",
  },
  loadingText: {
    color: "#718096",
    fontSize: "0.95rem",
  },
};
