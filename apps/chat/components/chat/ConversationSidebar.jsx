"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";

export default function ConversationSidebar({
  conversations,
  currentConversationId,
  onSelectConversation,
  onCreateConversation,
  onRenameConversation,
  onDeleteConversation,
  isLoading,
}) {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations('chat');
  const [editingConvId, setEditingConvId] = useState(null);
  const [editingName, setEditingName] = useState("");

  const handleStartEdit = (conv, e) => {
    e.stopPropagation();
    setEditingConvId(conv._id);
    setEditingName(conv.name);
  };

  const handleSaveEdit = (convId) => {
    if (editingName.trim()) {
      onRenameConversation(convId, editingName);
    }
    setEditingConvId(null);
    setEditingName("");
  };

  const handleCancelEdit = () => {
    setEditingConvId(null);
    setEditingName("");
  };

  const handleLogout = () => {
    // Clear localStorage
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    // Redirect to login
    router.push(`/${locale}/login`);
  };

  return (
    <div style={styles.sidebar}>
      <div style={styles.sidebarHeader}>
        <h2 style={styles.sidebarTitle}>{t('sidebar.title')}</h2>
        <button onClick={onCreateConversation} style={styles.newButton}>
          + {t('buttons.new')}
        </button>
      </div>

      <div style={styles.navLinks}>
        <button onClick={() => router.push(`/${locale}/`)} style={styles.navLink}>
          🏠 {t('buttons.home')}
        </button>
        <button onClick={() => router.push(`/${locale}/settings`)} style={styles.navLink}>
          ⚙️ {t('buttons.settings')}
        </button>
        <button onClick={() => router.push(`/${locale}/dashboard`)} style={styles.navLink}>
          📊 {t('buttons.dashboard')}
        </button>
        <button onClick={handleLogout} style={styles.logoutButton}>
          🚪 {t('buttons.logout')}
        </button>
      </div>

      <div style={styles.conversationList}>
        {isLoading ? (
          <div style={styles.sidebarLoading}>{t('sidebar.loading')}</div>
        ) : conversations.length === 0 ? (
          <div style={styles.sidebarEmpty}>{t('sidebar.empty')}</div>
        ) : (
          conversations.map((conv) => (
            <div
              key={conv._id}
              onClick={() => onSelectConversation(conv._id)}
              style={{
                ...styles.conversationItem,
                ...(currentConversationId === conv._id
                  ? styles.conversationItemActive
                  : {}),
              }}
            >
              {editingConvId === conv._id ? (
                <input
                  type="text"
                  value={editingName}
                  onChange={(e) => setEditingName(e.target.value)}
                  onBlur={() => handleSaveEdit(conv._id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      handleSaveEdit(conv._id);
                    } else if (e.key === "Escape") {
                      handleCancelEdit();
                    }
                  }}
                  onClick={(e) => e.stopPropagation()}
                  autoFocus
                  style={styles.conversationInput}
                />
              ) : (
                <div style={styles.conversationInfo}>
                  <div style={styles.conversationName}>{conv.name}</div>
                  <div style={styles.conversationMeta}>
                    {conv.messageCount || 0} {t('message.count')}
                  </div>
                </div>
              )}
              <div style={styles.conversationActions}>
                <button
                  onClick={(e) => handleStartEdit(conv, e)}
                  style={styles.iconButton}
                  title={t('buttons.rename')}
                >
                  ✏️
                </button>
                <button
                  onClick={(e) => onDeleteConversation(conv._id, e)}
                  style={styles.iconButton}
                  title={t('buttons.delete')}
                >
                  🗑️
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

const styles = {
  sidebar: {
    width: "300px",
    backgroundColor: "#ffffff",
    borderRadius: "16px",
    boxShadow: "0 20px 60px rgba(0, 0, 0, 0.3)",
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
  },
  sidebarHeader: {
    padding: "1.5rem",
    borderBottom: "2px solid #e2e8f0",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sidebarTitle: {
    fontSize: "1.25rem",
    fontWeight: "700",
    color: "#1a202c",
    margin: 0,
  },
  newButton: {
    padding: "0.5rem 1rem",
    fontSize: "0.875rem",
    fontWeight: "600",
    color: "#ffffff",
    backgroundColor: "#667eea",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
    transition: "background-color 0.2s",
  },
  navLinks: {
    padding: "1rem",
    borderBottom: "1px solid #e2e8f0",
    display: "flex",
    flexDirection: "column",
    gap: "0.5rem",
  },
  navLink: {
    padding: "0.75rem",
    fontSize: "0.95rem",
    fontWeight: "600",
    color: "#4a5568",
    backgroundColor: "#f7fafc",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
    transition: "all 0.2s",
    textAlign: "left",
    fontFamily: "inherit",
  },
  logoutButton: {
    padding: "0.75rem",
    fontSize: "0.95rem",
    fontWeight: "600",
    color: "#ffffff",
    backgroundColor: "#e53e3e",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
    transition: "all 0.2s",
    textAlign: "left",
    fontFamily: "inherit",
  },
  conversationList: {
    flex: 1,
    overflowY: "auto",
    padding: "0.5rem",
  },
  sidebarLoading: {
    padding: "2rem",
    textAlign: "center",
    color: "#718096",
  },
  sidebarEmpty: {
    padding: "2rem",
    textAlign: "center",
    color: "#718096",
  },
  conversationItem: {
    padding: "1rem",
    margin: "0.25rem 0",
    borderRadius: "8px",
    cursor: "pointer",
    transition: "background-color 0.2s",
    backgroundColor: "#f7fafc",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "0.5rem",
  },
  conversationItemActive: {
    backgroundColor: "#edf2f7",
    borderLeft: "3px solid #667eea",
  },
  conversationInfo: {
    flex: 1,
    minWidth: 0,
  },
  conversationName: {
    fontSize: "0.95rem",
    fontWeight: "600",
    color: "#1a202c",
    marginBottom: "0.25rem",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  conversationMeta: {
    fontSize: "0.75rem",
    color: "#718096",
  },
  conversationActions: {
    display: "flex",
    gap: "0.25rem",
  },
  iconButton: {
    padding: "0.25rem",
    fontSize: "0.875rem",
    backgroundColor: "transparent",
    border: "none",
    borderRadius: "4px",
    cursor: "pointer",
    opacity: 0.6,
    transition: "opacity 0.2s",
  },
  conversationInput: {
    flex: 1,
    padding: "0.5rem",
    fontSize: "0.9rem",
    border: "2px solid #667eea",
    borderRadius: "4px",
    outline: "none",
  },
};
