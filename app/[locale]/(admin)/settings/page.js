"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { useTranslations, useLocale } from "next-intl";

export default function Settings() {
  const t = useTranslations("dashboard.settings_page");
  const locale = useLocale();
  const router = useRouter();
  const [providers, setProviders] = useState([]);
  const [settings, setSettings] = useState([]);
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [formData, setFormData] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    fetchProviders();
    fetchSettings();
  }, []);

  async function fetchProviders() {
    try {
      const res = await fetch("/api/settings/providers");
      if (!res.ok) throw new Error(t("error_fetch_providers"));
      const data = await res.json();
      setProviders(data);
    } catch (err) {
      console.error(err);
      setError(t("error_load_providers"));
    }
  }

  async function fetchSettings() {
    try {
      const res = await fetch("/api/settings?category=llm");
      if (!res.ok) throw new Error(t("error_fetch_settings"));
      const data = await res.json();
      setSettings(data);
    } catch (err) {
      console.error(err);
    }
  }

  async function saveProvider(e) {
    e.preventDefault();
    if (!selectedProvider) return;

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: "llm",
          key: `llm-${selectedProvider.key}-${Date.now()}`,
          label: `${selectedProvider.displayName} Configuration`,
          value: {
            provider: selectedProvider.key,
            ...formData,
          },
          isActive: true,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || t("error_save"));
      }

      setSuccess(t("success_save"));
      setSelectedProvider(null);
      setFormData({});
      fetchSettings();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function activateProvider(id) {
    try {
      const res = await fetch(`/api/settings/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: true }),
      });

      if (!res.ok) throw new Error(t("error_activate"));

      setSuccess(t("success_activate"));
      fetchSettings();
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteProvider(id) {
    if (!confirm(t("delete_confirm"))) return;

    try {
      const res = await fetch(`/api/settings/${id}`, {
        method: "DELETE",
      });

      if (!res.ok) throw new Error(t("error_delete"));

      setSuccess(t("success_delete"));
      fetchSettings();
    } catch (err) {
      setError(err.message);
    }
  }

  function selectProvider(provider) {
    setSelectedProvider(provider);
    setError("");
    setSuccess("");

    // Initialize form data with default values
    const defaults = {};
    provider.configFields.forEach((field) => {
      if (field.default !== undefined) {
        defaults[field.key] = field.default;
      }
    });
    setFormData(defaults);
  }

  const activeProvider = settings.find((s) => s.isActive);

  return (
    <main style={styles.container}>
      <div style={styles.content}>
        <div style={styles.header}>
          <div>
            <h1 style={styles.title}>{t("title")}</h1>
            <p style={styles.subtitle}>{t("subtitle")}</p>
          </div>
          <button onClick={() => router.push(`/${locale}/chat`)} style={styles.backButton}>
            {t("back_to_chat")}
          </button>
        </div>

        {error && <div style={styles.errorBox}>{error}</div>}
        {success && <div style={styles.successBox}>{success}</div>}

        {/* Current Active Provider */}
        {activeProvider && (
          <div style={styles.section}>
            <h2 style={styles.sectionTitle}>{t("active_provider")}</h2>
            <div style={{ ...styles.card, ...styles.activeCard }}>
              <div style={styles.cardHeader}>
                <span style={styles.badge}>{t("active_badge")}</span>
                <h3 style={styles.cardTitle}>{activeProvider.label}</h3>
              </div>
              <p style={styles.cardDesc}>
                {t("provider")}: {activeProvider.value.provider}
              </p>
              <p style={styles.cardDesc}>
                {t("model")}: {activeProvider.value.model || "default"}
              </p>
            </div>
          </div>
        )}

        {/* Saved Providers */}
        {settings.length > 0 && (
          <div style={styles.section}>
            <h2 style={styles.sectionTitle}>{t("saved_configs")}</h2>
            <div style={styles.grid}>
              {settings.map((setting) => (
                <div
                  key={setting._id}
                  style={{
                    ...styles.card,
                    ...(setting.isActive ? styles.activeCard : {}),
                  }}
                >
                  <div style={styles.cardHeader}>
                    {setting.isActive && (
                      <span style={styles.badge}>{t("active_badge")}</span>
                    )}
                    <h3 style={styles.cardTitle}>{setting.label}</h3>
                  </div>
                  <p style={styles.cardDesc}>
                    {t("provider")}: {setting.value.provider}
                  </p>
                  <p style={styles.cardDesc}>
                    {t("model")}: {setting.value.model || "default"}
                  </p>
                  <div style={styles.cardActions}>
                    {!setting.isActive && (
                      <button
                        onClick={() => activateProvider(setting._id)}
                        style={styles.activateButton}
                      >
                        {t("activate")}
                      </button>
                    )}
                    <button
                      onClick={() => deleteProvider(setting._id)}
                      style={styles.deleteButton}
                    >
                      {t("delete")}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Add New Provider */}
        <div style={styles.section}>
          <h2 style={styles.sectionTitle}>{t("add_new")}</h2>

          {!selectedProvider ? (
            <div style={styles.grid}>
              {providers.map((provider) => (
                <div
                  key={provider.key}
                  style={styles.card}
                  onClick={() => selectProvider(provider)}
                >
                  <h3 style={styles.cardTitle}>{provider.displayName}</h3>
                  <p style={styles.cardDesc}>{provider.description}</p>
                  <button style={styles.selectButton}>{t("configure")}</button>
                </div>
              ))}
            </div>
          ) : (
            <div style={styles.form}>
              <div style={styles.formHeader}>
                <h3 style={styles.formTitle}>
                  {t("configure_provider", { name: selectedProvider.displayName })}
                </h3>
                <button
                  onClick={() => {
                    setSelectedProvider(null);
                    setFormData({});
                  }}
                  style={styles.cancelButton}
                >
                  {t("cancel")}
                </button>
              </div>

              <form onSubmit={saveProvider}>
                {selectedProvider.configFields.map((field) => (
                  <div key={field.key} style={styles.formGroup}>
                    <label style={styles.label}>
                      {field.label}
                      {field.required && (
                        <span style={styles.required}> *</span>
                      )}
                    </label>

                    {field.type === "select" ? (
                      <select
                        value={formData[field.key] || ""}
                        onChange={(e) =>
                          setFormData({ ...formData, [field.key]: e.target.value })
                        }
                        required={field.required}
                        style={styles.input}
                      >
                        {selectedProvider.supportedModels.map((model) => (
                          <option key={model.id} value={model.id}>
                            {model.name}
                          </option>
                        ))}
                      </select>
                    ) : field.type === "number" ? (
                      <input
                        type="number"
                        value={formData[field.key] || ""}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            [field.key]: parseFloat(e.target.value),
                          })
                        }
                        min={field.min}
                        max={field.max}
                        step={field.step}
                        required={field.required}
                        style={styles.input}
                      />
                    ) : (
                      <input
                        type={field.type}
                        value={formData[field.key] || ""}
                        onChange={(e) =>
                          setFormData({ ...formData, [field.key]: e.target.value })
                        }
                        placeholder={field.placeholder}
                        required={field.required}
                        style={styles.input}
                      />
                    )}
                  </div>
                ))}

                <button
                  type="submit"
                  disabled={loading}
                  style={{
                    ...styles.submitButton,
                    ...(loading ? styles.submitButtonDisabled : {}),
                  }}
                >
                  {loading ? t("saving") : t("save")}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

const styles = {
  container: {
    minHeight: "100vh",
    background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    padding: "2rem",
    fontFamily:
      "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif",
  },
  content: {
    maxWidth: "1200px",
    margin: "0 auto",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "2rem",
  },
  title: {
    fontSize: "2.5rem",
    fontWeight: "700",
    color: "#ffffff",
    margin: "0 0 0.5rem 0",
  },
  subtitle: {
    fontSize: "1rem",
    color: "rgba(255, 255, 255, 0.8)",
    margin: 0,
  },
  backButton: {
    padding: "0.75rem 1.5rem",
    fontSize: "1rem",
    fontWeight: "600",
    color: "#667eea",
    backgroundColor: "#ffffff",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    transition: "all 0.2s",
  },
  section: {
    marginBottom: "3rem",
  },
  sectionTitle: {
    fontSize: "1.5rem",
    fontWeight: "600",
    color: "#ffffff",
    marginBottom: "1rem",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
    gap: "1.5rem",
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: "12px",
    padding: "1.5rem",
    boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
    cursor: "pointer",
    transition: "all 0.2s",
  },
  activeCard: {
    border: "3px solid #667eea",
    cursor: "default",
  },
  cardHeader: {
    display: "flex",
    alignItems: "center",
    gap: "0.5rem",
    marginBottom: "0.75rem",
  },
  badge: {
    fontSize: "0.75rem",
    fontWeight: "700",
    color: "#ffffff",
    backgroundColor: "#667eea",
    padding: "0.25rem 0.5rem",
    borderRadius: "4px",
  },
  cardTitle: {
    fontSize: "1.25rem",
    fontWeight: "600",
    color: "#1a202c",
    margin: 0,
  },
  cardDesc: {
    fontSize: "0.95rem",
    color: "#718096",
    margin: "0.5rem 0",
  },
  cardActions: {
    display: "flex",
    gap: "0.5rem",
    marginTop: "1rem",
  },
  selectButton: {
    marginTop: "1rem",
    padding: "0.5rem 1rem",
    fontSize: "0.95rem",
    fontWeight: "600",
    color: "#667eea",
    backgroundColor: "transparent",
    border: "2px solid #667eea",
    borderRadius: "6px",
    cursor: "pointer",
    transition: "all 0.2s",
  },
  activateButton: {
    padding: "0.5rem 1rem",
    fontSize: "0.9rem",
    fontWeight: "600",
    color: "#ffffff",
    backgroundColor: "#667eea",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
  },
  deleteButton: {
    padding: "0.5rem 1rem",
    fontSize: "0.9rem",
    fontWeight: "600",
    color: "#ffffff",
    backgroundColor: "#e53e3e",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
  },
  form: {
    backgroundColor: "#ffffff",
    borderRadius: "12px",
    padding: "2rem",
    boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
  },
  formHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "1.5rem",
  },
  formTitle: {
    fontSize: "1.5rem",
    fontWeight: "600",
    color: "#1a202c",
    margin: 0,
  },
  cancelButton: {
    padding: "0.5rem 1rem",
    fontSize: "0.95rem",
    fontWeight: "600",
    color: "#718096",
    backgroundColor: "transparent",
    border: "2px solid #e2e8f0",
    borderRadius: "6px",
    cursor: "pointer",
  },
  formGroup: {
    marginBottom: "1.5rem",
  },
  label: {
    display: "block",
    fontSize: "0.95rem",
    fontWeight: "600",
    color: "#1a202c",
    marginBottom: "0.5rem",
  },
  required: {
    color: "#e53e3e",
  },
  input: {
    width: "100%",
    padding: "0.75rem",
    fontSize: "1rem",
    border: "2px solid #e2e8f0",
    borderRadius: "6px",
    outline: "none",
    transition: "border-color 0.2s",
  },
  submitButton: {
    width: "100%",
    padding: "0.875rem",
    fontSize: "1rem",
    fontWeight: "600",
    color: "#ffffff",
    backgroundColor: "#667eea",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    transition: "background-color 0.2s",
  },
  submitButtonDisabled: {
    backgroundColor: "#cbd5e0",
    cursor: "not-allowed",
  },
  errorBox: {
    marginBottom: "1.5rem",
    padding: "1rem",
    backgroundColor: "#fed7d7",
    color: "#c53030",
    borderRadius: "8px",
    fontSize: "0.95rem",
  },
  successBox: {
    marginBottom: "1.5rem",
    padding: "1rem",
    backgroundColor: "#c6f6d5",
    color: "#22543d",
    borderRadius: "8px",
    fontSize: "0.95rem",
  },
};
