"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";
import { ConversationSidebar, ChatMessage, MessageInput } from "@/apps/chat/components";
import Loading from "@/components/common/Loading";
import ErrorBox from "@/components/common/ErrorBox";

export default function ChatPage() {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations('chat');

  const [conversations, setConversations] = useState([]);
  const [currentConversationId, setCurrentConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isLoadingConversations, setIsLoadingConversations] = useState(true);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  async function fetchConversations() {
    try {
      setIsLoadingConversations(true);
      const res = await fetch("/api/conversations");
      if (!res.ok) throw new Error(t('error.fetch_conversations'));
      const data = await res.json();
      setConversations(data);

      // Auto-select first conversation or create new one if none exist
      if (data.length > 0 && !currentConversationId) {
        setCurrentConversationId(data[0]._id);
      } else if (data.length === 0) {
        await createNewConversation();
      }
    } catch (err) {
      console.error(err);
      setError(err.message || t('error.loading_conversations'));
    } finally {
      setIsLoadingConversations(false);
    }
  }

  async function fetchMessages() {
    if (!currentConversationId) return;

    try {
      setIsLoadingMessages(true);
      setError("");
      const res = await fetch(
        `/api/messages?conversationId=${currentConversationId}`
      );
      if (!res.ok) throw new Error(t('error.fetch_messages'));
      const data = await res.json();
      setMessages(data);
    } catch (err) {
      console.error(err);
      setError(err.message || t('error.loading_messages'));
    } finally {
      setIsLoadingMessages(false);
    }
  }

  useEffect(() => {
    fetchConversations();
  }, []);

  useEffect(() => {
    if (currentConversationId) {
      fetchMessages();
    }
  }, [currentConversationId]);

  async function createNewConversation() {
    try {
      setError("");
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: t('conversation.new') }),
      });

      if (!res.ok) throw new Error(t('error.create_conversation'));

      const newConv = await res.json();
      setConversations((prev) => [newConv, ...prev]);
      setCurrentConversationId(newConv._id);
      setMessages([]);
    } catch (err) {
      console.error(err);
      setError(err.message || t('error.creating_conversation'));
    }
  }

  async function deleteConversation(id, e) {
    e?.stopPropagation();
    if (!confirm(t('conversation.delete_confirm'))) return;

    try {
      setError("");
      const res = await fetch(`/api/conversations/${id}`, {
        method: "DELETE",
      });

      if (!res.ok) throw new Error(t('error.delete_conversation'));

      setConversations((prev) => prev.filter((c) => c._id !== id));
      if (currentConversationId === id) {
        const remaining = conversations.filter((c) => c._id !== id);
        if (remaining.length > 0) {
          setCurrentConversationId(remaining[0]._id);
        } else {
          setCurrentConversationId(null);
          setMessages([]);
          await createNewConversation();
        }
      }
    } catch (err) {
      console.error(err);
      setError(err.message || t('error.deleting_conversation'));
    }
  }

  async function renameConversation(id, newName) {
    try {
      setError("");
      const res = await fetch(`/api/conversations/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName }),
      });

      if (!res.ok) throw new Error(t('error.rename_conversation'));

      const updated = await res.json();
      setConversations((prev) =>
        prev.map((c) => (c._id === id ? { ...c, name: updated.name } : c))
      );
    } catch (err) {
      console.error(err);
      setError(err.message || t('error.renaming_conversation'));
    }
  }

  async function sendMessage() {
    if (!input.trim() || loading || !currentConversationId) return;

    const userInput = input.trim();
    setInput("");
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userInput,
          conversationId: currentConversationId,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch((err) => {
          console.error('Failed to parse error response:', err);
          return {};
        });
        throw new Error(data.error || t('error.send_message'));
      }

      const data = await res.json();
      setMessages((prev) => [...prev, data.userMessage, data.assistantMessage]);

      // Refresh conversations to update lastMessageAt
      fetchConversations();
    } catch (err) {
      console.error(err);
      setError(err.message || t('error.sending_message'));
      setInput(userInput);
    } finally {
      setLoading(false);
    }
  }

  const currentConversation = conversations.find(
    (c) => c._id === currentConversationId
  );

  return (
    <main style={styles.container}>
      <div style={styles.appContainer}>
        {/* Sidebar */}
        <ConversationSidebar
          conversations={conversations}
          currentConversationId={currentConversationId}
          onSelectConversation={setCurrentConversationId}
          onCreateConversation={createNewConversation}
          onRenameConversation={renameConversation}
          onDeleteConversation={deleteConversation}
          isLoading={isLoadingConversations}
        />

        {/* Chat Area */}
        <div style={styles.chatContainer}>
          <div style={styles.header}>
            <div>
              <h1 style={styles.title}>
                {currentConversation?.name || t('title')}
              </h1>
              <p style={styles.subtitle}>{t('subtitle')}</p>
            </div>
            <button
              onClick={() => router.push(`/${locale}/settings`)}
              style={styles.settingsButton}
              title={t('buttons.settings')}
            >
              ⚙️ {t('buttons.settings')}
            </button>
          </div>

          <div style={styles.messagesContainer}>
            {isLoadingMessages ? (
              <Loading text={t('loading.messages')} />
            ) : messages.length === 0 ? (
              <div style={styles.emptyState}>
                <span style={styles.emptyIcon}>💬</span>
                <p style={styles.emptyText}>
                  {t('empty.no_messages')}
                </p>
              </div>
            ) : (
              <>
                {messages.map((msg) => (
                  <ChatMessage key={msg._id} message={msg} />
                ))}
                <div ref={messagesEndRef} />
              </>
            )}
          </div>

          {error && <ErrorBox message={error} onClose={() => setError("")} />}

          <MessageInput
            value={input}
            onChange={setInput}
            onSubmit={sendMessage}
            disabled={loading || !currentConversationId}
          />
        </div>
      </div>
    </main>
  );
}

const styles = {
  container: {
    minHeight: "100vh",
    background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    padding: "1rem",
    fontFamily:
      "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif",
  },
  appContainer: {
    maxWidth: "1400px",
    height: "calc(100vh - 2rem)",
    margin: "0 auto",
    display: "flex",
    gap: "1rem",
    overflow: "hidden",
  },
  chatContainer: {
    flex: 1,
    backgroundColor: "#ffffff",
    borderRadius: "16px",
    boxShadow: "0 20px 60px rgba(0, 0, 0, 0.3)",
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
  },
  header: {
    padding: "1.5rem 2rem",
    borderBottom: "2px solid #e2e8f0",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  settingsButton: {
    padding: "0.75rem 1.5rem",
    fontSize: "1rem",
    fontWeight: "600",
    color: "#667eea",
    backgroundColor: "#edf2f7",
    border: "2px solid #667eea",
    borderRadius: "8px",
    cursor: "pointer",
    transition: "all 0.2s",
  },
  title: {
    fontSize: "2rem",
    fontWeight: "700",
    color: "#1a202c",
    margin: "0 0 0.25rem 0",
  },
  subtitle: {
    fontSize: "0.9rem",
    color: "#718096",
    margin: 0,
  },
  messagesContainer: {
    flex: 1,
    overflowY: "auto",
    padding: "1.5rem",
    display: "flex",
    flexDirection: "column",
    gap: "1rem",
  },
  emptyState: {
    textAlign: "center",
    padding: "3rem 0",
  },
  emptyIcon: {
    fontSize: "3rem",
    display: "block",
    marginBottom: "1rem",
  },
  emptyText: {
    color: "#718096",
    fontSize: "1.05rem",
  },
};
