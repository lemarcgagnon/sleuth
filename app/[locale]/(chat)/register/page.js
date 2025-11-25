"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";

export default function RegisterPage() {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations('auth.register');
  const tCommon = useTranslations('common');

  const [formData, setFormData] = useState({
    // Basic Info
    email: "",
    password: "",
    confirmPassword: "",

    // Personal Details
    name: "",
    firstName: "",
    lastName: "",
    phone: "",
    dateOfBirth: "",

    // Professional Info
    jobTitle: "",
    company: "",

    // Agreement
    termsAccepted: false,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [passwordStrength, setPasswordStrength] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));

    // Clear error when user types
    if (error) setError(null);

    // Show password strength feedback
    if (name === "password") {
      if (value.length > 0) {
        evaluatePasswordStrength(value);
      } else {
        setPasswordStrength(null);
      }
    }
  };

  const evaluatePasswordStrength = (password) => {
    let score = 0;
    let feedback = [];

    // Length
    if (password.length >= 8) score += 20;
    else feedback.push(t('password_strength.feedback.length'));

    // Uppercase
    if (/[A-Z]/.test(password)) score += 20;
    else feedback.push(t('password_strength.feedback.uppercase'));

    // Lowercase
    if (/[a-z]/.test(password)) score += 20;
    else feedback.push(t('password_strength.feedback.lowercase'));

    // Number
    if (/\d/.test(password)) score += 20;
    else feedback.push(t('password_strength.feedback.number'));

    // Special char
    if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      score += 20;
    } else {
      feedback.push(t('password_strength.feedback.special'));
    }

    let strength = "weak";
    let color = "#e53e3e";
    if (score >= 80) {
      strength = "strong";
      color = "#48bb78";
    } else if (score >= 60) {
      strength = "good";
      color = "#ed8936";
    } else if (score >= 40) {
      strength = "fair";
      color = "#ecc94b";
    }

    setPasswordStrength({
      score,
      strength: t(`password_strength.${strength}`),
      color,
      feedback: feedback.length > 0 ? feedback : [t('password_strength.feedback.great')],
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    // Client-side validation
    if (!formData.name.trim()) {
      setError(t('validation.name_required'));
      return;
    }

    if (!formData.email.trim()) {
      setError(t('validation.email_required'));
      return;
    }

    if (!formData.password) {
      setError(t('validation.password_required'));
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError(t('validation.passwords_mismatch'));
      return;
    }

    if (!formData.termsAccepted) {
      setError(t('validation.terms_required'));
      return;
    }

    try {
      setLoading(true);
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: formData.name.trim(),
          email: formData.email.trim(),
          password: formData.password,
          firstName: formData.firstName.trim() || undefined,
          lastName: formData.lastName.trim() || undefined,
          phone: formData.phone.trim() || undefined,
          dateOfBirth: formData.dateOfBirth || undefined,
          jobTitle: formData.jobTitle.trim() || undefined,
          company: formData.company.trim() || undefined,
          termsAccepted: formData.termsAccepted,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess(true);
      } else {
        setError(data.error || t('validation.registration_failed'));
      }
    } catch (err) {
      console.error("Registration error:", err);
      setError(t('validation.registration_error'));
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <div style={styles.successIcon}>✓</div>
          <h1 style={styles.title}>{t('success_title')}</h1>
          <div style={styles.successBox}>
            <p style={styles.successMessage}>
              {t('success_message')}
            </p>
            <p style={styles.successMessage}>
              <strong>{t('success_important')}</strong> {t('success_email_sent')}{" "}
              <strong>{formData.email}</strong>
            </p>
            <p style={styles.successMessage}>
              {t('success_check_inbox')}
            </p>
          </div>
          <div style={styles.actions}>
            <button
              onClick={() => router.push(`/${locale}/login`)}
              style={styles.button}
            >
              {t('success_go_to_login')}
            </button>
            <button
              onClick={() => router.push(`/${locale}/resend-verification`)}
              style={styles.secondaryButton}
            >
              {t('success_no_email')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.header}>
          <h1 style={styles.title}>{t('title')}</h1>
          <p style={styles.subtitle}>{t('subtitle')}</p>
        </div>

        <form onSubmit={handleSubmit} style={styles.form}>
          {error && <div style={styles.errorBox}>{error}</div>}

          {/* Account Section */}
          <div style={styles.section}>
            <h3 style={styles.sectionTitle}>{t('sections.account')}</h3>

            <div style={styles.inputGroup}>
              <label htmlFor="email" style={styles.label}>
                {t('fields.email')} *
              </label>
              <input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                placeholder={t('email_placeholder')}
                style={styles.input}
                disabled={loading}
                required
              />
            </div>

            <div style={styles.inputRow}>
              <div style={styles.inputGroup}>
                <label htmlFor="password" style={styles.label}>
                  {t('fields.password')} *
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder={t('password_placeholder')}
                  style={styles.input}
                  disabled={loading}
                  required
                />
                {passwordStrength && (
                  <div style={styles.strengthIndicator}>
                    <div style={styles.strengthBar}>
                      <div
                        style={{
                          ...styles.strengthBarFill,
                          width: `${passwordStrength.score}%`,
                          backgroundColor: passwordStrength.color,
                        }}
                      />
                    </div>
                    <div
                      style={{
                        ...styles.strengthLabel,
                        color: passwordStrength.color,
                      }}
                    >
                      {passwordStrength.strength.charAt(0).toUpperCase() +
                        passwordStrength.strength.slice(1)}
                    </div>
                    <ul style={styles.feedbackList}>
                      {passwordStrength.feedback.map((item, idx) => (
                        <li key={idx} style={styles.feedbackItem}>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div style={styles.inputGroup}>
                <label htmlFor="confirmPassword" style={styles.label}>
                  {t('fields.confirm_password')} *
                </label>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder={t('confirm_password_placeholder')}
                  style={styles.input}
                  disabled={loading}
                  required
                />
              </div>
            </div>
          </div>

          {/* Personal Information Section */}
          <div style={styles.section}>
            <h3 style={styles.sectionTitle}>{t('sections.personal')}</h3>

            <div style={styles.inputGroup}>
              <label htmlFor="name" style={styles.label}>
                {t('fields.full_name')} *
              </label>
              <input
                id="name"
                name="name"
                type="text"
                value={formData.name}
                onChange={handleChange}
                placeholder={t('name_placeholder')}
                style={styles.input}
                disabled={loading}
                required
              />
            </div>

            <div style={styles.inputRow}>
              <div style={styles.inputGroup}>
                <label htmlFor="firstName" style={styles.label}>
                  {t('fields.first_name')}
                </label>
                <input
                  id="firstName"
                  name="firstName"
                  type="text"
                  value={formData.firstName}
                  onChange={handleChange}
                  placeholder={t('placeholders.first_name')}
                  style={styles.input}
                  disabled={loading}
                />
              </div>

              <div style={styles.inputGroup}>
                <label htmlFor="lastName" style={styles.label}>
                  {t('fields.last_name')}
                </label>
                <input
                  id="lastName"
                  name="lastName"
                  type="text"
                  value={formData.lastName}
                  onChange={handleChange}
                  placeholder={t('placeholders.last_name')}
                  style={styles.input}
                  disabled={loading}
                />
              </div>
            </div>

            <div style={styles.inputRow}>
              <div style={styles.inputGroup}>
                <label htmlFor="phone" style={styles.label}>
                  {t('fields.phone')}
                </label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder={t('placeholders.phone')}
                  style={styles.input}
                  disabled={loading}
                />
              </div>

              <div style={styles.inputGroup}>
                <label htmlFor="dateOfBirth" style={styles.label}>
                  {t('fields.date_of_birth')}
                </label>
                <input
                  id="dateOfBirth"
                  name="dateOfBirth"
                  type="date"
                  value={formData.dateOfBirth}
                  onChange={handleChange}
                  style={styles.input}
                  disabled={loading}
                />
              </div>
            </div>
          </div>

          {/* Professional Information Section */}
          <div style={styles.section}>
            <h3 style={styles.sectionTitle}>{t('sections.professional')}</h3>

            <div style={styles.inputRow}>
              <div style={styles.inputGroup}>
                <label htmlFor="jobTitle" style={styles.label}>
                  {t('fields.job_title')}
                </label>
                <input
                  id="jobTitle"
                  name="jobTitle"
                  type="text"
                  value={formData.jobTitle}
                  onChange={handleChange}
                  placeholder={t('placeholders.job_title')}
                  style={styles.input}
                  disabled={loading}
                />
              </div>

              <div style={styles.inputGroup}>
                <label htmlFor="company" style={styles.label}>
                  {t('fields.company')}
                </label>
                <input
                  id="company"
                  name="company"
                  type="text"
                  value={formData.company}
                  onChange={handleChange}
                  placeholder={t('placeholders.company')}
                  style={styles.input}
                  disabled={loading}
                />
              </div>
            </div>
          </div>

          {/* Terms and Conditions */}
          <div style={styles.checkboxGroup}>
            <input
              id="termsAccepted"
              name="termsAccepted"
              type="checkbox"
              checked={formData.termsAccepted}
              onChange={handleChange}
              style={styles.checkbox}
              disabled={loading}
              required
            />
            <label htmlFor="termsAccepted" style={styles.checkboxLabel}>
              {t('terms_agreement')}{" "}
              <a href={`/${locale}/terms`} style={styles.link} target="_blank">
                {t('terms_link')}
              </a>{" "}
              {t('terms_and')}{" "}
              <a href={`/${locale}/privacy`} style={styles.link} target="_blank">
                {t('privacy_link')}
              </a>
            </label>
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
            <span style={styles.linkText}>{t('have_account')}</span>
            <button
              type="button"
              onClick={() => router.push(`/${locale}/login`)}
              style={styles.linkButton}
            >
              {t('login_link')}
            </button>
          </div>
        </form>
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
    maxWidth: "700px",
    width: "100%",
    boxShadow: "0 10px 40px rgba(0, 0, 0, 0.2)",
    maxHeight: "90vh",
    overflowY: "auto",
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
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "2rem",
  },
  section: {
    display: "flex",
    flexDirection: "column",
    gap: "1rem",
    paddingBottom: "1.5rem",
    borderBottom: "1px solid #e2e8f0",
  },
  sectionTitle: {
    fontSize: "1.125rem",
    fontWeight: "600",
    color: "#2d3748",
    marginBottom: "0.5rem",
  },
  inputGroup: {
    display: "flex",
    flexDirection: "column",
    gap: "0.5rem",
    flex: 1,
  },
  inputRow: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "1rem",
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
    fontFamily: "inherit",
  },
  checkboxGroup: {
    display: "flex",
    alignItems: "flex-start",
    gap: "0.75rem",
  },
  checkbox: {
    width: "18px",
    height: "18px",
    marginTop: "0.25rem",
    cursor: "pointer",
  },
  checkboxLabel: {
    fontSize: "0.95rem",
    color: "#2d3748",
    lineHeight: "1.6",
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
    fontFamily: "inherit",
  },
  secondaryButton: {
    padding: "0.875rem 1.5rem",
    fontSize: "0.95rem",
    fontWeight: "600",
    color: "#667eea",
    backgroundColor: "#ffffff",
    border: "2px solid #667eea",
    borderRadius: "8px",
    cursor: "pointer",
    transition: "all 0.2s",
    fontFamily: "inherit",
  },
  links: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    gap: "0.5rem",
  },
  linkText: {
    fontSize: "0.95rem",
    color: "#718096",
  },
  linkButton: {
    fontSize: "0.95rem",
    color: "#667eea",
    background: "none",
    border: "none",
    cursor: "pointer",
    textDecoration: "underline",
    fontWeight: "600",
    fontFamily: "inherit",
  },
  link: {
    color: "#667eea",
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
  strengthIndicator: {
    marginTop: "0.5rem",
  },
  strengthBar: {
    width: "100%",
    height: "8px",
    backgroundColor: "#e2e8f0",
    borderRadius: "4px",
    overflow: "hidden",
  },
  strengthBarFill: {
    height: "100%",
    transition: "all 0.3s ease",
  },
  strengthLabel: {
    fontSize: "0.875rem",
    fontWeight: "600",
    marginTop: "0.5rem",
    textTransform: "capitalize",
  },
  feedbackList: {
    marginTop: "0.5rem",
    paddingLeft: "1.25rem",
    fontSize: "0.875rem",
    color: "#718096",
  },
  feedbackItem: {
    marginBottom: "0.25rem",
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
  successBox: {
    backgroundColor: "#f0fff4",
    border: "1px solid #9ae6b4",
    borderRadius: "8px",
    padding: "1.5rem",
    marginBottom: "1.5rem",
  },
  successMessage: {
    fontSize: "1rem",
    color: "#2d3748",
    marginBottom: "1rem",
    lineHeight: "1.6",
  },
  actions: {
    display: "flex",
    flexDirection: "column",
    gap: "1rem",
  },
};
