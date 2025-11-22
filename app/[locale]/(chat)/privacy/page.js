"use client";

import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";

export default function PrivacyPage() {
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
        <h1 style={styles.title}>Privacy Policy</h1>
        <p style={styles.lastUpdated}>Last Updated: November 20, 2025</p>

        <section style={styles.section}>
          <p style={styles.text}>
            At ChatPlatform ("we," "us," or "our"), we take your privacy seriously. This Privacy Policy
            explains how we collect, use, disclose, and safeguard your information when you use our
            AI-powered conversation platform.
          </p>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>1. Information We Collect</h2>

          <h3 style={styles.subsectionTitle}>1.1 Information You Provide</h3>
          <p style={styles.text}>
            We collect information that you voluntarily provide when you:
          </p>
          <ul style={styles.list}>
            <li style={styles.listItem}><strong>Register an account:</strong> Name, email address, password, phone number, date of birth, job title, company name</li>
            <li style={styles.listItem}><strong>Use the Service:</strong> Conversation content, messages, prompts, and AI interactions</li>
            <li style={styles.listItem}><strong>Make payments:</strong> Billing information, payment method details (processed securely through third-party payment processors)</li>
            <li style={styles.listItem}><strong>Contact us:</strong> Support requests, feedback, and correspondence</li>
          </ul>

          <h3 style={styles.subsectionTitle}>1.2 Automatically Collected Information</h3>
          <p style={styles.text}>
            When you use our Service, we automatically collect:
          </p>
          <ul style={styles.list}>
            <li style={styles.listItem}><strong>Usage data:</strong> Pages viewed, features used, time spent, conversation statistics, token usage</li>
            <li style={styles.listItem}><strong>Device information:</strong> IP address, browser type, operating system, device identifiers</li>
            <li style={styles.listItem}><strong>Log data:</strong> Access times, error logs, performance data</li>
            <li style={styles.listItem}><strong>Cookies and tracking:</strong> Session cookies, preference settings, analytics data</li>
          </ul>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>2. How We Use Your Information</h2>
          <p style={styles.text}>
            We use the collected information for the following purposes:
          </p>
          <ul style={styles.list}>
            <li style={styles.listItem}><strong>Service Delivery:</strong> Provide, maintain, and improve the AI conversation service</li>
            <li style={styles.listItem}><strong>Personalization:</strong> Customize your experience and remember your preferences</li>
            <li style={styles.listItem}><strong>AI Training:</strong> Improve AI model performance and accuracy (anonymized data only)</li>
            <li style={styles.listItem}><strong>Analytics:</strong> Understand usage patterns and optimize service performance</li>
            <li style={styles.listItem}><strong>Communication:</strong> Send service updates, security alerts, and marketing messages (with consent)</li>
            <li style={styles.listItem}><strong>Billing:</strong> Process payments and manage subscriptions</li>
            <li style={styles.listItem}><strong>Security:</strong> Detect fraud, abuse, and security threats</li>
            <li style={styles.listItem}><strong>Legal Compliance:</strong> Comply with legal obligations and enforce our Terms of Service</li>
          </ul>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>3. Data Sharing and Disclosure</h2>

          <h3 style={styles.subsectionTitle}>3.1 We Share Your Information With:</h3>
          <ul style={styles.list}>
            <li style={styles.listItem}>
              <strong>Service Providers:</strong> Third-party vendors who help us operate the Service
              (cloud hosting, payment processing, analytics, customer support)
            </li>
            <li style={styles.listItem}>
              <strong>AI Model Providers:</strong> Partners who provide underlying AI technology
              (your data is processed according to their privacy policies)
            </li>
            <li style={styles.listItem}>
              <strong>Business Transfers:</strong> In connection with mergers, acquisitions, or asset sales
            </li>
            <li style={styles.listItem}>
              <strong>Legal Requirements:</strong> When required by law, court order, or government request
            </li>
            <li style={styles.listItem}>
              <strong>Company Users:</strong> Within your organization (for enterprise accounts, managers
              and admins can access user data within their company)
            </li>
          </ul>

          <h3 style={styles.subsectionTitle}>3.2 We Do NOT:</h3>
          <ul style={styles.list}>
            <li style={styles.listItem}>Sell your personal information to third parties</li>
            <li style={styles.listItem}>Share your conversations publicly without consent</li>
            <li style={styles.listItem}>Use your data for advertising to third parties</li>
          </ul>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>4. Data Storage and Security</h2>

          <h3 style={styles.subsectionTitle}>4.1 Data Storage</h3>
          <p style={styles.text}>
            Your data is stored on secure servers located in the United States and may be transferred
            to other countries where our service providers operate. We ensure appropriate safeguards
            are in place for international data transfers.
          </p>

          <h3 style={styles.subsectionTitle}>4.2 Security Measures</h3>
          <p style={styles.text}>
            We implement industry-standard security measures including:
          </p>
          <ul style={styles.list}>
            <li style={styles.listItem}>Encryption in transit (TLS/SSL) and at rest</li>
            <li style={styles.listItem}>Access controls and authentication</li>
            <li style={styles.listItem}>Regular security audits and monitoring</li>
            <li style={styles.listItem}>Employee training on data protection</li>
            <li style={styles.listItem}>Incident response procedures</li>
          </ul>
          <p style={styles.text}>
            However, no method of transmission over the Internet is 100% secure. We cannot guarantee
            absolute security of your data.
          </p>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>5. Data Retention</h2>
          <p style={styles.text}>
            We retain your information for as long as necessary to:
          </p>
          <ul style={styles.list}>
            <li style={styles.listItem}><strong>Active accounts:</strong> For the duration of your account plus 90 days after deletion</li>
            <li style={styles.listItem}><strong>Conversation history:</strong> Until you delete it or close your account</li>
            <li style={styles.listItem}><strong>Billing records:</strong> 7 years for tax and accounting purposes</li>
            <li style={styles.listItem}><strong>Legal obligations:</strong> As required by applicable law</li>
            <li style={styles.listItem}><strong>Anonymized data:</strong> Indefinitely for analytics and AI improvement</li>
          </ul>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>6. Your Privacy Rights</h2>

          <p style={styles.text}>
            Depending on your location, you may have the following rights:
          </p>

          <h3 style={styles.subsectionTitle}>6.1 General Rights</h3>
          <ul style={styles.list}>
            <li style={styles.listItem}><strong>Access:</strong> Request a copy of your personal data</li>
            <li style={styles.listItem}><strong>Correction:</strong> Update or correct inaccurate information</li>
            <li style={styles.listItem}><strong>Deletion:</strong> Request deletion of your data (with certain exceptions)</li>
            <li style={styles.listItem}><strong>Portability:</strong> Receive your data in a portable format</li>
            <li style={styles.listItem}><strong>Opt-out:</strong> Unsubscribe from marketing communications</li>
            <li style={styles.listItem}><strong>Object:</strong> Object to certain data processing activities</li>
          </ul>

          <h3 style={styles.subsectionTitle}>6.2 GDPR Rights (European Users)</h3>
          <p style={styles.text}>
            If you are in the European Economic Area, you have additional rights under GDPR including
            the right to restrict processing and to lodge a complaint with a supervisory authority.
          </p>

          <h3 style={styles.subsectionTitle}>6.3 CCPA Rights (California Users)</h3>
          <p style={styles.text}>
            California residents have the right to know what personal information is collected, request
            deletion, and opt-out of sales (we do not sell personal information).
          </p>

          <h3 style={styles.subsectionTitle}>6.4 Exercising Your Rights</h3>
          <p style={styles.text}>
            To exercise any of these rights, contact us at privacy@chatplatform.com or through your
            account settings. We will respond within 30 days.
          </p>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>7. Cookies and Tracking Technologies</h2>

          <h3 style={styles.subsectionTitle}>7.1 Types of Cookies We Use</h3>
          <ul style={styles.list}>
            <li style={styles.listItem}><strong>Essential cookies:</strong> Required for the Service to function (authentication, session management)</li>
            <li style={styles.listItem}><strong>Preference cookies:</strong> Remember your settings and choices</li>
            <li style={styles.listItem}><strong>Analytics cookies:</strong> Help us understand how you use the Service</li>
            <li style={styles.listItem}><strong>Marketing cookies:</strong> Track effectiveness of campaigns (with consent)</li>
          </ul>

          <h3 style={styles.subsectionTitle}>7.2 Managing Cookies</h3>
          <p style={styles.text}>
            You can control cookies through your browser settings. Disabling cookies may limit some
            Service functionality.
          </p>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>8. Children's Privacy</h2>
          <p style={styles.text}>
            Our Service is not intended for children under 13 years of age. We do not knowingly collect
            personal information from children under 13. If you believe we have collected information
            from a child under 13, please contact us immediately.
          </p>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>9. Third-Party Services</h2>
          <p style={styles.text}>
            Our Service may contain links to third-party websites and services. We are not responsible
            for their privacy practices. We encourage you to review their privacy policies.
          </p>
          <p style={styles.text}>
            <strong>Third-party services we use:</strong>
          </p>
          <ul style={styles.list}>
            <li style={styles.listItem}>Payment processing: Stripe</li>
            <li style={styles.listItem}>Cloud hosting: AWS, Azure, or similar</li>
            <li style={styles.listItem}>Analytics: Google Analytics, Mixpanel</li>
            <li style={styles.listItem}>AI providers: OpenAI, Anthropic, or similar</li>
          </ul>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>10. International Data Transfers</h2>
          <p style={styles.text}>
            Your information may be transferred to and processed in countries other than your own.
            These countries may have different data protection laws. We ensure appropriate safeguards
            are in place, including:
          </p>
          <ul style={styles.list}>
            <li style={styles.listItem}>Standard Contractual Clauses approved by the European Commission</li>
            <li style={styles.listItem}>Privacy Shield certification (where applicable)</li>
            <li style={styles.listItem}>Adequacy decisions by relevant authorities</li>
          </ul>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>11. Data Breach Notification</h2>
          <p style={styles.text}>
            In the event of a data breach that affects your personal information, we will notify you
            and relevant authorities within 72 hours as required by applicable law. We will provide
            information about the breach and steps you can take to protect yourself.
          </p>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>12. Business Accounts</h2>
          <p style={styles.text}>
            If you use our Service through a business or organization:
          </p>
          <ul style={styles.list}>
            <li style={styles.listItem}>Your organization's administrator may access your usage data and conversations</li>
            <li style={styles.listItem}>Your organization's privacy policy may also apply</li>
            <li style={styles.listItem}>Your organization is responsible for managing user permissions within their account</li>
          </ul>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>13. Changes to This Privacy Policy</h2>
          <p style={styles.text}>
            We may update this Privacy Policy from time to time. We will notify you of material changes by:
          </p>
          <ul style={styles.list}>
            <li style={styles.listItem}>Posting the new Privacy Policy on this page</li>
            <li style={styles.listItem}>Updating the "Last Updated" date</li>
            <li style={styles.listItem}>Sending you an email notification (for significant changes)</li>
          </ul>
          <p style={styles.text}>
            Your continued use of the Service after changes constitutes acceptance of the updated Privacy Policy.
          </p>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>14. Contact Us</h2>
          <p style={styles.text}>
            If you have questions about this Privacy Policy or our data practices, please contact us:
          </p>
          <div style={styles.contactBox}>
            <p style={styles.contactText}>
              <strong>Email:</strong> privacy@chatplatform.com
            </p>
            <p style={styles.contactText}>
              <strong>Data Protection Officer:</strong> dpo@chatplatform.com
            </p>
            <p style={styles.contactText}>
              <strong>Mailing Address:</strong><br />
              ChatPlatform Privacy Department<br />
              123 Tech Street, Suite 100<br />
              San Francisco, CA 94105<br />
              United States
            </p>
          </div>
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>15. Your California Privacy Rights</h2>
          <p style={styles.text}>
            California Civil Code Section 1798.83 permits users who are California residents to request
            information regarding disclosure of personal information to third parties for direct marketing
            purposes. We do not share personal information with third parties for their direct marketing purposes.
          </p>
        </section>
      </div>

      <div style={styles.footer}>
        <button onClick={() => router.push(`/${locale}/terms`)} style={styles.linkButton}>
          Terms of Service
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
  subsectionTitle: {
    fontSize: "1.15rem",
    fontWeight: "600",
    color: "#2d3748",
    marginTop: "1.5rem",
    marginBottom: "0.75rem",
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
  contactBox: {
    backgroundColor: "#f7fafc",
    padding: "1.5rem",
    borderRadius: "8px",
    border: "1px solid #e2e8f0",
  },
  contactText: {
    fontSize: "1rem",
    lineHeight: "1.75",
    color: "#4a5568",
    marginBottom: "1rem",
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
