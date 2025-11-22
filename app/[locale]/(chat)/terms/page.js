"use client";

import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";

export default function TermsPage() {
  const router = useRouter();
  const locale = useLocale();

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <button onClick={() => router.push(`/${locale}/`)} style={styles.backButton}>
          ← Back to Home
        </button>
      </div>

      <div style={styles.content}>
        <h1 style={styles.title}>Terms of Service</h1>
        <p style={styles.lastUpdated}>Last Updated: November 20, 2025</p>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>1. Acceptance of Terms</h2>
          <p style={styles.text}>
            By accessing and using ChatPlatform ("Service"), you accept and agree to be bound by
            the terms and provision of this agreement. If you do not agree to abide by the above,
            please do not use this service.
          </p>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>2. Description of Service</h2>
          <p style={styles.text}>
            ChatPlatform provides AI-powered conversation services, including but not limited to:
          </p>
          <ul style={styles.list}>
            <li style={styles.listItem}>Real-time AI chat conversations</li>
            <li style={styles.listItem}>Conversation history management</li>
            <li style={styles.listItem}>Token-based usage system</li>
            <li style={styles.listItem}>User account management</li>
            <li style={styles.listItem}>Analytics and usage tracking</li>
          </ul>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>3. User Accounts</h2>
          <p style={styles.text}>
            To access certain features of the Service, you must register for an account. You agree to:
          </p>
          <ul style={styles.list}>
            <li style={styles.listItem}>Provide accurate, current, and complete information</li>
            <li style={styles.listItem}>Maintain and promptly update your account information</li>
            <li style={styles.listItem}>Maintain the security of your password</li>
            <li style={styles.listItem}>Accept responsibility for all activities under your account</li>
            <li style={styles.listItem}>Notify us immediately of any unauthorized use</li>
          </ul>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>4. User Conduct</h2>
          <p style={styles.text}>
            You agree not to use the Service to:
          </p>
          <ul style={styles.list}>
            <li style={styles.listItem}>Violate any laws or regulations</li>
            <li style={styles.listItem}>Infringe upon intellectual property rights</li>
            <li style={styles.listItem}>Transmit harmful, offensive, or inappropriate content</li>
            <li style={styles.listItem}>Attempt to gain unauthorized access to systems</li>
            <li style={styles.listItem}>Interfere with or disrupt the Service</li>
            <li style={styles.listItem}>Use automated systems to access the Service without permission</li>
            <li style={styles.listItem}>Resell or redistribute the Service without authorization</li>
          </ul>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>5. Subscription and Billing</h2>
          <p style={styles.text}>
            <strong>Subscription Plans:</strong> We offer various subscription tiers (Free, Starter, Pro, Enterprise)
            with different features and token limits.
          </p>
          <p style={styles.text}>
            <strong>Billing:</strong> Subscription fees are billed in advance on a monthly basis. All fees are
            non-refundable except as required by law.
          </p>
          <p style={styles.text}>
            <strong>Token System:</strong> Your subscription includes a monthly token allocation. Additional
            tokens can be purchased separately. Unused tokens expire at the end of each billing period.
          </p>
          <p style={styles.text}>
            <strong>Cancellation:</strong> You may cancel your subscription at any time. Cancellation will be
            effective at the end of the current billing period.
          </p>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>6. Intellectual Property</h2>
          <p style={styles.text}>
            The Service and its original content, features, and functionality are owned by ChatPlatform
            and are protected by international copyright, trademark, patent, trade secret, and other
            intellectual property laws.
          </p>
          <p style={styles.text}>
            <strong>Your Content:</strong> You retain all rights to content you submit to the Service.
            By submitting content, you grant us a worldwide, non-exclusive, royalty-free license to use,
            reproduce, and process your content solely to provide and improve the Service.
          </p>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>7. AI-Generated Content</h2>
          <p style={styles.text}>
            AI-generated responses are provided "as is" without warranties. We do not guarantee the
            accuracy, completeness, or reliability of AI-generated content. You are responsible for
            reviewing and verifying any information before relying on it.
          </p>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>8. Privacy and Data Protection</h2>
          <p style={styles.text}>
            Your privacy is important to us. Our Privacy Policy explains how we collect, use, and
            protect your personal information. By using the Service, you consent to our data practices
            as described in the Privacy Policy.
          </p>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>9. Service Availability</h2>
          <p style={styles.text}>
            We strive to maintain 99.9% uptime but do not guarantee uninterrupted access to the Service.
            We reserve the right to modify, suspend, or discontinue the Service at any time with or
            without notice.
          </p>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>10. Limitation of Liability</h2>
          <p style={styles.text}>
            To the maximum extent permitted by law, ChatPlatform shall not be liable for any indirect,
            incidental, special, consequential, or punitive damages, including loss of profits, data,
            or goodwill, arising out of or related to your use of the Service.
          </p>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>11. Indemnification</h2>
          <p style={styles.text}>
            You agree to indemnify and hold harmless ChatPlatform and its officers, directors, employees,
            and agents from any claims, damages, losses, liabilities, and expenses arising out of your
            use of the Service or violation of these Terms.
          </p>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>12. Termination</h2>
          <p style={styles.text}>
            We may terminate or suspend your account and access to the Service immediately, without
            prior notice or liability, for any reason, including breach of these Terms. Upon termination,
            your right to use the Service will immediately cease.
          </p>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>13. Governing Law</h2>
          <p style={styles.text}>
            These Terms shall be governed by and construed in accordance with the laws of the jurisdiction
            in which ChatPlatform operates, without regard to its conflict of law provisions.
          </p>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>14. Dispute Resolution</h2>
          <p style={styles.text}>
            Any disputes arising from these Terms or your use of the Service shall be resolved through
            binding arbitration, except where prohibited by law. You waive your right to a jury trial
            and to participate in class action lawsuits.
          </p>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>15. Changes to Terms</h2>
          <p style={styles.text}>
            We reserve the right to modify these Terms at any time. We will notify users of material
            changes via email or through the Service. Your continued use of the Service after changes
            constitutes acceptance of the modified Terms.
          </p>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>16. Contact Information</h2>
          <p style={styles.text}>
            If you have any questions about these Terms, please contact us at:
          </p>
          <p style={styles.text}>
            <strong>Email:</strong> legal@chatplatform.com<br />
            <strong>Address:</strong> ChatPlatform Legal Department<br />
            123 Tech Street, Suite 100<br />
            San Francisco, CA 94105
          </p>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>17. Severability</h2>
          <p style={styles.text}>
            If any provision of these Terms is found to be unenforceable or invalid, that provision
            will be limited or eliminated to the minimum extent necessary so that these Terms will
            otherwise remain in full force and effect.
          </p>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>18. Entire Agreement</h2>
          <p style={styles.text}>
            These Terms constitute the entire agreement between you and ChatPlatform regarding the
            Service and supersede all prior agreements and understandings.
          </p>
        </section>
      </div>

      <div style={styles.footer}>
        <button onClick={() => router.push(`/${locale}/privacy`)} style={styles.linkButton}>
          Privacy Policy
        </button>
        <span style={styles.separator}>|</span>
        <button onClick={() => router.push(`/${locale}/`)} style={styles.linkButton}>
          Home
        </button>
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: "100vh",
    backgroundColor: "#f7fafc",
  },
  header: {
    backgroundColor: "#ffffff",
    borderBottom: "1px solid #e2e8f0",
    padding: "1rem 2rem",
  },
  backButton: {
    padding: "0.5rem 1rem",
    fontSize: "0.95rem",
    color: "#667eea",
    backgroundColor: "transparent",
    border: "none",
    cursor: "pointer",
    fontWeight: "600",
  },
  content: {
    maxWidth: "900px",
    margin: "0 auto",
    padding: "3rem 2rem",
    backgroundColor: "#ffffff",
    minHeight: "calc(100vh - 120px)",
  },
  title: {
    fontSize: "2.5rem",
    fontWeight: "700",
    color: "#1a202c",
    marginBottom: "0.5rem",
  },
  lastUpdated: {
    fontSize: "0.95rem",
    color: "#718096",
    marginBottom: "3rem",
  },
  section: {
    marginBottom: "2.5rem",
  },
  sectionTitle: {
    fontSize: "1.5rem",
    fontWeight: "700",
    color: "#1a202c",
    marginBottom: "1rem",
  },
  text: {
    fontSize: "1rem",
    lineHeight: "1.75",
    color: "#4a5568",
    marginBottom: "1rem",
  },
  list: {
    marginLeft: "1.5rem",
    marginBottom: "1rem",
  },
  listItem: {
    fontSize: "1rem",
    lineHeight: "1.75",
    color: "#4a5568",
    marginBottom: "0.5rem",
  },
  footer: {
    backgroundColor: "#ffffff",
    borderTop: "1px solid #e2e8f0",
    padding: "2rem",
    textAlign: "center",
  },
  linkButton: {
    padding: "0.5rem 1rem",
    fontSize: "0.95rem",
    color: "#667eea",
    backgroundColor: "transparent",
    border: "none",
    cursor: "pointer",
    fontWeight: "600",
  },
  separator: {
    margin: "0 1rem",
    color: "#cbd5e0",
  },
};
