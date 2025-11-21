"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Loading from "@/components/common/Loading";
import ErrorBox from "@/components/common/ErrorBox";
import Modal from "@/components/common/Modal";
import ChatMessage from "@/components/chat/ChatMessage";
import { authFetch, isAuthenticated, isManager } from "@/lib/client/auth";

export default function ConversationsPage() {
  const router = useRouter();
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Filters
  const [search, setSearch] = useState("");
  const [skip, setSkip] = useState(0);
  const [total, setTotal] = useState(0);
  const limit = 20;

  // Stats
  const convStats = {
    total: conversations.length,
    totalMessages: conversations.reduce((sum, c) => sum + (c.messageCount || 0), 0),
    avgMessages:
      conversations.length > 0
        ? (
            conversations.reduce((sum, c) => sum + (c.messageCount || 0), 0) /
            conversations.length
          ).toFixed(1)
        : 0,
    withUsers: conversations.filter((c) => c.userId).length,
  };

  useEffect(() => {
    // Check authentication
    if (!isAuthenticated()) {
      router.push("/login");
      return;
    }

    if (!isManager()) {
      router.push("/chat");
      return;
    }

    fetchConversations();
  }, [search, skip, router]);

  const fetchConversations = async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();
      if (search) params.append("search", search);
      params.append("skip", skip.toString());
      params.append("limit", limit.toString());

      const response = await authFetch(`/api/admin/conversations?${params}`);

      if (!response.ok) {
        throw new Error("Failed to fetch conversations");
      }

      const data = await response.json();
      setConversations(data.conversations || []);
      setTotal(data.total || 0);
    } catch (err) {
      setError(err.message);
      console.error("Fetch conversations error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleViewConversation = async (conv) => {
    try {
      setActionLoading(true);
      const response = await authFetch(`/api/admin/conversations/${conv._id}`);

      if (!response.ok) {
        throw new Error("Failed to fetch conversation details");
      }

      const data = await response.json();
      setSelectedConversation(data);
      setViewModalOpen(true);
    } catch (err) {
      alert(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteConversation = (conv) => {
    setDeleteConfirm(conv);
  };

  const confirmDelete = async () => {
    if (!deleteConfirm) return;

    try {
      setActionLoading(true);
      const response = await authFetch(
        `/api/admin/conversations/${deleteConfirm._id}`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to delete conversation");
      }

      await fetchConversations();
      setDeleteConfirm(null);
    } catch (err) {
      alert(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "Unknown";
    return new Date(dateString).toLocaleString();
  };

  if (loading && conversations.length === 0) {
    return <Loading />;
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Conversations</h1>
          <p style={styles.subtitle}>
            View and manage all conversations across users
          </p>
        </div>
      </div>

      {/* Quick Stats */}
      <div style={styles.statsGrid}>
        <div style={styles.statCard}>
          <div style={styles.statIcon}>💬</div>
          <div style={styles.statContent}>
            <div style={styles.statValue}>{total || 0}</div>
            <div style={styles.statLabel}>Total Conversations</div>
          </div>
        </div>
        <div style={styles.statCard}>
          <div style={styles.statIcon}>💭</div>
          <div style={styles.statContent}>
            <div style={styles.statValue}>{convStats.totalMessages}</div>
            <div style={styles.statLabel}>Total Messages</div>
          </div>
        </div>
        <div style={styles.statCard}>
          <div style={styles.statIcon}>📊</div>
          <div style={styles.statContent}>
            <div style={styles.statValue}>{convStats.avgMessages}</div>
            <div style={styles.statLabel}>Avg Messages/Conv</div>
          </div>
        </div>
        <div style={styles.statCard}>
          <div style={styles.statIcon}>👥</div>
          <div style={styles.statContent}>
            <div style={styles.statValue}>{convStats.withUsers}</div>
            <div style={styles.statLabel}>With Users</div>
          </div>
        </div>
      </div>

      {error && <ErrorBox message={error} onClose={() => setError(null)} />}

      <div style={styles.filters}>
        <input
          type="text"
          placeholder="Search conversations..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setSkip(0);
          }}
          style={styles.searchInput}
        />
      </div>

      <div style={styles.tableContainer}>
        <table style={styles.table}>
          <thead>
            <tr style={styles.headerRow}>
              <th style={styles.th}>Conversation</th>
              <th style={styles.th}>User</th>
              <th style={styles.th}>Messages</th>
              <th style={styles.th}>Last Activity</th>
              <th style={styles.th}>Created</th>
              <th style={styles.th}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {conversations.map((conv) => (
              <tr key={conv._id} style={styles.row}>
                <td style={styles.td}>{conv.name}</td>
                <td style={styles.td}>
                  {conv.userId ? (
                    <div>
                      <div style={styles.userName}>{conv.userId.name}</div>
                      <div style={styles.userEmail}>{conv.userId.email}</div>
                    </div>
                  ) : (
                    <span style={styles.noUser}>No user</span>
                  )}
                </td>
                <td style={styles.td}>{conv.messageCount || 0}</td>
                <td style={styles.td}>{formatDate(conv.lastMessageAt)}</td>
                <td style={styles.td}>{formatDate(conv.createdAt)}</td>
                <td style={styles.td}>
                  <div style={styles.actions}>
                    <button
                      onClick={() => handleViewConversation(conv)}
                      style={styles.viewButton}
                      title="View messages"
                      disabled={actionLoading}
                    >
                      👁️
                    </button>
                    <button
                      onClick={() => handleDeleteConversation(conv)}
                      style={styles.deleteButton}
                      title="Delete conversation"
                      disabled={actionLoading}
                    >
                      🗑️
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {conversations.length === 0 && !loading && (
          <div style={styles.empty}>
            <p>No conversations found</p>
          </div>
        )}
      </div>

      <div style={styles.pagination}>
        <button
          onClick={() => setSkip(Math.max(0, skip - limit))}
          disabled={skip === 0 || loading}
          style={styles.paginationButton}
        >
          Previous
        </button>
        <span style={styles.paginationInfo}>
          Showing {skip + 1} - {Math.min(skip + limit, total)} of {total}
        </span>
        <button
          onClick={() => setSkip(skip + limit)}
          disabled={skip + limit >= total || loading}
          style={styles.paginationButton}
        >
          Next
        </button>
      </div>

      {/* View Conversation Modal */}
      <Modal
        isOpen={viewModalOpen}
        onClose={() => {
          setViewModalOpen(false);
          setSelectedConversation(null);
        }}
        title={selectedConversation?.name || "Conversation"}
      >
        {selectedConversation && (
          <div style={styles.conversationView}>
            <div style={styles.conversationMeta}>
              <div>
                <strong>User:</strong>{" "}
                {selectedConversation.userId?.name || "Unknown"}
              </div>
              <div>
                <strong>Email:</strong>{" "}
                {selectedConversation.userId?.email || "N/A"}
              </div>
              <div>
                <strong>Messages:</strong>{" "}
                {selectedConversation.messages?.length || 0}
              </div>
              <div>
                <strong>Last Activity:</strong>{" "}
                {formatDate(selectedConversation.lastMessageAt)}
              </div>
            </div>

            <div style={styles.messagesContainer}>
              {selectedConversation.messages?.map((msg, index) => (
                <ChatMessage key={index} message={msg} />
              ))}
              {(!selectedConversation.messages ||
                selectedConversation.messages.length === 0) && (
                <div style={styles.noMessages}>No messages in this conversation</div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <Modal
          isOpen={!!deleteConfirm}
          onClose={() => setDeleteConfirm(null)}
          title="Confirm Delete"
        >
          <div style={styles.deleteConfirm}>
            <p style={styles.deleteText}>
              Are you sure you want to delete the conversation{" "}
              <strong>{deleteConfirm.name}</strong>?
            </p>
            <p style={styles.deleteWarning}>
              This action cannot be undone and will delete all messages in this
              conversation.
            </p>
            <div style={styles.deleteActions}>
              <button
                onClick={() => setDeleteConfirm(null)}
                style={styles.cancelButton}
                disabled={actionLoading}
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                style={styles.deleteButtonFull}
                disabled={actionLoading}
              >
                {actionLoading ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

const styles = {
  container: {
    padding: "2rem",
    maxWidth: "1400px",
    margin: "0 auto",
  },
  header: {
    marginBottom: "2rem",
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
  },
  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
    gap: "1rem",
    marginBottom: "2rem",
  },
  statCard: {
    backgroundColor: "#ffffff",
    padding: "1.25rem",
    borderRadius: "10px",
    boxShadow: "0 1px 3px rgba(0, 0, 0, 0.1)",
    display: "flex",
    alignItems: "center",
    gap: "1rem",
    border: "2px solid #e2e8f0",
  },
  statIcon: {
    fontSize: "2rem",
    lineHeight: 1,
  },
  statContent: {
    flex: 1,
  },
  statValue: {
    fontSize: "1.75rem",
    fontWeight: "700",
    color: "#1a202c",
    lineHeight: 1,
    marginBottom: "0.25rem",
  },
  statLabel: {
    fontSize: "0.875rem",
    color: "#718096",
    fontWeight: "600",
  },
  filters: {
    marginBottom: "1.5rem",
  },
  searchInput: {
    width: "100%",
    maxWidth: "500px",
    padding: "0.75rem",
    fontSize: "1rem",
    border: "2px solid #e2e8f0",
    borderRadius: "8px",
    outline: "none",
  },
  tableContainer: {
    backgroundColor: "#ffffff",
    borderRadius: "12px",
    boxShadow: "0 1px 3px rgba(0, 0, 0, 0.1)",
    overflow: "auto",
    marginBottom: "1.5rem",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
  },
  headerRow: {
    backgroundColor: "#f7fafc",
  },
  th: {
    padding: "1rem",
    textAlign: "left",
    fontSize: "0.875rem",
    fontWeight: "600",
    color: "#4a5568",
    textTransform: "uppercase",
    letterSpacing: "0.05em",
    borderBottom: "2px solid #e2e8f0",
  },
  row: {
    borderBottom: "1px solid #e2e8f0",
  },
  td: {
    padding: "1rem",
    fontSize: "0.95rem",
    color: "#1a202c",
  },
  userName: {
    fontWeight: "600",
    fontSize: "0.95rem",
  },
  userEmail: {
    fontSize: "0.875rem",
    color: "#718096",
  },
  noUser: {
    color: "#a0aec0",
    fontStyle: "italic",
  },
  actions: {
    display: "flex",
    gap: "0.5rem",
  },
  viewButton: {
    padding: "0.25rem",
    backgroundColor: "transparent",
    border: "none",
    cursor: "pointer",
    fontSize: "1rem",
    opacity: 0.6,
    transition: "opacity 0.2s",
  },
  deleteButton: {
    padding: "0.25rem",
    backgroundColor: "transparent",
    border: "none",
    cursor: "pointer",
    fontSize: "1rem",
    opacity: 0.6,
    transition: "opacity 0.2s",
  },
  empty: {
    padding: "3rem",
    textAlign: "center",
    color: "#718096",
  },
  pagination: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    gap: "1rem",
  },
  paginationButton: {
    padding: "0.5rem 1rem",
    fontSize: "0.95rem",
    fontWeight: "600",
    color: "#667eea",
    backgroundColor: "#ffffff",
    border: "2px solid #667eea",
    borderRadius: "6px",
    cursor: "pointer",
    transition: "all 0.2s",
  },
  paginationInfo: {
    fontSize: "0.95rem",
    color: "#4a5568",
  },
  conversationView: {
    display: "flex",
    flexDirection: "column",
    gap: "1.5rem",
  },
  conversationMeta: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "0.75rem",
    padding: "1rem",
    backgroundColor: "#f7fafc",
    borderRadius: "8px",
    fontSize: "0.95rem",
    color: "#1a202c",
  },
  messagesContainer: {
    display: "flex",
    flexDirection: "column",
    gap: "1rem",
    maxHeight: "500px",
    overflowY: "auto",
  },
  noMessages: {
    padding: "2rem",
    textAlign: "center",
    color: "#718096",
  },
  deleteConfirm: {
    display: "flex",
    flexDirection: "column",
    gap: "1rem",
  },
  deleteText: {
    fontSize: "1rem",
    color: "#1a202c",
  },
  deleteWarning: {
    fontSize: "0.95rem",
    color: "#e53e3e",
    fontWeight: "600",
  },
  deleteActions: {
    display: "flex",
    gap: "1rem",
    justifyContent: "flex-end",
    marginTop: "1rem",
  },
  cancelButton: {
    padding: "0.75rem 1.5rem",
    fontSize: "1rem",
    fontWeight: "600",
    color: "#4a5568",
    backgroundColor: "#e2e8f0",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
  },
  deleteButtonFull: {
    padding: "0.75rem 1.5rem",
    fontSize: "1rem",
    fontWeight: "600",
    color: "#ffffff",
    backgroundColor: "#e53e3e",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
  },
};
