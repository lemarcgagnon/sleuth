"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";
import { authFetch, isAuthenticated } from "@/lib/client/auth";
import Loading from "@/components/common/Loading";
import ErrorBox from "@/components/common/ErrorBox";
import TokensTab from "@/components/account/TokensTab";
import SecurityTab from "@/components/account/SecurityTab";
import BillingTab from "@/components/account/BillingTab";

export default function AccountPage() {
  const router = useRouter();
  const locale = useLocale();
  const [activeTab, setActiveTab] = useState("profile");
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push(`/${locale}/login`);
      return;
    }

    fetchProfile();
  }, [router, locale]);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const response = await authFetch("/api/me");

      if (!response.ok) {
        throw new Error("Failed to fetch profile");
      }

      const data = await response.json();
      setUser(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <Loading />;
  }

  if (error) {
    return <ErrorBox message={error} />;
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1 style={styles.title}>My Account</h1>
        <p style={styles.subtitle}>Manage your profile, tokens, and settings</p>
      </div>

      {/* Tab Navigation */}
      <div style={styles.tabContainer}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              ...styles.tab,
              ...(activeTab === tab.id ? styles.tabActive : {}),
            }}
          >
            <span style={styles.tabIcon}>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div style={styles.content}>
        {activeTab === "profile" && <ProfileTab user={user} onUpdate={fetchProfile} />}
        {activeTab === "tokens" && <TokensTab user={user} />}
        {activeTab === "security" && <SecurityTab />}
        {activeTab === "billing" && <BillingTab />}
        {activeTab === "preferences" && <PreferencesTab user={user} onUpdate={fetchProfile} />}
      </div>
    </div>
  );
}

const tabs = [
  { id: "profile", label: "Profile", icon: "👤" },
  { id: "tokens", label: "Tokens & Credits", icon: "💰" },
  { id: "security", label: "Security", icon: "🔐" },
  { id: "billing", label: "Billing", icon: "💳" },
  { id: "preferences", label: "Preferences", icon: "⚙️" },
];

// Profile Tab Component
function ProfileTab({ user, onUpdate }) {
  const [formData, setFormData] = useState({
    name: user?.name || "",
    firstName: user?.firstName || "",
    lastName: user?.lastName || "",
    phone: user?.phone || "",
    jobTitle: user?.jobTitle || "",
    dateOfBirth: user?.dateOfBirth ? user.dateOfBirth.split("T")[0] : "",
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    try {
      const response = await authFetch("/api/me", {
        method: "PUT",
        body: formData,
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to update profile");
      }

      setMessage("Profile updated successfully!");
      onUpdate();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={styles.tabContent}>
      <h2 style={styles.tabTitle}>Profile Information</h2>
      <p style={styles.tabDescription}>
        Update your personal information and contact details
      </p>

      <form onSubmit={handleSubmit} style={styles.form}>
        <div style={styles.formRow}>
          <div style={styles.formGroup}>
            <label style={styles.label}>Email</label>
            <input
              type="email"
              value={user?.email || ""}
              disabled
              style={{ ...styles.input, ...styles.inputDisabled }}
            />
            <span style={styles.helpText}>Email cannot be changed</span>
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Full Name *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              style={styles.input}
              required
            />
          </div>
        </div>

        <div style={styles.formRow}>
          <div style={styles.formGroup}>
            <label style={styles.label}>First Name</label>
            <input
              type="text"
              value={formData.firstName}
              onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
              style={styles.input}
            />
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Last Name</label>
            <input
              type="text"
              value={formData.lastName}
              onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
              style={styles.input}
            />
          </div>
        </div>

        <div style={styles.formRow}>
          <div style={styles.formGroup}>
            <label style={styles.label}>Phone</label>
            <input
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              style={styles.input}
              placeholder="+1 (555) 123-4567"
            />
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Job Title</label>
            <input
              type="text"
              value={formData.jobTitle}
              onChange={(e) => setFormData({ ...formData, jobTitle: e.target.value })}
              style={styles.input}
              placeholder="e.g., Software Engineer"
            />
          </div>
        </div>

        <div style={styles.formGroup}>
          <label style={styles.label}>Date of Birth</label>
          <input
            type="date"
            value={formData.dateOfBirth}
            onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
            style={styles.input}
          />
        </div>

        {/* Read-only fields */}
        <div style={styles.infoSection}>
          <h3 style={styles.infoTitle}>Organization Information</h3>
          <div style={styles.infoGrid}>
            <div style={styles.infoItem}>
              <span style={styles.infoLabel}>Company:</span>
              <span style={styles.infoValue}>{user?.company_id?.name || "Not assigned"}</span>
            </div>
            <div style={styles.infoItem}>
              <span style={styles.infoLabel}>Department:</span>
              <span style={styles.infoValue}>{user?.departmentId?.name || "Not assigned"}</span>
            </div>
            <div style={styles.infoItem}>
              <span style={styles.infoLabel}>Role:</span>
              <span style={{ ...styles.infoValue, ...styles.badge }}>{user?.role || "user"}</span>
            </div>
            <div style={styles.infoItem}>
              <span style={styles.infoLabel}>Status:</span>
              <span style={{ ...styles.infoValue, ...styles.badge }}>{user?.status || "active"}</span>
            </div>
          </div>
        </div>

        {message && (
          <div style={message.includes("success") ? styles.successMessage : styles.errorMessage}>
            {message}
          </div>
        )}

        <div style={styles.formActions}>
          <button type="submit" disabled={saving} style={styles.saveButton}>
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  );
}

// Preferences Tab Component
function PreferencesTab({ user, onUpdate }) {
  const [formData, setFormData] = useState({
    theme: user?.preferences?.theme || "light",
    emailNotifications: user?.preferences?.emailNotifications ?? true,
    usageAlerts: user?.preferences?.usageAlerts ?? true,
    defaultLLMProvider: user?.preferences?.defaultLLMProvider || "",
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    try {
      const response = await authFetch("/api/me", {
        method: "PUT",
        body: { preferences: formData },
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to update preferences");
      }

      setMessage("Preferences updated successfully!");
      onUpdate();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={styles.tabContent}>
      <h2 style={styles.tabTitle}>Preferences</h2>
      <p style={styles.tabDescription}>
        Customize your application experience
      </p>

      <form onSubmit={handleSubmit} style={styles.form}>
        <div style={styles.formGroup}>
          <label style={styles.label}>Theme</label>
          <select
            value={formData.theme}
            onChange={(e) => setFormData({ ...formData, theme: e.target.value })}
            style={styles.input}
          >
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </div>

        <div style={styles.checkboxGroup}>
          <label style={styles.checkboxLabel}>
            <input
              type="checkbox"
              checked={formData.emailNotifications}
              onChange={(e) => setFormData({ ...formData, emailNotifications: e.target.checked })}
              style={styles.checkbox}
            />
            <span>Email Notifications</span>
          </label>
          <p style={styles.helpText}>Receive email updates about your account</p>
        </div>

        <div style={styles.checkboxGroup}>
          <label style={styles.checkboxLabel}>
            <input
              type="checkbox"
              checked={formData.usageAlerts}
              onChange={(e) => setFormData({ ...formData, usageAlerts: e.target.checked })}
              style={styles.checkbox}
            />
            <span>Usage Alerts</span>
          </label>
          <p style={styles.helpText}>Get notified when your token usage is high</p>
        </div>

        {message && (
          <div style={message.includes("success") ? styles.successMessage : styles.errorMessage}>
            {message}
          </div>
        )}

        <div style={styles.formActions}>
          <button type="submit" disabled={saving} style={styles.saveButton}>
            {saving ? "Saving..." : "Save Preferences"}
          </button>
        </div>
      </form>
    </div>
  );
}

const styles = {
  container: {
    maxWidth: "1200px",
    margin: "0 auto",
    padding: "2rem",
  },
  header: {
    marginBottom: "2rem",
  },
  title: {
    fontSize: "2rem",
    fontWeight: "700",
    color: "#1a202c",
    margin: 0,
  },
  subtitle: {
    fontSize: "1rem",
    color: "#718096",
    marginTop: "0.5rem",
  },
  tabContainer: {
    display: "flex",
    gap: "0.5rem",
    borderBottom: "2px solid #e2e8f0",
    marginBottom: "2rem",
    overflowX: "auto",
  },
  tab: {
    padding: "1rem 1.5rem",
    fontSize: "0.95rem",
    fontWeight: "600",
    color: "#718096",
    backgroundColor: "transparent",
    border: "none",
    borderBottom: "3px solid transparent",
    cursor: "pointer",
    transition: "all 0.2s",
    whiteSpace: "nowrap",
    display: "flex",
    alignItems: "center",
    gap: "0.5rem",
  },
  tabActive: {
    color: "#667eea",
    borderBottomColor: "#667eea",
  },
  tabIcon: {
    fontSize: "1.25rem",
  },
  content: {
    backgroundColor: "#ffffff",
    borderRadius: "12px",
    padding: "2rem",
    boxShadow: "0 1px 3px rgba(0, 0, 0, 0.1)",
  },
  tabContent: {},
  tabTitle: {
    fontSize: "1.5rem",
    fontWeight: "600",
    color: "#1a202c",
    marginBottom: "0.5rem",
  },
  tabDescription: {
    fontSize: "0.95rem",
    color: "#718096",
    marginBottom: "2rem",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "1.5rem",
  },
  formRow: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "1rem",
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
  input: {
    padding: "0.75rem",
    fontSize: "0.95rem",
    border: "2px solid #e2e8f0",
    borderRadius: "6px",
    outline: "none",
    fontFamily: "inherit",
  },
  inputDisabled: {
    backgroundColor: "#f7fafc",
    color: "#a0aec0",
    cursor: "not-allowed",
  },
  helpText: {
    fontSize: "0.85rem",
    color: "#a0aec0",
  },
  infoSection: {
    marginTop: "2rem",
    padding: "1.5rem",
    backgroundColor: "#f7fafc",
    borderRadius: "8px",
  },
  infoTitle: {
    fontSize: "1rem",
    fontWeight: "600",
    color: "#1a202c",
    marginBottom: "1rem",
  },
  infoGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
    gap: "1rem",
  },
  infoItem: {
    display: "flex",
    flexDirection: "column",
    gap: "0.25rem",
  },
  infoLabel: {
    fontSize: "0.85rem",
    color: "#718096",
    fontWeight: "600",
  },
  infoValue: {
    fontSize: "0.95rem",
    color: "#1a202c",
  },
  badge: {
    display: "inline-block",
    padding: "0.25rem 0.75rem",
    borderRadius: "12px",
    fontSize: "0.85rem",
    backgroundColor: "#e6fffa",
    color: "#234e52",
    fontWeight: "600",
    textTransform: "capitalize",
  },
  checkboxGroup: {
    display: "flex",
    flexDirection: "column",
    gap: "0.25rem",
  },
  checkboxLabel: {
    display: "flex",
    alignItems: "center",
    gap: "0.75rem",
    fontSize: "0.95rem",
    fontWeight: "600",
    color: "#1a202c",
    cursor: "pointer",
  },
  checkbox: {
    width: "18px",
    height: "18px",
    cursor: "pointer",
  },
  formActions: {
    display: "flex",
    justifyContent: "flex-end",
    marginTop: "1rem",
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
};
