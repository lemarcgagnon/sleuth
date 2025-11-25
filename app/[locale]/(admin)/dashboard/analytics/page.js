"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";
import Loading from "@/components/common/Loading";
import ErrorBox from "@/components/common/ErrorBox";
import { authFetch, isAuthenticated, isManager, getUser } from "@/lib/client/auth";

export default function AnalyticsPage() {
  const t = useTranslations("dashboard");
  const locale = useLocale();
  const router = useRouter();

  // UI State
  const [ui, setUI] = useState({
    loading: true,
    error: null
  });

  // Data State
  const [data, setData] = useState({
    stats: {},
    chartData: []
  });

  // Filters
  const [timeRange, setTimeRange] = useState('week');
  const [userRole, setUserRole] = useState("user");

  useEffect(() => {
    // Check authentication
    if (!isAuthenticated()) {
      router.push(`/${locale}/login`);
      return;
    }

    const user = getUser();
    setUserRole(user?.role || "user");

    fetchAnalytics();
  }, [router]);

  const fetchAnalytics = async () => {
    try {
      setUI(prev => ({ ...prev, loading: true, error: null }));

      const user = getUser();

      // Regular users fetch their own data, managers/admins fetch admin stats
      if (user?.role === "user") {
        const response = await authFetch("/api/me");
        if (!response.ok) {
          throw new Error(t("error.fetch_your_usage"));
        }
        const responseData = await response.json();
        setData(prev => ({ ...prev, stats: responseData }));
      } else {
        const response = await authFetch("/api/admin/stats");
        if (!response.ok) {
          throw new Error(t("error.fetch_analytics"));
        }
        const responseData = await response.json();
        setData(prev => ({ ...prev, stats: responseData }));
      }
    } catch (err) {
      setUI(prev => ({ ...prev, error: err.message }));
    } finally {
      setUI(prev => ({ ...prev, loading: false }));
    }
  };

  if (ui.loading) {
    return <Loading />;
  }

  if (ui.error) {
    return <ErrorBox message={ui.error} onClose={() => setUI(prev => ({ ...prev, error: null }))} />;
  }

  // Regular user view - show their personal usage
  if (userRole === "user") {
    const usage = data.stats?.usage || {};
    const tokenUsagePercent = usage.tokens?.limit > 0
      ? ((usage.tokens?.used / usage.tokens?.limit) * 100).toFixed(1)
      : 0;

    return (
      <div style={styles.container}>
        <h1 style={styles.title}>{t("analytics.my_usage")}</h1>
        <p style={styles.subtitle}>
          {t("analytics.my_usage_subtitle")}
        </p>

        {/* Token Usage */}
        <div style={styles.section}>
          <h2 style={styles.sectionTitle}>{t("analytics.token_usage")}</h2>
          <div style={styles.grid}>
            <div style={styles.metricCard}>
              <div style={styles.metricLabel}>{t("analytics.tokens_used")}</div>
              <div style={styles.metricValue}>
                {usage.tokens?.used?.toLocaleString() || 0}
              </div>
              <div style={styles.metricSubtext}>
                {t("analytics.of_limit", { limit: usage.tokens?.limit?.toLocaleString() || 0 })}
              </div>
            </div>

            <div style={styles.metricCard}>
              <div style={styles.metricLabel}>{t("analytics.tokens_remaining")}</div>
              <div style={styles.metricValue}>
                {(usage.tokens?.balance || 0).toLocaleString()}
              </div>
              <div style={styles.metricSubtext}>
                {t("analytics.available_balance")}
              </div>
            </div>

            <div style={styles.metricCard}>
              <div style={styles.metricLabel}>{t("analytics.usage_percentage")}</div>
              <div style={styles.metricValue}>{tokenUsagePercent}%</div>
              <div style={styles.metricSubtext}>
                {t("analytics.of_token_limit")}
              </div>
            </div>

            <div style={styles.metricCard}>
              <div style={styles.metricLabel}>{t("analytics.total_spent")}</div>
              <div style={styles.metricValue}>
                ${(usage.totals?.spent || 0).toFixed(2)}
              </div>
              <div style={styles.metricSubtext}>
                {t("analytics.lifetime_spending")}
              </div>
            </div>
          </div>
        </div>

        {/* Activity Stats */}
        <div style={styles.section}>
          <h2 style={styles.sectionTitle}>{t("analytics.activity_overview")}</h2>
          <div style={styles.grid}>
            <div style={styles.metricCard}>
              <div style={styles.metricLabel}>{t("analytics.total_conversations")}</div>
              <div style={styles.metricValue}>
                {usage.totals?.conversations || 0}
              </div>
              <div style={styles.metricSubtext}>
                {t("analytics.all_time")}
              </div>
            </div>

            <div style={styles.metricCard}>
              <div style={styles.metricLabel}>{t("analytics.total_messages")}</div>
              <div style={styles.metricValue}>
                {usage.totals?.messages || 0}
              </div>
              <div style={styles.metricSubtext}>
                {t("analytics.sent_received")}
              </div>
            </div>

            <div style={styles.metricCard}>
              <div style={styles.metricLabel}>{t("analytics.tokens_used_total")}</div>
              <div style={styles.metricValue}>
                {(usage.totals?.tokensUsed || 0).toLocaleString()}
              </div>
              <div style={styles.metricSubtext}>
                {t("analytics.all_conversations")}
              </div>
            </div>

            <div style={styles.metricCard}>
              <div style={styles.metricLabel}>{t("analytics.avg_tokens_per_message")}</div>
              <div style={styles.metricValue}>
                {usage.totals?.messages > 0
                  ? ((usage.totals?.tokensUsed / usage.totals?.messages) || 0).toFixed(0)
                  : 0}
              </div>
              <div style={styles.metricSubtext}>
                {t("analytics.average_usage")}
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div style={styles.section}>
          <h2 style={styles.sectionTitle}>{t("analytics.quick_actions")}</h2>
          <div style={styles.actionButtons}>
            <button
              onClick={() => router.push(`/${locale}/chat`)}
              style={styles.actionButton}
            >
              {t("analytics.start_new_chat")}
            </button>
            <button
              onClick={() => router.push(`/${locale}/account`)}
              style={styles.actionButton}
            >
              {t("analytics.manage_account")}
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
    data.stats?.users.newThisMonth || 0,
    data.stats?.users.total || 1
  );
  const convGrowthRate = calculateGrowthRate(
    data.stats?.conversations.thisMonth || 0,
    data.stats?.conversations.total || 1
  );
  const msgGrowthRate = calculateGrowthRate(
    data.stats?.messages.thisMonth || 0,
    data.stats?.messages.total || 1
  );

  const avgMessagesPerUser =
    data.stats?.users.total > 0
      ? (data.stats?.messages.total / data.stats?.users.total).toFixed(1)
      : 0;

  const avgConversationsPerUser =
    data.stats?.users.total > 0
      ? (data.stats?.conversations.total / data.stats?.users.total).toFixed(1)
      : 0;

  const avgMessagesPerConversation =
    data.stats?.conversations.total > 0
      ? (data.stats?.messages.total / data.stats?.conversations.total).toFixed(1)
      : 0;

  const activeUserRate =
    data.stats?.users.total > 0
      ? ((data.stats?.users.active / data.stats?.users.total) * 100).toFixed(1)
      : 0;

  return (
    <div style={styles.container}>
      <h1 style={styles.title}>{t("analytics.title")}</h1>
      <p style={styles.subtitle}>
        {t("analytics.subtitle")}
      </p>

      {/* Growth Metrics */}
      <div style={styles.section}>
        <h2 style={styles.sectionTitle}>{t("analytics.growth_metrics")}</h2>
        <div style={styles.grid}>
          <div style={styles.metricCard}>
            <div style={styles.metricLabel}>{t("analytics.user_growth_month")}</div>
            <div style={styles.metricValue}>
              {data.stats?.users.newThisMonth || 0}
            </div>
            <div style={styles.metricSubtext}>
              {t("analytics.percent_total_users", { percent: userGrowthRate })}
            </div>
          </div>

          <div style={styles.metricCard}>
            <div style={styles.metricLabel}>
              {t("analytics.conv_growth_month")}
            </div>
            <div style={styles.metricValue}>
              {data.stats?.conversations.thisMonth || 0}
            </div>
            <div style={styles.metricSubtext}>
              {t("analytics.percent_total_conversations", { percent: convGrowthRate })}
            </div>
          </div>

          <div style={styles.metricCard}>
            <div style={styles.metricLabel}>{t("analytics.msg_growth_month")}</div>
            <div style={styles.metricValue}>
              {data.stats?.messages.thisMonth || 0}
            </div>
            <div style={styles.metricSubtext}>
              {t("analytics.percent_total_messages", { percent: msgGrowthRate })}
            </div>
          </div>

          <div style={styles.metricCard}>
            <div style={styles.metricLabel}>{t("analytics.active_user_rate")}</div>
            <div style={styles.metricValue}>{activeUserRate}%</div>
            <div style={styles.metricSubtext}>
              {t("analytics.of_total", { total: data.stats?.users.total || 0 }).replace('{count}', data.stats?.users.active || 0)}
            </div>
          </div>
        </div>
      </div>

      {/* Engagement Metrics */}
      <div style={styles.section}>
        <h2 style={styles.sectionTitle}>{t("analytics.engagement_metrics")}</h2>
        <div style={styles.grid}>
          <div style={styles.metricCard}>
            <div style={styles.metricLabel}>{t("analytics.avg_messages_per_user")}</div>
            <div style={styles.metricValue}>{avgMessagesPerUser}</div>
            <div style={styles.metricSubtext}>
              {t("analytics.messages_count_text", { count: data.stats?.messages.total || 0 })}
            </div>
          </div>

          <div style={styles.metricCard}>
            <div style={styles.metricLabel}>{t("analytics.avg_conversations_per_user")}</div>
            <div style={styles.metricValue}>{avgConversationsPerUser}</div>
            <div style={styles.metricSubtext}>
              {t("analytics.conversations_count_text", { count: data.stats?.conversations.total || 0 })}
            </div>
          </div>

          <div style={styles.metricCard}>
            <div style={styles.metricLabel}>{t("analytics.avg_messages_per_conversation")}</div>
            <div style={styles.metricValue}>{avgMessagesPerConversation}</div>
            <div style={styles.metricSubtext}>
              {t("analytics.across_all_conversations")}
            </div>
          </div>

          <div style={styles.metricCard}>
            <div style={styles.metricLabel}>{t("analytics.user_vs_assistant")}</div>
            <div style={styles.metricValue}>
              {data.stats?.messages.userMessages || 0} /{" "}
              {data.stats?.messages.assistantMessages || 0}
            </div>
            <div style={styles.metricSubtext}>{t("analytics.user_assistant_split")}</div>
          </div>
        </div>
      </div>

      {/* User Distribution */}
      <div style={styles.section}>
        <h2 style={styles.sectionTitle}>{t("analytics.user_distribution")}</h2>
        <div style={styles.distributionGrid}>
          <div style={styles.distributionCard}>
            <div style={styles.distributionLabel}>{t("analytics.total_users")}</div>
            <div style={styles.distributionValue}>
              {data.stats?.users.total || 0}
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
            <div style={styles.distributionLabel}>{t("analytics.active_users")}</div>
            <div style={styles.distributionValue}>
              {data.stats?.users.active || 0}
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
            <div style={styles.distributionLabel}>{t("analytics.admin_users")}</div>
            <div style={styles.distributionValue}>
              {data.stats?.users.admins || 0}
            </div>
            <div style={styles.distributionBar}>
              <div
                style={{
                  ...styles.distributionBarFill,
                  width: `${data.stats?.users.total > 0
                    ? (data.stats?.users.admins / data.stats?.users.total) * 100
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
      {data.stats?.topUsers && data.stats.topUsers.length > 0 && (
        <div style={styles.section}>
          <h2 style={styles.sectionTitle}>{t("analytics.top_active_users")}</h2>
          <div style={styles.rankingList}>
            {data.stats.topUsers.map((user, index) => (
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
                    <div style={styles.rankingStatLabel}>{t("tables.messages")}</div>
                  </div>
                  <div style={styles.rankingStat}>
                    <div style={styles.rankingStatValue}>
                      {user.totalConversations || 0}
                    </div>
                    <div style={styles.rankingStatLabel}>{t("tables.conversations")}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* System Health */}
      <div style={styles.section}>
        <h2 style={styles.sectionTitle}>{t("analytics.system_health")}</h2>
        <div style={styles.healthGrid}>
          <div style={styles.healthCard}>
            <div style={styles.healthIcon}>✓</div>
            <div style={styles.healthLabel}>{t("analytics.database_status")}</div>
            <div style={styles.healthValue}>{t("analytics.operational")}</div>
          </div>

          <div style={styles.healthCard}>
            <div style={styles.healthIcon}>✓</div>
            <div style={styles.healthLabel}>{t("analytics.api_status")}</div>
            <div style={styles.healthValue}>{t("analytics.operational")}</div>
          </div>

          <div style={styles.healthCard}>
            <div style={styles.healthIcon}>📊</div>
            <div style={styles.healthLabel}>{t("analytics.total_records")}</div>
            <div style={styles.healthValue}>
              {(data.stats?.users.total || 0) +
                (data.stats?.conversations.total || 0) +
                (data.stats?.messages.total || 0)}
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
