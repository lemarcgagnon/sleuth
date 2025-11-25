"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";
import Loading from "@/components/common/Loading";
import ErrorBox from "@/components/common/ErrorBox";
import Modal from "@/components/common/Modal";
import { useModalState } from "@/hooks/useModalState";
import { authFetch, isAuthenticated, isManager } from "@/lib/client/auth";

export default function UserDetailPage({ params }) {
  const unwrappedParams = use(params);
  const userId = unwrappedParams.id;
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations('dashboard');
  const tCommon = useTranslations("common");

  // UI State
  const [ui, setUI] = useState({
    loading: true,
    error: null,
    activeTab: 'overview',
    editMode: false,
    actionLoading: false
  });

  // Data State
  const [data, setData] = useState({
    user: null,
    activity: null,
    departments: []
  });

  // Selection State
  const [selection, setSelection] = useState({
    selectedDept: ''
  });

  // Modals
  const deptModal = useModalState();

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push(`/${locale}/login`);
      return;
    }

    if (!isManager()) {
      router.push(`/${locale}/chat`);
      return;
    }

    // Inject CSS animations
    const styleSheet = document.createElement('style');
    styleSheet.textContent = `
      @keyframes fadeIn {
        from { opacity: 0; }
        to { opacity: 1; }
      }
      
      @keyframes slideUp {
        from { transform: translateY(20px); opacity: 0; }
        to { transform: translateY(0); opacity: 1; }
      }
      
      @keyframes fadeInContent {
        from { opacity: 0; transform: translateY(10px); }
        to { opacity: 1; transform: translateY(0); }
      }
      
      @keyframes shimmer {
        0% { background-position: -1000px 0; }
        100% { background-position: 1000px 0; }
      }
    `;
    if (!document.getElementById('user-detail-animations')) {
      styleSheet.id = 'user-detail-animations';
      document.head.appendChild(styleSheet);
    }

    fetchUserDetails();
    fetchUserActivity();
    fetchDepartments();
  }, [userId, router]);

  const fetchUserDetails = async () => {
    try {
      setUI(prev => ({ ...prev, loading: true, error: null }));

      // Use Manager API instead of Admin API
      const response = await authFetch(`/api/users/${userId}`);

      if (!response.ok) {
        throw new Error("Failed to fetch user details");
      }

      const data = await response.json();
      setData(prev => ({ ...prev, user: data }));
      if (data.departmentId) {
        setSelection(prev => ({ ...prev, selectedDept: data.departmentId._id }));
      }
    } catch (err) {
      console.error("Error fetching user:", err);
      setUI(prev => ({ ...prev, error: err.message }));
    } finally {
      setUI(prev => ({ ...prev, loading: false }));
    }
  };

  const fetchDepartments = async () => {
    try {
      const response = await authFetch("/api/departments");
      if (response.ok) {
        const deptData = await response.json();
        setData(prev => ({ ...prev, departments: deptData }));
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
        setData(prev => ({ ...prev, activity: data }));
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
      setUI(prev => ({ ...prev, actionLoading: true }));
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
      setUI(prev => ({ ...prev, actionLoading: false }));
    }
  };

  const handleDepartmentChange = async () => {
    try {
      setUI(prev => ({ ...prev, actionLoading: true }));
      const response = await authFetch(`/api/users/${userId}`, {
        method: "PUT",
        body: JSON.stringify({ departmentId: selection.selectedDept || null }),
      });

      if (!response.ok) {
        throw new Error("Failed to update department");
      }

      await fetchUserDetails();
      deptModal.close();
      alert("Department updated successfully");
    } catch (err) {
      alert(err.message);
    } finally {
      setUI(prev => ({ ...prev, actionLoading: false }));
    }
  };

  const handleVerifyEmail = async () => {
    if (!confirm("Mark email as verified?")) {
      return;
    }

    try {
      setUI(prev => ({ ...prev, actionLoading: true }));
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
      setUI(prev => ({ ...prev, actionLoading: false }));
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

  if (ui.loading && !data.user) {
    return <Loading />;
  }

  if (ui.error && !data.user) {
    return <ErrorBox message={ui.error} onClose={() => router.push(`/${locale}/dashboard/users`)} />;
  }

  if (!data.user) {
    return null;
  }

  // Destructure for easier access
  const { user, activity, departments } = data;
  const { activeTab } = ui;

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <button onClick={() => router.push(`/${locale}/dashboard/users`)} style={styles.backButton}>
          {t("users.back_to_list")}
        </button>
        <h1 style={styles.title}>{t("users.user_details.title")}</h1>
      </div>

      {ui.error && <ErrorBox message={ui.error} onClose={() => setUI(prev => ({ ...prev, error: null }))} />}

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
                <span style={styles.verifiedBadge}>✓ {t("users.form.email_verified")}</span>
              ) : (
                <span style={styles.unverifiedBadge}>{t("users.email_not_verified")}</span>
              )}
            </div>
          </div>
          <div style={styles.profileActions}>
            <select
              onChange={(e) => handleStatusChange(e.target.value)}
              value={user.status}
              style={styles.statusSelect}
              disabled={ui.actionLoading}
            >
              <option value="active">{t("users.form.statuses.active")}</option>
              <option value="suspended">{t("users.form.statuses.suspended")}</option>
              <option value="pending_verification">{t("users.form.statuses.pending_verification")}</option>
              <option value="pending_approval">{t("users.form.statuses.pending_approval")}</option>
              <option value="deleted">{t("users.form.statuses.deleted")}</option>
            </select>
            {!user.emailVerified && (
              <button
                onClick={handleVerifyEmail}
                style={styles.verifyButton}
                disabled={ui.actionLoading}
              >
                {t("users.verify_email")}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={styles.tabsContainer}>
        <button
          onClick={() => setUI(prev => ({ ...prev, activeTab: "overview" }))}
          style={activeTab === "overview" ? styles.tabActive : styles.tab}
        >
          <span>📊</span> {t("users.tabs.overview")}
        </button>
        <button
          onClick={() => setUI(prev => ({ ...prev, activeTab: "details" }))}
          style={activeTab === "details" ? styles.tabActive : styles.tab}
        >
          <span>📋</span> {t("users.tabs.details")}
        </button>
        <button
          onClick={() => setUI(prev => ({ ...prev, activeTab: "usage" }))}
          style={activeTab === "usage" ? styles.tabActive : styles.tab}
        >
          <span>💳</span> {t("users.tabs.usage")}
        </button>
        <button
          onClick={() => setUI(prev => ({ ...prev, activeTab: "activity" }))}
          style={activeTab === "activity" ? styles.tabActive : styles.tab}
        >
          <span>⚡</span> {t("users.tabs.activity")}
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
                  <div style={styles.statValue}>{formatNumber(user.stats?.totalMessages || 0)}</div>
                  <div style={styles.statLabel}>{t("users.user_details.stats.total_messages")}</div>
                </div>
              </div>
              <div style={styles.statCard}>
                <div style={styles.statIcon}>🗨️</div>
                <div>
                  <div style={styles.statValue}>{formatNumber(user.stats?.totalConversations || 0)}</div>
                  <div style={styles.statLabel}>{t("users.user_details.stats.conversations")}</div>
                </div>
              </div>
              <div style={styles.statCard}>
                <div style={styles.statIcon}>🪙</div>
                <div>
                  <div style={styles.statValue}>{formatNumber(user.stats?.tokenBalance || 0)}</div>
                  <div style={styles.statLabel}>{t("users.user_details.stats.token_balance")}</div>
                </div>
              </div>
              <div style={styles.statCard}>
                <div style={styles.statIcon}>💰</div>
                <div>
                  <div style={styles.statValue}>${(user.stats?.totalSpent || 0).toFixed(2)}</div>
                  <div style={styles.statLabel}>{t("users.user_details.stats.total_spent")}</div>
                </div>
              </div>
            </div>

            {/* Company Info */}
            {user.company_id && (
              <div style={styles.section}>
                <h3 style={styles.sectionTitle}>{t("users.user_details.company_info")}</h3>
                <div style={styles.infoGrid}>
                  <div style={styles.infoItem}>
                    <div style={styles.infoLabel}>{t("users.user_details.company_name")}</div>
                    <div style={styles.infoValue}>{user.company_id.name}</div>
                  </div>
                  <div style={styles.infoItem}>
                    <div style={styles.infoLabel}>{t("users.user_details.department")}</div>
                    <div style={styles.infoValue}>
                      {user.departmentId ? user.departmentId.name : t("users.form.no_department")}
                      <button
                        onClick={() => deptModal.open()}
                        style={styles.editLink}
                      >
                        {t("common.buttons.edit")}
                      </button>
                    </div>
                  </div>
                  <div style={styles.infoItem}>
                    <div style={styles.infoLabel}>{t("users.user_details.company_plan")}</div>
                    <div style={styles.infoValue}>{user.company_id.plan}</div>
                  </div>
                  <div style={styles.infoItem}>
                    <div style={styles.infoLabel}>{t("users.user_details.company_status")}</div>
                    <div style={styles.infoValue}>{user.company_id.status}</div>
                  </div>
                </div>
              </div>
            )}

            {/* Account Dates */}
            <div style={styles.section}>
              <h3 style={styles.sectionTitle}>{t("users.user_details.timeline")}</h3>
              <div style={styles.infoGrid}>
                <div style={styles.infoItem}>
                  <div style={styles.infoLabel}>{t("users.user_details.created")}</div>
                  <div style={styles.infoValue}>{formatDate(user.createdAt)}</div>
                </div>
                <div style={styles.infoItem}>
                  <div style={styles.infoLabel}>{t("users.user_details.last_login")}</div>
                  <div style={styles.infoValue}>{formatDate(user.lastLoginAt)}</div>
                </div>
                <div style={styles.infoItem}>
                  <div style={styles.infoLabel}>{t("users.user_details.last_updated")}</div>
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
              <h3 style={styles.sectionTitle}>{t("users.form.basic_info")}</h3>
              <div style={styles.infoGrid}>
                <div style={styles.infoItem}>
                  <div style={styles.infoLabel}>{t("users.form.name_label")}</div>
                  <div style={styles.infoValue}>{user.name}</div>
                </div>
                {user.firstName && (
                  <div style={styles.infoItem}>
                    <div style={styles.infoLabel}>{t("users.form.firstname_label")}</div>
                    <div style={styles.infoValue}>{user.firstName}</div>
                  </div>
                )}
                {user.lastName && (
                  <div style={styles.infoItem}>
                    <div style={styles.infoLabel}>{t("users.form.lastname_label")}</div>
                    <div style={styles.infoValue}>{user.lastName}</div>
                  </div>
                )}
                <div style={styles.infoItem}>
                  <div style={styles.infoLabel}>{t("users.form.email_label")}</div>
                  <div style={styles.infoValue}>{user.email}</div>
                </div>
                {user.phone && (
                  <div style={styles.infoItem}>
                    <div style={styles.infoLabel}>{t("users.form.phone_label")}</div>
                    <div style={styles.infoValue}>{user.phone}</div>
                  </div>
                )}
                {user.dateOfBirth && (
                  <div style={styles.infoItem}>
                    <div style={styles.infoLabel}>{t("users.form.dob_label")}</div>
                    <div style={styles.infoValue}>{formatDate(user.dateOfBirth)}</div>
                  </div>
                )}
                {user.jobTitle && (
                  <div style={styles.infoItem}>
                    <div style={styles.infoLabel}>{t("users.form.job_title_label")}</div>
                    <div style={styles.infoValue}>{user.jobTitle}</div>
                  </div>
                )}
              </div>
            </div>

            {/* Billing Address */}
            {user.billing?.address && (
              <div style={styles.section}>
                <h3 style={styles.sectionTitle}>{t("users.form.billing_info")}</h3>
                <div style={styles.infoGrid}>
                  {user.billing.company && (
                    <div style={styles.infoItem}>
                      <div style={styles.infoLabel}>{t("users.form.billing_company")}</div>
                      <div style={styles.infoValue}>{user.billing.company}</div>
                    </div>
                  )}
                  {user.billing.address.line1 && (
                    <div style={styles.infoItem}>
                      <div style={styles.infoLabel}>{t("users.form.address_line1")}</div>
                      <div style={styles.infoValue}>{user.billing.address.line1}</div>
                    </div>
                  )}
                  {user.billing.address.line2 && (
                    <div style={styles.infoItem}>
                      <div style={styles.infoLabel}>{t("users.form.address_line2")}</div>
                      <div style={styles.infoValue}>{user.billing.address.line2}</div>
                    </div>
                  )}
                  {user.billing.address.city && (
                    <div style={styles.infoItem}>
                      <div style={styles.infoLabel}>{t("users.form.city")}</div>
                      <div style={styles.infoValue}>{user.billing.address.city}</div>
                    </div>
                  )}
                  {user.billing.address.state && (
                    <div style={styles.infoItem}>
                      <div style={styles.infoLabel}>{t("users.form.state")}</div>
                      <div style={styles.infoValue}>{user.billing.address.state}</div>
                    </div>
                  )}
                  {user.billing.address.postalCode && (
                    <div style={styles.infoItem}>
                      <div style={styles.infoLabel}>{t("users.form.postal_code")}</div>
                      <div style={styles.infoValue}>{user.billing.address.postalCode}</div>
                    </div>
                  )}
                  {user.billing.address.country && (
                    <div style={styles.infoItem}>
                      <div style={styles.infoLabel}>{t("users.form.country")}</div>
                      <div style={styles.infoValue}>{user.billing.address.country}</div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Approval Information */}
            {(user.approvedBy || user.rejectedBy) && (
              <div style={styles.section}>
                <h3 style={styles.sectionTitle}>{t("users.approval_status")}</h3>
                <div style={styles.infoGrid}>
                  {user.approvedBy && (
                    <>
                      <div style={styles.infoItem}>
                        <div style={styles.infoLabel}>{t("users.approved_by")}</div>
                        <div style={styles.infoValue}>
                          {user.approvedBy.name} ({user.approvedBy.email})
                        </div>
                      </div>
                      <div style={styles.infoItem}>
                        <div style={styles.infoLabel}>{t("users.approved_at")}</div>
                        <div style={styles.infoValue}>{formatDate(user.approvedAt)}</div>
                      </div>
                    </>
                  )}
                  {user.rejectedBy && (
                    <>
                      <div style={styles.infoItem}>
                        <div style={styles.infoLabel}>{t("users.rejected_by")}</div>
                        <div style={styles.infoValue}>
                          {user.rejectedBy.name} ({user.rejectedBy.email})
                        </div>
                      </div>
                      <div style={styles.infoItem}>
                        <div style={styles.infoLabel}>{t("users.rejected_at")}</div>
                        <div style={styles.infoValue}>{formatDate(user.rejectedAt)}</div>
                      </div>
                      {user.rejectionReason && (
                        <div style={styles.infoItem}>
                          <div style={styles.infoLabel}>{t("users.rejection_reason")}</div>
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
              <h3 style={styles.sectionTitle}>{t("users.token_usage_title")}</h3>
              <div style={styles.tokenProgress}>
                <div style={styles.tokenHeader}>
                  <span style={styles.tokenLabel}>
                    {formatNumber(user.stats.tokenBalance)} / {formatNumber(user.stats.tokenLimit)} {t("users.tokens_suffix")}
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
                  <div style={styles.infoLabel}>{t("users.tokens_used")}</div>
                  <div style={styles.infoValue}>{formatNumber(user.stats.tokenUsed)}</div>
                </div>
                <div style={styles.infoItem}>
                  <div style={styles.infoLabel}>{t("users.total_tokens_consumed")}</div>
                  <div style={styles.infoValue}>{formatNumber(user.stats.totalTokensUsed)}</div>
                </div>
                <div style={styles.infoItem}>
                  <div style={styles.infoLabel}>{t("users.token_reset_date")}</div>
                  <div style={styles.statValue}>{user.stats?.lastActive ? formatDate(user.stats.lastActive) : t("users.user_details.stats.never")}</div>
                </div>
              </div>
            </div>

            {/* Subscription */}
            <div style={styles.section}>
              <h3 style={styles.sectionTitle}>{t("users.subscription_info")}</h3>
              <div style={styles.infoGrid}>
                <div style={styles.infoItem}>
                  <div style={styles.infoLabel}>{t("users.plan")}</div>
                  <div style={styles.infoValue}>{user.subscription.plan}</div>
                </div>
                <div style={styles.infoItem}>
                  <div style={styles.infoLabel}>{t("users.status")}</div>
                  <div style={styles.infoValue}>{user.subscription.status}</div>
                </div>
                {user.subscription.startDate && (
                  <div style={styles.infoItem}>
                    <div style={styles.infoLabel}>{t("users.start_date")}</div>
                    <div style={styles.infoValue}>{formatDate(user.subscription.startDate)}</div>
                  </div>
                )}
                {user.subscription.endDate && (
                  <div style={styles.infoItem}>
                    <div style={styles.infoLabel}>{t("users.end_date")}</div>
                    <div style={styles.infoValue}>{formatDate(user.subscription.endDate)}</div>
                  </div>
                )}
              </div>
            </div>

            {/* Usage Statistics */}
            <div style={styles.section}>
              <h3 style={styles.sectionTitle}>{t("users.usage_stats")}</h3>
              <div style={styles.statsGrid}>
                <div style={styles.statCard}>
                  <div style={styles.statIcon}>💬</div>
                  <div>
                    <div style={styles.statValue}>{formatNumber(user.stats.totalMessages)}</div>
                    <div style={styles.statLabel}>{t("users.user_details.stats.total_messages")}</div>
                  </div>
                </div>
                <div style={styles.statCard}>
                  <div style={styles.statIcon}>🗨️</div>
                  <div>
                    <div style={styles.statValue}>{formatNumber(user.stats.totalConversations)}</div>
                    <div style={styles.statLabel}>{t("users.user_details.stats.conversations")}</div>
                  </div>
                </div>
                <div style={styles.statCard}>
                  <div style={styles.statIcon}>🪙</div>
                  <div>
                    <div style={styles.statValue}>{formatNumber(user.stats.totalTokensUsed)}</div>
                    <div style={styles.statLabel}>{t("analytics.tokens_used_total")}</div>
                  </div>
                </div>
                <div style={styles.statCard}>
                  <div style={styles.statIcon}>💰</div>
                  <div>
                    <div style={styles.statValue}>${user.stats.totalSpent.toFixed(2)}</div>
                    <div style={styles.statLabel}>{t("users.user_details.stats.total_spent")}</div>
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
                  <h3 style={styles.sectionTitle}>{t("users.activity_summary")}</h3>
                  <div style={styles.infoGrid}>
                    <div style={styles.infoItem}>
                      <div style={styles.infoLabel}>{t("users.user_details.stats.conversations")}</div>
                      <div style={styles.infoValue}>{activity.conversations}</div>
                    </div>
                    <div style={styles.infoItem}>
                      <div style={styles.infoLabel}>{t("users.user_details.stats.total_messages")}</div>
                      <div style={styles.infoValue}>{activity.messages}</div>
                    </div>
                    <div style={styles.infoItem}>
                      <div style={styles.infoLabel}>{t("users.recent_activities_count")}</div>
                      <div style={styles.infoValue}>{activity.recentActivity.length}</div>
                    </div>
                  </div>
                </div>

                <div style={styles.section}>
                  <h3 style={styles.sectionTitle}>{t("users.recent_activity")}</h3>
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
              <div style={styles.loadingText}>{t("users.loading_activity")}</div>
            )}
          </div>
        )}
      </div>

      {deptModal.isOpen && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <h3 style={styles.modalTitle}>{t("users.change_department")}</h3>
            <div style={styles.formGroup}>
              <label style={styles.formLabel}>{t("users.select_department")}</label>
              <select
                value={selection.selectedDept}
                onChange={(e) => setSelection(prev => ({ ...prev, selectedDept: e.target.value }))}
                style={styles.input}
              >
                <option value="">{t("users.form.no_department")}</option>
                {departments.map((dept) => (
                  <option key={dept._id} value={dept._id}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </div>
            <div style={styles.modalActions}>
              <button
                onClick={() => deptModal.close()}
                style={styles.cancelButton}
                disabled={ui.actionLoading}
              >
                {t("common.buttons.cancel")}
              </button>
              <button
                onClick={handleDepartmentChange}
                style={styles.submitButton}
                disabled={ui.actionLoading}
              >
                {ui.actionLoading ? t("common.actions.saving") : t("common.buttons.save")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Modern Premium Styles
const styles = {
  container: {
    padding: '2rem',
    maxWidth: '1400px',
    margin: '0 auto',
    animation: 'fadeIn 0.5s ease',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    marginBottom: '2rem',
  },
  backButton: {
    padding: '0.75rem 1.5rem',
    background: '#f7fafc',
    border: 'none',
    borderRadius: '10px',
    color: '#64748b',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.3s ease',
    fontSize: '0.95rem',
  },
  title: {
    fontSize: '2rem',
    fontWeight: '700',
    color: '#1a202c',
    margin: 0,
  },

  // Premium Profile Card with Gradient
  profileCard: {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    borderRadius: '24px',
    padding: '2.5rem',
    marginBottom: '2rem',
    boxShadow: '0 20px 60px rgba(102, 126, 234, 0.3)',
    position: 'relative',
    overflow: 'hidden',
    animation: 'slideUp 0.5s ease',
  },
  profileHeader: {
    display: 'flex',
    gap: '2rem',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  avatarLarge: {
    width: '100px',
    height: '100px',
    borderRadius: '50%',
    background: 'rgba(255, 255, 255, 0.2)',
    backdropFilter: 'blur(10px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '2.5rem',
    fontWeight: '700',
    color: '#fff',
    border: '4px solid rgba(255, 255, 255, 0.3)',
    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
  },
  profileInfo: {
    flex: 1,
    minWidth: '250px',
  },
  profileName: {
    fontSize: '2rem',
    fontWeight: '700',
    color: '#fff',
    margin: '0 0 0.5rem 0',
    textShadow: '0 2px 10px rgba(0, 0, 0, 0.1)',
  },
  profileEmail: {
    fontSize: '1.1rem',
    color: 'rgba(255, 255, 255, 0.9)',
    margin: '0 0 1rem 0',
  },
  badgeGroup: {
    display: 'flex',
    gap: '0.75rem',
    flexWrap: 'wrap',
  },
  verifiedBadge: {
    background: 'rgba(72, 187, 120, 0.2)',
    backdropFilter: 'blur(10px)',
    border: '1px solid rgba(72, 187, 120, 0.4)',
    borderRadius: '20px',
    padding: '0.5rem 1rem',
    color: '#fff',
    fontWeight: '600',
    fontSize: '0.875rem',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  unverifiedBadge: {
    background: 'rgba(245, 101, 101, 0.2)',
    backdropFilter: 'blur(10px)',
    border: '1px solid rgba(245, 101, 101, 0.4)',
    borderRadius: '20px',
    padding: '0.5rem 1rem',
    color: '#fff',
    fontWeight: '600',
    fontSize: '0.875rem',
  },
  profileActions: {
    display: 'flex',
    gap: '1rem',
    flexWrap: 'wrap',
  },
  statusSelect: {
    padding: '0.75rem 1.25rem',
    borderRadius: '12px',
    border: '2px solid rgba(255, 255, 255, 0.3)',
    background: 'rgba(255, 255, 255, 0.2)',
    backdropFilter: 'blur(10px)',
    color: '#fff',
    fontWeight: '600',
    fontSize: '0.95rem',
    cursor: 'pointer',
    transition: 'all 0.3s ease',
    outline: 'none',
  },
  verifyButton: {
    padding: '0.75rem 1.5rem',
    borderRadius: '12px',
    border: 'none',
    background: 'rgba(255, 255, 255, 0.9)',
    color: '#667eea',
    fontWeight: '700',
    fontSize: '0.95rem',
    cursor: 'pointer',
    transition: 'all 0.3s ease',
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
  },

  // Modern Tab Navigation
  tabsContainer: {
    display: 'flex',
    gap: '0.5rem',
    background: '#f7fafc',
    padding: '0.5rem',
    borderRadius: '16px',
    marginBottom: '2rem',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.05)',
  },
  tab: {
    padding: '0.875rem 1.75rem',
    borderRadius: '12px',
    border: 'none',
    background: 'transparent',
    color: '#64748b',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.3s ease',
    display: 'flex',
    alignItems: 'center',
    gap: '0.625rem',
    fontSize: '0.95rem',
  },
  tabActive: {
    padding: '0.875rem 1.75rem',
    borderRadius: '12px',
    border: 'none',
    background: '#fff',
    color: '#667eea',
    fontWeight: '700',
    cursor: 'pointer',
    transition: 'all 0.3s ease',
    display: 'flex',
    alignItems: 'center',
    gap: '0.625rem',
    fontSize: '0.95rem',
    boxShadow: '0 4px 12px rgba(102, 126, 234, 0.2)',
    transform: 'translateY(-2px)',
  },

  // Content Area
  content: {
    animation: 'fadeInContent 0.5s ease',
  },
  tabContent: {
    animation: 'fadeInContent 0.4s ease',
  },

  // Premium Stats Grid
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
    gap: '1.5rem',
    marginBottom: '2rem',
  },
  statCard: {
    background: 'linear-gradient(135deg, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.85) 100%)',
    backdropFilter: 'blur(10px)',
    border: '1px solid rgba(255, 255, 255, 0.8)',
    borderRadius: '20px',
    padding: '2rem',
    display: 'flex',
    alignItems: 'center',
    gap: '1.5rem',
    transition: 'all 0.3s ease',
    cursor: 'pointer',
    boxShadow: '0 4px 16px rgba(0, 0, 0, 0.06)',
  },
  statIcon: {
    fontSize: '3rem',
    opacity: 0.9,
  },
  statValue: {
    fontSize: '2rem',
    fontWeight: '800',
    color: '#1a202c',
    marginBottom: '0.25rem',
  },
  statLabel: {
    fontSize: '0.875rem',
    color: '#64748b',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },

  // Sections
  section: {
    background: '#fff',
    borderRadius: '20px',
    padding: '2rem',
    marginBottom: '2rem',
    border: '1px solid #e2e8f0',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
  },
  sectionTitle: {
    fontSize: '1.25rem',
    fontWeight: '700',
    color: '#1a202c',
    marginBottom: '1.5rem',
    paddingBottom: '0.75rem',
    borderBottom: '2px solid #e2e8f0',
  },

  // Info Grid
  infoGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
    gap: '1.5rem',
  },
  infoItem: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  infoLabel: {
    fontSize: '0.875rem',
    fontWeight: '600',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  infoValue: {
    fontSize: '1rem',
    fontWeight: '600',
    color: '#1a202c',
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
  },
  editLink: {
    padding: '0.25rem 0.75rem',
    background: '#667eea',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    fontSize: '0.875rem',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },

  // Token Progress
  tokenProgress: {
    marginBottom: '2rem',
  },
  tokenHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '0.75rem',
  },
  tokenLabel: {
    fontSize: '1rem',
    fontWeight: '600',
    color: '#1a202c',
  },
  tokenPercentage: {
    fontSize: '1rem',
    fontWeight: '700',
    color: '#667eea',
  },
  progressBar: {
    height: '12px',
    background: '#e2e8f0',
    borderRadius: '10px',
    overflow: 'hidden',
    position: 'relative',
  },
  progressFill: {
    height: '100%',
    background: 'linear-gradient(90deg, #667eea 0%, #764ba2 100%)',
    borderRadius: '10px',
    transition: 'width 0.5s ease',
    boxShadow: '0 2px 8px rgba(102, 126, 234, 0.3)',
  },

  // Activity Log
  activityLog: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  activityItem: {
    display: 'flex',
    gap: '1rem',
    padding: '1.25rem',
    background: '#f7fafc',
    borderRadius: '12px',
    transition: 'all 0.2s ease',
    cursor: 'pointer',
  },
  activityIcon: {
    fontSize: '1.5rem',
    width: '40px',
    height: '40px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#fff',
    borderRadius: '10px',
  },
  activityContent: {
    flex: 1,
  },
  activityTitle: {
    fontSize: '1rem',
    fontWeight: '600',
    color: '#1a202c',
    marginBottom: '0.25rem',
  },
  activityMeta: {
    fontSize: '0.875rem',
    color: '#64748b',
  },
  loadingText: {
    textAlign: 'center',
    padding: '3rem',
    color: '#64748b',
    fontSize: '1.1rem',
  },

  // Modal with Glassmorphism
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0, 0, 0, 0.6)',
    backdropFilter: 'blur(8px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    animation: 'fadeIn 0.3s ease',
  },
  modal: {
    background: '#fff',
    borderRadius: '24px',
    padding: '2.5rem',
    maxWidth: '500px',
    width: '90%',
    boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
    animation: 'slideUp 0.3s ease',
  },
  modalTitle: {
    fontSize: '1.5rem',
    fontWeight: '700',
    color: '#1a202c',
    marginBottom: '1.5rem',
  },
  formGroup: {
    marginBottom: '1.5rem',
  },
  formLabel: {
    display: 'block',
    fontSize: '0.875rem',
    fontWeight: '600',
    color: '#64748b',
    marginBottom: '0.5rem',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  input: {
    width: '100%',
    padding: '0.875rem',
    borderRadius: '12px',
    border: '2px solid #e2e8f0',
    fontSize: '1rem',
    transition: 'all 0.2s ease',
    outline: 'none',
    fontFamily: 'inherit',
  },
  modalActions: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '1rem',
    marginTop: '2rem',
  },
  cancelButton: {
    padding: '0.875rem 1.75rem',
    borderRadius: '12px',
    border: 'none',
    background: '#f7fafc',
    color: '#64748b',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    fontSize: '0.95rem',
  },
  submitButton: {
    padding: '0.875rem 1.75rem',
    borderRadius: '12px',
    border: 'none',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: '#fff',
    fontWeight: '700',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    fontSize: '0.95rem',
    boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)',
  },
};

function getRoleBadge(role) {
  const base = {
    backdropFilter: 'blur(10px)',
    borderRadius: '20px',
    padding: '0.5rem 1rem',
    fontSize: '0.875rem',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.5rem',
  };

  if (role === "admin") {
    return {
      ...base,
      background: 'rgba(245, 101, 101, 0.2)',
      border: '1px solid rgba(245, 101, 101, 0.4)',
      color: '#fff'
    };
  }
  if (role === "manager") {
    return {
      ...base,
      background: 'rgba(246, 173, 85, 0.2)',
      border: '1px solid rgba(246, 173, 85, 0.4)',
      color: '#fff'
    };
  }
  return {
    ...base,
    background: 'rgba(99, 179, 237, 0.2)',
    border: '1px solid rgba(99, 179, 237, 0.4)',
    color: '#fff'
  };
}

function getStatusBadge(status) {
  const base = {
    backdropFilter: 'blur(10px)',
    borderRadius: '20px',
    padding: '0.5rem 1rem',
    fontSize: '0.875rem',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  };

  if (status === "active") {
    return {
      ...base,
      background: 'rgba(72, 187, 120, 0.2)',
      border: '1px solid rgba(72, 187, 120, 0.4)',
      color: '#fff'
    };
  }
  if (status === "suspended") {
    return {
      ...base,
      background: 'rgba(237, 137, 54, 0.2)',
      border: '1px solid rgba(237, 137, 54, 0.4)',
      color: '#fff'
    };
  }
  if (status.includes("pending")) {
    return {
      ...base,
      background: 'rgba(159, 122, 234, 0.2)',
      border: '1px solid rgba(159, 122, 234, 0.4)',
      color: '#fff'
    };
  }
  return {
    ...base,
    background: 'rgba(160, 174, 192, 0.2)',
    border: '1px solid rgba(160, 174, 192, 0.4)',
    color: '#fff'
  };
}
