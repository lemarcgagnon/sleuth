"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Loading from "@/components/common/Loading";
import ErrorBox from "@/components/common/ErrorBox";
import { authFetch, isAuthenticated, isManager } from "@/lib/client/auth";

export default function UserDetailPage() {
  const router = useRouter();
  const params = useParams();
  const userId = params.id;

  const [user, setUser] = useState(null);
  const [activity, setActivity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [updating, setUpdating] = useState(false);

  const [departments, setDepartments] = useState([]);
  const [showDeptModal, setShowDeptModal] = useState(false);
  const [selectedDept, setSelectedDept] = useState("");

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push("/login");
      return;
    }

    if (!isManager()) {
      router.push("/chat");
      return;
    }

    fetchUserDetails();
    fetchUserActivity();
    fetchDepartments();
  }, [userId, router]);

  const fetchUserDetails = async () => {
    try {
      setLoading(true);
      setError(null);

      // Use Manager API instead of Admin API
      const response = await authFetch(`/api/users/${userId}`);

      if (!response.ok) {
        throw new Error("Failed to fetch user details");
      }

      const data = await response.json();
      setUser(data);
      if (data.departmentId) {
        setSelectedDept(data.departmentId._id);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchDepartments = async () => {
    try {
      const response = await authFetch("/api/departments");
      if (response.ok) {
        const data = await response.json();
        setDepartments(data);
      }
    } catch (err) {
      console.error("Failed to fetch departments:", err);
    }
  };

  const fetchUserActivity = async () => {
    try {
      // Note: Activity might still be admin-only or need a manager equivalent
      // For now, we'll try the admin route and fail silently if forbidden
      const response = await authFetch(`/api/admin/users/${userId}/activity`);

      if (response.ok) {
        const data = await response.json();
        setActivity(data);
      }
    } catch (err) {
      console.error("Failed to fetch activity:", err);
    }
  };

  const handleStatusChange = async (newStatus) => {
    if (!confirm(`Are you sure you want to change user status to "${newStatus}"?`)) {
      return;
    }

    try {
      setUpdating(true);
      // Use Manager API (PUT)
      const response = await authFetch(`/api/users/${userId}`, {
        method: "PUT",
        body: JSON.stringify({ status: newStatus }),
      });

      if (!response.ok) {
        throw new Error("Failed to update user status");
      }

      await fetchUserDetails();
      alert("User status updated successfully");
    } catch (err) {
      alert(err.message);
    } finally {
      setUpdating(false);
    }
  };

  const handleDepartmentChange = async () => {
    try {
      setUpdating(true);
      const response = await authFetch(`/api/users/${userId}`, {
        method: "PUT",
        body: JSON.stringify({ departmentId: selectedDept || null }),
      });

      if (!response.ok) {
        throw new Error("Failed to update department");
      }

      await fetchUserDetails();
      setShowDeptModal(false);
      alert("Department updated successfully");
    } catch (err) {
      alert(err.message);
    } finally {
      setUpdating(false);
    }
  };

  const handleVerifyEmail = async () => {
    if (!confirm("Mark email as verified?")) {
      return;
    }

    try {
      setUpdating(true);
      const response = await authFetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        body: JSON.stringify({ emailVerified: true }),
      });

      if (!response.ok) {
        throw new Error("Failed to verify email");
      }

      await fetchUserDetails();
      alert("Email verified successfully");
    } catch (err) {
      alert(err.message);
    } finally {
      setUpdating(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "Never";
    return new Date(dateString).toLocaleString();
  };

  const formatNumber = (num) => {
    if (!num) return "0";
    return num.toLocaleString();
  };

  if (loading && !user) {
    return <Loading />;
  }

  if (error && !user) {
    return <ErrorBox message={error} onClose={() => router.push("/dashboard/users")} />;
  }

  if (!user) {
    return null;
  }

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <button onClick={() => router.push("/dashboard/users")} style={styles.backButton}>
          ← Back to Users
        </button>
        <h1 style={styles.title}>User Details</h1>
      </div>

      {error && <ErrorBox message={error} onClose={() => setError(null)} />}

      {/* User Profile Card */}
      <div style={styles.profileCard}>
        <div style={styles.profileHeader}>
          <div style={styles.avatarLarge}>
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div style={styles.profileInfo}>
            <h2 style={styles.profileName}>{user.name}</h2>
            <p style={styles.profileEmail}>{user.email}</p>
            <div style={styles.badgeGroup}>
              <span style={getRoleBadge(user.role)}>{user.role}</span>
              <span style={getStatusBadge(user.status)}>
                {user.status.replace(/_/g, " ")}
              </span>
              {user.emailVerified ? (
                <span style={styles.verifiedBadge}>✓ Email Verified</span>
              ) : (
                <span style={styles.unverifiedBadge}>✗ Email Not Verified</span>
              )}
            </div>
          </div>
          <div style={styles.profileActions}>
            <select
              onChange={(e) => handleStatusChange(e.target.value)}
              value={user.status}
              style={styles.statusSelect}
              disabled={updating}
            >
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
              <option value="pending_verification">Pending Verification</option>
              <option value="pending_approval">Pending Approval</option>
              <option value="deleted">Deleted</option>
            </select>
            {!user.emailVerified && (
              <button
                onClick={handleVerifyEmail}
                style={styles.verifyButton}
                disabled={updating}
              >
                Verify Email
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={styles.tabs}>
        <button
          onClick={() => setActiveTab("overview")}
          style={activeTab === "overview" ? styles.tabActive : styles.tab}
        >
          Overview
        </button>
        <button
          onClick={() => setActiveTab("details")}
          style={activeTab === "details" ? styles.tabActive : styles.tab}
        >
          Details
        </button>
        <button
          onClick={() => setActiveTab("usage")}
          style={activeTab === "usage" ? styles.tabActive : styles.tab}
        >
          Usage & Tokens
        </button>
        <button
          onClick={() => setActiveTab("activity")}
          style={activeTab === "activity" ? styles.tabActive : styles.tab}
        >
          Activity Log
        </button>
      </div>

      {/* Tab Content */}
      <div style={styles.content}>
        {activeTab === "overview" && (
          <div style={styles.tabContent}>
            {/* Stats Grid */}
            <div style={styles.statsGrid}>
              <div style={styles.statCard}>
                <div style={styles.statIcon}>💬</div>
                <div>
                  <div style={styles.statValue}>{formatNumber(user.stats.totalMessages)}</div>
                  <div style={styles.statLabel}>Total Messages</div>
                </div>
              </div>
              <div style={styles.statCard}>
                <div style={styles.statIcon}>🗨️</div>
                <div>
                  <div style={styles.statValue}>{formatNumber(user.stats.totalConversations)}</div>
                  <div style={styles.statLabel}>Conversations</div>
                </div>
              </div>
              <div style={styles.statCard}>
                <div style={styles.statIcon}>🪙</div>
                <div>
                  <div style={styles.statValue}>{formatNumber(user.stats.tokenBalance)}</div>
                  <div style={styles.statLabel}>Token Balance</div>
                </div>
              </div>
              <div style={styles.statCard}>
                <div style={styles.statIcon}>💰</div>
                <div>
                  <div style={styles.statValue}>${user.stats.totalSpent.toFixed(2)}</div>
                  <div style={styles.statLabel}>Total Spent</div>
                </div>
              </div>
            </div>

            {/* Company Info */}
            {user.company_id && (
              <div style={styles.section}>
                <h3 style={styles.sectionTitle}>Company Information</h3>
                <div style={styles.infoGrid}>
                  <div style={styles.infoItem}>
                    <div style={styles.infoLabel}>Company Name</div>
                    <div style={styles.infoValue}>{user.company_id.name}</div>
                  </div>
                  <div style={styles.infoItem}>
                    <div style={styles.infoLabel}>Department</div>
                    <div style={styles.infoValue}>
                      {user.departmentId ? user.departmentId.name : "None"}
                      <button
                        onClick={() => setShowDeptModal(true)}
                        style={styles.editLink}
                      >
                        Change
                      </button>
                    </div>
                  </div>
                  <div style={styles.infoItem}>
                    <div style={styles.infoLabel}>Company Plan</div>
                    <div style={styles.infoValue}>{user.company_id.plan}</div>
                  </div>
                  <div style={styles.infoItem}>
                    <div style={styles.infoLabel}>Company Status</div>
                    <div style={styles.infoValue}>{user.company_id.status}</div>
                  </div>
                </div>
              </div>
            )}

            {/* Account Dates */}
            <div style={styles.section}>
              <h3 style={styles.sectionTitle}>Account Timeline</h3>
              <div style={styles.infoGrid}>
                <div style={styles.infoItem}>
                  <div style={styles.infoLabel}>Account Created</div>
                  <div style={styles.infoValue}>{formatDate(user.createdAt)}</div>
                </div>
                <div style={styles.infoItem}>
                  <div style={styles.infoLabel}>Last Login</div>
                  <div style={styles.infoValue}>{formatDate(user.lastLoginAt)}</div>
                </div>
                <div style={styles.infoItem}>
                  <div style={styles.infoLabel}>Last Updated</div>
                  <div style={styles.infoValue}>{formatDate(user.updatedAt)}</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "details" && (
          <div style={styles.tabContent}>
            {/* Personal Information */}
            <div style={styles.section}>
              <h3 style={styles.sectionTitle}>Personal Information</h3>
              <div style={styles.infoGrid}>
                <div style={styles.infoItem}>
                  <div style={styles.infoLabel}>Full Name</div>
                  <div style={styles.infoValue}>{user.name}</div>
                </div>
                {user.firstName && (
                  <div style={styles.infoItem}>
                    <div style={styles.infoLabel}>First Name</div>
                    <div style={styles.infoValue}>{user.firstName}</div>
                  </div>
                )}
                {user.lastName && (
                  <div style={styles.infoItem}>
                    <div style={styles.infoLabel}>Last Name</div>
                    <div style={styles.infoValue}>{user.lastName}</div>
                  </div>
                )}
                <div style={styles.infoItem}>
                  <div style={styles.infoLabel}>Email</div>
                  <div style={styles.infoValue}>{user.email}</div>
                </div>
                {user.phone && (
                  <div style={styles.infoItem}>
                    <div style={styles.infoLabel}>Phone</div>
                    <div style={styles.infoValue}>{user.phone}</div>
                  </div>
                )}
                {user.dateOfBirth && (
                  <div style={styles.infoItem}>
                    <div style={styles.infoLabel}>Date of Birth</div>
                    <div style={styles.infoValue}>{formatDate(user.dateOfBirth)}</div>
                  </div>
                )}
                {user.jobTitle && (
                  <div style={styles.infoItem}>
                    <div style={styles.infoLabel}>Job Title</div>
                    <div style={styles.infoValue}>{user.jobTitle}</div>
                  </div>
                )}
              </div>
            </div>

            {/* Billing Address */}
            {user.billing?.address && (
              <div style={styles.section}>
                <h3 style={styles.sectionTitle}>Billing Address</h3>
                <div style={styles.infoGrid}>
                  {user.billing.company && (
                    <div style={styles.infoItem}>
                      <div style={styles.infoLabel}>Company</div>
                      <div style={styles.infoValue}>{user.billing.company}</div>
                    </div>
                  )}
                  {user.billing.address.line1 && (
                    <div style={styles.infoItem}>
                      <div style={styles.infoLabel}>Address Line 1</div>
                      <div style={styles.infoValue}>{user.billing.address.line1}</div>
                    </div>
                  )}
                  {user.billing.address.line2 && (
                    <div style={styles.infoItem}>
                      <div style={styles.infoLabel}>Address Line 2</div>
                      <div style={styles.infoValue}>{user.billing.address.line2}</div>
                    </div>
                  )}
                  {user.billing.address.city && (
                    <div style={styles.infoItem}>
                      <div style={styles.infoLabel}>City</div>
                      <div style={styles.infoValue}>{user.billing.address.city}</div>
                    </div>
                  )}
                  {user.billing.address.state && (
                    <div style={styles.infoItem}>
                      <div style={styles.infoLabel}>State</div>
                      <div style={styles.infoValue}>{user.billing.address.state}</div>
                    </div>
                  )}
                  {user.billing.address.postalCode && (
                    <div style={styles.infoItem}>
                      <div style={styles.infoLabel}>Postal Code</div>
                      <div style={styles.infoValue}>{user.billing.address.postalCode}</div>
                    </div>
                  )}
                  {user.billing.address.country && (
                    <div style={styles.infoItem}>
                      <div style={styles.infoLabel}>Country</div>
                      <div style={styles.infoValue}>{user.billing.address.country}</div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Approval Information */}
            {(user.approvedBy || user.rejectedBy) && (
              <div style={styles.section}>
                <h3 style={styles.sectionTitle}>Approval Status</h3>
                <div style={styles.infoGrid}>
                  {user.approvedBy && (
                    <>
                      <div style={styles.infoItem}>
                        <div style={styles.infoLabel}>Approved By</div>
                        <div style={styles.infoValue}>
                          {user.approvedBy.name} ({user.approvedBy.email})
                        </div>
                      </div>
                      <div style={styles.infoItem}>
                        <div style={styles.infoLabel}>Approved At</div>
                        <div style={styles.infoValue}>{formatDate(user.approvedAt)}</div>
                      </div>
                    </>
                  )}
                  {user.rejectedBy && (
                    <>
                      <div style={styles.infoItem}>
                        <div style={styles.infoLabel}>Rejected By</div>
                        <div style={styles.infoValue}>
                          {user.rejectedBy.name} ({user.rejectedBy.email})
                        </div>
                      </div>
                      <div style={styles.infoItem}>
                        <div style={styles.infoLabel}>Rejected At</div>
                        <div style={styles.infoValue}>{formatDate(user.rejectedAt)}</div>
                      </div>
                      {user.rejectionReason && (
                        <div style={styles.infoItem}>
                          <div style={styles.infoLabel}>Rejection Reason</div>
                          <div style={styles.infoValue}>{user.rejectionReason}</div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "usage" && (
          <div style={styles.tabContent}>
            {/* Token Usage */}
            <div style={styles.section}>
              <h3 style={styles.sectionTitle}>Token Balance & Usage</h3>
              <div style={styles.tokenProgress}>
                <div style={styles.tokenHeader}>
                  <span style={styles.tokenLabel}>
                    {formatNumber(user.stats.tokenBalance)} / {formatNumber(user.stats.tokenLimit)} tokens
                  </span>
                  <span style={styles.tokenPercentage}>
                    {((user.stats.tokenBalance / user.stats.tokenLimit) * 100).toFixed(1)}%
                  </span>
                </div>
                <div style={styles.progressBar}>
                  <div
                    style={{
                      ...styles.progressFill,
                      width: `${Math.min((user.stats.tokenBalance / user.stats.tokenLimit) * 100, 100)}%`,
                    }}
                  />
                </div>
              </div>
              <div style={styles.infoGrid}>
                <div style={styles.infoItem}>
                  <div style={styles.infoLabel}>Tokens Used</div>
                  <div style={styles.infoValue}>{formatNumber(user.stats.tokenUsed)}</div>
                </div>
                <div style={styles.infoItem}>
                  <div style={styles.infoLabel}>Total Tokens Consumed</div>
                  <div style={styles.infoValue}>{formatNumber(user.stats.totalTokensUsed)}</div>
                </div>
                <div style={styles.infoItem}>
                  <div style={styles.infoLabel}>Token Reset Date</div>
                  <div style={styles.infoValue}>{formatDate(user.stats.tokenResetDate)}</div>
                </div>
              </div>
            </div>

            {/* Subscription */}
            <div style={styles.section}>
              <h3 style={styles.sectionTitle}>Subscription Information</h3>
              <div style={styles.infoGrid}>
                <div style={styles.infoItem}>
                  <div style={styles.infoLabel}>Plan</div>
                  <div style={styles.infoValue}>{user.subscription.plan}</div>
                </div>
                <div style={styles.infoItem}>
                  <div style={styles.infoLabel}>Status</div>
                  <div style={styles.infoValue}>{user.subscription.status}</div>
                </div>
                {user.subscription.startDate && (
                  <div style={styles.infoItem}>
                    <div style={styles.infoLabel}>Start Date</div>
                    <div style={styles.infoValue}>{formatDate(user.subscription.startDate)}</div>
                  </div>
                )}
                {user.subscription.endDate && (
                  <div style={styles.infoItem}>
                    <div style={styles.infoLabel}>End Date</div>
                    <div style={styles.infoValue}>{formatDate(user.subscription.endDate)}</div>
                  </div>
                )}
              </div>
            </div>

            {/* Usage Statistics */}
            <div style={styles.section}>
              <h3 style={styles.sectionTitle}>Usage Statistics</h3>
              <div style={styles.statsGrid}>
                <div style={styles.statCard}>
                  <div style={styles.statIcon}>💬</div>
                  <div>
                    <div style={styles.statValue}>{formatNumber(user.stats.totalMessages)}</div>
                    <div style={styles.statLabel}>Total Messages</div>
                  </div>
                </div>
                <div style={styles.statCard}>
                  <div style={styles.statIcon}>🗨️</div>
                  <div>
                    <div style={styles.statValue}>{formatNumber(user.stats.totalConversations)}</div>
                    <div style={styles.statLabel}>Total Conversations</div>
                  </div>
                </div>
                <div style={styles.statCard}>
                  <div style={styles.statIcon}>🪙</div>
                  <div>
                    <div style={styles.statValue}>{formatNumber(user.stats.totalTokensUsed)}</div>
                    <div style={styles.statLabel}>Lifetime Tokens Used</div>
                  </div>
                </div>
                <div style={styles.statCard}>
                  <div style={styles.statIcon}>💰</div>
                  <div>
                    <div style={styles.statValue}>${user.stats.totalSpent.toFixed(2)}</div>
                    <div style={styles.statLabel}>Total Spent</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "activity" && (
          <div style={styles.tabContent}>
            {activity ? (
              <>
                <div style={styles.section}>
                  <h3 style={styles.sectionTitle}>Activity Summary</h3>
                  <div style={styles.infoGrid}>
                    <div style={styles.infoItem}>
                      <div style={styles.infoLabel}>Total Conversations</div>
                      <div style={styles.infoValue}>{activity.conversations}</div>
                    </div>
                    <div style={styles.infoItem}>
                      <div style={styles.infoLabel}>Total Messages</div>
                      <div style={styles.infoValue}>{activity.messages}</div>
                    </div>
                    <div style={styles.infoItem}>
                      <div style={styles.infoLabel}>Recent Activities</div>
                      <div style={styles.infoValue}>{activity.recentActivity.length}</div>
                    </div>
                  </div>
                </div>

                <div style={styles.section}>
                  <h3 style={styles.sectionTitle}>Recent Activity Log</h3>
                  <div style={styles.activityLog}>
                    {activity.recentActivity.map((item, index) => (
                      <div key={index} style={styles.activityItem}>
                        <div style={styles.activityIcon}>
                          {item.type === "conversation" && "💬"}
                          {item.type === "login" && "🔐"}
                          {item.type === "account" && "👤"}
                        </div>
                        <div style={styles.activityContent}>
                          <div style={styles.activityTitle}>
                            {item.type === "conversation" && `Updated: ${item.details.conversationName}`}
                            {item.type === "login" && "User logged in"}
                            {item.type === "account" && "Account created"}
                          </div>
                          <div style={styles.activityMeta}>
                            {formatDate(item.timestamp)}
                            {item.details.messageCount && ` • ${item.details.messageCount} messages`}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div style={styles.loadingText}>Loading activity...</div>
            )}
          </div>
        )}
      </div>

      {showDeptModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <h3 style={styles.modalTitle}>Change Department</h3>
            <div style={styles.formGroup}>
              <label style={styles.formLabel}>Select Department</label>
              <select
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                style={styles.input}
              >
                <option value="">No Department</option>
                {departments.map((dept) => (
                  <option key={dept._id} value={dept._id}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </div>
            <div style={styles.modalActions}>
              <button
                onClick={() => setShowDeptModal(false)}
                style={styles.cancelButton}
                disabled={updating}
              >
                Cancel
              </button>
              <button
                onClick={handleDepartmentChange}
                style={styles.submitButton}
                disabled={updating}
              >
                {updating ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function getRoleBadge(role) {
  const base = {
    padding: "0.375rem 0.875rem",
    borderRadius: "14px",
    fontSize: "0.875rem",
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: "0.05em",
  };

  if (role === "admin") {
    return { ...base, backgroundColor: "#fed7d7", color: "#c53030" };
  }
  if (role === "manager") {
    return { ...base, backgroundColor: "#fefcbf", color: "#744210" };
  }
  return { ...base, backgroundColor: "#bee3f8", color: "#2c5282" };
}

function getStatusBadge(status) {
  const base = {
    padding: "0.375rem 0.875rem",
    borderRadius: "14px",
    fontSize: "0.875rem",
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: "0.05em",
  };

  if (status === "active") {
    return { ...base, backgroundColor: "#c6f6d5", color: "#22543d" };
  }
  if (status === "suspended") {
    return { ...base, backgroundColor: "#feebc8", color: "#c05621" };
  }
  if (status.includes("pending")) {
    return { ...base, backgroundColor: "#e9d8fd", color: "#553c9a" };
  }
  return { ...base, backgroundColor: "#e2e8f0", color: "#4a5568" };
}

const styles = {
  container: {
    padding: "2rem",
    maxWidth: "1400px",
    margin: "0 auto",
  },
  header: {
    marginBottom: "2rem",
  },
  backButton: {
    padding: "0.5rem 1rem",
    fontSize: "0.95rem",
    fontWeight: "600",
    color: "#667eea",
    backgroundColor: "transparent",
    border: "2px solid #667eea",
    borderRadius: "8px",
    cursor: "pointer",
    marginBottom: "1rem",
  },
  title: {
    fontSize: "2rem",
    fontWeight: "700",
    color: "#1a202c",
  },
  profileCard: {
    backgroundColor: "#ffffff",
    padding: "2rem",
    borderRadius: "12px",
    boxShadow: "0 1px 3px rgba(0, 0, 0, 0.1)",
    marginBottom: "2rem",
  },
  profileHeader: {
    display: "flex",
    gap: "1.5rem",
    alignItems: "flex-start",
  },
  avatarLarge: {
    width: "80px",
    height: "80px",
    borderRadius: "50%",
    backgroundColor: "#667eea",
    color: "#ffffff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: "700",
    fontSize: "2rem",
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: "1.75rem",
    fontWeight: "700",
    color: "#1a202c",
    marginBottom: "0.25rem",
  },
  profileEmail: {
    fontSize: "1.125rem",
    color: "#718096",
    marginBottom: "0.75rem",
  },
  badgeGroup: {
    display: "flex",
    gap: "0.5rem",
    flexWrap: "wrap",
  },
  verifiedBadge: {
    padding: "0.375rem 0.875rem",
    borderRadius: "14px",
    fontSize: "0.875rem",
    fontWeight: "600",
    backgroundColor: "#c6f6d5",
    color: "#22543d",
  },
  unverifiedBadge: {
    padding: "0.375rem 0.875rem",
    borderRadius: "14px",
    fontSize: "0.875rem",
    fontWeight: "600",
    backgroundColor: "#feebc8",
    color: "#c05621",
  },
  profileActions: {
    display: "flex",
    flexDirection: "column",
    gap: "0.75rem",
  },
  statusSelect: {
    padding: "0.75rem",
    fontSize: "0.95rem",
    border: "2px solid #e2e8f0",
    borderRadius: "8px",
    backgroundColor: "#ffffff",
    cursor: "pointer",
    fontWeight: "600",
  },
  verifyButton: {
    padding: "0.75rem 1.5rem",
    fontSize: "0.95rem",
    fontWeight: "600",
    color: "#ffffff",
    backgroundColor: "#48bb78",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
  },
  tabs: {
    display: "flex",
    gap: "0.5rem",
    marginBottom: "2rem",
    borderBottom: "2px solid #e2e8f0",
    flexWrap: "wrap",
  },
  tab: {
    padding: "0.75rem 1.5rem",
    fontSize: "0.95rem",
    fontWeight: "600",
    color: "#718096",
    backgroundColor: "transparent",
    border: "none",
    borderBottom: "3px solid transparent",
    cursor: "pointer",
    transition: "all 0.2s",
  },
  tabActive: {
    padding: "0.75rem 1.5rem",
    fontSize: "0.95rem",
    fontWeight: "600",
    color: "#667eea",
    backgroundColor: "transparent",
    border: "none",
    borderBottom: "3px solid #667eea",
    cursor: "pointer",
  },
  content: {
    backgroundColor: "#ffffff",
    padding: "2rem",
    borderRadius: "12px",
    boxShadow: "0 1px 3px rgba(0, 0, 0, 0.1)",
  },
  tabContent: {
    display: "flex",
    flexDirection: "column",
    gap: "2rem",
  },
  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
    gap: "1.5rem",
    marginBottom: "2rem",
  },
  editLink: {
    marginLeft: "0.5rem",
    fontSize: "0.8rem",
    color: "#667eea",
    background: "none",
    border: "none",
    cursor: "pointer",
    textDecoration: "underline",
  },
  modalOverlay: {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1000,
  },
  modal: {
    backgroundColor: "#ffffff",
    padding: "2rem",
    borderRadius: "12px",
    width: "100%",
    maxWidth: "500px",
    boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
  },
  modalTitle: {
    fontSize: "1.5rem",
    fontWeight: "700",
    marginBottom: "1.5rem",
    color: "#1a202c",
  },
  formGroup: {
    marginBottom: "1.5rem",
  },
  formLabel: {
    display: "block",
    marginBottom: "0.5rem",
    fontWeight: "600",
    color: "#4a5568",
  },
  input: {
    width: "100%",
    padding: "0.75rem",
    border: "2px solid #e2e8f0",
    borderRadius: "8px",
    fontSize: "1rem",
    outline: "none",
  },
  modalActions: {
    display: "flex",
    justifyContent: "flex-end",
    gap: "1rem",
  },
  cancelButton: {
    padding: "0.75rem 1.5rem",
    backgroundColor: "#e2e8f0",
    color: "#4a5568",
    border: "none",
    borderRadius: "8px",
    fontWeight: "600",
    cursor: "pointer",
  },
  submitButton: {
    padding: "0.75rem 1.5rem",
    backgroundColor: "#667eea",
    color: "#ffffff",
    border: "none",
    borderRadius: "8px",
    fontWeight: "600",
    cursor: "pointer",
  },
  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
    gap: "1rem",
  },
  statCard: {
    backgroundColor: "#f7fafc",
    padding: "1.5rem",
    borderRadius: "10px",
    border: "2px solid #e2e8f0",
    display: "flex",
    gap: "1rem",
    alignItems: "center",
  },
  statIcon: {
    fontSize: "2rem",
  },
  statValue: {
    fontSize: "1.75rem",
    fontWeight: "700",
    color: "#1a202c",
  },
  statLabel: {
    fontSize: "0.875rem",
    color: "#718096",
    fontWeight: "600",
  },
  section: {
    borderTop: "2px solid #e2e8f0",
    paddingTop: "1.5rem",
  },
  sectionTitle: {
    fontSize: "1.25rem",
    fontWeight: "700",
    color: "#1a202c",
    marginBottom: "1rem",
  },
  infoGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
    gap: "1.5rem",
  },
  infoItem: {
    display: "flex",
    flexDirection: "column",
    gap: "0.25rem",
  },
  infoLabel: {
    fontSize: "0.875rem",
    fontWeight: "600",
    color: "#718096",
    textTransform: "uppercase",
    letterSpacing: "0.05em",
  },
  infoValue: {
    fontSize: "1rem",
    color: "#1a202c",
    fontWeight: "500",
  },
  tokenProgress: {
    marginBottom: "1.5rem",
  },
  tokenHeader: {
    display: "flex",
    justifyContent: "space-between",
    marginBottom: "0.5rem",
  },
  tokenLabel: {
    fontSize: "1rem",
    fontWeight: "600",
    color: "#1a202c",
  },
  tokenPercentage: {
    fontSize: "1rem",
    fontWeight: "600",
    color: "#667eea",
  },
  progressBar: {
    width: "100%",
    height: "12px",
    backgroundColor: "#e2e8f0",
    borderRadius: "6px",
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#667eea",
    transition: "width 0.3s ease",
  },
  activityLog: {
    display: "flex",
    flexDirection: "column",
    gap: "1rem",
  },
  activityItem: {
    display: "flex",
    gap: "1rem",
    padding: "1rem",
    backgroundColor: "#f7fafc",
    borderRadius: "8px",
    border: "1px solid #e2e8f0",
  },
  activityIcon: {
    fontSize: "1.5rem",
  },
  activityContent: {
    flex: 1,
  },
  activityTitle: {
    fontSize: "0.95rem",
    fontWeight: "600",
    color: "#1a202c",
    marginBottom: "0.25rem",
  },
  activityMeta: {
    fontSize: "0.875rem",
    color: "#718096",
  },
  loadingText: {
    textAlign: "center",
    padding: "2rem",
    color: "#718096",
  },
};
