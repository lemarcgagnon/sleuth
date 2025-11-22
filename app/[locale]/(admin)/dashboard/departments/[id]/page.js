"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { authFetch, isAuthenticated, isManager } from "@/lib/client/auth";
import Loading from "@/components/common/Loading";
import ErrorBox from "@/components/common/ErrorBox";
import Modal from "@/components/common/Modal";

export default function DepartmentDetailPage() {
  const router = useRouter();
  const params = useParams();
  const departmentId = params.id;

  const [department, setDepartment] = useState(null);
  const [members, setMembers] = useState([]);
  const [availableUsers, setAvailableUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedUsers, setSelectedUsers] = useState([]);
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

    fetchDepartmentDetails();
    fetchMembers();
    fetchAvailableUsers();
  }, [router, departmentId]);

  const fetchDepartmentDetails = async () => {
    try {
      setLoading(true);
      const response = await authFetch(`/api/departments/${departmentId}`);

      if (!response.ok) {
        throw new Error("Failed to fetch department details");
      }

      const data = await response.json();
      setDepartment(data);
    } catch (err) {
      console.error("Error fetching department:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchMembers = async () => {
    try {
      const response = await authFetch(
        `/api/users?departmentId=${departmentId}`
      );

      if (response.ok) {
        const data = await response.json();
        setMembers(data);
      }
    } catch (err) {
      console.error("Error fetching members:", err);
    }
  };

  const fetchAvailableUsers = async () => {
    try {
      const response = await authFetch("/api/users");

      if (response.ok) {
        const data = await response.json();
        // Filter out users already in this department
        const available = data.filter(
          (user) => !user.departmentId || user.departmentId !== departmentId
        );
        setAvailableUsers(available);
      }
    } catch (err) {
      console.error("Error fetching available users:", err);
    }
  };

  const handleAddUsers = async () => {
    if (selectedUsers.length === 0) {
      alert("Please select at least one user");
      return;
    }

    setActionLoading(true);

    try {
      const promises = selectedUsers.map((userId) =>
        authFetch(`/api/users/${userId}`, {
          method: "PUT",
          body: JSON.stringify({ departmentId }),
        })
      );

      const results = await Promise.all(promises);
      const failed = results.filter((r) => !r.ok);

      if (failed.length > 0) {
        throw new Error(`Failed to assign ${failed.length} user(s)`);
      }

      await fetchMembers();
      await fetchAvailableUsers();
      await fetchDepartmentDetails();
      setShowAddModal(false);
      setSelectedUsers([]);
    } catch (err) {
      alert(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleRemoveUser = async (userId) => {
    if (!confirm("Remove this user from the department?")) {
      return;
    }

    setActionLoading(true);

    try {
      const response = await authFetch(`/api/users/${userId}`, {
        method: "PUT",
        body: JSON.stringify({ departmentId: null }),
      });

      if (!response.ok) {
        throw new Error("Failed to remove user");
      }

      await fetchMembers();
      await fetchAvailableUsers();
      await fetchDepartmentDetails();
    } catch (err) {
      alert(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const toggleUserSelection = (userId) => {
    setSelectedUsers((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  if (loading) {
    return <Loading />;
  }

  if (error) {
    return <ErrorBox message={error} />;
  }

  if (!department) {
    return <ErrorBox message="Department not found" />;
  }

  const budgetUtilization = department.budget?.allocated > 0
    ? ((department.budget.spent || 0) / department.budget.allocated) * 100
    : 0;

  return (
    <div style={styles.container}>
      <button onClick={() => router.back()} style={styles.backButton}>
        ← Back to Departments
      </button>

      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>{department.name}</h1>
          {department.description && (
            <p style={styles.description}>{department.description}</p>
          )}
        </div>
        <button onClick={() => setShowAddModal(true)} style={styles.addButton}>
          + Add Members
        </button>
      </div>

      <div style={styles.grid}>
        {/* Department Info Card */}
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>Department Information</h2>
          <div style={styles.infoSection}>
            <div style={styles.infoRow}>
              <span style={styles.label}>Status:</span>
              <span
                style={{
                  ...styles.badge,
                  ...(department.status === "active"
                    ? styles.badgeActive
                    : styles.badgeInactive),
                }}
              >
                {department.status}
              </span>
            </div>

            {department.managerId && (
              <div style={styles.infoRow}>
                <span style={styles.label}>Manager:</span>
                <span style={styles.value}>{department.managerId.name}</span>
              </div>
            )}

            {department.parentId && (
              <div style={styles.infoRow}>
                <span style={styles.label}>Parent Department:</span>
                <span style={styles.value}>{department.parentId.name}</span>
              </div>
            )}

            <div style={styles.infoRow}>
              <span style={styles.label}>Total Members:</span>
              <span style={styles.value}>{members.length}</span>
            </div>
          </div>
        </div>

        {/* Budget Card */}
        {department.budget && department.budget.allocated > 0 && (
          <div style={styles.card}>
            <h2 style={styles.cardTitle}>Budget</h2>
            <div style={styles.infoSection}>
              <div style={styles.budgetAmount}>
                <span style={styles.budgetValue}>
                  {department.budget.currency}{" "}
                  {department.budget.spent?.toLocaleString() || 0}
                </span>
                <span style={styles.budgetTotal}>
                  / {department.budget.allocated.toLocaleString()}
                </span>
              </div>

              <div style={styles.budgetBar}>
                <div
                  style={{
                    ...styles.budgetProgress,
                    width: `${Math.min(budgetUtilization, 100)}%`,
                    backgroundColor:
                      budgetUtilization > 100
                        ? "#f56565"
                        : budgetUtilization > 80
                        ? "#ed8936"
                        : "#48bb78",
                  }}
                />
              </div>

              <div style={styles.budgetDetails}>
                <span style={styles.budgetLabel}>
                  {Math.round(budgetUtilization)}% utilized
                </span>
                <span style={styles.budgetLabel}>
                  {department.budget.period}
                </span>
              </div>

              <div style={styles.infoRow}>
                <span style={styles.label}>Remaining:</span>
                <span
                  style={{
                    ...styles.value,
                    color: budgetUtilization > 100 ? "#e53e3e" : "#48bb78",
                    fontWeight: "600",
                  }}
                >
                  {department.budget.currency}{" "}
                  {(
                    department.budget.allocated - (department.budget.spent || 0)
                  ).toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Members List */}
      <div style={styles.membersSection}>
        <h2 style={styles.sectionTitle}>Department Members</h2>

        {members.length === 0 ? (
          <div style={styles.emptyState}>
            <p>No members in this department yet</p>
            <button onClick={() => setShowAddModal(true)} style={styles.addButton}>
              Add Members
            </button>
          </div>
        ) : (
          <div style={styles.membersGrid}>
            {members.map((member) => (
              <div key={member._id} style={styles.memberCard}>
                <div style={styles.memberInfo}>
                  <h3 style={styles.memberName}>{member.name}</h3>
                  <p style={styles.memberEmail}>{member.email}</p>
                  {member.jobTitle && (
                    <p style={styles.memberTitle}>{member.jobTitle}</p>
                  )}
                  <span
                    style={{
                      ...styles.roleBadge,
                      backgroundColor:
                        member.role === "admin"
                          ? "#667eea"
                          : member.role === "manager"
                          ? "#48bb78"
                          : "#a0aec0",
                    }}
                  >
                    {member.role}
                  </span>
                </div>
                <button
                  onClick={() => handleRemoveUser(member._id)}
                  style={styles.removeButton}
                  disabled={actionLoading}
                  title="Remove from department"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Members Modal */}
      {showAddModal && (
        <Modal
          title="Add Members to Department"
          onClose={() => {
            setShowAddModal(false);
            setSelectedUsers([]);
          }}
        >
          <div style={styles.modalContent}>
            {availableUsers.length === 0 ? (
              <p style={styles.noUsers}>No available users to add</p>
            ) : (
              <>
                <p style={styles.modalDescription}>
                  Select users to add to this department:
                </p>
                <div style={styles.userList}>
                  {availableUsers.map((user) => (
                    <label key={user._id} style={styles.userItem}>
                      <input
                        type="checkbox"
                        checked={selectedUsers.includes(user._id)}
                        onChange={() => toggleUserSelection(user._id)}
                        style={styles.checkbox}
                      />
                      <div style={styles.userDetails}>
                        <span style={styles.userName}>{user.name}</span>
                        <span style={styles.userEmail}>{user.email}</span>
                        {user.jobTitle && (
                          <span style={styles.userJobTitle}>{user.jobTitle}</span>
                        )}
                      </div>
                    </label>
                  ))}
                </div>

                <div style={styles.modalActions}>
                  <button
                    onClick={() => {
                      setShowAddModal(false);
                      setSelectedUsers([]);
                    }}
                    style={styles.cancelButton}
                    disabled={actionLoading}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAddUsers}
                    style={styles.submitButton}
                    disabled={actionLoading || selectedUsers.length === 0}
                  >
                    {actionLoading
                      ? "Adding..."
                      : `Add ${selectedUsers.length} User${
                          selectedUsers.length !== 1 ? "s" : ""
                        }`}
                  </button>
                </div>
              </>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}

const styles = {
  container: {
    maxWidth: "1200px",
    margin: "0 auto",
    padding: "2rem",
  },
  backButton: {
    padding: "0.5rem 1rem",
    fontSize: "0.9rem",
    color: "#667eea",
    backgroundColor: "transparent",
    border: "1px solid #667eea",
    borderRadius: "6px",
    cursor: "pointer",
    marginBottom: "1.5rem",
    transition: "all 0.2s",
  },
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
  description: {
    fontSize: "1rem",
    color: "#718096",
    marginTop: "0.5rem",
  },
  addButton: {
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
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
    gap: "1.5rem",
    marginBottom: "2rem",
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: "12px",
    padding: "1.5rem",
    boxShadow: "0 1px 3px rgba(0, 0, 0, 0.1)",
  },
  cardTitle: {
    fontSize: "1.25rem",
    fontWeight: "600",
    color: "#1a202c",
    marginBottom: "1rem",
  },
  infoSection: {
    display: "flex",
    flexDirection: "column",
    gap: "0.75rem",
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
  budgetAmount: {
    display: "flex",
    alignItems: "baseline",
    gap: "0.5rem",
    marginBottom: "0.5rem",
  },
  budgetValue: {
    fontSize: "1.5rem",
    fontWeight: "700",
    color: "#1a202c",
  },
  budgetTotal: {
    fontSize: "1rem",
    color: "#718096",
  },
  budgetBar: {
    width: "100%",
    height: "12px",
    backgroundColor: "#e2e8f0",
    borderRadius: "6px",
    overflow: "hidden",
    marginBottom: "0.5rem",
  },
  budgetProgress: {
    height: "100%",
    transition: "width 0.3s ease",
    borderRadius: "6px",
  },
  budgetDetails: {
    display: "flex",
    justifyContent: "space-between",
    marginBottom: "0.75rem",
  },
  budgetLabel: {
    fontSize: "0.75rem",
    color: "#718096",
  },
  membersSection: {
    marginTop: "2rem",
  },
  sectionTitle: {
    fontSize: "1.5rem",
    fontWeight: "700",
    color: "#1a202c",
    marginBottom: "1rem",
  },
  emptyState: {
    textAlign: "center",
    padding: "4rem 2rem",
    backgroundColor: "#ffffff",
    borderRadius: "12px",
    boxShadow: "0 1px 3px rgba(0, 0, 0, 0.1)",
  },
  membersGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
    gap: "1rem",
  },
  memberCard: {
    backgroundColor: "#ffffff",
    borderRadius: "12px",
    padding: "1.5rem",
    boxShadow: "0 1px 3px rgba(0, 0, 0, 0.1)",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    transition: "box-shadow 0.2s",
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    fontSize: "1.125rem",
    fontWeight: "600",
    color: "#1a202c",
    margin: "0 0 0.25rem 0",
  },
  memberEmail: {
    fontSize: "0.875rem",
    color: "#718096",
    display: "block",
    marginBottom: "0.25rem",
  },
  memberTitle: {
    fontSize: "0.875rem",
    color: "#4a5568",
    display: "block",
    marginBottom: "0.5rem",
  },
  roleBadge: {
    display: "inline-block",
    padding: "0.25rem 0.75rem",
    borderRadius: "12px",
    fontSize: "0.75rem",
    fontWeight: "600",
    color: "#ffffff",
    textTransform: "uppercase",
  },
  removeButton: {
    width: "28px",
    height: "28px",
    backgroundColor: "#fed7d7",
    color: "#c53030",
    border: "none",
    borderRadius: "50%",
    cursor: "pointer",
    fontSize: "1.25rem",
    lineHeight: "1",
    transition: "all 0.2s",
  },
  modalContent: {
    minWidth: "500px",
  },
  modalDescription: {
    fontSize: "0.875rem",
    color: "#718096",
    marginBottom: "1rem",
  },
  noUsers: {
    textAlign: "center",
    padding: "2rem",
    color: "#718096",
  },
  userList: {
    maxHeight: "400px",
    overflowY: "auto",
    border: "1px solid #e2e8f0",
    borderRadius: "8px",
    padding: "0.5rem",
  },
  userItem: {
    display: "flex",
    alignItems: "center",
    gap: "1rem",
    padding: "0.75rem",
    borderRadius: "6px",
    cursor: "pointer",
    transition: "background-color 0.2s",
  },
  checkbox: {
    width: "18px",
    height: "18px",
    cursor: "pointer",
  },
  userDetails: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
  },
  userName: {
    fontSize: "0.95rem",
    fontWeight: "600",
    color: "#1a202c",
  },
  userEmail: {
    fontSize: "0.85rem",
    color: "#718096",
  },
  userJobTitle: {
    fontSize: "0.8rem",
    color: "#a0aec0",
  },
  modalActions: {
    display: "flex",
    gap: "1rem",
    justifyContent: "flex-end",
    marginTop: "1.5rem",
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
};
