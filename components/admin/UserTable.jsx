"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { getUser } from "@/lib/client/auth";

export default function UserTable({ users, onEdit, onDelete, loading }) {
  const router = useRouter();
  const t = useTranslations("dashboard.users");
  const currentUser = getUser();
  const isManager = currentUser?.role === "manager";

  const getRoleBadgeStyle = (role) => {
    if (role === "admin") return { ...styles.badge, ...styles.badgeAdmin };
    if (role === "manager") return { ...styles.badge, ...styles.badgeManager };
    return { ...styles.badge, ...styles.badgeUser };
  };

  const getStatusBadgeStyle = (status) => {
    if (status === "active") return { ...styles.badge, ...styles.badgeActive };
    if (status === "suspended") return { ...styles.badge, ...styles.badgeSuspended };
    if (status === "pending_verification") return { ...styles.badge, ...styles.badgePending };
    if (status === "pending_approval") return { ...styles.badge, ...styles.badgePending };
    return { ...styles.badge, ...styles.badgeDeleted };
  };

  const formatDate = (dateString) => {
    if (!dateString) return t("table.never");
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const formatNumber = (num) => {
    if (!num) return "0";
    return num.toLocaleString();
  };

  const handleViewDetails = (userId) => {
    router.push(`/dashboard/users/${userId}`);
  };

  if (loading) {
    return <div style={styles.loading}>{t("table.loading")}</div>;
  }

  if (users.length === 0) {
    return (
      <div style={styles.empty}>
        <p>{t("table.no_users")}</p>
      </div>
    );
  }

  return (
    <div style={styles.tableContainer}>
      <table style={styles.table}>
        <thead>
          <tr style={styles.headerRow}>
            <th style={styles.th}>{t("table.name")}</th>
            <th style={styles.th}>{t("table.company")}</th>
            <th style={styles.th}>{t("table.department")}</th>
            <th style={styles.th}>{t("table.role")}</th>
            <th style={styles.th}>{t("table.status")}</th>
            <th style={styles.th}>{t("table.tokens")}</th>
            <th style={styles.th}>{t("table.messages")}</th>
            <th style={styles.th}>{t("table.email_verified")}</th>
            <th style={styles.th}>{t("table.last_login")}</th>
            <th style={styles.th}>{t("table.actions")}</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user._id} style={styles.row}>
              <td style={styles.td}>
                <div style={styles.nameCell}>
                  <div style={styles.avatar}>
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div style={styles.userName}>{user.name}</div>
                    <div style={styles.userEmail}>{user.email}</div>
                    {user.phone && (
                      <div style={styles.userPhone}>{user.phone}</div>
                    )}
                  </div>
                </div>
              </td>
              <td style={styles.td}>
                {user.company_id ? (
                  <div>
                    <div style={styles.companyName}>{user.company_id.name}</div>
                    <div style={styles.companyPlan}>
                      {user.company_id.plan} plan
                    </div>
                  </div>
                ) : (
                  <span style={styles.noCompany}>{t("table.no_company")}</span>
                )}
              </td>
              <td style={styles.td}>
                {user.departmentId ? (
                  <span style={styles.departmentName}>{user.departmentId.name}</span>
                ) : (
                  <span style={styles.noDepartment}>{t("table.no_department")}</span>
                )}
              </td>
              <td style={styles.td}>
                <span style={getRoleBadgeStyle(user.role)}>
                  {t(`form.roles.${user.role}`)}
                </span>
              </td>
              <td style={styles.td}>
                <span style={getStatusBadgeStyle(user.status)}>
                  {t(`form.statuses.${user.status}`)}
                </span>
              </td>
              <td style={styles.td}>
                <div style={styles.tokenInfo}>
                  <div style={styles.tokenBalance}>
                    {formatNumber(user.tokens?.balance || 0)}
                  </div>
                  <div style={styles.tokenLabel}>
                    / {formatNumber(user.tokens?.limit || 0)}
                  </div>
                </div>
              </td>
              <td style={styles.td}>
                <div>
                  <div>{formatNumber(user.totalMessages || 0)}</div>
                  <div style={styles.smallText}>
                    {formatNumber(user.totalConversations || 0)} convs
                  </div>
                </div>
              </td>
              <td style={styles.td}>
                {user.emailVerified ? (
                  <span style={styles.verified}>✓ {t("table.yes")}</span>
                ) : (
                  <span style={styles.notVerified}>✗ {t("table.no")}</span>
                )}
              </td>
              <td style={styles.td}>
                <div>
                  <div>{formatDate(user.lastLoginAt)}</div>
                  <div style={styles.smallText}>
                    {t("table.joined")} {formatDate(user.createdAt)}
                  </div>
                </div>
              </td>
              <td style={styles.td}>
                <div style={styles.actions}>
                  <button
                    onClick={() => handleViewDetails(user._id)}
                    style={styles.viewButton}
                    title={t("form.view_details")}
                  >
                    👁️
                  </button>
                  {!(isManager && (user.role === "manager" || user.role === "admin")) && (
                    <>
                      <button
                        onClick={() => onEdit(user)}
                        style={styles.editButton}
                        title={t("form.edit_user_tooltip")}
                      >
                        ✏️
                      </button>
                      <button
                        onClick={() => onDelete(user)}
                        style={styles.deleteButton}
                        title={t("form.delete_user_tooltip")}
                      >
                        🗑️
                      </button>
                    </>
                  )}
                  {isManager && (user.role === "manager" || user.role === "admin") && (
                    <span style={styles.restrictedText} title={t("form.restricted_action")}>
                      🔒
                    </span>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const styles = {
  tableContainer: {
    backgroundColor: "#ffffff",
    borderRadius: "12px",
    boxShadow: "0 1px 3px rgba(0, 0, 0, 0.1)",
    overflow: "auto",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
  },
  headerRow: {
    backgroundColor: "#f7fafc",
  },
  th: {
    padding: "1rem",
    textAlign: "left",
    fontSize: "0.875rem",
    fontWeight: "600",
    color: "#4a5568",
    textTransform: "uppercase",
    letterSpacing: "0.05em",
    borderBottom: "2px solid #e2e8f0",
  },
  row: {
    borderBottom: "1px solid #e2e8f0",
    transition: "background-color 0.2s",
  },
  td: {
    padding: "1rem",
    fontSize: "0.95rem",
    color: "#1a202c",
  },
  nameCell: {
    display: "flex",
    alignItems: "center",
    gap: "0.75rem",
  },
  avatar: {
    width: "36px",
    height: "36px",
    borderRadius: "50%",
    backgroundColor: "#667eea",
    color: "#ffffff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: "600",
    fontSize: "0.875rem",
  },
  badge: {
    padding: "0.25rem 0.75rem",
    borderRadius: "12px",
    fontSize: "0.75rem",
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: "0.05em",
    display: "inline-block",
  },
  badgeAdmin: {
    backgroundColor: "#fed7d7",
    color: "#c53030",
  },
  badgeManager: {
    backgroundColor: "#fefcbf",
    color: "#744210",
  },
  badgeUser: {
    backgroundColor: "#bee3f8",
    color: "#2c5282",
  },
  badgeActive: {
    backgroundColor: "#c6f6d5",
    color: "#22543d",
  },
  badgeSuspended: {
    backgroundColor: "#feebc8",
    color: "#c05621",
  },
  badgePending: {
    backgroundColor: "#e9d8fd",
    color: "#553c9a",
  },
  badgeDeleted: {
    backgroundColor: "#e2e8f0",
    color: "#4a5568",
  },
  userName: {
    fontWeight: "600",
    fontSize: "0.95rem",
    marginBottom: "0.125rem",
  },
  userEmail: {
    fontSize: "0.875rem",
    color: "#718096",
  },
  userPhone: {
    fontSize: "0.75rem",
    color: "#a0aec0",
  },
  companyName: {
    fontWeight: "600",
    fontSize: "0.875rem",
  },
  companyPlan: {
    fontSize: "0.75rem",
    color: "#718096",
    textTransform: "capitalize",
  },
  noCompany: {
    color: "#a0aec0",
    fontSize: "0.875rem",
    fontStyle: "italic",
  },
  departmentName: {
    fontWeight: "600",
    fontSize: "0.875rem",
    color: "#1a202c",
  },
  noDepartment: {
    color: "#a0aec0",
    fontSize: "0.875rem",
    fontStyle: "italic",
  },
  tokenInfo: {
    display: "flex",
    alignItems: "baseline",
    gap: "0.25rem",
  },
  tokenBalance: {
    fontWeight: "600",
    fontSize: "0.95rem",
  },
  tokenLabel: {
    fontSize: "0.75rem",
    color: "#718096",
  },
  smallText: {
    fontSize: "0.75rem",
    color: "#718096",
    marginTop: "0.125rem",
  },
  verified: {
    color: "#22543d",
    fontWeight: "600",
  },
  notVerified: {
    color: "#c05621",
    fontWeight: "600",
  },
  actions: {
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
  restrictedText: {
    fontSize: "1rem",
    color: "#a0aec0",
    cursor: "not-allowed",
  },
  loading: {
    padding: "3rem",
    textAlign: "center",
    color: "#718096",
    fontSize: "1rem",
  },
  empty: {
    padding: "3rem",
    textAlign: "center",
    color: "#718096",
    fontSize: "1rem",
  },
};
