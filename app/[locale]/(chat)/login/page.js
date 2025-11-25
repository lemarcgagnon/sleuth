"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";

export default function LoginPage() {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations('auth.login');
  const tCommon = useTranslations('common');
  const tErrors = useTranslations('errors');

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setWarning("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || tErrors('auth.invalid_credentials'));
      }

      // Store token
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      // Check if email verification is required
      if (data.requiresVerification) {
        setWarning(
          data.message || tErrors('auth.email_not_verified')
        );
        // Still redirect, but show warning
      }

      // Redirect based on role
      if (data.user.role === "admin" || data.user.role === "manager") {
        router.push(`/${locale}/dashboard`);
      } else {
        router.push(`/${locale}/chat`);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleDevBypass = () => {
    // Create a fake admin user and token for development
    const devUser = {
      _id: "673c1234567890abcdef0001",
      email: "admin@devtest.com",
      name: "Dev Admin",
      role: "admin",
      status: "active",
    };

    const devToken = "dev-admin-bypass-2024";

    localStorage.setItem("token", devToken);
    localStorage.setItem("user", JSON.stringify(devUser));

    // Redirect to dashboard
    router.push(`/${locale}/dashboard`);
  };

  const handleManagerBypass = () => {
    // Create a fake manager user and token for development
    const devUser = {
      _id: "673c1234567890abcdef0002",
      email: "manager@devtest.com",
      name: "Dev Manager",
      role: "manager",
      status: "active",
    };

    const devToken = "dev-manager-bypass-2024";

    localStorage.setItem("token", devToken);
    localStorage.setItem("user", JSON.stringify(devUser));

    // Redirect to dashboard
    router.push(`/${locale}/dashboard`);
  };

  const handleManager1Bypass = () => {
    // Create a fake manager1 user and token for development
    const devUser = {
      _id: "673c1234567890abcdef0012",
      email: "manager1@devtest.com",
      name: "Dev Manager 1",
      role: "manager",
      status: "active",
    };

    const devToken = "dev-manager1-bypass-2024";

    localStorage.setItem("token", devToken);
    localStorage.setItem("user", JSON.stringify(devUser));

    // Redirect to dashboard
    router.push(`/${locale}/dashboard`);
  };

  const handleManager2Bypass = () => {
    // Create a fake manager2 user and token for development
    const devUser = {
      _id: "673c1234567890abcdef0013",
      email: "manager2@devtest.com",
      name: "Dev Manager 2",
      role: "manager",
      status: "active",
    };

    const devToken = "dev-manager2-bypass-2024";

    localStorage.setItem("token", devToken);
    localStorage.setItem("user", JSON.stringify(devUser));

    // Redirect to dashboard
    router.push(`/${locale}/dashboard`);
  };

  const handleUserBypass = () => {
    // Create a fake regular user and token for development
    const devUser = {
      _id: "673c1234567890abcdef0003",
      email: "user@devtest.com",
      name: "Dev User",
      role: "user",
      status: "active",
    };

    const devToken = "dev-user-bypass-2024";

    localStorage.setItem("token", devToken);
    localStorage.setItem("user", JSON.stringify(devUser));

    // Redirect to chat
    router.push(`/${locale}/chat`);
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.header}>
          <h1 style={styles.title}>{t('title')}</h1>
          <p style={styles.subtitle}>{t('subtitle')}</p>
        </div>

        {error && <div style={styles.error}>{error}</div>}
        {warning && <div style={styles.warning}>{warning}</div>}

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.formGroup}>
            <label style={styles.label}>{tCommon('forms.email')}</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              style={styles.input}
              placeholder={t('email_placeholder')}
              autoFocus
            />
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>{tCommon('forms.password')}</label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
              style={styles.input}
              placeholder={t('password_placeholder')}
            />
          </div>

          <button type="submit" style={styles.button} disabled={loading}>
            {loading ? tCommon('actions.loading') : t('button')}
          </button>
        </form>

        <div style={styles.footer}>
          <div style={styles.links}>
            <span style={styles.linkText}>{t('no_account')}</span>
            <button
              onClick={() => router.push(`/${locale}/register`)}
              style={styles.linkButton}
            >
              {t('register_link')}
            </button>
          </div>
          <button
            onClick={() => router.push(`/${locale}/resend-verification`)}
            style={styles.linkButton}
          >
            {tCommon('auth.verify_email.resend')}
          </button>
        </div>

        <div style={styles.divider}>or</div>

        <button onClick={handleDevBypass} style={styles.devBypassButton}>
          ⚡ Dev Bypass (Admin)
        </button>

        <button onClick={handleManagerBypass} style={styles.managerBypassButton}>
          ⚡ Dev Bypass (Manager)
        </button>

        <button onClick={handleManager1Bypass} style={styles.manager1BypassButton}>
          ⚡ Dev Bypass (Manager 1)
        </button>

        <button onClick={handleManager2Bypass} style={styles.manager2BypassButton}>
          ⚡ Dev Bypass (Manager 2)
        </button>

        <button onClick={handleUserBypass} style={styles.userBypassButton}>
          ⚡ Dev Bypass (User)
        </button>

        <button onClick={() => router.push(`/${locale}/`)} style={styles.homeButton}>
          🏠 {tCommon('navigation.home')}
        </button>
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
    background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    padding: "2rem",
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: "16px",
    padding: "2.5rem",
    maxWidth: "450px",
    width: "100%",
    boxShadow: "0 20px 60px rgba(0, 0, 0, 0.3)",
  },
  header: {
    textAlign: "center",
    marginBottom: "2rem",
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
  },
  error: {
    padding: "1rem",
    backgroundColor: "#fed7d7",
    color: "#c53030",
    borderRadius: "8px",
    marginBottom: "1.5rem",
    fontSize: "0.95rem",
  },
  warning: {
    padding: "1rem",
    backgroundColor: "#fef3c7",
    color: "#92400e",
    borderRadius: "8px",
    marginBottom: "1.5rem",
    fontSize: "0.95rem",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "1.5rem",
  },
  formGroup: {
    display: "flex",
    flexDirection: "column",
    gap: "0.5rem",
  },
  label: {
    fontSize: "0.95rem",
    fontWeight: "600",
    color: "#1a202c",
  },
  input: {
    padding: "0.75rem",
    fontSize: "1rem",
    border: "2px solid #e2e8f0",
    borderRadius: "8px",
    outline: "none",
    transition: "border-color 0.2s",
    fontFamily: "inherit",
  },
  button: {
    padding: "1rem",
    fontSize: "1rem",
    fontWeight: "600",
    color: "#ffffff",
    backgroundColor: "#667eea",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    transition: "background-color 0.2s",
    marginTop: "0.5rem",
  },
  footer: {
    display: "flex",
    flexDirection: "column",
    gap: "0.75rem",
    marginTop: "1.5rem",
    alignItems: "center",
  },
  links: {
    display: "flex",
    alignItems: "center",
    gap: "0.5rem",
  },
  linkText: {
    fontSize: "0.95rem",
    color: "#718096",
  },
  linkButton: {
    padding: "0.25rem",
    fontSize: "0.95rem",
    fontWeight: "600",
    color: "#667eea",
    backgroundColor: "transparent",
    border: "none",
    cursor: "pointer",
    textDecoration: "underline",
  },
  divider: {
    textAlign: "center",
    margin: "1.5rem 0",
    color: "#a0aec0",
    fontSize: "0.95rem",
  },
  devBypassButton: {
    width: "100%",
    padding: "0.75rem",
    fontSize: "1rem",
    fontWeight: "600",
    color: "#ffffff",
    backgroundColor: "#f59e0b",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    transition: "background-color 0.2s",
    marginBottom: "0.75rem",
  },
  managerBypassButton: {
    width: "100%",
    padding: "0.75rem",
    fontSize: "1rem",
    fontWeight: "600",
    color: "#ffffff",
    backgroundColor: "#3b82f6",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    transition: "background-color 0.2s",
    marginBottom: "0.75rem",
  },
  manager1BypassButton: {
    width: "100%",
    padding: "0.75rem",
    fontSize: "1rem",
    fontWeight: "600",
    color: "#ffffff",
    backgroundColor: "#6366f1",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    transition: "background-color 0.2s",
    marginBottom: "0.75rem",
  },
  manager2BypassButton: {
    width: "100%",
    padding: "0.75rem",
    fontSize: "1rem",
    fontWeight: "600",
    color: "#ffffff",
    backgroundColor: "#8b5cf6",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    transition: "background-color 0.2s",
    marginBottom: "0.75rem",
  },
  userBypassButton: {
    width: "100%",
    padding: "0.75rem",
    fontSize: "1rem",
    fontWeight: "600",
    color: "#ffffff",
    backgroundColor: "#10b981",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    transition: "background-color 0.2s",
    marginBottom: "0.75rem",
  },
  homeButton: {
    width: "100%",
    padding: "0.75rem",
    fontSize: "1rem",
    fontWeight: "600",
    color: "#4a5568",
    backgroundColor: "#e2e8f0",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    transition: "background-color 0.2s",
  },
};
