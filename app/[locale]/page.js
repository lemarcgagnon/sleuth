"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { isAuthenticated } from "@/lib/client/auth";

import LanguageSwitcher from "@/components/common/LanguageSwitcher";

export default function HomePage() {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations('home');
  const [isAuth, setIsAuth] = useState(false);

  useEffect(() => {
    setIsAuth(isAuthenticated());
  }, []);

  const features = [
    {
      title: t('features.ai_conversations_title'),
      description: t('features.ai_conversations_desc'),
      icon: "chat",
    },
    {
      title: t('features.token_management_title'),
      description: t('features.token_management_desc'),
      icon: "tokens",
    },
    {
      title: t('features.analytics_title'),
      description: t('features.analytics_desc'),
      icon: "analytics",
    },
    {
      title: t('features.security_title'),
      description: t('features.security_desc'),
      icon: "security",
    },
    {
      title: t('features.multi_user_title'),
      description: t('features.multi_user_desc'),
      icon: "users",
    },
    {
      title: t('features.pricing_title'),
      description: t('features.pricing_desc'),
      icon: "pricing",
    },
  ];

  const stats = [
    { value: "99.9%", label: t('stats.uptime') },
    { value: "< 200ms", label: t('stats.response_time') },
    { value: "Enterprise", label: t('stats.security') },
    { value: "24/7", label: t('stats.support') },
  ];

  const FeatureIcon = ({ type }) => {
    const icons = {
      chat: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      ),
      tokens: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10" />
          <path d="M12 6v6l4 2" />
        </svg>
      ),
      analytics: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="12" y1="20" x2="12" y2="10" />
          <line x1="18" y1="20" x2="18" y2="4" />
          <line x1="6" y1="20" x2="6" y2="16" />
        </svg>
      ),
      security: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
      ),
      users: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      ),
      pricing: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="12" y1="1" x2="12" y2="23" />
          <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
        </svg>
      ),
    };
    return <div style={styles.iconWrapper}>{icons[type]}</div>;
  };

  return (
    <div style={styles.container}>
      {/* Navigation */}
      <nav style={styles.nav}>
        <div style={styles.navContent}>
          <div style={styles.logo}>
            <div style={styles.logoIcon}>AI</div>
            <span style={styles.logoText}>{t('nav.logo')}</span>
            <div style={{ marginLeft: "1rem" }}>
              <LanguageSwitcher />
            </div>
          </div>
          <div style={styles.navLinks}>
            {isAuth ? (
              <>
                <button
                  onClick={() => router.push(`/${locale}/chat`)}
                  style={styles.navLink}
                >
                  {t('nav.chat')}
                </button>
                <button
                  onClick={() => router.push(`/${locale}/account`)}
                  style={styles.navLink}
                >
                  {t('nav.account')}
                </button>
                <button
                  onClick={() => router.push(`/${locale}/dashboard`)}
                  style={styles.navLinkPrimary}
                >
                  {t('nav.dashboard')}
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => router.push(`/${locale}/login`)}
                  style={styles.navLink}
                >
                  {t('nav.login')}
                </button>
                <button
                  onClick={() => router.push(`/${locale}/register`)}
                  style={styles.navLinkPrimary}
                >
                  {t('nav.get_started')}
                </button>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section style={styles.hero}>
        <div style={styles.heroContent}>
          <h1 style={styles.heroTitle}>
            {t('hero.title_1')}
            <br />
            <span style={styles.heroTitleAccent}>{t('hero.title_2')}</span>
          </h1>
          <p style={styles.heroSubtitle}>
            {t('hero.subtitle')}
          </p>
          <div style={styles.heroCTA}>
            {isAuth ? (
              <>
                <button
                  onClick={() => router.push(`/${locale}/chat`)}
                  style={styles.ctaButton}
                >
                  {t('hero.cta_chat')}
                </button>
                <button
                  onClick={() => router.push(`/${locale}/account`)}
                  style={styles.ctaButtonSecondary}
                >
                  {t('hero.cta_dashboard')}
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => router.push(`/${locale}/register`)}
                  style={styles.ctaButton}
                >
                  {t('hero.cta_register')}
                </button>
                <button
                  onClick={() => router.push(`/${locale}/login`)}
                  style={styles.ctaButtonSecondary}
                >
                  {t('hero.cta_login')}
                </button>
              </>
            )}
          </div>

          {/* Stats */}
          <div style={styles.statsContainer}>
            {stats.map((stat, index) => (
              <div key={index} style={styles.statItem}>
                <div style={styles.statValue}>{stat.value}</div>
                <div style={styles.statLabel}>{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section style={styles.features}>
        <div style={styles.sectionHeader}>
          <h2 style={styles.sectionTitle}>{t('features.section_title')}</h2>
          <p style={styles.sectionSubtitle}>
            {t('features.section_subtitle')}
          </p>
        </div>
        <div style={styles.featuresGrid}>
          {features.map((feature, index) => (
            <div key={index} style={styles.featureCard}>
              <FeatureIcon type={feature.icon} />
              <h3 style={styles.featureTitle}>{feature.title}</h3>
              <p style={styles.featureDescription}>{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA Section */}
      <section style={styles.ctaSection}>
        <div style={styles.ctaContent}>
          <h2 style={styles.ctaTitle}>{t('cta_section.title')}</h2>
          <p style={styles.ctaSubtitle}>
            {t('cta_section.subtitle')}
          </p>
          <button
            onClick={() => router.push(isAuth ? `/${locale}/chat` : `/${locale}/register`)}
            style={styles.ctaButtonLarge}
          >
            {isAuth ? t('cta_section.button_chat') : t('cta_section.button_register')}
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer style={styles.footer}>
        <div style={styles.footerContent}>
          <div style={styles.footerBrand}>
            <div style={styles.footerLogo}>
              <div style={styles.logoIcon}>AI</div>
              <span style={styles.logoText}>{t('nav.logo')}</span>
            </div>
            <p style={styles.footerDescription}>
              {t('footer.description')}
            </p>
          </div>
          <div style={styles.footerLinks}>
            <div style={styles.footerColumn}>
              <h4 style={styles.footerColumnTitle}>{t('footer.product')}</h4>
              <button onClick={() => router.push(`/${locale}/chat`)} style={styles.footerLink}>
                {t('nav.chat')}
              </button>
              <button onClick={() => router.push(`/${locale}/account`)} style={styles.footerLink}>
                {t('nav.account')}
              </button>
              <button onClick={() => router.push(`/${locale}/dashboard`)} style={styles.footerLink}>
                {t('nav.dashboard')}
              </button>
            </div>
            <div style={styles.footerColumn}>
              <h4 style={styles.footerColumnTitle}>{t('footer.company')}</h4>
              <button style={styles.footerLink}>{t('footer.about')}</button>
              <button onClick={() => router.push(`/${locale}/privacy`)} style={styles.footerLink}>{t('footer.privacy')}</button>
              <button onClick={() => router.push(`/${locale}/terms`)} style={styles.footerLink}>{t('footer.terms')}</button>
            </div>
            <div style={styles.footerColumn}>
              <h4 style={styles.footerColumnTitle}>{t('footer.support')}</h4>
              <button style={styles.footerLink}>{t('footer.documentation')}</button>
              <button style={styles.footerLink}>{t('footer.help_center')}</button>
              <button style={styles.footerLink}>{t('footer.contact')}</button>
            </div>
          </div>
        </div>
        <div style={styles.footerBottom}>
          <p style={styles.footerCopyright}>
            {t('footer.copyright')}
          </p>
        </div>
      </footer>
    </div>
  );
}

const styles = {
  container: {
    minHeight: "100vh",
    backgroundColor: "#ffffff",
  },

  // Navigation
  nav: {
    position: "sticky",
    top: 0,
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    backdropFilter: "blur(10px)",
    borderBottom: "1px solid #e2e8f0",
    zIndex: 100,
  },
  navContent: {
    maxWidth: "1200px",
    margin: "0 auto",
    padding: "1rem 2rem",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  logo: {
    display: "flex",
    alignItems: "center",
    gap: "0.75rem",
  },
  logoIcon: {
    width: "40px",
    height: "40px",
    backgroundColor: "#667eea",
    color: "#ffffff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: "10px",
    fontWeight: "700",
    fontSize: "1rem",
  },
  logoText: {
    fontSize: "1.25rem",
    fontWeight: "700",
    color: "#1a202c",
  },
  navLinks: {
    display: "flex",
    gap: "1rem",
    alignItems: "center",
  },
  navLink: {
    padding: "0.5rem 1rem",
    fontSize: "0.95rem",
    fontWeight: "500",
    color: "#4a5568",
    backgroundColor: "transparent",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
    transition: "all 0.2s",
    fontFamily: "inherit",
  },
  navLinkPrimary: {
    padding: "0.5rem 1.5rem",
    fontSize: "0.95rem",
    fontWeight: "600",
    color: "#ffffff",
    backgroundColor: "#667eea",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
    transition: "all 0.2s",
    fontFamily: "inherit",
  },

  // Hero Section
  hero: {
    padding: "6rem 2rem",
    background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    position: "relative",
    overflow: "hidden",
  },
  heroContent: {
    maxWidth: "1200px",
    margin: "0 auto",
    textAlign: "center",
  },
  heroTitle: {
    fontSize: "4rem",
    fontWeight: "800",
    color: "#ffffff",
    marginBottom: "1.5rem",
    lineHeight: "1.1",
  },
  heroTitleAccent: {
    background: "linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)",
    WebkitBackgroundClip: "text",
    WebkitTextFillColor: "transparent",
    backgroundClip: "text",
  },
  heroSubtitle: {
    fontSize: "1.25rem",
    color: "rgba(255, 255, 255, 0.9)",
    marginBottom: "2.5rem",
    maxWidth: "700px",
    margin: "0 auto 2.5rem",
    lineHeight: "1.6",
  },
  heroCTA: {
    display: "flex",
    gap: "1rem",
    justifyContent: "center",
    flexWrap: "wrap",
    marginBottom: "4rem",
  },
  ctaButton: {
    padding: "1rem 2.5rem",
    fontSize: "1.125rem",
    fontWeight: "600",
    color: "#667eea",
    backgroundColor: "#ffffff",
    border: "none",
    borderRadius: "10px",
    cursor: "pointer",
    transition: "all 0.3s",
    boxShadow: "0 4px 20px rgba(0, 0, 0, 0.15)",
    fontFamily: "inherit",
  },
  ctaButtonSecondary: {
    padding: "1rem 2.5rem",
    fontSize: "1.125rem",
    fontWeight: "600",
    color: "#ffffff",
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    border: "2px solid rgba(255, 255, 255, 0.3)",
    borderRadius: "10px",
    cursor: "pointer",
    transition: "all 0.3s",
    backdropFilter: "blur(10px)",
    fontFamily: "inherit",
  },
  statsContainer: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
    gap: "2rem",
    maxWidth: "800px",
    margin: "0 auto",
  },
  statItem: {
    textAlign: "center",
  },
  statValue: {
    fontSize: "2rem",
    fontWeight: "700",
    color: "#ffffff",
    marginBottom: "0.25rem",
  },
  statLabel: {
    fontSize: "0.875rem",
    color: "rgba(255, 255, 255, 0.8)",
    textTransform: "uppercase",
    letterSpacing: "0.05em",
  },

  // Features Section
  features: {
    padding: "6rem 2rem",
    backgroundColor: "#f7fafc",
  },
  sectionHeader: {
    textAlign: "center",
    marginBottom: "4rem",
  },
  sectionTitle: {
    fontSize: "2.5rem",
    fontWeight: "700",
    color: "#1a202c",
    marginBottom: "1rem",
  },
  sectionSubtitle: {
    fontSize: "1.125rem",
    color: "#718096",
    maxWidth: "600px",
    margin: "0 auto",
  },
  featuresGrid: {
    maxWidth: "1200px",
    margin: "0 auto",
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(350px, 1fr))",
    gap: "2rem",
  },
  featureCard: {
    backgroundColor: "#ffffff",
    padding: "2.5rem",
    borderRadius: "16px",
    boxShadow: "0 2px 10px rgba(0, 0, 0, 0.05)",
    transition: "all 0.3s",
    border: "1px solid #e2e8f0",
  },
  iconWrapper: {
    width: "60px",
    height: "60px",
    backgroundColor: "#eef2ff",
    borderRadius: "12px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: "1.5rem",
    color: "#667eea",
  },
  featureTitle: {
    fontSize: "1.25rem",
    fontWeight: "600",
    color: "#1a202c",
    marginBottom: "0.75rem",
  },
  featureDescription: {
    fontSize: "1rem",
    color: "#718096",
    lineHeight: "1.6",
  },

  // CTA Section
  ctaSection: {
    padding: "6rem 2rem",
    background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
  },
  ctaContent: {
    maxWidth: "800px",
    margin: "0 auto",
    textAlign: "center",
  },
  ctaTitle: {
    fontSize: "3rem",
    fontWeight: "700",
    color: "#ffffff",
    marginBottom: "1rem",
  },
  ctaSubtitle: {
    fontSize: "1.25rem",
    color: "rgba(255, 255, 255, 0.9)",
    marginBottom: "2.5rem",
  },
  ctaButtonLarge: {
    padding: "1.25rem 3rem",
    fontSize: "1.125rem",
    fontWeight: "600",
    color: "#667eea",
    backgroundColor: "#ffffff",
    border: "none",
    borderRadius: "10px",
    cursor: "pointer",
    transition: "all 0.3s",
    boxShadow: "0 4px 20px rgba(0, 0, 0, 0.2)",
    fontFamily: "inherit",
  },

  // Footer
  footer: {
    backgroundColor: "#1a202c",
    padding: "4rem 2rem 2rem",
  },
  footerContent: {
    maxWidth: "1200px",
    margin: "0 auto",
    display: "grid",
    gridTemplateColumns: "2fr 3fr",
    gap: "4rem",
    marginBottom: "3rem",
  },
  footerBrand: {
    display: "flex",
    flexDirection: "column",
    gap: "1rem",
  },
  footerLogo: {
    display: "flex",
    alignItems: "center",
    gap: "0.75rem",
  },
  footerDescription: {
    color: "#a0aec0",
    fontSize: "0.95rem",
    lineHeight: "1.6",
  },
  footerLinks: {
    display: "grid",
    gridTemplateColumns: "repeat(3, 1fr)",
    gap: "2rem",
  },
  footerColumn: {
    display: "flex",
    flexDirection: "column",
    gap: "0.75rem",
  },
  footerColumnTitle: {
    color: "#ffffff",
    fontSize: "0.875rem",
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: "0.05em",
    marginBottom: "0.5rem",
  },
  footerLink: {
    color: "#a0aec0",
    fontSize: "0.95rem",
    backgroundColor: "transparent",
    border: "none",
    padding: "0.25rem 0",
    textAlign: "left",
    cursor: "pointer",
    transition: "color 0.2s",
    fontFamily: "inherit",
  },
  footerBottom: {
    maxWidth: "1200px",
    margin: "0 auto",
    paddingTop: "2rem",
    borderTop: "1px solid #2d3748",
    textAlign: "center",
  },
  footerCopyright: {
    color: "#718096",
    fontSize: "0.875rem",
  },
};
