"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Loading from "@/components/common/Loading";

import { Suspense } from "react";

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [status, setStatus] = useState("verifying"); // verifying, success, error
  const [message, setMessage] = useState("");
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setError("Invalid verification link. Token is missing.");
      return;
    }

    verifyEmail();
  }, [token]);

  const verifyEmail = async () => {
    try {
      setStatus("verifying");
      const response = await fetch(
        `/api/auth/verify-email?token=${encodeURIComponent(token)}`
      );

      const data = await response.json();

      if (response.ok) {
        setStatus("success");
        setMessage(
          data.message ||
          "Email verified successfully! Your account is now active."
        );

        // Redirect to login after 3 seconds
        setTimeout(() => {
          router.push("/login");
        }, 3000);
      } else {
        setStatus("error");
        setError(data.error || "Failed to verify email");
      }
    } catch (err) {
      console.error("Verification error:", err);
      setStatus("error");
      setError("Failed to verify email. Please try again later.");
    }
  };

  const handleResendVerification = () => {
    router.push("/resend-verification");
  };

  if (status === "verifying") {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <Loading />
          <h1 style={styles.title}>Verifying your email...</h1>
          <p style={styles.subtitle}>Please wait while we verify your email address.</p>
        </div>
      </div>
    );
  }

  if (status === "success") {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <div style={styles.successIcon}>✓</div>
          <h1 style={styles.title}>Email Verified!</h1>
          <p style={styles.message}>{message}</p>
          <p style={styles.redirect}>Redirecting to login page...</p>
          <button onClick={() => router.push("/login")} style={styles.button}>
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <div style={styles.errorIcon}>✗</div>
          <h1 style={styles.title}>Verification Failed</h1>
          <p style={styles.error}>{error}</p>
          <div style={styles.actions}>
            <button onClick={handleResendVerification} style={styles.button}>
              Resend Verification Email
            </button>
            <button
              onClick={() => router.push("/login")}
              style={styles.secondaryButton}
            >
              Back to Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<Loading />}>
      <VerifyEmailContent />
    </Suspense>
  );
}

const styles = {
  container: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "2rem",
    background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: "12px",
    padding: "3rem",
    maxWidth: "500px",
    width: "100%",
    textAlign: "center",
    boxShadow: "0 10px 40px rgba(0, 0, 0, 0.2)",
  },
  successIcon: {
    width: "80px",
    height: "80px",
    margin: "0 auto 1.5rem",
    borderRadius: "50%",
    backgroundColor: "#48bb78",
    color: "#ffffff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "3rem",
    fontWeight: "700",
  },
  errorIcon: {
    width: "80px",
    height: "80px",
    margin: "0 auto 1.5rem",
    borderRadius: "50%",
    backgroundColor: "#e53e3e",
    color: "#ffffff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "3rem",
    fontWeight: "700",
  },
  title: {
    fontSize: "2rem",
    fontWeight: "700",
    color: "#1a202c",
    marginBottom: "1rem",
  },
  subtitle: {
    fontSize: "1rem",
    color: "#718096",
    marginBottom: "1.5rem",
  },
  message: {
    fontSize: "1.1rem",
    color: "#2d3748",
    marginBottom: "1.5rem",
    lineHeight: "1.6",
  },
  error: {
    fontSize: "1rem",
    color: "#e53e3e",
    marginBottom: "1.5rem",
    lineHeight: "1.6",
  },
  redirect: {
    fontSize: "0.95rem",
    color: "#718096",
    marginBottom: "1.5rem",
    fontStyle: "italic",
  },
  actions: {
    display: "flex",
    flexDirection: "column",
    gap: "1rem",
  },
  button: {
    padding: "0.875rem 1.5rem",
    fontSize: "1rem",
    fontWeight: "600",
    color: "#ffffff",
    backgroundColor: "#667eea",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    transition: "all 0.2s",
    width: "100%",
  },
  secondaryButton: {
    padding: "0.875rem 1.5rem",
    fontSize: "1rem",
    fontWeight: "600",
    color: "#667eea",
    backgroundColor: "#ffffff",
    border: "2px solid #667eea",
    borderRadius: "8px",
    cursor: "pointer",
    transition: "all 0.2s",
    width: "100%",
  },
};
