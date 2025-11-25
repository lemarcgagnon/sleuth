"use client";

import { useState, useEffect, use } from "react";
import { useRouter, useParams } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";
import { authFetch, isAuthenticated, isManager } from "@/lib/client/auth";
import Loading from "@/components/common/Loading";
import ErrorBox from "@/components/common/ErrorBox";
import Modal from "@/components/common/Modal";
import PageHeader from "@/components/common/PageHeader";
import Card from "@/components/common/Card";
import Button from "@/components/common/Button";
import Badge from "@/components/common/Badge";
import { useModalState } from "@/hooks/useModalState";
import { theme } from "@/styles/theme";

export default function DepartmentDetailPage({ params }) {
  const unwrappedParams = use(params);
  const departmentId = unwrappedParams.id;
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations('dashboard');

  // UI State
  const [ui, setUI] = useState({
    loading: true,
    error: null,
    editMode: false,
    actionLoading: false
  });

  // Data State
  const [data, setData] = useState({
    department: null,
    members: [],
    availableUsers: []
  });

  // Selection State
  const [selection, setSelection] = useState({
    selectedUsers: []
  });

  // Modals
  const addModal = useModalState();
  const deleteModal = useModalState();

  // Form Data (keep separate - complex)
  const [formData, setFormData] = useState({});

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push(`/${locale}/login`);
      return;
    }

    if (!isManager()) {
      router.push(`/${locale}/chat`);
      return;
    }

    fetchDepartmentDetails();
    fetchMembers();
    fetchAvailableUsers();
  }, [router, departmentId]);

  const fetchDepartmentDetails = async () => {
    try {
      setUI(prev => ({ ...prev, loading: true }));
      const response = await authFetch(`/api/departments/${departmentId}`);

      if (!response.ok) {
        throw new Error("Failed to fetch department details");
      }

      const data = await response.json();
      setData(prev => ({ ...prev, department: data }));
    } catch (err) {
      console.error("Error fetching department:", err);
      setUI(prev => ({ ...prev, error: err.message }));
    } finally {
      setUI(prev => ({ ...prev, loading: false }));
    }
  };

  const fetchMembers = async () => {
    try {
      const response = await authFetch(
        `/api/users?departmentId=${departmentId}`
      );

      if (response.ok) {
        const data = await response.json();
        setData(prev => ({ ...prev, members: data }));
      }
    } catch (err) {
      console.error("Error fetching members:", err);
    }
  };

  const fetchAvailableUsers = async () => {
    try {
      const response = await authFetch("/api/users");

      if (response.ok) {
        const data = await response.json();
        // Filter out users already in this department
        const available = data.filter(
          (user) => !user.departmentId || user.departmentId !== departmentId
        );
        setData(prev => ({ ...prev, availableUsers: available }));
      }
    } catch (err) {
      console.error("Error fetching available users:", err);
    }
  };

  const handleAddUsers = async () => {
    if (selection.selectedUsers.length === 0) {
      alert("Please select at least one user");
      return;
    }

    setUI(prev => ({ ...prev, actionLoading: true }));

    try {
      const promises = selection.selectedUsers.map((userId) =>
        authFetch(`/api/users/${userId}`, {
          method: "PUT",
          body: JSON.stringify({ departmentId }),
        })
      );

      const results = await Promise.all(promises);
      const failed = results.filter((r) => !r.ok);

      if (failed.length > 0) {
        throw new Error(`Failed to assign ${failed.length} user(s)`);
      }

      await fetchMembers();
      await fetchAvailableUsers();
      await fetchDepartmentDetails();
      addModal.close();
      setSelection(prev => ({ ...prev, selectedUsers: [] }));
    } catch (err) {
      alert(err.message);
    } finally {
      setUI(prev => ({ ...prev, actionLoading: false }));
    }
  };

  const handleRemoveUser = async (userId) => {
    if (!confirm(t("departments.confirm_remove_user"))) {
      return;
    }

    setUI(prev => ({ ...prev, actionLoading: true }));

    try {
      const response = await authFetch(`/api/users/${userId}`, {
        method: "PUT",
        body: JSON.stringify({ departmentId: null }),
      });

      if (!response.ok) {
        throw new Error("Failed to remove user");
      }

      await fetchMembers();
      await fetchAvailableUsers();
      await fetchDepartmentDetails();
    } catch (err) {
      alert(err.message);
    } finally {
      setUI(prev => ({ ...prev, actionLoading: false }));
    }
  };

  const toggleUserSelection = (userId) => {
    setSelection((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  if (ui.loading) {
    return <Loading />;
  }

  if (ui.error) {
    return <ErrorBox message={ui.error} />;
  }

  if (!data.department) {
    return <ErrorBox message="Department not found" />;
  }

  const budgetUtilization = data.department.budget?.allocated > 0
    ? ((data.department.budget.spent || 0) / data.department.budget.allocated) * 100
    : 0;

  return (
    <div style={theme.pageLayout.container}>
      <div style={{ marginBottom: theme.spacing.md }}>
        <Button
          variant="ghost"
          onClick={() => router.back()}
          style={{ paddingLeft: 0 }}
        >
          {t("departments.back_to_list")}
        </Button>
      </div>

      <PageHeader
        icon={theme.icons.departments}
        title={data.department.name}
        subtitle={data.department.description}
        action={
          <Button
            variant="primary"
            onClick={() => addModal.open()}
            icon={theme.icons.add}
          >
            {t("departments.add_members")}
          </Button>
        }
      />

      <div style={theme.gridLayouts.dashboard}>
        {/* Department Info Card */}
        <Card title={t("departments.details.title")}>
          <div style={{ display: "flex", flexDirection: "column", gap: theme.spacing.md }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: theme.spacing.sm, borderBottom: `1px solid ${theme.colors.border}` }}>
              <span style={{ color: theme.colors.text.secondary, fontSize: theme.fontSizes.sm, fontWeight: 600 }}>{t("departments.details.status")}</span>
              <Badge
                variant={data.department.status === "active" ? "success" : "warning"}
              >
                {data.department.status}
              </Badge>
            </div>

            {data.department.managerId && (
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: theme.spacing.sm, borderBottom: `1px solid ${theme.colors.border}` }}>
                <span style={{ color: theme.colors.text.secondary, fontSize: theme.fontSizes.sm, fontWeight: 600 }}>{t("departments.details.manager")}</span>
                <span style={{ color: theme.colors.text.primary, fontWeight: 500 }}>{data.department.managerId.name}</span>
              </div>
            )}

            {data.department.parentId && (
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: theme.spacing.sm, borderBottom: `1px solid ${theme.colors.border}` }}>
                <span style={{ color: theme.colors.text.secondary, fontSize: theme.fontSizes.sm, fontWeight: 600 }}>{t("departments.details.parent_department")}</span>
                <span style={{ color: theme.colors.text.primary, fontWeight: 500 }}>{data.department.parentId.name}</span>
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ color: theme.colors.text.secondary, fontSize: theme.fontSizes.sm, fontWeight: 600 }}>{t("departments.details.total_members")}</span>
              <span style={{ color: theme.colors.text.primary, fontWeight: 700, fontSize: theme.fontSizes.lg }}>{data.members.length}</span>
            </div>
          </div>
        </Card>

        {/* Budget Card */}
        {data.department.budget && data.department.budget.allocated > 0 && (
          <Card title={t("departments.details.budget")}>
            <div style={{ display: "flex", flexDirection: "column", gap: theme.spacing.md }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: theme.spacing.xs }}>
                <span style={{ fontSize: "2rem", fontWeight: 700, color: theme.colors.text.primary }}>
                  {data.department.budget.currency}{" "}
                  {data.department.budget.spent?.toLocaleString() || 0}
                </span>
                <span style={{ color: theme.colors.text.secondary, fontSize: theme.fontSizes.sm }}>
                  / {data.department.budget.allocated.toLocaleString()}
                </span>
              </div>

              <div style={{
                width: "100%",
                height: "8px",
                backgroundColor: theme.colors.background,
                borderRadius: theme.borderRadius.full,
                overflow: "hidden"
              }}>
                <div
                  style={{
                    height: "100%",
                    width: `${Math.min(budgetUtilization, 100)}%`,
                    backgroundColor:
                      budgetUtilization > 100
                        ? theme.colors.danger
                        : budgetUtilization > 80
                          ? theme.colors.warning
                          : theme.colors.success,
                    transition: "width 0.3s ease"
                  }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", fontSize: theme.fontSizes.sm, color: theme.colors.text.secondary }}>
                <span>
                  {Math.round(budgetUtilization)}% {t("departments.used")}
                </span>
                <span>
                  {data.department.budget.period}
                </span>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: theme.spacing.sm, borderTop: `1px solid ${theme.colors.border}` }}>
                <span style={{ color: theme.colors.text.secondary, fontWeight: 600 }}>{t("departments.details.remaining")}</span>
                <span
                  style={{
                    color: budgetUtilization > 100 ? theme.colors.danger : theme.colors.success,
                    fontWeight: 700,
                    fontSize: theme.fontSizes.lg
                  }}
                >
                  {data.department.budget.currency}{" "}
                  {(
                    data.department.budget.allocated - (data.department.budget.spent || 0)
                  ).toLocaleString()}
                </span>
              </div>
            </div>
          </Card>
        )}
      </div>

      {/* Members List */}
      <div style={{ marginTop: theme.spacing.xl }}>
        <h2 style={{
          fontSize: theme.fontSizes.xl,
          fontWeight: 700,
          color: theme.colors.text.primary,
          marginBottom: theme.spacing.lg
        }}>
          {t("departments.details.members_title")}
        </h2>

        {data.members.length === 0 ? (
          <div style={{
            textAlign: "center",
            padding: theme.spacing.xl,
            backgroundColor: theme.colors.surface,
            borderRadius: theme.borderRadius.lg,
            border: `1px dashed ${theme.colors.border}`
          }}>
            <p style={{ color: theme.colors.text.secondary, marginBottom: theme.spacing.md }}>{t("departments.details.no_members")}</p>
            <Button variant="primary" onClick={() => addModal.open()}>
              {t("departments.add_members")}
            </Button>
          </div>
        ) : (
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
            gap: theme.spacing.md
          }}>
            {data.members.map((member) => (
              <div key={member._id} style={{
                backgroundColor: theme.colors.surface,
                padding: theme.spacing.md,
                borderRadius: theme.borderRadius.lg,
                boxShadow: theme.shadows.sm,
                border: `1px solid ${theme.colors.border}`,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center"
              }}>
                <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                  <h3 style={{ fontSize: theme.fontSizes.md, fontWeight: 600, color: theme.colors.text.primary }}>{member.name}</h3>
                  <p style={{ fontSize: theme.fontSizes.sm, color: theme.colors.text.secondary }}>{member.email}</p>
                  {member.jobTitle && (
                    <p style={{ fontSize: theme.fontSizes.xs, color: theme.colors.text.tertiary, textTransform: "uppercase", letterSpacing: "0.05em" }}>{member.jobTitle}</p>
                  )}
                  <div style={{ marginTop: theme.spacing.xs }}>
                    <Badge variant={member.role === "admin" ? "danger" : member.role === "manager" ? "warning" : "info"}>
                      {member.role}
                    </Badge>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  onClick={() => handleRemoveUser(member._id)}
                  disabled={ui.actionLoading}
                  title="Remove from department"
                  style={{ color: theme.colors.text.tertiary }}
                >
                  ×
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Members Modal */}
      {addModal.isOpen && (
        <Modal
          title={t("departments.add_members")}
          onClose={() => {
            addModal.close();
            setSelection(prev => ({ ...prev, selectedUsers: [] }));
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: theme.spacing.md }}>
            {data.availableUsers.length === 0 ? (
              <p style={{ color: theme.colors.text.secondary, textAlign: "center", padding: theme.spacing.lg }}>
                {t("departments.details.no_available_users")}
              </p>
            ) : (
              <>
                <p style={{ color: theme.colors.text.secondary }}>
                  {t("departments.select_users")}
                </p>
                <div style={{
                  maxHeight: "300px",
                  overflowY: "auto",
                  border: `1px solid ${theme.colors.border}`,
                  borderRadius: theme.borderRadius.md
                }}>
                  {data.availableUsers.map((user) => (
                    <label key={user._id} style={{
                      display: "flex",
                      alignItems: "center",
                      padding: theme.spacing.md,
                      borderBottom: `1px solid ${theme.colors.border}`,
                      cursor: "pointer",
                      backgroundColor: selection.selectedUsers.includes(user._id) ? theme.colors.background : "transparent"
                    }}>
                      <input
                        type="checkbox"
                        checked={selection.selectedUsers.includes(user._id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelection(prev => ({ ...prev, selectedUsers: [...prev.selectedUsers, user._id] }));
                          } else {
                            setSelection(prev => ({ ...prev, selectedUsers: prev.selectedUsers.filter(id => id !== user._id) }));
                          }
                        }}
                        style={{ marginRight: theme.spacing.md, width: "18px", height: "18px" }}
                      />
                      <div>
                        <div style={{ fontWeight: 600, color: theme.colors.text.primary }}>{user.name}</div>
                        <div style={{ fontSize: theme.fontSizes.sm, color: theme.colors.text.secondary }}>{user.email}</div>
                        {user.jobTitle && (
                          <div style={{ fontSize: theme.fontSizes.xs, color: theme.colors.text.tertiary }}>{user.jobTitle}</div>
                        )}
                      </div>
                    </label>
                  ))}
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: theme.spacing.sm, marginTop: theme.spacing.sm }}>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      addModal.close();
                      setSelection(prev => ({ ...prev, selectedUsers: [] }));
                    }}
                    disabled={ui.actionLoading}
                  >
                    {t("departments.cancel")}
                  </Button>
                  <Button
                    variant="primary"
                    onClick={handleAddUsers}
                    disabled={ui.actionLoading || selection.selectedUsers.length === 0}
                    loading={ui.actionLoading}
                  >
                    {ui.actionLoading
                      ? t("departments.adding")
                      : t("departments.add_count", { count: selection.selectedUsers.length })}
                  </Button>
                </div>
              </>
            )}

          </div>
        </Modal>
      )}
    </div>
  );
}
