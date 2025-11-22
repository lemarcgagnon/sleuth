"use client";

import { useTranslations } from "next-intl";

export default function ChatMessage({ message }) {
  const t = useTranslations('chat.message');
  const isUser = message.role === "user";

  return (
    <div
      style={{
        ...styles.messageWrapper,
        ...(isUser ? styles.userMessageWrapper : styles.assistantMessageWrapper),
      }}
    >
      <div
        style={{
          ...styles.message,
          ...(isUser ? styles.userMessage : styles.assistantMessage),
        }}
      >
        <div style={styles.messageRole}>
          {isUser ? t('role_user') : t('role_assistant')}
        </div>
        <div style={styles.messageContent}>{message.content}</div>
      </div>
    </div>
  );
}

const styles = {
  messageWrapper: {
    display: "flex",
    width: "100%",
  },
  userMessageWrapper: {
    justifyContent: "flex-end",
  },
  assistantMessageWrapper: {
    justifyContent: "flex-start",
  },
  message: {
    maxWidth: "70%",
    padding: "1rem",
    borderRadius: "12px",
    wordWrap: "break-word",
  },
  userMessage: {
    backgroundColor: "#667eea",
    color: "#ffffff",
  },
  assistantMessage: {
    backgroundColor: "#f7fafc",
    color: "#1a202c",
    border: "1px solid #e2e8f0",
  },
  messageRole: {
    fontSize: "0.75rem",
    fontWeight: "600",
    marginBottom: "0.5rem",
    opacity: 0.8,
    textTransform: "uppercase",
    letterSpacing: "0.5px",
  },
  messageContent: {
    fontSize: "1rem",
    lineHeight: "1.5",
    whiteSpace: "pre-wrap",
  },
};
