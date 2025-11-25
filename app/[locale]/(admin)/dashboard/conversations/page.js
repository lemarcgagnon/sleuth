"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";
import Loading from "@/components/common/Loading";
import ErrorBox from "@/components/common/ErrorBox";
import { useModalState } from "@/hooks/useModalState";
import { theme } from "@/styles/theme";
import Modal from "@/components/common/Modal";
import { ChatMessage } from "@/apps/chat/components";
import { authFetch, isAuthenticated, isManager } from "@/lib/client/auth";
import PageHeader from "@/components/common/PageHeader";
import Card from "@/components/common/Card";
import Button from "@/components/common/Button";
import Badge from "@/components/common/Badge";

export default function ConversationsPage() {
  const t = useTranslations("dashboard");
  const router = useRouter();
  const locale = useLocale();

  // UI State
  const [ui, setUI] = useState({
    loading: true,
    error: null,
    actionLoading: false
  });

  // Data State
  const [data, setData] = useState({
    conversations: [],
    currentUser: null
  });

  // Selection State
  const [selection, setSelection] = useState({
    selectedConv: null,
    deleteConfirm: null
  });

  // Modal State
  const deleteModal = useModalState();
  const viewModal = useModalState();

  // Filters
  const [filters, setFilters] = useState({
    search: "",
    status: ""
  });
  const [skip, setSkip] = useState(0);
  const [total, setTotal] = useState(0);
  const limit = 20;

  useEffect(() => {
    // Check authentication
    if (!isAuthenticated()) {
      router.push(`/${locale}/login`);
      return;
    }

    if (!isManager()) {
      router.push(`/${locale}/chat`);
      return;
    }

    fetchConversations();
  }, [filters.search, filters.status, router]);

  const fetchConversations = async () => {
    try {
      setUI(prev => ({ ...prev, loading: true, error: null }));

      const params = new URLSearchParams();
      if (filters.search) params.append("search", filters.search);
      params.append("skip", skip.toString());
      params.append("limit", limit.toString());

      const response = await authFetch(`/api/admin/conversations?${params}`);

      if (!response.ok) {
        throw new Error(t("conversations.error_fetch") || "Failed to fetch conversations");
      }

      const data = await response.json();
      setData(prev => ({ ...prev, conversations: data.conversations || [] }));
      setTotal(data.total || 0);
    } catch (err) {
      setUI(prev => ({ ...prev, error: err.message }));
      console.error("Fetch conversations error:", err);
    } finally {
      setUI(prev => ({ ...prev, loading: false }));
    }
  };

  const handleViewConversation = async (conv) => {
    try {
      setUI(prev => ({ ...prev, actionLoading: true }));
      const response = await authFetch(`/api/admin/conversations/${conv._id}`);

      if (!response.ok) {
        throw new Error(t("conversations.error_fetch_details") || "Failed to fetch conversation details");
      }

      const data = await response.json();
      viewModal.open(data);
    } catch (err) {
      alert(err.message);
    } finally {
      setUI(prev => ({ ...prev, actionLoading: false }));
    }
  };

  const handleDeleteConversation = (conversation) => {
    deleteModal.open(conversation);
  };

  const confirmDelete = async () => {
    if (!deleteModal.data?._id) return;

    try {
      setUI(prev => ({ ...prev, actionLoading: true }));
      const response = await authFetch(`/api/admin/conversations/${deleteModal.data._id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || t("conversations.error_delete") || "Failed to delete conversation");
      }

      deleteModal.close();
      await fetchConversations();
    } catch (err) {
      alert(err.message);
    } finally {
      setUI(prev => ({ ...prev, actionLoading: false }));
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return t("conversations.unknown") || "Unknown";
    return new Date(dateString).toLocaleString(locale);
  };

  if (ui.loading && data.conversations.length === 0) {
    return <Loading />;
  }

  return (
    <div style={theme.pageLayout.container}>
      <PageHeader
        icon={theme.icons.conversations}
        title={t("conversations.title")}
        subtitle={t("conversations.subtitle") || "View and manage all conversations across users"}
      />

      {ui.error && <ErrorBox message={ui.error} onClose={() => setUI(prev => ({ ...prev, error: null }))} />}

      <div style={{ marginBottom: theme.spacing[6] }}>
        <input
          type="text"
          placeholder={t("conversations.search_placeholder")}
          value={filters.search}
          onChange={(e) => {
            setFilters({ ...filters, search: e.target.value });
            setSkip(0);
          }}
          style={theme.inputStyles.base}
        />
      </div>

      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: theme.colors.neutral.gray50, borderBottom: `1px solid ${theme.colors.neutral.gray200}` }}>
                <th style={{ padding: theme.spacing[4], textAlign: 'left', fontWeight: theme.fontWeights.semibold, color: theme.colors.neutral.gray600 }}>{t("conversations.table.name")}</th>
                <th style={{ padding: theme.spacing[4], textAlign: 'left', fontWeight: theme.fontWeights.semibold, color: theme.colors.neutral.gray600 }}>{t("conversations.table.user")}</th>
                <th style={{ padding: theme.spacing[4], textAlign: 'left', fontWeight: theme.fontWeights.semibold, color: theme.colors.neutral.gray600 }}>{t("conversations.table.messages")}</th>
                <th style={{ padding: theme.spacing[4], textAlign: 'left', fontWeight: theme.fontWeights.semibold, color: theme.colors.neutral.gray600 }}>{t("conversations.table.last_message")}</th>
                <th style={{ padding: theme.spacing[4], textAlign: 'left', fontWeight: theme.fontWeights.semibold, color: theme.colors.neutral.gray600 }}>{t("conversations.table.created")}</th>
                <th style={{ padding: theme.spacing[4], textAlign: 'left', fontWeight: theme.fontWeights.semibold, color: theme.colors.neutral.gray600 }}>{t("conversations.table.actions")}</th>
              </tr>
            </thead>
            <tbody>
              {data.conversations.map((conv) => (
                <tr key={conv._id} style={{ borderBottom: `1px solid ${theme.colors.neutral.gray100}`, transition: 'background 0.2s' }} onMouseEnter={(e) => e.currentTarget.style.background = theme.colors.neutral.gray50} onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}>
                  <td style={{ padding: theme.spacing[4], color: theme.colors.neutral.gray800, fontWeight: theme.fontWeights.medium }}>{conv.name}</td>
                  <td style={{ padding: theme.spacing[4] }}>
                    {conv.userId ? (
                      <div>
                        <div style={{ fontWeight: theme.fontWeights.medium, color: theme.colors.neutral.gray800 }}>{conv.userId.name}</div>
                        <div style={{ fontSize: theme.fontSizes.sm, color: theme.colors.neutral.gray500 }}>{conv.userId.email}</div>
                      </div>
                    ) : (
                      <span style={{ color: theme.colors.neutral.gray400, fontStyle: 'italic' }}>{t("conversations.no_user")}</span>
                    )}
                  </td>
                  <td style={{ padding: theme.spacing[4] }}>
                    <Badge variant="info" icon={theme.icons.messages}>
                      {conv.messageCount || 0}
                    </Badge>
                  </td>
                  <td style={{ padding: theme.spacing[4], color: theme.colors.neutral.gray600 }}>{formatDate(conv.lastMessageAt)}</td>
                  <td style={{ padding: theme.spacing[4], color: theme.colors.neutral.gray600 }}>{formatDate(conv.createdAt)}</td>
                  <td style={{ padding: theme.spacing[4] }}>
                    <div style={{ display: 'flex', gap: theme.spacing[2] }}>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleViewConversation(conv)}
                        disabled={ui.actionLoading}
                        title={t("conversations.view_messages")}
                        style={{ padding: theme.spacing[2] }}
                      >
                        👁️
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteConversation(conv)}
                        disabled={ui.actionLoading}
                        title={t("conversations.delete_conversation")}
                        style={{ padding: theme.spacing[2] }}
                      >
                        {theme.icons.delete}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {data.conversations.length === 0 && !ui.loading && (
          <div style={{ padding: theme.spacing[8], textAlign: 'center', color: theme.colors.neutral.gray500 }}>
            <p>{t("conversations.no_conversations")}</p>
          </div>
        )}
      </Card>

      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: theme.spacing[4], marginTop: theme.spacing[6] }}>
        <Button
          variant="secondary"
          onClick={() => setSkip(Math.max(0, skip - limit))}
          disabled={skip === 0 || ui.loading}
        >
          {t("conversations.pagination.previous")}
        </Button>
        <span style={{ color: theme.colors.neutral.gray600 }}>
          {t("conversations.pagination.showing", { start: skip + 1, end: Math.min(skip + limit, total), total })}
        </span>
        <Button
          variant="secondary"
          onClick={() => setSkip(skip + limit)}
          disabled={skip + limit >= total || ui.loading}
        >
          {t("conversations.pagination.next")}
        </Button>
      </div>

      {/* View Conversation Modal */}
      <Modal
        isOpen={viewModal.isOpen}
        onClose={() => {
          viewModal.close();
        }}
        title={viewModal.data?.name || "Conversation"}
      >
        {viewModal.data && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: theme.spacing[6] }}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: theme.spacing[4],
              background: theme.colors.neutral.gray50,
              padding: theme.spacing[4],
              borderRadius: '12px'
            }}>
              <div>
                <strong style={{ display: 'block', fontSize: theme.fontSizes.sm, color: theme.colors.neutral.gray500, marginBottom: theme.spacing[1] }}>{t("conversations.modal.user")}</strong>
                <div style={{ fontWeight: theme.fontWeights.medium }}>{viewModal.data.userId?.name || t("conversations.unknown")}</div>
              </div>
              <div>
                <strong style={{ display: 'block', fontSize: theme.fontSizes.sm, color: theme.colors.neutral.gray500, marginBottom: theme.spacing[1] }}>{t("conversations.modal.email")}</strong>
                <div style={{ fontWeight: theme.fontWeights.medium }}>{viewModal.data.userId?.email || "N/A"}</div>
              </div>
              <div>
                <strong style={{ display: 'block', fontSize: theme.fontSizes.sm, color: theme.colors.neutral.gray500, marginBottom: theme.spacing[1] }}>{t("conversations.modal.messages")}</strong>
                <div style={{ fontWeight: theme.fontWeights.medium }}>{viewModal.data.messageCount || 0}</div>
              </div>
              <div>
                <strong style={{ display: 'block', fontSize: theme.fontSizes.sm, color: theme.colors.neutral.gray500, marginBottom: theme.spacing[1] }}>{t("conversations.modal.last_activity")}</strong>
                <div style={{ fontWeight: theme.fontWeights.medium }}>{formatDate(viewModal.data.updatedAt)}</div>
              </div>
            </div>

            <div style={{
              maxHeight: '400px',
              overflowY: 'auto',
              padding: theme.spacing[4],
              border: `1px solid ${theme.colors.neutral.gray200}`,
              borderRadius: '12px',
              display: 'flex',
              flexDirection: 'column',
              gap: theme.spacing[4]
            }}>
              {viewModal.data.messages?.map((msg, index) => (
                <ChatMessage key={index} message={msg} />
              ))}
              {(!viewModal.data.messages ||
                viewModal.data.messages.length === 0) && (
                  <div style={{ textAlign: 'center', color: theme.colors.neutral.gray500, padding: theme.spacing[4] }}>
                    {t("conversations.modal.no_messages")}
                  </div>
                )}
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      {deleteModal.isOpen && (
        <Modal
          isOpen={deleteModal.isOpen}
          title={t("conversations.confirm_delete")}
          onClose={deleteModal.close}
        >
          <div style={{ textAlign: 'center' }}>
            <p style={{ fontSize: theme.fontSizes.lg, marginBottom: theme.spacing[2] }}>
              {t("conversations.delete_confirm_text", { name: deleteModal.data?.name })}
            </p>
            <p style={{ color: theme.colors.error.main, marginBottom: theme.spacing[6] }}>
              {t("conversations.delete_warning")}
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: theme.spacing[4] }}>
              <Button
                variant="ghost"
                onClick={deleteModal.close}
                disabled={ui.actionLoading}
              >
                {t("conversations.cancel")}
              </Button>
              <Button
                variant="danger"
                onClick={confirmDelete}
                loading={ui.actionLoading}
                icon={theme.icons.delete}
              >
                {t("conversations.delete")}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

