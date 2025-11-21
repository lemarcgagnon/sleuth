"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Loading from "@/components/common/Loading";
import ErrorBox from "@/components/common/ErrorBox";
import { authFetch, isAuthenticated, isManager, getUser } from "@/lib/client/auth";

export default function DashboardPage() {
  const router = useRouter();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Check authentication
    if (!isAuthenticated()) {
      router.push("/login");
      return;
    }

    if (!isManager()) {
      // Regular users should go to their account page
      router.push("/account");
      return;
    }

    fetchStats();
  }, [router]);

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await authFetch("/api/admin/stats");

      if (!response.ok) {
        throw new Error("Failed to fetch statistics");
      }

      const data = await response.json();
      setStats(data);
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
    return <ErrorBox message={error} onClose={() => setError(null)} />;
  }

  const avgMessagesPerUser =
    stats?.users.total > 0
      ? (stats?.messages.total / stats?.users.total).toFixed(1)
      : 0;

  const activeUserRate =
    stats?.users.total > 0
      ? ((stats?.users.active / stats?.users.total) * 100).toFixed(1)
      : 0;

  const user = getUser();
  const dashboardTitle = user?.role === "admin" ? "Admin Dashboard" : "Manager Dashboard";

  return (
    <div>
      {/* Header with Quick Actions */}
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>{dashboardTitle}</h1>
          <p style={styles.subtitle}>
            Welcome back! Here's what's happening with your application.
          </p>
        </div>
        <div style={styles.quickActions}>
          <button
            onClick={() => router.push("/dashboard/users")}
            style={styles.actionButton}
          >
            + Add User
          </button>
          <button
            onClick={() => router.push("/dashboard/conversations")}
            style={styles.actionButton}
          >
            📊 View All
          </button>
          {user?.role === "admin" && (
            <button
              onClick={() => router.push("/dashboard/companies")}
              style={{ ...styles.actionButton, backgroundColor: "#805ad5" }}
            >
              🏢 Manage Companies
            </button>
          )}
          <button onClick={fetchStats} style={styles.refreshButton}>
            🔄 Refresh
          </button>
        </div>
      </div>

      {/* Main Stats Grid */}
      <div style={styles.grid}>
        <div style={{ ...styles.card, ...styles.cardPrimary }}>
          <div style={styles.cardIcon}>👥</div>
          <div style={styles.cardContent}>
            <h3 style={styles.cardTitle}>Total Users</h3>
            <p style={styles.cardValue}>{stats?.users.total || 0}</p>
            <p style={styles.cardLabel}>
              +{stats?.users.newThisMonth || 0} new this month
            </p>
            <div style={styles.cardProgress}>
              <div
                style={{
                  ...styles.cardProgressBar,
                  width: `${Math.min(
                    ((stats?.users.newThisMonth || 0) /
                      Math.max(stats?.users.total || 1, 1)) *
                    100,
                    100
                  )}%`,
                  backgroundColor: "#667eea",
                }}
              />
            </div>
          </div>
        </div>

        <div style={{ ...styles.card, ...styles.cardSuccess }}>
          <div style={styles.cardIcon}>✓</div>
          <div style={styles.cardContent}>
            <h3 style={styles.cardTitle}>Active Users</h3>
            <p style={styles.cardValue}>{stats?.users.active || 0}</p>
            <p style={styles.cardLabel}>{activeUserRate}% active rate</p>
            <div style={styles.cardProgress}>
              <div
                style={{
                  ...styles.cardProgressBar,
                  width: `${activeUserRate}%`,
                  backgroundColor: "#48bb78",
                }}
              />
            </div>
          </div>
        </div>

        <div style={{ ...styles.card, ...styles.cardWarning }}>
          <div style={styles.cardIcon}>💬</div>
          <div style={styles.cardContent}>
            <h3 style={styles.cardTitle}>Conversations</h3>
            <p style={styles.cardValue}>{stats?.conversations.total || 0}</p>
            <p style={styles.cardLabel}>
              +{stats?.conversations.thisMonth || 0} this month
            </p>
            <div style={styles.cardProgress}>
              <div
                style={{
                  ...styles.cardProgressBar,
                  width: `${Math.min(
                    ((stats?.conversations.thisMonth || 0) /
                      Math.max(stats?.conversations.total || 1, 1)) *
                    100,
                    100
                  )}%`,
                  backgroundColor: "#ed8936",
                }}
              />
            </div>
          </div>
        </div>

        <div style={{ ...styles.card, ...styles.cardInfo }}>
          <div style={styles.cardIcon}>💭</div>
          <div style={styles.cardContent}>
            <h3 style={styles.cardTitle}>Messages</h3>
            <p style={styles.cardValue}>{stats?.messages.total || 0}</p>
            <p style={styles.cardLabel}>
              +{stats?.messages.thisMonth || 0} this month
            </p>
            <div style={styles.cardProgress}>
              <div
                style={{
                  ...styles.cardProgressBar,
                  width: `${Math.min(
                    ((stats?.messages.thisMonth || 0) /
                      Math.max(stats?.messages.total || 1, 1)) *
                    100,
                    100
                  )}%`,
                  backgroundColor: "#4299e1",
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Admin: Companies Stats */}
      {user?.role === "admin" && stats?.companies && (
        <div style={{ ...styles.grid, gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))" }}>
          <div style={{ ...styles.card, borderLeftColor: "#805ad5" }}>
            <div style={styles.cardIcon}>🏢</div>
            <div style={styles.cardContent}>
              <h3 style={styles.cardTitle}>Total Companies</h3>
              <p style={styles.cardValue}>{stats.companies.total || 0}</p>
              <p style={styles.cardLabel}>
                +{stats.companies.newThisMonth || 0} new this month
              </p>
              <div style={styles.cardProgress}>
                <div
                  style={{
                    ...styles.cardProgressBar,
                    width: `${Math.min(
                      ((stats.companies.newThisMonth || 0) /
                        Math.max(stats.companies.total || 1, 1)) *
                      100,
                      100
                    )}%`,
                    backgroundColor: "#805ad5",
                  }}
                />
              </div>
            </div>
          </div>

          <div style={{ ...styles.card, borderLeftColor: "#38a169" }}>
            <div style={styles.cardIcon}>✅</div>
            <div style={styles.cardContent}>
              <h3 style={styles.cardTitle}>Active Companies</h3>
              <p style={styles.cardValue}>{stats.companies.active || 0}</p>
              <p style={styles.cardLabel}>
                {stats.companies.total > 0
                  ? ((stats.companies.active / stats.companies.total) * 100).toFixed(1)
                  : 0}
                % active rate
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Engagement Metrics */}
      <div style={styles.metricsGrid}>
        <div style={styles.metricCard}>
          <div style={styles.metricHeader}>
            <span style={styles.metricIcon}>📊</span>
            <h3 style={styles.metricTitle}>Avg Messages/User</h3>
          </div>
          <p style={styles.metricValue}>{avgMessagesPerUser}</p>
          <p style={styles.metricDescription}>
            Total: {stats?.messages.total || 0} messages
          </p>
        </div>

        <div style={styles.metricCard}>
          <div style={styles.metricHeader}>
            <span style={styles.metricIcon}>👤</span>
            <h3 style={styles.metricTitle}>User Types</h3>
          </div>
          <p style={styles.metricValue}>
            {stats?.users.admins || 0} / {(stats?.users.total || 0) - (stats?.users.admins || 0)}
          </p>
          <p style={styles.metricDescription}>Admins / Regular Users</p>
        </div>

        <div style={styles.metricCard}>
          <div style={styles.metricHeader}>
            <span style={styles.metricIcon}>💬</span>
            <h3 style={styles.metricTitle}>Message Types</h3>
          </div>
          <p style={styles.metricValue}>
            {stats?.messages.userMessages || 0} / {stats?.messages.assistantMessages || 0}
          </p>
          <p style={styles.metricDescription}>User / Assistant</p>
        </div>

        <div style={styles.metricCard}>
          <div style={styles.metricHeader}>
            <span style={styles.metricIcon}>📈</span>
            <h3 style={styles.metricTitle}>Growth Rate</h3>
          </div>
          <p style={styles.metricValue}>
            {stats?.users.total > 0
              ? (
                ((stats?.users.newThisMonth || 0) /
                  (stats?.users.total || 1)) *
                100
              ).toFixed(1)
              : 0}
            %
          </p>
          <p style={styles.metricDescription}>Monthly user growth</p>
        </div>
      </div>

      {/* Admin: Users by Company */}
      {user?.role === "admin" && stats?.usersByCompany && stats.usersByCompany.length > 0 && (
        <div style={styles.section}>
          <h2 style={styles.sectionTitle}>Users by Company</h2>
          <div style={styles.table}>
            <div style={styles.tableHeader}>
              <div style={styles.tableHeaderCell}>Company</div>
              <div style={styles.tableHeaderCell}>User Count</div>
              <div style={styles.tableHeaderCell}>% of Total</div>
            </div>
            {stats.usersByCompany.map((company, index) => (
              <div key={index} style={styles.tableRow}>
                <div style={styles.tableCell}>
                  <div style={{ fontWeight: "600" }}>{company.name}</div>
                </div>
                <div style={styles.tableCell}>{company.count}</div>
                <div style={styles.tableCell}>
                  {((company.count / (stats.users.total || 1)) * 100).toFixed(1)}%
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {stats?.topUsers && stats.topUsers.length > 0 && (
        <div style={styles.section}>
          <h2 style={styles.sectionTitle}>Top Active Users</h2>
          <div style={styles.table}>
            <div style={styles.tableHeader}>
              <div style={styles.tableHeaderCell}>User</div>
              <div style={styles.tableHeaderCell}>Messages</div>
              <div style={styles.tableHeaderCell}>Conversations</div>
            </div>
            {stats.topUsers.map((user, index) => (
              <div key={index} style={styles.tableRow}>
                <div style={styles.tableCell}>
                  <div style={styles.userInfo}>
                    <div style={styles.userAvatar}>
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div style={styles.userName}>{user.name}</div>
                      <div style={styles.userEmail}>{user.email}</div>
                    </div>
                  </div>
                </div>
                <div style={styles.tableCell}>{user.totalMessages || 0}</div>
                <div style={styles.tableCell}>
                  {user.totalConversations || 0}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {stats?.recentActivity && stats.recentActivity.length > 0 && (
        <div style={styles.section}>
          <h2 style={styles.sectionTitle}>Recent Activity</h2>
          <div style={styles.activityList}>
            {stats.recentActivity.map((conv, index) => (
              <div key={index} style={styles.activityItem}>
                <div style={styles.activityDot} />
                <div style={styles.activityContent}>
                  <div style={styles.activityTitle}>{conv.name}</div>
                  <div style={styles.activityMeta}>
                    {conv.userId?.name || "Unknown User"} •{" "}
                    {new Date(conv.lastMessageAt).toLocaleString()}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: "2rem",
    flexWrap: "wrap",
    gap: "1rem",
  },
  title: {
    fontSize: "2rem",
    fontWeight: "700",
    color: "#1a202c",
    margin: "0 0 0.5rem 0",
  },
  subtitle: {
    fontSize: "1rem",
    color: "#718096",
  },
  quickActions: {
    display: "flex",
    gap: "0.75rem",
    flexWrap: "wrap",
  },
  actionButton: {
    padding: "0.75rem 1.5rem",
    fontSize: "0.95rem",
    fontWeight: "600",
    color: "#ffffff",
    backgroundColor: "#667eea",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    transition: "all 0.2s",
    boxShadow: "0 2px 4px rgba(102, 126, 234, 0.2)",
  },
  refreshButton: {
    padding: "0.75rem 1.5rem",
    fontSize: "0.95rem",
    fontWeight: "600",
    color: "#4a5568",
    backgroundColor: "#e2e8f0",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    transition: "all 0.2s",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
    gap: "1.5rem",
    marginBottom: "2rem",
  },
  card: {
    backgroundColor: "#ffffff",
    padding: "1.5rem",
    borderRadius: "12px",
    boxShadow: "0 1px 3px rgba(0, 0, 0, 0.1)",
    display: "flex",
    gap: "1rem",
    alignItems: "flex-start",
    borderLeft: "4px solid transparent",
    transition: "all 0.3s",
  },
  cardPrimary: {
    borderLeftColor: "#667eea",
  },
  cardSuccess: {
    borderLeftColor: "#48bb78",
  },
  cardWarning: {
    borderLeftColor: "#ed8936",
  },
  cardInfo: {
    borderLeftColor: "#4299e1",
  },
  cardIcon: {
    fontSize: "2.5rem",
    lineHeight: 1,
  },
  cardContent: {
    flex: 1,
  },
  cardTitle: {
    fontSize: "0.875rem",
    fontWeight: "600",
    color: "#718096",
    margin: "0 0 0.5rem 0",
    textTransform: "uppercase",
    letterSpacing: "0.05em",
  },
  cardValue: {
    fontSize: "2.5rem",
    fontWeight: "700",
    color: "#1a202c",
    margin: "0 0 0.5rem 0",
  },
  cardLabel: {
    fontSize: "0.875rem",
    color: "#a0aec0",
    margin: "0 0 0.75rem 0",
  },
  cardProgress: {
    width: "100%",
    height: "6px",
    backgroundColor: "#e2e8f0",
    borderRadius: "3px",
    overflow: "hidden",
  },
  cardProgressBar: {
    height: "100%",
    transition: "width 0.5s ease",
    borderRadius: "3px",
  },
  metricsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
    gap: "1rem",
    marginBottom: "2rem",
  },
  metricCard: {
    backgroundColor: "#f7fafc",
    padding: "1.25rem",
    borderRadius: "10px",
    border: "2px solid #e2e8f0",
  },
  metricHeader: {
    display: "flex",
    alignItems: "center",
    gap: "0.5rem",
    marginBottom: "0.75rem",
  },
  metricIcon: {
    fontSize: "1.25rem",
  },
  metricTitle: {
    fontSize: "0.875rem",
    fontWeight: "600",
    color: "#4a5568",
    margin: 0,
  },
  metricValue: {
    fontSize: "1.75rem",
    fontWeight: "700",
    color: "#1a202c",
    margin: "0 0 0.25rem 0",
  },
  metricDescription: {
    fontSize: "0.875rem",
    color: "#718096",
    margin: 0,
  },
  section: {
    backgroundColor: "#ffffff",
    padding: "1.5rem",
    borderRadius: "12px",
    boxShadow: "0 1px 3px rgba(0, 0, 0, 0.1)",
    marginBottom: "2rem",
  },
  sectionTitle: {
    fontSize: "1.25rem",
    fontWeight: "600",
    color: "#1a202c",
    marginBottom: "1rem",
  },
  table: {
    display: "flex",
    flexDirection: "column",
    gap: "0.5rem",
  },
  tableHeader: {
    display: "grid",
    gridTemplateColumns: "2fr 1fr 1fr",
    gap: "1rem",
    padding: "0.75rem",
    backgroundColor: "#f7fafc",
    borderRadius: "6px",
    fontSize: "0.875rem",
    fontWeight: "600",
    color: "#4a5568",
    textTransform: "uppercase",
    letterSpacing: "0.05em",
  },
  tableHeaderCell: {},
  tableRow: {
    display: "grid",
    gridTemplateColumns: "2fr 1fr 1fr",
    gap: "1rem",
    padding: "0.75rem",
    borderBottom: "1px solid #e2e8f0",
    alignItems: "center",
  },
  tableCell: {
    fontSize: "0.95rem",
    color: "#1a202c",
  },
  userInfo: {
    display: "flex",
    alignItems: "center",
    gap: "0.75rem",
  },
  userAvatar: {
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
  userName: {
    fontSize: "0.95rem",
    fontWeight: "600",
    color: "#1a202c",
  },
  userEmail: {
    fontSize: "0.875rem",
    color: "#718096",
  },
  activityList: {
    display: "flex",
    flexDirection: "column",
    gap: "1rem",
  },
  activityItem: {
    display: "flex",
    gap: "1rem",
    alignItems: "flex-start",
  },
  activityDot: {
    width: "10px",
    height: "10px",
    borderRadius: "50%",
    backgroundColor: "#667eea",
    marginTop: "0.25rem",
    flexShrink: 0,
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
};
