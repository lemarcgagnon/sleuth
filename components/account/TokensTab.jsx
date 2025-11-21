"use client";

import { useState, useEffect } from "react";
import { authFetch } from "@/lib/client/auth";

export default function TokensTab() {
  const [tokens, setTokens] = useState(null);
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetchTokens();
    fetchPackages();
  }, []);

  const fetchTokens = async () => {
    try {
      const response = await authFetch("/api/user/tokens");
      if (response.ok) {
        const data = await response.json();
        setTokens(data);
      }
    } catch (err) {
      console.error("Failed to fetch tokens:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchPackages = async () => {
    try {
      const response = await authFetch("/api/user/tokens/purchase");
      if (response.ok) {
        const data = await response.json();
        setPackages(data.packages);
      }
    } catch (err) {
      console.error("Failed to fetch packages:", err);
    }
  };

  const handlePurchase = async (packageId) => {
    if (!confirm("Purchase this token package?")) return;

    setPurchasing(true);
    setMessage("");

    try {
      const response = await authFetch("/api/user/tokens/purchase", {
        method: "POST",
        body: { packageType: packageId },
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Purchase failed");
      }

      const data = await response.json();
      setMessage(`Successfully purchased ${data.tokens.purchased.toLocaleString()} tokens!`);
      await fetchTokens();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setPurchasing(false);
    }
  };

  if (loading) {
    return <div style={styles.loading}>Loading token information...</div>;
  }

  const percentageUsed = tokens?.percentageUsed || 0;
  const isLow = percentageUsed > 80;

  return (
    <div style={styles.container}>
      <h2 style={styles.title}>Tokens & Credits</h2>
      <p style={styles.subtitle}>
        Manage your token balance and purchase additional credits
      </p>

      {/* Token Balance Card */}
      <div style={styles.balanceCard}>
        <div style={styles.balanceHeader}>
          <div>
            <h3 style={styles.balanceTitle}>Current Balance</h3>
            <div style={styles.balanceAmount}>
              {tokens?.balance?.toLocaleString() || 0}
              <span style={styles.balanceUnit}>tokens</span>
            </div>
          </div>
          <div style={styles.subscriptionBadge}>
            {tokens?.subscription?.plan || "free"} plan
          </div>
        </div>

        {/* Progress Bar */}
        <div style={styles.progressContainer}>
          <div style={styles.progressBar}>
            <div
              style={{
                ...styles.progressFill,
                width: `${Math.min(percentageUsed, 100)}%`,
                backgroundColor: isLow ? "#f56565" : "#48bb78",
              }}
            />
          </div>
          <div style={styles.progressLabels}>
            <span>Used: {tokens?.used?.toLocaleString() || 0}</span>
            <span>Limit: {tokens?.limit?.toLocaleString() || 0}</span>
          </div>
        </div>

        {isLow && (
          <div style={styles.warningBanner}>
            ⚠️ You've used {Math.round(percentageUsed)}% of your token limit
          </div>
        )}

        {/* Token Info Grid */}
        <div style={styles.infoGrid}>
          <div style={styles.infoCard}>
            <div style={styles.infoLabel}>Total Used</div>
            <div style={styles.infoValue}>
              {tokens?.totalTokensUsed?.toLocaleString() || 0}
            </div>
          </div>
          <div style={styles.infoCard}>
            <div style={styles.infoLabel}>Total Spent</div>
            <div style={styles.infoValue}>
              ${tokens?.totalSpent?.toFixed(2) || "0.00"}
            </div>
          </div>
          <div style={styles.infoCard}>
            <div style={styles.infoLabel}>Reset Date</div>
            <div style={styles.infoValue}>
              {tokens?.resetDate
                ? new Date(tokens.resetDate).toLocaleDateString()
                : "N/A"}
            </div>
          </div>
        </div>
      </div>

      {/* Token Packages */}
      <div style={styles.packagesSection}>
        <h3 style={styles.sectionTitle}>Purchase Tokens</h3>
        <p style={styles.sectionSubtitle}>
          Choose a package to add tokens to your account
        </p>

        <div style={styles.packagesGrid}>
          {packages.map((pkg) => (
            <div key={pkg.id} style={styles.packageCard}>
              {pkg.savings > 0 && (
                <div style={styles.savingsBadge}>Save {pkg.savings}%</div>
              )}
              <div style={styles.packageHeader}>
                <h4 style={styles.packageName}>{pkg.name}</h4>
                <div style={styles.packagePrice}>
                  <span style={styles.priceAmount}>${pkg.price}</span>
                  <span style={styles.priceUnit}>USD</span>
                </div>
              </div>
              <div style={styles.packageTokens}>
                {pkg.tokens.toLocaleString()} tokens
              </div>
              <div style={styles.packageDetails}>
                <div>Price per token: ${pkg.pricePerToken}</div>
                {pkg.savings > 0 && (
                  <div style={styles.savings}>🎉 {pkg.savings}% discount</div>
                )}
              </div>
              <button
                onClick={() => handlePurchase(pkg.id)}
                disabled={purchasing}
                style={styles.purchaseButton}
              >
                {purchasing ? "Processing..." : "Purchase"}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Usage */}
      {tokens?.recentUsage && tokens.recentUsage.length > 0 && (
        <div style={styles.usageSection}>
          <h3 style={styles.sectionTitle}>Recent Usage</h3>
          <div style={styles.usageList}>
            {tokens.recentUsage.map((usage, index) => (
              <div key={index} style={styles.usageItem}>
                <div style={styles.usageDate}>
                  {new Date(usage.createdAt).toLocaleString()}
                </div>
                <div style={styles.usageTokens}>
                  {usage.tokensUsed?.toLocaleString() || 0} tokens
                </div>
                <div style={styles.usageModel}>
                  {usage.model || "Unknown model"}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {message && (
        <div
          style={
            message.includes("Successfully")
              ? styles.successMessage
              : styles.errorMessage
          }
        >
          {message}
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {},
  loading: {
    textAlign: "center",
    padding: "2rem",
    color: "#718096",
  },
  title: {
    fontSize: "1.5rem",
    fontWeight: "600",
    color: "#1a202c",
    marginBottom: "0.5rem",
  },
  subtitle: {
    fontSize: "0.95rem",
    color: "#718096",
    marginBottom: "2rem",
  },
  balanceCard: {
    backgroundColor: "#f7fafc",
    borderRadius: "12px",
    padding: "2rem",
    marginBottom: "2rem",
  },
  balanceHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: "1.5rem",
  },
  balanceTitle: {
    fontSize: "1rem",
    fontWeight: "600",
    color: "#718096",
    margin: "0 0 0.5rem 0",
  },
  balanceAmount: {
    fontSize: "3rem",
    fontWeight: "700",
    color: "#1a202c",
    display: "flex",
    alignItems: "baseline",
    gap: "0.5rem",
  },
  balanceUnit: {
    fontSize: "1.25rem",
    fontWeight: "400",
    color: "#718096",
  },
  subscriptionBadge: {
    padding: "0.5rem 1rem",
    backgroundColor: "#667eea",
    color: "#ffffff",
    borderRadius: "20px",
    fontSize: "0.875rem",
    fontWeight: "600",
    textTransform: "capitalize",
  },
  progressContainer: {
    marginBottom: "1rem",
  },
  progressBar: {
    width: "100%",
    height: "12px",
    backgroundColor: "#e2e8f0",
    borderRadius: "6px",
    overflow: "hidden",
    marginBottom: "0.5rem",
  },
  progressFill: {
    height: "100%",
    transition: "width 0.3s ease",
    borderRadius: "6px",
  },
  progressLabels: {
    display: "flex",
    justifyContent: "space-between",
    fontSize: "0.875rem",
    color: "#718096",
  },
  warningBanner: {
    padding: "1rem",
    backgroundColor: "#fed7d7",
    color: "#c53030",
    borderRadius: "8px",
    fontSize: "0.95rem",
    fontWeight: "600",
    marginTop: "1rem",
    marginBottom: "1rem",
  },
  infoGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
    gap: "1rem",
    marginTop: "1.5rem",
  },
  infoCard: {
    textAlign: "center",
  },
  infoLabel: {
    fontSize: "0.875rem",
    color: "#718096",
    marginBottom: "0.25rem",
  },
  infoValue: {
    fontSize: "1.25rem",
    fontWeight: "700",
    color: "#1a202c",
  },
  packagesSection: {
    marginBottom: "2rem",
  },
  sectionTitle: {
    fontSize: "1.25rem",
    fontWeight: "600",
    color: "#1a202c",
    marginBottom: "0.5rem",
  },
  sectionSubtitle: {
    fontSize: "0.95rem",
    color: "#718096",
    marginBottom: "1.5rem",
  },
  packagesGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
    gap: "1.5rem",
  },
  packageCard: {
    position: "relative",
    backgroundColor: "#ffffff",
    border: "2px solid #e2e8f0",
    borderRadius: "12px",
    padding: "1.5rem",
    transition: "all 0.2s",
  },
  savingsBadge: {
    position: "absolute",
    top: "-10px",
    right: "1rem",
    padding: "0.25rem 0.75rem",
    backgroundColor: "#48bb78",
    color: "#ffffff",
    borderRadius: "12px",
    fontSize: "0.75rem",
    fontWeight: "600",
  },
  packageHeader: {
    marginBottom: "1rem",
  },
  packageName: {
    fontSize: "1.125rem",
    fontWeight: "600",
    color: "#1a202c",
    marginBottom: "0.5rem",
  },
  packagePrice: {
    display: "flex",
    alignItems: "baseline",
    gap: "0.25rem",
  },
  priceAmount: {
    fontSize: "2rem",
    fontWeight: "700",
    color: "#667eea",
  },
  priceUnit: {
    fontSize: "1rem",
    color: "#718096",
  },
  packageTokens: {
    fontSize: "1.25rem",
    fontWeight: "600",
    color: "#1a202c",
    marginBottom: "1rem",
  },
  packageDetails: {
    display: "flex",
    flexDirection: "column",
    gap: "0.25rem",
    fontSize: "0.875rem",
    color: "#718096",
    marginBottom: "1rem",
  },
  savings: {
    color: "#48bb78",
    fontWeight: "600",
  },
  purchaseButton: {
    width: "100%",
    padding: "0.75rem",
    fontSize: "1rem",
    fontWeight: "600",
    color: "#ffffff",
    backgroundColor: "#667eea",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    transition: "background-color 0.2s",
  },
  usageSection: {
    marginTop: "2rem",
  },
  usageList: {
    display: "flex",
    flexDirection: "column",
    gap: "0.5rem",
  },
  usageItem: {
    display: "grid",
    gridTemplateColumns: "2fr 1fr 1fr",
    gap: "1rem",
    padding: "1rem",
    backgroundColor: "#f7fafc",
    borderRadius: "8px",
    fontSize: "0.875rem",
  },
  usageDate: {
    color: "#718096",
  },
  usageTokens: {
    fontWeight: "600",
    color: "#1a202c",
  },
  usageModel: {
    color: "#718096",
  },
  successMessage: {
    padding: "1rem",
    backgroundColor: "#c6f6d5",
    color: "#22543d",
    borderRadius: "6px",
    fontSize: "0.95rem",
    marginTop: "1rem",
  },
  errorMessage: {
    padding: "1rem",
    backgroundColor: "#fed7d7",
    color: "#c53030",
    borderRadius: "6px",
    fontSize: "0.95rem",
    marginTop: "1rem",
  },
};
