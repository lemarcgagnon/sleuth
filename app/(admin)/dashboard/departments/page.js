"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { authFetch, isAuthenticated, isManager, getUser } from "@/lib/client/auth";
import Loading from "@/components/common/Loading";
import ErrorBox from "@/components/common/ErrorBox";
import Modal from "@/components/common/Modal";

export default function DepartmentsPage() {
  const router = useRouter();
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletingDept, setDeletingDept] = useState(null);

  // Filters & Admin
  const [currentUser, setCurrentUser] = useState(null);
  const [companies, setCompanies] = useState([]);
  const [filters, setFilters] = useState({
    search: "",
    companyId: "",
  });

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    managerId: "",
    parentId: "",
    budget: {
      allocated: 0,
      period: "monthly",
      currency: "USD",
    },
  });
  const [managers, setManagers] = useState([]);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push("/login");
      return;
    }

    if (!isManager()) {
      router.push("/chat");
      return;
    }

    const user = getUser();
    setCurrentUser(user);

    fetchDepartments();
    fetchManagers();

    if (user?.role === 'admin') {
      fetchCompanies();
    }
  }, [router, filters.companyId]); // Refetch when company filter changes

  const fetchCompanies = async () => {
    try {
      const response = await authFetch("/api/admin/companies");
      if (response.ok) {
        const data = await response.json();
        setCompanies(data.companies || []); // Fix: Extract companies array
      }
    } catch (err) {
      console.error("Failed to fetch companies:", err);
    }
  };

  const fetchDepartments = async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();
      if (filters.search) params.append("search", filters.search);
      if (filters.companyId) params.append("companyId", filters.companyId);

      console.log("Fetching departments with params:", params.toString());
      const response = await authFetch(`/api/departments?${params.toString()}`);
      console.log("Response status:", response.status);

      if (!response.ok) {
        throw new Error("Failed to fetch departments");
      }

      const data = await response.json();
      console.log("Fetched departments data:", data);
      setDepartments(data);
    } catch (err) {
      console.error("Error fetching departments:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchManagers = async () => {
    try {
      const response = await authFetch("/api/users?role=manager");
      if (response.ok) {
        const data = await response.json();
        setManagers(data);
      }
    } catch (err) {
      console.error("Failed to fetch managers:", err);
    }
  };

  const handleCreate = () => {
    setEditingDept(null);
    setFormData({
      name: "",
      description: "",
      managerId: "",
      parentId: "",
      budget: {
        allocated: 0,
        period: "monthly",
        currency: "USD",
      },
    });
    setShowModal(true);
  };

  const handleEdit = (dept) => {
    setEditingDept(dept);

    // Handle managerId - could be object with _id or string
    let managerId = "";
    if (dept.managerId) {
      managerId = typeof dept.managerId === 'object' ? dept.managerId._id : dept.managerId;
    }

    // Handle parentId - could be object with _id or string
    let parentId = "";
    if (dept.parentId) {
      parentId = typeof dept.parentId === 'object' ? dept.parentId._id : dept.parentId;
    }

    setFormData({
      name: dept.name || "",
      description: dept.description || "",
      managerId: managerId,
      parentId: parentId,
      budget: {
        allocated: dept.budget?.allocated || 0,
        period: dept.budget?.period || "monthly",
        currency: dept.budget?.currency || "USD",
      },
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);

    try {
      const url = editingDept
        ? `/api/departments/${editingDept._id}`
        : "/api/departments";
      const method = editingDept ? "PUT" : "POST";

      // Prepare data - convert empty strings to null for optional fields
      const submitData = {
        ...formData,
        managerId: formData.managerId || null,
        parentId: formData.parentId || null,
      };

      console.log(`[Departments] ${method} ${url}`, submitData);

      const response = await authFetch(url, {
        method,
        body: submitData, // authFetch will handle JSON.stringify
      });

      console.log(`[Departments] Response status:`, response.status);

      if (!response.ok) {
        const data = await response.json();
        console.error(`[Departments] Error:`, data);
        throw new Error(data.error || "Failed to save department");
      }

      const result = await response.json();
      console.log(`[Departments] Success:`, result);

      await fetchDepartments();
      setShowModal(false);
      setEditingDept(null);
      setFormData({
        name: "",
        description: "",
        managerId: "",
        parentId: "",
        budget: {
          allocated: 0,
          period: "monthly",
          currency: "USD",
        },
      });

      // Show success message
      alert(editingDept ? "Department updated successfully!" : "Department created successfully!");
    } catch (err) {
      console.error(`[Departments] Caught error:`, err);
      alert(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (dept) => {
    console.log("[DELETE] Opening delete confirmation for:", dept.name);
    setDeletingDept(dept);
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    if (!deletingDept) return;

    console.log("[DELETE] User confirmed, proceeding with delete for:", deletingDept.name);
    setActionLoading(true);
    setShowDeleteConfirm(false);

    try {
      const response = await authFetch(`/api/departments/${deletingDept._id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to delete department");
      }

      await fetchDepartments();
      alert(`Department "${deletingDept.name}" deleted successfully!`);
    } catch (err) {
      alert(err.message);
    } finally {
      setActionLoading(false);
      setDeletingDept(null);
    }
  };

  const cancelDelete = () => {
    console.log("[DELETE] User cancelled");
    setShowDeleteConfirm(false);
    setDeletingDept(null);
  };

  if (loading) {
    return <Loading />;
  }

  if (error) {
    return <ErrorBox message={error} />;
  }

  return (
    <div>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Departments</h1>
          <p style={styles.subtitle}>
            Manage departments and organize your team
          </p>
        </div>
        <button onClick={handleCreate} style={styles.createButton}>
          + Create Department
        </button>
      </div>

      <div style={styles.filters}>
        <input
          type="text"
          placeholder="Search departments..."
          value={filters.search}
          onChange={(e) =>
            setFilters({ ...filters, search: e.target.value })
          }
          style={styles.searchInput}
        />

        {currentUser?.role === 'admin' && (
          <select
            value={filters.companyId}
            onChange={(e) => setFilters({ ...filters, companyId: e.target.value })}
            style={styles.filterSelect}
          >
            <option value="">All Companies</option>
            {companies.map((company) => (
              <option key={company._id} value={company._id}>
                {company.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {departments.length === 0 ? (
        <div style={styles.emptyState}>
          <p>No departments found</p>
          <button onClick={handleCreate} style={styles.createButton}>
            Create Your First Department
          </button>
        </div>
      ) : (
        <div style={styles.grid}>
          {departments.map((dept) => (
            <div key={dept._id} style={styles.card}>
              <div style={styles.cardHeader}>
                <h3 style={styles.deptName}>{dept.name}</h3>
                <div style={styles.cardActions}>
                  <button
                    onClick={() => router.push(`/dashboard/departments/${dept._id}`)}
                    style={styles.viewButton}
                    title="View Details"
                  >
                    👁️
                  </button>
                  <button
                    onClick={() => handleEdit(dept)}
                    style={styles.editButton}
                    title="Edit"
                  >
                    ✏️
                  </button>
                  <button
                    onClick={() => handleDelete(dept)}
                    style={styles.deleteButton}
                    title="Delete"
                    disabled={actionLoading}
                  >
                    🗑️
                  </button>
                </div>
              </div>

              {dept.description && (
                <p style={styles.description}>{dept.description}</p>
              )}

              <div style={styles.deptInfo}>
                <div style={styles.infoRow}>
                  <span style={styles.label}>Members:</span>
                  <span style={styles.value}>{dept.memberCount || 0}</span>
                </div>

                {dept.managerId && (
                  <div style={styles.infoRow}>
                    <span style={styles.label}>Manager:</span>
                    <span style={styles.value}>{dept.managerId.name}</span>
                  </div>
                )}

                {dept.parentId && (
                  <div style={styles.infoRow}>
                    <span style={styles.label}>Parent:</span>
                    <span style={styles.value}>{dept.parentId.name}</span>
                  </div>
                )}

                {dept.budget && dept.budget.allocated > 0 && (
                  <>
                    <div style={styles.infoRow}>
                      <span style={styles.label}>Budget:</span>
                      <span style={styles.value}>
                        {dept.budget.currency} {dept.budget.spent?.toLocaleString() || 0} / {dept.budget.allocated.toLocaleString()}
                      </span>
                    </div>
                    <div style={styles.budgetBar}>
                      <div
                        style={{
                          ...styles.budgetProgress,
                          width: `${Math.min(
                            ((dept.budget.spent || 0) / dept.budget.allocated) * 100,
                            100
                          )}%`,
                          backgroundColor:
                            (dept.budget.spent || 0) > dept.budget.allocated
                              ? "#f56565"
                              : (dept.budget.spent || 0) / dept.budget.allocated > 0.8
                                ? "#ed8936"
                                : "#48bb78",
                        }}
                      />
                    </div>
                    <div style={styles.budgetDetails}>
                      <span style={styles.budgetLabel}>
                        {Math.round(
                          ((dept.budget.spent || 0) / dept.budget.allocated) * 100
                        )}% used
                      </span>
                      <span style={styles.budgetLabel}>
                        {dept.budget.period}
                      </span>
                    </div>
                  </>
                )}

                <div style={styles.infoRow}>
                  <span style={styles.label}>Status:</span>
                  <span
                    style={{
                      ...styles.badge,
                      ...(dept.status === "active"
                        ? styles.badgeActive
                        : styles.badgeInactive),
                    }}
                  >
                    {dept.status}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={showModal}
        title={editingDept ? "Edit Department" : "Create Department"}
        onClose={() => setShowModal(false)}
      >
        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.formGroup}>
            <label style={styles.formLabel}>
              Name <span style={styles.required}>*</span>
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              style={styles.input}
              required
            />
          </div>

          <div style={styles.formGroup}>
            <label style={styles.formLabel}>Description</label>
            <textarea
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              style={styles.textarea}
              rows={3}
            />
          </div>

          <div style={styles.formGroup}>
            <label style={styles.formLabel}>Department Manager</label>
            <select
              value={formData.managerId}
              onChange={(e) =>
                setFormData({ ...formData, managerId: e.target.value })
              }
              style={styles.input}
            >
              <option value="">No manager</option>
              {managers.map((mgr) => (
                <option key={mgr._id} value={mgr._id}>
                  {mgr.name} ({mgr.email})
                </option>
              ))}
            </select>
          </div>

          <div style={styles.formGroup}>
            <label style={styles.formLabel}>Parent Department</label>
            <select
              value={formData.parentId}
              onChange={(e) =>
                setFormData({ ...formData, parentId: e.target.value })
              }
              style={styles.input}
            >
              <option value="">No parent (top-level)</option>
              {departments
                .filter((d) => d._id !== editingDept?._id)
                .map((dept) => (
                  <option key={dept._id} value={dept._id}>
                    {dept.name}
                  </option>
                ))}
            </select>
          </div>

          <div style={styles.formSection}>
            <h3 style={styles.sectionTitle}>Budget Allocation</h3>

            <div style={styles.formRow}>
              <div style={styles.formGroup}>
                <label style={styles.formLabel}>Budget Amount</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.budget.allocated}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      budget: {
                        ...formData.budget,
                        allocated: parseFloat(e.target.value) || 0,
                      },
                    })
                  }
                  style={styles.input}
                  placeholder="0.00"
                />
              </div>

              <div style={styles.formGroup}>
                <label style={styles.formLabel}>Currency</label>
                <select
                  value={formData.budget.currency}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      budget: {
                        ...formData.budget,
                        currency: e.target.value,
                      },
                    })
                  }
                  style={styles.input}
                >
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                  <option value="JPY">JPY</option>
                  <option value="CAD">CAD</option>
                  <option value="AUD">AUD</option>
                </select>
              </div>
            </div>

            <div style={styles.formGroup}>
              <label style={styles.formLabel}>Budget Period</label>
              <select
                value={formData.budget.period}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    budget: {
                      ...formData.budget,
                      period: e.target.value,
                    },
                  })
                }
                style={styles.input}
              >
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="annual">Annual</option>
                <option value="custom">Custom</option>
              </select>
            </div>
          </div>

          <div style={styles.modalActions}>
            <button
              type="button"
              onClick={() => setShowModal(false)}
              style={styles.cancelButton}
              disabled={actionLoading}
            >
              Cancel
            </button>
            <button
              type="submit"
              style={styles.submitButton}
              disabled={actionLoading}
            >
              {actionLoading
                ? "Saving..."
                : editingDept
                  ? "Update"
                  : "Create"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && deletingDept && (
        <Modal
          isOpen={showDeleteConfirm}
          onClose={cancelDelete}
          title="Confirm Delete"
        >
          <div style={{ padding: "1.5rem 0" }}>
            <div style={{
              backgroundColor: "#FEF2F2",
              border: "2px solid #FCA5A5",
              borderRadius: "8px",
              padding: "1rem",
              marginBottom: "1.5rem"
            }}>
              <p style={{ margin: 0, fontSize: "1rem", color: "#991B1B" }}>
                ⚠️ Are you sure you want to delete the department:
              </p>
              <p style={{
                margin: "0.75rem 0 0 0",
                fontSize: "1.25rem",
                fontWeight: "bold",
                color: "#7F1D1D"
              }}>
                "{deletingDept.name}"?
              </p>
            </div>

            {deletingDept.memberCount > 0 && (
              <p style={{ color: "#DC2626", fontSize: "0.9rem", marginBottom: "1rem" }}>
                Note: This department has {deletingDept.memberCount} member(s).
              </p>
            )}

            <p style={{ color: "#6B7280", fontSize: "0.9rem" }}>
              This action cannot be undone.
            </p>

            <div style={{ display: "flex", gap: "1rem", marginTop: "1.5rem" }}>
              <button
                type="button"
                onClick={cancelDelete}
                style={{
                  flex: 1,
                  padding: "0.75rem 1.5rem",
                  backgroundColor: "#F3F4F6",
                  color: "#374151",
                  border: "1px solid #D1D5DB",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontSize: "1rem",
                  fontWeight: "500",
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={actionLoading}
                style={{
                  flex: 1,
                  padding: "0.75rem 1.5rem",
                  backgroundColor: "#DC2626",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  cursor: actionLoading ? "not-allowed" : "pointer",
                  fontSize: "1rem",
                  fontWeight: "500",
                  opacity: actionLoading ? 0.6 : 1,
                }}
              >
                {actionLoading ? "Deleting..." : "Yes, Delete"}
              </button>
            </div>
          </div>
        </Modal>
      )}


      {/* Debug Info */}
      <div style={{ marginTop: "2rem", padding: "1rem", backgroundColor: "#f7fafc", border: "1px solid #e2e8f0", borderRadius: "8px", fontSize: "0.85rem", fontFamily: "monospace", color: "#4a5568" }}>
        <div style={{ fontWeight: "bold", marginBottom: "0.5rem", color: "#2d3748" }}>Debug Info</div>
        <div>Departments: {departments.length}</div>
        <div>Loading: {loading ? "Yes" : "No"}</div>
        <div>Error: {error || "None"}</div>
        <div>Managers: {managers.length}</div>
        {departments.length > 0 && (
          <details>
            <summary>First Department Raw Data</summary>
            <pre>{JSON.stringify(departments[0], null, 2)}</pre>
          </details>
        )}
      </div>
    </div>
  );
}

const styles = {
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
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
  createButton: {
    padding: "0.75rem 1.5rem",
    fontSize: "1rem",
    fontWeight: "600",
    color: "#ffffff",
    backgroundColor: "#667eea",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    transition: "background-color 0.2s",
  },
  filters: {
    display: "flex",
    gap: "1rem",
    marginBottom: "1.5rem",
    flexWrap: "wrap",
  },
  searchInput: {
    flex: "1",
    minWidth: "300px",
    padding: "0.75rem",
    fontSize: "1rem",
    border: "2px solid #e2e8f0",
    borderRadius: "8px",
    outline: "none",
  },
  filterSelect: {
    padding: "0.75rem",
    fontSize: "1rem",
    border: "2px solid #e2e8f0",
    borderRadius: "8px",
    outline: "none",
    backgroundColor: "#ffffff",
    cursor: "pointer",
  },
  emptyState: {
    textAlign: "center",
    padding: "4rem 2rem",
    backgroundColor: "#ffffff",
    borderRadius: "12px",
    boxShadow: "0 1px 3px rgba(0, 0, 0, 0.1)",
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
    boxShadow: "0 1px 3px rgba(0, 0, 0, 0.1)",
    transition: "box-shadow 0.2s",
  },
  cardHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: "1rem",
  },
  deptName: {
    fontSize: "1.25rem",
    fontWeight: "700",
    color: "#1a202c",
    margin: 0,
  },
  cardActions: {
    display: "flex",
    gap: "0.5rem",
  },
  viewButton: {
    padding: "0.25rem",
    backgroundColor: "transparent",
    border: "none",
    cursor: "pointer",
    fontSize: "1rem",
    opacity: 0.6,
    transition: "opacity 0.2s",
  },
  editButton: {
    padding: "0.25rem",
    backgroundColor: "transparent",
    border: "none",
    cursor: "pointer",
    fontSize: "1rem",
    opacity: 0.6,
    transition: "opacity 0.2s",
  },
  deleteButton: {
    padding: "0.25rem",
    backgroundColor: "transparent",
    border: "none",
    cursor: "pointer",
    fontSize: "1rem",
    opacity: 0.6,
    transition: "opacity 0.2s",
  },
  description: {
    fontSize: "0.875rem",
    color: "#718096",
    marginBottom: "1rem",
  },
  deptInfo: {
    display: "flex",
    flexDirection: "column",
    gap: "0.5rem",
  },
  infoRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  label: {
    fontSize: "0.875rem",
    color: "#718096",
    fontWeight: "600",
  },
  value: {
    fontSize: "0.875rem",
    color: "#1a202c",
  },
  badge: {
    padding: "0.25rem 0.75rem",
    borderRadius: "12px",
    fontSize: "0.75rem",
    fontWeight: "600",
    textTransform: "uppercase",
  },
  badgeActive: {
    backgroundColor: "#c6f6d5",
    color: "#22543d",
  },
  badgeInactive: {
    backgroundColor: "#fed7d7",
    color: "#c53030",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "1rem",
  },
  formGroup: {
    display: "flex",
    flexDirection: "column",
    gap: "0.5rem",
  },
  formLabel: {
    fontSize: "0.9rem",
    fontWeight: "600",
    color: "#1a202c",
  },
  required: {
    color: "#e53e3e",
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
  modalActions: {
    display: "flex",
    gap: "1rem",
    justifyContent: "flex-end",
    marginTop: "1rem",
  },
  cancelButton: {
    padding: "0.75rem 1.5rem",
    fontSize: "1rem",
    fontWeight: "600",
    color: "#4a5568",
    backgroundColor: "#e2e8f0",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
  },
  submitButton: {
    padding: "0.75rem 1.5rem",
    fontSize: "1rem",
    fontWeight: "600",
    color: "#ffffff",
    backgroundColor: "#667eea",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
  },
  budgetBar: {
    width: "100%",
    height: "8px",
    backgroundColor: "#e2e8f0",
    borderRadius: "4px",
    overflow: "hidden",
    marginTop: "0.5rem",
  },
  budgetProgress: {
    height: "100%",
    transition: "width 0.3s ease",
    borderRadius: "4px",
  },
  budgetDetails: {
    display: "flex",
    justifyContent: "space-between",
    marginTop: "0.25rem",
  },
  budgetLabel: {
    fontSize: "0.75rem",
    color: "#718096",
  },
  formSection: {
    marginTop: "1.5rem",
    paddingTop: "1.5rem",
    borderTop: "1px solid #e2e8f0",
  },
  sectionTitle: {
    fontSize: "1rem",
    fontWeight: "600",
    color: "#1a202c",
    marginBottom: "1rem",
  },
  formRow: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "1rem",
  },
};
