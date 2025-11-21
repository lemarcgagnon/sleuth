"use client";

import { useState } from "react";
import { authFetch } from "@/lib/client/auth";

export default function SecurityTab() {
  const [formData, setFormData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [passwordStrength, setPasswordStrength] = useState(null);

  const checkPasswordStrength = (password) => {
    if (!password) return null;

    let strength = 0;
    const checks = {
      length: password.length >= 8,
      lowercase: /[a-z]/.test(password),
      uppercase: /[A-Z]/.test(password),
      number: /[0-9]/.test(password),
      special: /[^A-Za-z0-9]/.test(password),
    };

    strength = Object.values(checks).filter(Boolean).length;

    if (strength <= 2) return { level: "weak", color: "#f56565", label: "Weak" };
    if (strength === 3 || strength === 4)
      return { level: "medium", color: "#ed8936", label: "Medium" };
    return { level: "strong", color: "#48bb78", label: "Strong" };
  };

  const handlePasswordChange = (e) => {
    const newPassword = e.target.value;
    setFormData({ ...formData, newPassword });
    setPasswordStrength(checkPasswordStrength(newPassword));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    // Validate
    if (formData.newPassword !== formData.confirmPassword) {
      setMessage("New passwords do not match");
      setSaving(false);
      return;
    }

    if (formData.newPassword.length < 8) {
      setMessage("Password must be at least 8 characters long");
      setSaving(false);
      return;
    }

    try {
      const response = await authFetch("/api/user/profile/password", {
        method: "PUT",
        body: formData,
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to change password");
      }

      setMessage("Password changed successfully! Please log in again with your new password.");
      setFormData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      setPasswordStrength(null);

      // Optional: logout after password change
      setTimeout(() => {
        window.location.href = "/login";
      }, 2000);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSaving(false);
    }
  };

  const togglePasswordVisibility = (field) => {
    setShowPasswords({
      ...showPasswords,
      [field]: !showPasswords[field],
    });
  };

  return (
    <div style={styles.container}>
      <h2 style={styles.title}>Security Settings</h2>
      <p style={styles.subtitle}>
        Manage your password and security preferences
      </p>

      {/* Change Password Section */}
      <div style={styles.section}>
        <h3 style={styles.sectionTitle}>Change Password</h3>
        <p style={styles.sectionDescription}>
          Update your password regularly to keep your account secure
        </p>

        <form onSubmit={handleSubmit} style={styles.form}>
          {/* Current Password */}
          <div style={styles.formGroup}>
            <label style={styles.label}>Current Password *</label>
            <div style={styles.passwordInput}>
              <input
                type={showPasswords.current ? "text" : "password"}
                value={formData.currentPassword}
                onChange={(e) =>
                  setFormData({ ...formData, currentPassword: e.target.value })
                }
                style={styles.input}
                required
                placeholder="Enter your current password"
              />
              <button
                type="button"
                onClick={() => togglePasswordVisibility("current")}
                style={styles.toggleButton}
              >
                {showPasswords.current ? "🙈" : "👁️"}
              </button>
            </div>
          </div>

          {/* New Password */}
          <div style={styles.formGroup}>
            <label style={styles.label}>New Password *</label>
            <div style={styles.passwordInput}>
              <input
                type={showPasswords.new ? "text" : "password"}
                value={formData.newPassword}
                onChange={handlePasswordChange}
                style={styles.input}
                required
                placeholder="Enter your new password"
              />
              <button
                type="button"
                onClick={() => togglePasswordVisibility("new")}
                style={styles.toggleButton}
              >
                {showPasswords.new ? "🙈" : "👁️"}
              </button>
            </div>

            {/* Password Strength Indicator */}
            {passwordStrength && (
              <div style={styles.strengthContainer}>
                <div style={styles.strengthBar}>
                  <div
                    style={{
                      ...styles.strengthFill,
                      width: `${
                        passwordStrength.level === "weak"
                          ? "33%"
                          : passwordStrength.level === "medium"
                          ? "66%"
                          : "100%"
                      }`,
                      backgroundColor: passwordStrength.color,
                    }}
                  />
                </div>
                <span
                  style={{ ...styles.strengthLabel, color: passwordStrength.color }}
                >
                  {passwordStrength.label}
                </span>
              </div>
            )}

            <div style={styles.requirements}>
              <div style={styles.requirementTitle}>Password must contain:</div>
              <ul style={styles.requirementList}>
                <li style={formData.newPassword.length >= 8 ? styles.valid : {}}>
                  At least 8 characters
                </li>
                <li style={/[a-z]/.test(formData.newPassword) ? styles.valid : {}}>
                  One lowercase letter
                </li>
                <li style={/[A-Z]/.test(formData.newPassword) ? styles.valid : {}}>
                  One uppercase letter
                </li>
                <li style={/[0-9]/.test(formData.newPassword) ? styles.valid : {}}>
                  One number
                </li>
                <li
                  style={
                    /[^A-Za-z0-9]/.test(formData.newPassword) ? styles.valid : {}
                  }
                >
                  One special character
                </li>
              </ul>
            </div>
          </div>

          {/* Confirm Password */}
          <div style={styles.formGroup}>
            <label style={styles.label}>Confirm New Password *</label>
            <div style={styles.passwordInput}>
              <input
                type={showPasswords.confirm ? "text" : "password"}
                value={formData.confirmPassword}
                onChange={(e) =>
                  setFormData({ ...formData, confirmPassword: e.target.value })
                }
                style={styles.input}
                required
                placeholder="Re-enter your new password"
              />
              <button
                type="button"
                onClick={() => togglePasswordVisibility("confirm")}
                style={styles.toggleButton}
              >
                {showPasswords.confirm ? "🙈" : "👁️"}
              </button>
            </div>
            {formData.confirmPassword &&
              formData.newPassword !== formData.confirmPassword && (
                <span style={styles.errorText}>Passwords do not match</span>
              )}
          </div>

          {message && (
            <div
              style={
                message.includes("successfully")
                  ? styles.successMessage
                  : styles.errorMessage
              }
            >
              {message}
            </div>
          )}

          <div style={styles.formActions}>
            <button
              type="button"
              onClick={() => {
                setFormData({
                  currentPassword: "",
                  newPassword: "",
                  confirmPassword: "",
                });
                setPasswordStrength(null);
                setMessage("");
              }}
              style={styles.cancelButton}
            >
              Cancel
            </button>
            <button type="submit" disabled={saving} style={styles.saveButton}>
              {saving ? "Changing Password..." : "Change Password"}
            </button>
          </div>
        </form>
      </div>

      {/* Security Tips */}
      <div style={styles.tipsSection}>
        <h3 style={styles.tipsTitle}>🔒 Security Tips</h3>
        <ul style={styles.tipsList}>
          <li>Use a unique password that you don't use for other accounts</li>
          <li>Consider using a password manager to generate and store strong passwords</li>
          <li>Enable two-factor authentication when available (coming soon)</li>
          <li>Never share your password with anyone</li>
          <li>Log out from shared or public computers</li>
        </ul>
      </div>
    </div>
  );
}

const styles = {
  container: {},
  title: {
    fontSize: "1.5rem",
    fontWeight: "600",
    color: "#1a202c",
    marginBottom: "0.5rem",
  },
  subtitle: {
    fontSize: "0.95rem",
    color: "#718096",
    marginBottom: "2rem",
  },
  section: {
    backgroundColor: "#f7fafc",
    borderRadius: "12px",
    padding: "2rem",
    marginBottom: "2rem",
  },
  sectionTitle: {
    fontSize: "1.125rem",
    fontWeight: "600",
    color: "#1a202c",
    marginBottom: "0.5rem",
  },
  sectionDescription: {
    fontSize: "0.95rem",
    color: "#718096",
    marginBottom: "1.5rem",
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
    fontSize: "0.9rem",
    fontWeight: "600",
    color: "#1a202c",
  },
  passwordInput: {
    position: "relative",
    display: "flex",
    alignItems: "center",
  },
  input: {
    flex: 1,
    padding: "0.75rem",
    paddingRight: "3rem",
    fontSize: "0.95rem",
    border: "2px solid #e2e8f0",
    borderRadius: "6px",
    outline: "none",
    fontFamily: "inherit",
  },
  toggleButton: {
    position: "absolute",
    right: "0.75rem",
    padding: "0.25rem",
    backgroundColor: "transparent",
    border: "none",
    cursor: "pointer",
    fontSize: "1.25rem",
  },
  strengthContainer: {
    display: "flex",
    alignItems: "center",
    gap: "1rem",
  },
  strengthBar: {
    flex: 1,
    height: "8px",
    backgroundColor: "#e2e8f0",
    borderRadius: "4px",
    overflow: "hidden",
  },
  strengthFill: {
    height: "100%",
    transition: "width 0.3s ease, background-color 0.3s ease",
  },
  strengthLabel: {
    fontSize: "0.875rem",
    fontWeight: "600",
  },
  requirements: {
    padding: "1rem",
    backgroundColor: "#ffffff",
    borderRadius: "6px",
    fontSize: "0.875rem",
  },
  requirementTitle: {
    fontWeight: "600",
    marginBottom: "0.5rem",
    color: "#1a202c",
  },
  requirementList: {
    margin: "0",
    paddingLeft: "1.25rem",
    color: "#718096",
    lineHeight: "1.75",
  },
  valid: {
    color: "#48bb78",
    fontWeight: "600",
  },
  errorText: {
    color: "#e53e3e",
    fontSize: "0.85rem",
  },
  formActions: {
    display: "flex",
    gap: "1rem",
    justifyContent: "flex-end",
    marginTop: "1rem",
  },
  cancelButton: {
    padding: "0.75rem 2rem",
    fontSize: "1rem",
    fontWeight: "600",
    color: "#4a5568",
    backgroundColor: "#e2e8f0",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
  },
  saveButton: {
    padding: "0.75rem 2rem",
    fontSize: "1rem",
    fontWeight: "600",
    color: "#ffffff",
    backgroundColor: "#667eea",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    transition: "background-color 0.2s",
  },
  successMessage: {
    padding: "1rem",
    backgroundColor: "#c6f6d5",
    color: "#22543d",
    borderRadius: "6px",
    fontSize: "0.95rem",
  },
  errorMessage: {
    padding: "1rem",
    backgroundColor: "#fed7d7",
    color: "#c53030",
    borderRadius: "6px",
    fontSize: "0.95rem",
  },
  tipsSection: {
    padding: "1.5rem",
    backgroundColor: "#edf2f7",
    borderRadius: "12px",
    borderLeft: "4px solid #667eea",
  },
  tipsTitle: {
    fontSize: "1rem",
    fontWeight: "600",
    color: "#1a202c",
    marginBottom: "1rem",
  },
  tipsList: {
    margin: "0",
    paddingLeft: "1.5rem",
    color: "#4a5568",
    lineHeight: "1.75",
    fontSize: "0.95rem",
  },
};
