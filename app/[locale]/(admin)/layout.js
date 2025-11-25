// app/(admin)/layout.js
"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { useLocale, useTranslations } from "next-intl";
import { getUser } from "@/lib/client/auth";
import LanguageSwitcher from "@/components/common/LanguageSwitcher";

export default function AdminLayout({ children }) {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [dashboardTitle, setDashboardTitle] = useState("Dashboard");
  const [userRole, setUserRole] = useState("user");

  useEffect(() => {
    const user = getUser();
    setUserRole(user?.role || "user");
    if (user?.role === "admin") {
      setDashboardTitle(t("title.admin"));
    } else if (user?.role === "manager") {
      setDashboardTitle(t("title.manager"));
    } else {
      setDashboardTitle(t("title.user"));
    }
  }, [t]);

  const handleLogout = () => {
    // Clear localStorage
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    // Redirect to home page
    router.push(`/${locale}`);
  };

  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
      if (mobile) {
        setSidebarOpen(false);
      }
    };

    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  return (
    <div style={styles.container}>
      {/* Mobile Overlay */}
      {isMobile && sidebarOpen && (
        <div style={styles.overlay} onClick={toggleSidebar} />
      )}

      {/* Toggle Button */}
      <button
        onClick={toggleSidebar}
        style={{
          ...styles.toggleButton,
          left: sidebarOpen ? "250px" : "0",
        }}
      >
        {sidebarOpen ? "◀" : "▶"}
      </button>

      {/* Admin Sidebar */}
      <aside
        style={{
          ...styles.sidebar,
          transform: sidebarOpen ? "translateX(0)" : "translateX(-250px)",
        }}
      >
        <div style={styles.sidebarHeader}>
          <h2 style={styles.logo}>{dashboardTitle}</h2>
          <div style={{ marginTop: "1rem" }}>
            <LanguageSwitcher />
          </div>
        </div>
        <nav style={styles.nav}>
          {/* Admin & Manager Navigation */}
          {(userRole === "admin" || userRole === "manager") && (
            <>
              <button
                onClick={() => {
                  router.push(`/${locale}/dashboard`);
                  if (isMobile) setSidebarOpen(false);
                }}
                style={styles.navItem}
              >
                {t("nav.dashboard")}
              </button>
              <button
                onClick={() => {
                  router.push(`/${locale}/dashboard/users`);
                  if (isMobile) setSidebarOpen(false);
                }}
                style={styles.navItem}
              >
                {t("nav.users")}
              </button>
              <button
                onClick={() => {
                  router.push(`/${locale}/dashboard/conversations`);
                  if (isMobile) setSidebarOpen(false);
                }}
                style={styles.navItem}
              >
                {t("nav.conversations")}
              </button>
              <button
                onClick={() => {
                  router.push(`/${locale}/dashboard/analytics`);
                  if (isMobile) setSidebarOpen(false);
                }}
                style={styles.navItem}
              >
                {t("nav.analytics")}
              </button>
              {(userRole === "admin" || userRole === "manager") && (
                <button
                  onClick={() => {
                    router.push(`/${locale}/dashboard/departments`);
                    if (isMobile) setSidebarOpen(false);
                  }}
                  style={styles.navItem}
                >
                  {t("nav.departments")}
                </button>
              )}
              {userRole === "admin" && (
                <button
                  onClick={() => {
                    router.push(`/${locale}/dashboard/companies`);
                    if (isMobile) setSidebarOpen(false);
                  }}
                  style={styles.navItem}
                >
                  {t("nav.companies")}
                </button>
              )}
              <div style={styles.navDivider} />
            </>
          )}

          {/* Common Navigation */}
          <button
            onClick={() => {
              router.push(`/${locale}`);
              if (isMobile) setSidebarOpen(false);
            }}
            style={styles.navItem}
          >
            {t("nav.home")}
          </button>
          <button
            onClick={() => {
              router.push(`/${locale}/chat`);
              if (isMobile) setSidebarOpen(false);
            }}
            style={styles.navItem}
          >
            {t("nav.chat")}
          </button>

          {/* Regular User Navigation */}
          {userRole === "user" && (
            <button
              onClick={() => {
                router.push(`/${locale}/dashboard/analytics`);
                if (isMobile) setSidebarOpen(false);
              }}
              style={styles.navItem}
            >
              {t("nav.my_usage")}
            </button>
          )}

          <button
            onClick={() => {
              router.push(`/${locale}/settings`);
              if (isMobile) setSidebarOpen(false);
            }}
            style={styles.navItem}
          >
            {t("nav.settings")}
          </button>
          <button
            onClick={() => {
              router.push(`/${locale}/account`);
              if (isMobile) setSidebarOpen(false);
            }}
            style={styles.navItem}
          >
            {t("nav.my_account")}
          </button>
          <div style={styles.navDivider} />
          <button
            onClick={handleLogout}
            style={styles.logoutButton}
          >
            {t("nav.logout")}
          </button>
        </nav>
      </aside>

      {/* Main Content */}
      <main
        style={{
          ...styles.main,
          marginLeft: sidebarOpen && !isMobile ? "250px" : "0",
        }}
      >
        {children}
      </main>
    </div>
  );
}

const styles = {
  container: {
    display: "flex",
    minHeight: "100vh",
    backgroundColor: "#f7fafc",
    position: "relative",
  },
  overlay: {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    zIndex: 999,
  },
  toggleButton: {
    position: "fixed",
    top: "1rem",
    zIndex: 1001,
    padding: "0.5rem 0.75rem",
    backgroundColor: "#667eea",
    color: "#ffffff",
    border: "none",
    borderRadius: "0 8px 8px 0",
    cursor: "pointer",
    fontSize: "1.25rem",
    boxShadow: "2px 2px 8px rgba(0, 0, 0, 0.2)",
    transition: "all 0.3s ease",
  },
  sidebar: {
    position: "fixed",
    top: 0,
    left: 0,
    width: "250px",
    height: "100vh",
    backgroundColor: "#1a202c",
    color: "#ffffff",
    display: "flex",
    flexDirection: "column",
    zIndex: 1000,
    transition: "transform 0.3s ease",
    boxShadow: "2px 0 8px rgba(0, 0, 0, 0.1)",
  },
  sidebarHeader: {
    padding: "2rem 1.5rem",
    borderBottom: "1px solid rgba(255, 255, 255, 0.1)",
  },
  logo: {
    fontSize: "1.25rem",
    fontWeight: "700",
    margin: 0,
  },
  nav: {
    flex: 1,
    padding: "1rem 0",
    display: "flex",
    flexDirection: "column",
    overflowY: "auto",
  },
  navItem: {
    padding: "0.875rem 1.5rem",
    fontSize: "1rem",
    color: "#e2e8f0",
    backgroundColor: "transparent",
    border: "none",
    textAlign: "left",
    cursor: "pointer",
    transition: "all 0.2s",
    fontFamily: "inherit",
  },
  navDivider: {
    height: "1px",
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    margin: "1rem 1.5rem",
  },
  logoutButton: {
    padding: "0.875rem 1.5rem",
    fontSize: "1rem",
    color: "#ffffff",
    backgroundColor: "#e53e3e",
    border: "none",
    textAlign: "left",
    cursor: "pointer",
    transition: "all 0.2s",
    fontFamily: "inherit",
    fontWeight: "600",
    marginTop: "auto",
    borderRadius: "0",
  },
  main: {
    flex: 1,
    padding: "2rem",
    overflow: "auto",
    transition: "margin-left 0.3s ease",
    width: "100%",
  },
};
