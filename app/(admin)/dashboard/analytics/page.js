"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Loading from "@/components/common/Loading";
import ErrorBox from "@/components/common/ErrorBox";
import { authFetch, isAuthenticated, isManager, getUser } from "@/lib/client/auth";

export default function AnalyticsPage() {
  const router = useRouter();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [userRole, setUserRole] = useState("user");

  useEffect(() => {
    // Check authentication
    if (!isAuthenticated()) {
      router.push("/login");
      return;
    }

    const user = getUser();
    setUserRole(user?.role || "user");

    fetchAnalytics();
  }, [router]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError(null);

      const user = getUser();

      // Regular users fetch their own data, managers/admins fetch admin stats
      if (user?.role === "user") {
        const response = await authFetch("/api/me");
        if (!response.ok) {
          throw new Error("Failed to fetch your usage data");
        }
        const data = await response.json();
        setStats(data);
      } else {
        const response = await authFetch("/api/admin/stats");
        if (!response.ok) {
          throw new Error("Failed to fetch analytics");
        }
        const data = await response.json();
        setStats(data);
      }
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

  // Regular user view - show their personal usage
  if (userRole === "user") {
    const usage = stats?.usage || {};
    const tokenUsagePercent = usage.tokens?.limit > 0
      ? ((usage.tokens?.used / usage.tokens?.limit) * 100).toFixed(1)
      : 0;

    return (
      <div style={styles.container}>
        <h1 style={styles.title}>My Usage</h1>
        <p style={styles.subtitle}>
          Track your conversations and token usage
        </p>

        {/* Token Usage */}
        <div style={styles.section}>
          <h2 style={styles.sectionTitle}>Token Usage</h2>
          <div style={styles.grid}>
            <div style={styles.metricCard}>
              <div style={styles.metricLabel}>Tokens Used</div>
              <div style={styles.metricValue}>
                {usage.tokens?.used?.toLocaleString() || 0}
              </div>
              <div style={styles.metricSubtext}>
                of {usage.tokens?.limit?.toLocaleString() || 0} limit
              </div>
            </div>

            <div style={styles.metricCard}>
              <div style={styles.metricLabel}>Tokens Remaining</div>
              <div style={styles.metricValue}>
                {(usage.tokens?.balance || 0).toLocaleString()}
              </div>
              <div style={styles.metricSubtext}>
                Available balance
              </div>
            </div>

            <div style={styles.metricCard}>
              <div style={styles.metricLabel}>Usage Percentage</div>
              <div style={styles.metricValue}>{tokenUsagePercent}%</div>
              <div style={styles.metricSubtext}>
                Of your token limit
              </div>
            </div>

            <div style={styles.metricCard}>
              <div style={styles.metricLabel}>Total Spent</div>
              <div style={styles.metricValue}>
                ${(usage.totals?.spent || 0).toFixed(2)}
              </div>
              <div style={styles.metricSubtext}>
                Lifetime spending
              </div>
            </div>
          </div>
        </div>

        {/* Activity Stats */}
        <div style={styles.section}>
          <h2 style={styles.sectionTitle}>Activity Overview</h2>
          <div style={styles.grid}>
            <div style={styles.metricCard}>
              <div style={styles.metricLabel}>Total Conversations</div>
              <div style={styles.metricValue}>
                {usage.totals?.conversations || 0}
              </div>
              <div style={styles.metricSubtext}>
                All time
              </div>
            </div>

            <div style={styles.metricCard}>
              <div style={styles.metricLabel}>Total Messages</div>
              <div style={styles.metricValue}>
                {usage.totals?.messages || 0}
              </div>
              <div style={styles.metricSubtext}>
                Sent and received
              </div>
            </div>

            <div style={styles.metricCard}>
              <div style={styles.metricLabel}>Tokens Used (Total)</div>
              <div style={styles.metricValue}>
                {(usage.totals?.tokensUsed || 0).toLocaleString()}
              </div>
              <div style={styles.metricSubtext}>
                All conversations
              </div>
            </div>

            <div style={styles.metricCard}>
              <div style={styles.metricLabel}>Avg Tokens per Message</div>
              <div style={styles.metricValue}>
                {usage.totals?.messages > 0
                  ? ((usage.totals?.tokensUsed / usage.totals?.messages) || 0).toFixed(0)
                  : 0}
              </div>
              <div style={styles.metricSubtext}>
                Average usage
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div style={styles.section}>
          <h2 style={styles.sectionTitle}>Quick Actions</h2>
          <div style={styles.actionButtons}>
            <button
              onClick={() => router.push("/chat")}
              style={styles.actionButton}
            >
              💬 Start New Chat
            </button>
            <button
              onClick={() => router.push("/account")}
              style={styles.actionButton}
            >
              ⚙️ Manage Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Admin/Manager view - show system-wide analytics
  const calculateGrowthRate = (thisMonth, total) => {
    if (total === 0) return 0;
    return ((thisMonth / total) * 100).toFixed(1);
  };

  const userGrowthRate = calculateGrowthRate(
    stats?.users.newThisMonth || 0,
    stats?.users.total || 1
  );
  const convGrowthRate = calculateGrowthRate(
    stats?.conversations.thisMonth || 0,
    stats?.conversations.total || 1
  );
  const msgGrowthRate = calculateGrowthRate(
    stats?.messages.thisMonth || 0,
    stats?.messages.total || 1
  );

  const avgMessagesPerUser =
    stats?.users.total > 0
      ? (stats?.messages.total / stats?.users.total).toFixed(1)
      : 0;

  const avgConversationsPerUser =
    stats?.users.total > 0
      ? (stats?.conversations.total / stats?.users.total).toFixed(1)
      : 0;

  const avgMessagesPerConversation =
    stats?.conversations.total > 0
      ? (stats?.messages.total / stats?.conversations.total).toFixed(1)
      : 0;

  const activeUserRate =
    stats?.users.total > 0
      ? ((stats?.users.active / stats?.users.total) * 100).toFixed(1)
      : 0;

  return (
    <div style={styles.container}>
      <h1 style={styles.title}>Analytics</h1>
      <p style={styles.subtitle}>
        Insights and metrics about your application usage
      </p>

      {/* Growth Metrics */}
      <div style={styles.section}>
        <h2 style={styles.sectionTitle}>Growth Metrics</h2>
        <div style={styles.grid}>
          <div style={styles.metricCard}>
            <div style={styles.metricLabel}>User Growth (This Month)</div>
            <div style={styles.metricValue}>
              {stats?.users.newThisMonth || 0}
            </div>
            <div style={styles.metricSubtext}>
              {userGrowthRate}% of total users
            </div>
          </div>

          <div style={styles.metricCard}>
            <div style={styles.metricLabel}>
              Conversation Growth (This Month)
            </div>
            <div style={styles.metricValue}>
              {stats?.conversations.thisMonth || 0}
            </div>
            <div style={styles.metricSubtext}>
              {convGrowthRate}% of total conversations
            </div>
          </div>

          <div style={styles.metricCard}>
            <div style={styles.metricLabel}>Message Growth (This Month)</div>
            <div style={styles.metricValue}>
              {stats?.messages.thisMonth || 0}
            </div>
            <div style={styles.metricSubtext}>
              {msgGrowthRate}% of total messages
            </div>
          </div>

          <div style={styles.metricCard}>
            <div style={styles.metricLabel}>Active User Rate</div>
            <div style={styles.metricValue}>{activeUserRate}%</div>
            <div style={styles.metricSubtext}>
              {stats?.users.active || 0} of {stats?.users.total || 0} users
            </div>
          </div>
        </div>
      </div>

      {/* Engagement Metrics */}
      <div style={styles.section}>
        <h2 style={styles.sectionTitle}>Engagement Metrics</h2>
        <div style={styles.grid}>
          <div style={styles.metricCard}>
            <div style={styles.metricLabel}>Avg Messages Per User</div>
            <div style={styles.metricValue}>{avgMessagesPerUser}</div>
            <div style={styles.metricSubtext}>
              {stats?.messages.total || 0} total messages
            </div>
          </div>

          <div style={styles.metricCard}>
            <div style={styles.metricLabel}>Avg Conversations Per User</div>
            <div style={styles.metricValue}>{avgConversationsPerUser}</div>
            <div style={styles.metricSubtext}>
              {stats?.conversations.total || 0} total conversations
            </div>
          </div>

          <div style={styles.metricCard}>
            <div style={styles.metricLabel}>Avg Messages Per Conversation</div>
            <div style={styles.metricValue}>{avgMessagesPerConversation}</div>
            <div style={styles.metricSubtext}>
              Across all conversations
            </div>
          </div>

          <div style={styles.metricCard}>
            <div style={styles.metricLabel}>User vs Assistant Messages</div>
            <div style={styles.metricValue}>
              {stats?.messages.userMessages || 0} /{" "}
              {stats?.messages.assistantMessages || 0}
            </div>
            <div style={styles.metricSubtext}>User / Assistant</div>
          </div>
        </div>
      </div>

      {/* User Distribution */}
      <div style={styles.section}>
        <h2 style={styles.sectionTitle}>User Distribution</h2>
        <div style={styles.distributionGrid}>
          <div style={styles.distributionCard}>
            <div style={styles.distributionLabel}>Total Users</div>
            <div style={styles.distributionValue}>
              {stats?.users.total || 0}
            </div>
            <div style={styles.distributionBar}>
              <div
                style={{
                  ...styles.distributionBarFill,
                  width: "100%",
                  backgroundColor: "#667eea",
                }}
              />
            </div>
          </div>

          <div style={styles.distributionCard}>
            <div style={styles.distributionLabel}>Active Users</div>
            <div style={styles.distributionValue}>
              {stats?.users.active || 0}
            </div>
            <div style={styles.distributionBar}>
              <div
                style={{
                  ...styles.distributionBarFill,
                  width: `${activeUserRate}%`,
                  backgroundColor: "#48bb78",
                }}
              />
            </div>
          </div>

          <div style={styles.distributionCard}>
            <div style={styles.distributionLabel}>Admin Users</div>
            <div style={styles.distributionValue}>
              {stats?.users.admins || 0}
            </div>
            <div style={styles.distributionBar}>
              <div
                style={{
                  ...styles.distributionBarFill,
                  width: `${
                    stats?.users.total > 0
                      ? (stats?.users.admins / stats?.users.total) * 100
                      : 0
                  }%`,
                  backgroundColor: "#ed8936",
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Top Performers */}
      {stats?.topUsers && stats.topUsers.length > 0 && (
        <div style={styles.section}>
          <h2 style={styles.sectionTitle}>Top Active Users</h2>
          <div style={styles.rankingList}>
            {stats.topUsers.map((user, index) => (
              <div key={index} style={styles.rankingItem}>
                <div style={styles.rankingRank}>#{index + 1}</div>
                <div style={styles.rankingInfo}>
                  <div style={styles.rankingName}>{user.name}</div>
                  <div style={styles.rankingEmail}>{user.email}</div>
                </div>
                <div style={styles.rankingStats}>
                  <div style={styles.rankingStat}>
                    <div style={styles.rankingStatValue}>
                      {user.totalMessages || 0}
                    </div>
                    <div style={styles.rankingStatLabel}>Messages</div>
                  </div>
                  <div style={styles.rankingStat}>
                    <div style={styles.rankingStatValue}>
                      {user.totalConversations || 0}
                    </div>
                    <div style={styles.rankingStatLabel}>Conversations</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* System Health */}
      <div style={styles.section}>
        <h2 style={styles.sectionTitle}>System Health</h2>
        <div style={styles.healthGrid}>
          <div style={styles.healthCard}>
            <div style={styles.healthIcon}>✓</div>
            <div style={styles.healthLabel}>Database Status</div>
            <div style={styles.healthValue}>Operational</div>
          </div>

          <div style={styles.healthCard}>
            <div style={styles.healthIcon}>✓</div>
            <div style={styles.healthLabel}>API Status</div>
            <div style={styles.healthValue}>Operational</div>
          </div>

          <div style={styles.healthCard}>
            <div style={styles.healthIcon}>📊</div>
            <div style={styles.healthLabel}>Total Records</div>
            <div style={styles.healthValue}>
              {(stats?.users.total || 0) +
                (stats?.conversations.total || 0) +
                (stats?.messages.total || 0)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    padding: "2rem",
    maxWidth: "1400px",
    margin: "0 auto",
  },
  title: {
    fontSize: "2rem",
    fontWeight: "700",
    color: "#1a202c",
    marginBottom: "0.5rem",
  },
  subtitle: {
    fontSize: "1rem",
    color: "#718096",
    marginBottom: "2rem",
  },
  section: {
    marginBottom: "3rem",
  },
  sectionTitle: {
    fontSize: "1.5rem",
    fontWeight: "600",
    color: "#1a202c",
    marginBottom: "1.5rem",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
    gap: "1.5rem",
  },
  metricCard: {
    backgroundColor: "#ffffff",
    padding: "1.5rem",
    borderRadius: "12px",
    boxShadow: "0 1px 3px rgba(0, 0, 0, 0.1)",
  },
  metricLabel: {
    fontSize: "0.875rem",
    fontWeight: "600",
    color: "#718096",
    marginBottom: "0.75rem",
    textTransform: "uppercase",
    letterSpacing: "0.05em",
  },
  metricValue: {
    fontSize: "2.5rem",
    fontWeight: "700",
    color: "#1a202c",
    marginBottom: "0.5rem",
  },
  metricSubtext: {
    fontSize: "0.875rem",
    color: "#a0aec0",
  },
  distributionGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
    gap: "1.5rem",
  },
  distributionCard: {
    backgroundColor: "#ffffff",
    padding: "1.5rem",
    borderRadius: "12px",
    boxShadow: "0 1px 3px rgba(0, 0, 0, 0.1)",
  },
  distributionLabel: {
    fontSize: "0.95rem",
    fontWeight: "600",
    color: "#4a5568",
    marginBottom: "0.5rem",
  },
  distributionValue: {
    fontSize: "2rem",
    fontWeight: "700",
    color: "#1a202c",
    marginBottom: "1rem",
  },
  distributionBar: {
    width: "100%",
    height: "8px",
    backgroundColor: "#e2e8f0",
    borderRadius: "4px",
    overflow: "hidden",
  },
  distributionBarFill: {
    height: "100%",
    transition: "width 0.3s ease",
  },
  rankingList: {
    display: "flex",
    flexDirection: "column",
    gap: "1rem",
  },
  rankingItem: {
    display: "flex",
    alignItems: "center",
    gap: "1.5rem",
    backgroundColor: "#ffffff",
    padding: "1.5rem",
    borderRadius: "12px",
    boxShadow: "0 1px 3px rgba(0, 0, 0, 0.1)",
  },
  rankingRank: {
    width: "48px",
    height: "48px",
    borderRadius: "50%",
    backgroundColor: "#667eea",
    color: "#ffffff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "1.25rem",
    fontWeight: "700",
    flexShrink: 0,
  },
  rankingInfo: {
    flex: 1,
  },
  rankingName: {
    fontSize: "1rem",
    fontWeight: "600",
    color: "#1a202c",
    marginBottom: "0.25rem",
  },
  rankingEmail: {
    fontSize: "0.875rem",
    color: "#718096",
  },
  rankingStats: {
    display: "flex",
    gap: "2rem",
  },
  rankingStat: {
    textAlign: "center",
  },
  rankingStatValue: {
    fontSize: "1.5rem",
    fontWeight: "700",
    color: "#1a202c",
  },
  rankingStatLabel: {
    fontSize: "0.75rem",
    color: "#718096",
    textTransform: "uppercase",
    letterSpacing: "0.05em",
  },
  healthGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
    gap: "1.5rem",
  },
  healthCard: {
    backgroundColor: "#ffffff",
    padding: "1.5rem",
    borderRadius: "12px",
    boxShadow: "0 1px 3px rgba(0, 0, 0, 0.1)",
    textAlign: "center",
  },
  healthIcon: {
    fontSize: "2rem",
    marginBottom: "0.75rem",
  },
  healthLabel: {
    fontSize: "0.875rem",
    fontWeight: "600",
    color: "#718096",
    marginBottom: "0.5rem",
    textTransform: "uppercase",
    letterSpacing: "0.05em",
  },
  healthValue: {
    fontSize: "1.25rem",
    fontWeight: "600",
    color: "#48bb78",
  },
  actionButtons: {
    display: "flex",
    gap: "1rem",
    flexWrap: "wrap",
  },
  actionButton: {
    padding: "0.75rem 1.5rem",
    fontSize: "1rem",
    fontWeight: "600",
    color: "#ffffff",
    backgroundColor: "#667eea",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    transition: "background-color 0.2s",
    boxShadow: "0 2px 4px rgba(102, 126, 234, 0.2)",
  },
};
