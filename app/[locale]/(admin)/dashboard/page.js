"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";
import Loading from "@/components/common/Loading";
import ErrorBox from "@/components/common/ErrorBox";
import { authFetch, isAuthenticated, isManager, getUser } from "@/lib/client/auth";
import { theme } from "@/styles/theme";
import PageHeader from "@/components/common/PageHeader";
import Card from "@/components/common/Card";
import Button from "@/components/common/Button";

export default function DashboardPage() {
  const router = useRouter();
  const t = useTranslations("dashboard");
  const locale = useLocale();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Check authentication
    if (!isAuthenticated()) {
      router.push(`/${locale}/login`);
      return;
    }

    if (!isManager()) {
      // Regular users should go to their account page
      router.push(`/${locale}/account`);
      return;
    }

    fetchStats();
  }, [router, locale]);

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await authFetch("/api/admin/stats");

      if (!response.ok) {
        throw new Error(t("error.fetch_stats"));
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
  const dashboardTitle = user?.role === "admin" ? t("title.admin") : t("title.manager");

  return (
    <div style={theme.pageLayout.container}>
      {/* Header with Quick Actions */}
      <PageHeader
        icon={theme.icons.dashboard}
        title={dashboardTitle}
        subtitle={t("subtitle")}
      >
        <Button
          variant="primary"
          onClick={() => router.push(`/${locale}/dashboard/users`)}
          icon={theme.icons.add}
        >
          {t("buttons.add_user")}
        </Button>
        <Button
          variant="secondary"
          onClick={() => router.push(`/${locale}/dashboard/conversations`)}
          icon={theme.icons.view}
        >
          {t("buttons.view_all")}
        </Button>
        {user?.role === "admin" && (
          <Button
            variant="secondary"
            onClick={() => router.push(`/${locale}/dashboard/companies`)}
            icon={theme.icons.companies}
          >
            {t("buttons.manage_companies")}
          </Button>
        )}
        <Button
          variant="ghost"
          onClick={fetchStats}
          title={t("buttons.refresh")}
        >
          {theme.icons.refresh}
        </Button>
      </PageHeader>

      {/* Main Stats Grid */}
      <div style={theme.gridLayouts.stats}>
        <Card variant="stat" style={{ borderLeft: `4px solid ${theme.colors.primary.main}` }}>
          <div style={{ fontSize: '2.5rem', lineHeight: 1 }}>{theme.icons.users}</div>
          <div style={{ flex: 1 }}>
            <h3 style={{ fontSize: theme.fontSizes.sm, fontWeight: theme.fontWeights.semibold, color: theme.colors.neutral.gray500, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: theme.spacing[2] }}>{t("stats.total_users")}</h3>
            <p style={{ fontSize: '2.5rem', fontWeight: theme.fontWeights.bold, color: theme.colors.neutral.gray800, marginBottom: theme.spacing[2], lineHeight: 1 }}>{stats?.users.total || 0}</p>
            <p style={{ fontSize: theme.fontSizes.sm, color: theme.colors.neutral.gray400, marginBottom: theme.spacing[3] }}>
              {t("stats.new_this_month", { count: stats?.users.newThisMonth || 0 })}
            </p>
            <div style={{ width: "100%", height: "6px", backgroundColor: theme.colors.neutral.gray200, borderRadius: "3px", overflow: "hidden" }}>
              <div
                style={{
                  height: "100%",
                  width: `${Math.min(
                    ((stats?.users.newThisMonth || 0) /
                      Math.max(stats?.users.total || 1, 1)) *
                    100,
                    100
                  )}%`,
                  backgroundColor: theme.colors.primary.main,
                  borderRadius: "3px",
                  transition: "width 0.5s ease"
                }}
              />
            </div>
          </div>
        </Card>

        <Card variant="stat" style={{ borderLeft: `4px solid ${theme.colors.success.main}` }}>
          <div style={{ fontSize: '2.5rem', lineHeight: 1 }}>{theme.icons.verified}</div>
          <div style={{ flex: 1 }}>
            <h3 style={{ fontSize: theme.fontSizes.sm, fontWeight: theme.fontWeights.semibold, color: theme.colors.neutral.gray500, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: theme.spacing[2] }}>{t("stats.active_users")}</h3>
            <p style={{ fontSize: '2.5rem', fontWeight: theme.fontWeights.bold, color: theme.colors.neutral.gray800, marginBottom: theme.spacing[2], lineHeight: 1 }}>{stats?.users.active || 0}</p>
            <p style={{ fontSize: theme.fontSizes.sm, color: theme.colors.neutral.gray400, marginBottom: theme.spacing[3] }}>{t("stats.active_rate", { rate: activeUserRate })}</p>
            <div style={{ width: "100%", height: "6px", backgroundColor: theme.colors.neutral.gray200, borderRadius: "3px", overflow: "hidden" }}>
              <div
                style={{
                  height: "100%",
                  width: `${activeUserRate}%`,
                  backgroundColor: theme.colors.success.main,
                  borderRadius: "3px",
                  transition: "width 0.5s ease"
                }}
              />
            </div>
          </div>
        </Card>

        <Card variant="stat" style={{ borderLeft: `4px solid ${theme.colors.warning.main}` }}>
          <div style={{ fontSize: '2.5rem', lineHeight: 1 }}>{theme.icons.conversations}</div>
          <div style={{ flex: 1 }}>
            <h3 style={{ fontSize: theme.fontSizes.sm, fontWeight: theme.fontWeights.semibold, color: theme.colors.neutral.gray500, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: theme.spacing[2] }}>{t("stats.conversations")}</h3>
            <p style={{ fontSize: '2.5rem', fontWeight: theme.fontWeights.bold, color: theme.colors.neutral.gray800, marginBottom: theme.spacing[2], lineHeight: 1 }}>{stats?.conversations.total || 0}</p>
            <p style={{ fontSize: theme.fontSizes.sm, color: theme.colors.neutral.gray400, marginBottom: theme.spacing[3] }}>
              {t("stats.new_this_month", { count: stats?.conversations.thisMonth || 0 })}
            </p>
            <div style={{ width: "100%", height: "6px", backgroundColor: theme.colors.neutral.gray200, borderRadius: "3px", overflow: "hidden" }}>
              <div
                style={{
                  height: "100%",
                  width: `${Math.min(
                    ((stats?.conversations.thisMonth || 0) /
                      Math.max(stats?.conversations.total || 1, 1)) *
                    100,
                    100
                  )}%`,
                  backgroundColor: theme.colors.warning.main,
                  borderRadius: "3px",
                  transition: "width 0.5s ease"
                }}
              />
            </div>
          </div>
        </Card>

        <Card variant="stat" style={{ borderLeft: `4px solid ${theme.colors.info.main}` }}>
          <div style={{ fontSize: '2.5rem', lineHeight: 1 }}>{theme.icons.messages}</div>
          <div style={{ flex: 1 }}>
            <h3 style={{ fontSize: theme.fontSizes.sm, fontWeight: theme.fontWeights.semibold, color: theme.colors.neutral.gray500, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: theme.spacing[2] }}>{t("stats.messages")}</h3>
            <p style={{ fontSize: '2.5rem', fontWeight: theme.fontWeights.bold, color: theme.colors.neutral.gray800, marginBottom: theme.spacing[2], lineHeight: 1 }}>{stats?.messages.total || 0}</p>
            <p style={{ fontSize: theme.fontSizes.sm, color: theme.colors.neutral.gray400, marginBottom: theme.spacing[3] }}>
              {t("stats.new_this_month", { count: stats?.messages.thisMonth || 0 })}
            </p>
            <div style={{ width: "100%", height: "6px", backgroundColor: theme.colors.neutral.gray200, borderRadius: "3px", overflow: "hidden" }}>
              <div
                style={{
                  height: "100%",
                  width: `${Math.min(
                    ((stats?.messages.thisMonth || 0) /
                      Math.max(stats?.messages.total || 1, 1)) *
                    100,
                    100
                  )}%`,
                  backgroundColor: theme.colors.info.main,
                  borderRadius: "3px",
                  transition: "width 0.5s ease"
                }}
              />
            </div>
          </div>
        </Card>
      </div>

      {/* Admin: Companies Stats */}
      {user?.role === "admin" && stats?.companies && (
        <div style={{ ...theme.gridLayouts.stats, marginTop: theme.spacing[8] }}>
          <Card variant="stat" style={{ borderLeft: `4px solid #805ad5` }}>
            <div style={{ fontSize: '2.5rem', lineHeight: 1 }}>{theme.icons.companies}</div>
            <div style={{ flex: 1 }}>
              <h3 style={{ fontSize: theme.fontSizes.sm, fontWeight: theme.fontWeights.semibold, color: theme.colors.neutral.gray500, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: theme.spacing[2] }}>{t("stats.total_companies")}</h3>
              <p style={{ fontSize: '2.5rem', fontWeight: theme.fontWeights.bold, color: theme.colors.neutral.gray800, marginBottom: theme.spacing[2], lineHeight: 1 }}>{stats.companies.total || 0}</p>
              <p style={{ fontSize: theme.fontSizes.sm, color: theme.colors.neutral.gray400, marginBottom: theme.spacing[3] }}>
                {t("stats.new_this_month", { count: stats.companies.newThisMonth || 0 })}
              </p>
              <div style={{ width: "100%", height: "6px", backgroundColor: theme.colors.neutral.gray200, borderRadius: "3px", overflow: "hidden" }}>
                <div
                  style={{
                    height: "100%",
                    width: `${Math.min(
                      ((stats.companies.newThisMonth || 0) /
                        Math.max(stats.companies.total || 1, 1)) *
                      100,
                      100
                    )}%`,
                    backgroundColor: "#805ad5",
                    borderRadius: "3px",
                    transition: "width 0.5s ease"
                  }}
                />
              </div>
            </div>
          </Card>

          <Card variant="stat" style={{ borderLeft: `4px solid ${theme.colors.success.main}` }}>
            <div style={{ fontSize: '2.5rem', lineHeight: 1 }}>{theme.icons.success}</div>
            <div style={{ flex: 1 }}>
              <h3 style={{ fontSize: theme.fontSizes.sm, fontWeight: theme.fontWeights.semibold, color: theme.colors.neutral.gray500, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: theme.spacing[2] }}>{t("stats.active_companies")}</h3>
              <p style={{ fontSize: '2.5rem', fontWeight: theme.fontWeights.bold, color: theme.colors.neutral.gray800, marginBottom: theme.spacing[2], lineHeight: 1 }}>{stats.companies.active || 0}</p>
              <p style={{ fontSize: theme.fontSizes.sm, color: theme.colors.neutral.gray400, marginBottom: theme.spacing[3] }}>
                {t("stats.active_rate", {
                  rate: stats.companies.total > 0
                    ? ((stats.companies.active / stats.companies.total) * 100).toFixed(1)
                    : 0
                })}
              </p>
            </div>
          </Card>
        </div>
      )}

      {/* Engagement Metrics */}
      <div style={{ ...theme.gridLayouts.info, marginTop: theme.spacing[8], marginBottom: theme.spacing[8] }}>
        <div style={{ backgroundColor: theme.colors.neutral.gray50, padding: theme.spacing[5], borderRadius: '10px', border: `1px solid ${theme.colors.neutral.gray200}` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: theme.spacing[2], marginBottom: theme.spacing[3] }}>
            <span style={{ fontSize: theme.fontSizes.xl }}>{theme.icons.analytics}</span>
            <h3 style={{ fontSize: theme.fontSizes.sm, fontWeight: theme.fontWeights.semibold, color: theme.colors.neutral.gray600, margin: 0 }}>{t("metrics.avg_messages_user")}</h3>
          </div>
          <p style={{ fontSize: '1.75rem', fontWeight: theme.fontWeights.bold, color: theme.colors.neutral.gray800, margin: `0 0 ${theme.spacing[1]} 0` }}>{avgMessagesPerUser}</p>
          <p style={{ fontSize: theme.fontSizes.sm, color: theme.colors.neutral.gray500, margin: 0 }}>
            {t("metrics.total_messages", { count: stats?.messages.total || 0 })}
          </p>
        </div>

        <div style={{ backgroundColor: theme.colors.neutral.gray50, padding: theme.spacing[5], borderRadius: '10px', border: `1px solid ${theme.colors.neutral.gray200}` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: theme.spacing[2], marginBottom: theme.spacing[3] }}>
            <span style={{ fontSize: theme.fontSizes.xl }}>{theme.icons.users}</span>
            <h3 style={{ fontSize: theme.fontSizes.sm, fontWeight: theme.fontWeights.semibold, color: theme.colors.neutral.gray600, margin: 0 }}>{t("metrics.user_types")}</h3>
          </div>
          <p style={{ fontSize: '1.75rem', fontWeight: theme.fontWeights.bold, color: theme.colors.neutral.gray800, margin: `0 0 ${theme.spacing[1]} 0` }}>
            {stats?.users.admins || 0} / {(stats?.users.total || 0) - (stats?.users.admins || 0)}
          </p>
          <p style={{ fontSize: theme.fontSizes.sm, color: theme.colors.neutral.gray500, margin: 0 }}>{t("metrics.admins_regular")}</p>
        </div>

        <div style={{ backgroundColor: theme.colors.neutral.gray50, padding: theme.spacing[5], borderRadius: '10px', border: `1px solid ${theme.colors.neutral.gray200}` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: theme.spacing[2], marginBottom: theme.spacing[3] }}>
            <span style={{ fontSize: theme.fontSizes.xl }}>{theme.icons.conversations}</span>
            <h3 style={{ fontSize: theme.fontSizes.sm, fontWeight: theme.fontWeights.semibold, color: theme.colors.neutral.gray600, margin: 0 }}>{t("metrics.message_types")}</h3>
          </div>
          <p style={{ fontSize: '1.75rem', fontWeight: theme.fontWeights.bold, color: theme.colors.neutral.gray800, margin: `0 0 ${theme.spacing[1]} 0` }}>
            {stats?.messages.userMessages || 0} / {stats?.messages.assistantMessages || 0}
          </p>
          <p style={{ fontSize: theme.fontSizes.sm, color: theme.colors.neutral.gray500, margin: 0 }}>{t("metrics.user_assistant")}</p>
        </div>

        <div style={{ backgroundColor: theme.colors.neutral.gray50, padding: theme.spacing[5], borderRadius: '10px', border: `1px solid ${theme.colors.neutral.gray200}` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: theme.spacing[2], marginBottom: theme.spacing[3] }}>
            <span style={{ fontSize: theme.fontSizes.xl }}>{theme.icons.analytics}</span>
            <h3 style={{ fontSize: theme.fontSizes.sm, fontWeight: theme.fontWeights.semibold, color: theme.colors.neutral.gray600, margin: 0 }}>{t("metrics.growth_rate")}</h3>
          </div>
          <p style={{ fontSize: '1.75rem', fontWeight: theme.fontWeights.bold, color: theme.colors.neutral.gray800, margin: `0 0 ${theme.spacing[1]} 0` }}>
            {stats?.users.total > 0
              ? (
                ((stats?.users.newThisMonth || 0) /
                  (stats?.users.total || 1)) *
                100
              ).toFixed(1)
              : 0}
            %
          </p>
          <p style={{ fontSize: theme.fontSizes.sm, color: theme.colors.neutral.gray500, margin: 0 }}>{t("metrics.monthly_growth")}</p>
        </div>
      </div>

      {/* Admin: Users by Company */}
      {user?.role === "admin" && stats?.usersByCompany && stats.usersByCompany.length > 0 && (
        <Card style={{ marginBottom: theme.spacing[8] }}>
          <h2 style={{ fontSize: theme.fontSizes.xl, fontWeight: theme.fontWeights.semibold, color: theme.colors.neutral.gray800, marginBottom: theme.spacing[4] }}>{t("tables.users_by_company")}</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: theme.spacing[2] }}>
            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: theme.spacing[4], padding: theme.spacing[3], backgroundColor: theme.colors.neutral.gray50, borderRadius: "6px", fontSize: theme.fontSizes.sm, fontWeight: theme.fontWeights.semibold, color: theme.colors.neutral.gray600, textTransform: "uppercase", letterSpacing: "0.05em" }}>
              <div>{t("tables.company")}</div>
              <div>{t("tables.user_count")}</div>
              <div>{t("tables.percent_total")}</div>
            </div>
            {stats.usersByCompany.map((company, index) => (
              <div key={index} style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: theme.spacing[4], padding: theme.spacing[3], borderBottom: `1px solid ${theme.colors.neutral.gray200}`, alignItems: "center" }}>
                <div style={{ fontWeight: theme.fontWeights.semibold, color: theme.colors.neutral.gray800 }}>{company.name}</div>
                <div style={{ color: theme.colors.neutral.gray800 }}>{company.count}</div>
                <div style={{ color: theme.colors.neutral.gray600 }}>
                  {((company.count / (stats.users.total || 1)) * 100).toFixed(1)}%
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {stats?.topUsers && stats.topUsers.length > 0 && (
        <Card style={{ marginBottom: theme.spacing[8] }}>
          <h2 style={{ fontSize: theme.fontSizes.xl, fontWeight: theme.fontWeights.semibold, color: theme.colors.neutral.gray800, marginBottom: theme.spacing[4] }}>{t("tables.top_active_users")}</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: theme.spacing[2] }}>
            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: theme.spacing[4], padding: theme.spacing[3], backgroundColor: theme.colors.neutral.gray50, borderRadius: "6px", fontSize: theme.fontSizes.sm, fontWeight: theme.fontWeights.semibold, color: theme.colors.neutral.gray600, textTransform: "uppercase", letterSpacing: "0.05em" }}>
              <div>{t("tables.user")}</div>
              <div>{t("tables.messages")}</div>
              <div>{t("tables.conversations")}</div>
            </div>
            {stats.topUsers.map((user, index) => (
              <div key={index} style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: theme.spacing[4], padding: theme.spacing[3], borderBottom: `1px solid ${theme.colors.neutral.gray200}`, alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: theme.spacing[3] }}>
                  <div style={{ width: "36px", height: "36px", borderRadius: "50%", backgroundColor: theme.colors.primary.main, color: theme.colors.neutral.white, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: theme.fontWeights.semibold, fontSize: theme.fontSizes.sm }}>
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div style={{ fontWeight: theme.fontWeights.semibold, color: theme.colors.neutral.gray800 }}>{user.name}</div>
                    <div style={{ fontSize: theme.fontSizes.sm, color: theme.colors.neutral.gray500 }}>{user.email}</div>
                  </div>
                </div>
                <div style={{ color: theme.colors.neutral.gray800 }}>{user.totalMessages || 0}</div>
                <div style={{ color: theme.colors.neutral.gray800 }}>
                  {user.totalConversations || 0}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {stats?.recentActivity && stats.recentActivity.length > 0 && (
        <Card>
          <h2 style={{ fontSize: theme.fontSizes.xl, fontWeight: theme.fontWeights.semibold, color: theme.colors.neutral.gray800, marginBottom: theme.spacing[4] }}>{t("tables.recent_activity")}</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: theme.spacing[4] }}>
            {stats.recentActivity.map((conv, index) => (
              <div key={index} style={{ display: "flex", gap: theme.spacing[4], alignItems: "flex-start" }}>
                <div style={{ width: "10px", height: "10px", borderRadius: "50%", backgroundColor: theme.colors.primary.main, marginTop: "0.25rem", flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: theme.fontWeights.semibold, color: theme.colors.neutral.gray800, marginBottom: "0.25rem" }}>{conv.name}</div>
                  <div style={{ fontSize: theme.fontSizes.sm, color: theme.colors.neutral.gray500 }}>
                    {conv.userId?.name || t("tables.unknown_user")} •{" "}
                    {new Date(conv.lastMessageAt).toLocaleString()}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
