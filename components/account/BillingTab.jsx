"use client";

import { useState, useEffect } from "react";
import { authFetch } from "@/lib/client/auth";

export default function BillingTab() {
  const [formData, setFormData] = useState({
    billing: {
      company: "",
      address: {
        line1: "",
        line2: "",
        city: "",
        state: "",
        postalCode: "",
        country: "",
      },
      taxId: "",
      vatNumber: "",
    },
    shipping: {
      address: {
        line1: "",
        line2: "",
        city: "",
        state: "",
        postalCode: "",
        country: "",
      },
      phone: "",
      instructions: "",
    },
  });
  const [sameAsBilling, setSameAsBilling] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetchBillingProfile();
  }, []);

  const fetchBillingProfile = async () => {
    try {
      const response = await authFetch("/api/billing/profile");
      if (response.ok) {
        const data = await response.json();
        setFormData({
          billing: {
            company: data.billing?.company || "",
            address: {
              line1: data.billing?.address?.line1 || "",
              line2: data.billing?.address?.line2 || "",
              city: data.billing?.address?.city || "",
              state: data.billing?.address?.state || "",
              postalCode: data.billing?.address?.postalCode || "",
              country: data.billing?.address?.country || "",
            },
            taxId: data.billing?.taxId || "",
            vatNumber: data.billing?.vatNumber || "",
          },
          shipping: {
            address: {
              line1: data.shipping?.address?.line1 || "",
              line2: data.shipping?.address?.line2 || "",
              city: data.shipping?.address?.city || "",
              state: data.shipping?.address?.state || "",
              postalCode: data.shipping?.address?.postalCode || "",
              country: data.shipping?.address?.country || "",
            },
            phone: data.shipping?.phone || "",
            instructions: data.shipping?.instructions || "",
          },
        });
      }
    } catch (err) {
      console.error("Failed to fetch billing profile:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    try {
      // If same as billing, copy billing address to shipping
      const submitData = {
        ...formData,
        shipping: sameAsBilling
          ? { ...formData.shipping, address: formData.billing.address }
          : formData.shipping,
      };

      const response = await authFetch("/api/billing/profile", {
        method: "PUT",
        body: submitData,
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to update billing information");
      }

      setMessage("Billing information updated successfully!");
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div style={styles.loading}>Loading billing information...</div>;
  }

  return (
    <div style={styles.container}>
      <h2 style={styles.title}>Billing Information</h2>
      <p style={styles.subtitle}>
        Manage your billing addresses and payment methods
      </p>

      <form onSubmit={handleSubmit} style={styles.form}>
        {/* Billing Address Section */}
        <div style={styles.section}>
          <h3 style={styles.sectionTitle}>Billing Address</h3>

          <div style={styles.formGroup}>
            <label style={styles.label}>Company Name</label>
            <input
              type="text"
              value={formData.billing.company}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  billing: { ...formData.billing, company: e.target.value },
                })
              }
              style={styles.input}
              placeholder="Your company name"
            />
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Address Line 1</label>
            <input
              type="text"
              value={formData.billing.address.line1}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  billing: {
                    ...formData.billing,
                    address: { ...formData.billing.address, line1: e.target.value },
                  },
                })
              }
              style={styles.input}
              placeholder="Street address"
            />
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Address Line 2</label>
            <input
              type="text"
              value={formData.billing.address.line2}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  billing: {
                    ...formData.billing,
                    address: { ...formData.billing.address, line2: e.target.value },
                  },
                })
              }
              style={styles.input}
              placeholder="Apartment, suite, etc. (optional)"
            />
          </div>

          <div style={styles.formRow}>
            <div style={styles.formGroup}>
              <label style={styles.label}>City</label>
              <input
                type="text"
                value={formData.billing.address.city}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    billing: {
                      ...formData.billing,
                      address: { ...formData.billing.address, city: e.target.value },
                    },
                  })
                }
                style={styles.input}
              />
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>State/Province</label>
              <input
                type="text"
                value={formData.billing.address.state}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    billing: {
                      ...formData.billing,
                      address: { ...formData.billing.address, state: e.target.value },
                    },
                  })
                }
                style={styles.input}
              />
            </div>
          </div>

          <div style={styles.formRow}>
            <div style={styles.formGroup}>
              <label style={styles.label}>Postal Code</label>
              <input
                type="text"
                value={formData.billing.address.postalCode}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    billing: {
                      ...formData.billing,
                      address: {
                        ...formData.billing.address,
                        postalCode: e.target.value,
                      },
                    },
                  })
                }
                style={styles.input}
              />
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>Country</label>
              <input
                type="text"
                value={formData.billing.address.country}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    billing: {
                      ...formData.billing,
                      address: {
                        ...formData.billing.address,
                        country: e.target.value,
                      },
                    },
                  })
                }
                style={styles.input}
              />
            </div>
          </div>

          <div style={styles.formRow}>
            <div style={styles.formGroup}>
              <label style={styles.label}>Tax ID</label>
              <input
                type="text"
                value={formData.billing.taxId}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    billing: { ...formData.billing, taxId: e.target.value },
                  })
                }
                style={styles.input}
                placeholder="Optional"
              />
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>VAT Number</label>
              <input
                type="text"
                value={formData.billing.vatNumber}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    billing: { ...formData.billing, vatNumber: e.target.value },
                  })
                }
                style={styles.input}
                placeholder="Optional"
              />
            </div>
          </div>
        </div>

        {/* Shipping Address Section */}
        <div style={styles.section}>
          <div style={styles.sectionHeader}>
            <h3 style={styles.sectionTitle}>Shipping Address</h3>
            <label style={styles.checkboxLabel}>
              <input
                type="checkbox"
                checked={sameAsBilling}
                onChange={(e) => setSameAsBilling(e.target.checked)}
                style={styles.checkbox}
              />
              <span>Same as billing address</span>
            </label>
          </div>

          {!sameAsBilling && (
            <>
              <div style={styles.formGroup}>
                <label style={styles.label}>Address Line 1</label>
                <input
                  type="text"
                  value={formData.shipping.address.line1}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      shipping: {
                        ...formData.shipping,
                        address: {
                          ...formData.shipping.address,
                          line1: e.target.value,
                        },
                      },
                    })
                  }
                  style={styles.input}
                />
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>Address Line 2</label>
                <input
                  type="text"
                  value={formData.shipping.address.line2}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      shipping: {
                        ...formData.shipping,
                        address: {
                          ...formData.shipping.address,
                          line2: e.target.value,
                        },
                      },
                    })
                  }
                  style={styles.input}
                  placeholder="Optional"
                />
              </div>

              <div style={styles.formRow}>
                <div style={styles.formGroup}>
                  <label style={styles.label}>City</label>
                  <input
                    type="text"
                    value={formData.shipping.address.city}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        shipping: {
                          ...formData.shipping,
                          address: {
                            ...formData.shipping.address,
                            city: e.target.value,
                          },
                        },
                      })
                    }
                    style={styles.input}
                  />
                </div>

                <div style={styles.formGroup}>
                  <label style={styles.label}>State/Province</label>
                  <input
                    type="text"
                    value={formData.shipping.address.state}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        shipping: {
                          ...formData.shipping,
                          address: {
                            ...formData.shipping.address,
                            state: e.target.value,
                          },
                        },
                      })
                    }
                    style={styles.input}
                  />
                </div>
              </div>

              <div style={styles.formRow}>
                <div style={styles.formGroup}>
                  <label style={styles.label}>Postal Code</label>
                  <input
                    type="text"
                    value={formData.shipping.address.postalCode}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        shipping: {
                          ...formData.shipping,
                          address: {
                            ...formData.shipping.address,
                            postalCode: e.target.value,
                          },
                        },
                      })
                    }
                    style={styles.input}
                  />
                </div>

                <div style={styles.formGroup}>
                  <label style={styles.label}>Country</label>
                  <input
                    type="text"
                    value={formData.shipping.address.country}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        shipping: {
                          ...formData.shipping,
                          address: {
                            ...formData.shipping.address,
                            country: e.target.value,
                          },
                        },
                      })
                    }
                    style={styles.input}
                  />
                </div>
              </div>
            </>
          )}

          <div style={styles.formGroup}>
            <label style={styles.label}>Shipping Phone</label>
            <input
              type="tel"
              value={formData.shipping.phone}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  shipping: { ...formData.shipping, phone: e.target.value },
                })
              }
              style={styles.input}
              placeholder="Contact phone for delivery"
            />
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Delivery Instructions</label>
            <textarea
              value={formData.shipping.instructions}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  shipping: {
                    ...formData.shipping,
                    instructions: e.target.value,
                  },
                })
              }
              style={styles.textarea}
              rows={3}
              placeholder="Special delivery instructions (optional)"
            />
          </div>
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
          <button type="submit" disabled={saving} style={styles.saveButton}>
            {saving ? "Saving..." : "Save Billing Information"}
          </button>
        </div>
      </form>
    </div>
  );
}

const styles = {
  container: {},
  loading: {
    textAlign: "center",
    padding: "2rem",
    color: "#718096",
  },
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
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "2rem",
  },
  section: {
    backgroundColor: "#f7fafc",
    borderRadius: "12px",
    padding: "2rem",
  },
  sectionHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "1.5rem",
  },
  sectionTitle: {
    fontSize: "1.125rem",
    fontWeight: "600",
    color: "#1a202c",
    margin: 0,
  },
  formGroup: {
    display: "flex",
    flexDirection: "column",
    gap: "0.5rem",
    marginBottom: "1rem",
  },
  formRow: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "1rem",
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
  textarea: {
    padding: "0.75rem",
    fontSize: "0.95rem",
    border: "2px solid #e2e8f0",
    borderRadius: "6px",
    outline: "none",
    fontFamily: "inherit",
    resize: "vertical",
  },
  checkboxLabel: {
    display: "flex",
    alignItems: "center",
    gap: "0.5rem",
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
