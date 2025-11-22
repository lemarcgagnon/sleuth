"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";

export default function ResendVerificationPage() {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations('auth.resend_verification');

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!email) {
      setError(t('error_email_required'));
      return;
    }

    try {
      setLoading(true);
      const response = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess(true);
        setEmail("");
      } else {
        setError(data.error || t('error_failed'));
      }
    } catch (err) {
      console.error("Resend verification error:", err);
      setError(t('error_try_again'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.header}>
          <h1 style={styles.title}>{t('title')}</h1>
          <p style={styles.subtitle}>{t('subtitle')}</p>
        </div>

        {success ? (
          <div style={styles.successBox}>
            <div style={styles.successIcon}>✓</div>
            <h2 style={styles.successTitle}>{t('success_title')}</h2>
            <p style={styles.successMessage}>
              {t('success_message')}
            </p>
            <p style={styles.successMessage}>
              {t('success_check')}
            </p>
            <button
              onClick={() => router.push(`/${locale}/login`)}
              style={styles.button}
            >
              {t('back_to_login')}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={styles.form}>
            {error && <div style={styles.errorBox}>{error}</div>}

            <div style={styles.inputGroup}>
              <label htmlFor="email" style={styles.label}>
                {t('email_label')}
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t('email_placeholder')}
                style={styles.input}
                disabled={loading}
                autoFocus
              />
            </div>

            <button
              type="submit"
              style={{
                ...styles.button,
                opacity: loading ? 0.6 : 1,
                cursor: loading ? "not-allowed" : "pointer",
              }}
              disabled={loading}
            >
              {loading ? t('button_loading') : t('button')}
            </button>

            <div style={styles.links}>
              <button
                type="button"
                onClick={() => router.push(`/${locale}/login`)}
                style={styles.link}
              >
                {t('back_to_login')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "2rem",
    background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: "12px",
    padding: "3rem",
    maxWidth: "500px",
    width: "100%",
    boxShadow: "0 10px 40px rgba(0, 0, 0, 0.2)",
  },
  header: {
    marginBottom: "2rem",
    textAlign: "center",
  },
  title: {
    fontSize: "2rem",
    fontWeight: "700",
    color: "#1a202c",
    marginBottom: "0.5rem",
  },
  subtitle: {
    fontSize: "1rem",
    color: "#718096",
    lineHeight: "1.6",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "1.5rem",
  },
  inputGroup: {
    display: "flex",
    flexDirection: "column",
    gap: "0.5rem",
  },
  label: {
    fontSize: "0.95rem",
    fontWeight: "600",
    color: "#2d3748",
  },
  input: {
    padding: "0.875rem",
    fontSize: "1rem",
    border: "2px solid #e2e8f0",
    borderRadius: "8px",
    outline: "none",
    transition: "border-color 0.2s",
  },
  button: {
    padding: "0.875rem 1.5rem",
    fontSize: "1rem",
    fontWeight: "600",
    color: "#ffffff",
    backgroundColor: "#667eea",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    transition: "all 0.2s",
  },
  links: {
    display: "flex",
    justifyContent: "center",
    gap: "1rem",
  },
  link: {
    fontSize: "0.95rem",
    color: "#667eea",
    background: "none",
    border: "none",
    cursor: "pointer",
    textDecoration: "underline",
  },
  errorBox: {
    padding: "1rem",
    backgroundColor: "#fff5f5",
    border: "1px solid #fc8181",
    borderRadius: "8px",
    color: "#c53030",
    fontSize: "0.95rem",
  },
  successBox: {
    textAlign: "center",
  },
  successIcon: {
    width: "80px",
    height: "80px",
    margin: "0 auto 1.5rem",
    borderRadius: "50%",
    backgroundColor: "#48bb78",
    color: "#ffffff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "3rem",
    fontWeight: "700",
  },
  successTitle: {
    fontSize: "1.75rem",
    fontWeight: "700",
    color: "#1a202c",
    marginBottom: "1rem",
  },
  successMessage: {
    fontSize: "1rem",
    color: "#2d3748",
    marginBottom: "1rem",
    lineHeight: "1.6",
  },
};
