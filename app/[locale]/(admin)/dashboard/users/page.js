"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";
import UserTable from "@/components/admin/UserTable";
import UserForm from "@/components/admin/UserForm";
import Modal from "@/components/common/Modal";
import Loading from "@/components/common/Loading";
import ErrorBox from "@/components/common/ErrorBox";
import PageHeader from "@/components/common/PageHeader";
import Button from "@/components/common/Button";
import { authFetch, isAuthenticated, isManager, getUser } from "@/lib/client/auth";
import { useModalState } from "@/hooks/useModalState";
import { theme } from "@/styles/theme";

export default function UsersPage() {
  const t = useTranslations("dashboard");
  const locale = useLocale();
  const router = useRouter();

  // UI State - Loading, errors, form loading
  const [ui, setUI] = useState({
    loading: true,
    error: null,
    formLoading: false
  });

  // Data State - Fetched data
  const [data, setData] = useState({
    users: [],
    departments: [],
    companies: [],
    currentUser: null
  });

  // Selection State - User interactions
  const [selection, setSelection] = useState({
    selectedUsers: [],
    deleteConfirm: null,
    bulkAction: ""
  });

  // Modal State (already optimized with custom hook)
  const editModal = useModalState();

  // Filters (keep separate - complex object)
  const [filters, setFilters] = useState({
    role: "",
    status: "",
    search: "",
    departmentId: "",
    companyId: "",
  });

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push(`/${locale}/login`);
      return;
    }

    if (!isManager()) {
      router.push(`/${locale}/chat`);
      return;
    }

    const user = getUser();
    setData(prev => ({ ...prev, currentUser: user }));

    fetchUsers();
    fetchDepartments();

    if (user?.role === 'admin') {
      fetchCompanies();
    }
  }, [filters, router]);

  const fetchCompanies = async () => {
    try {
      const response = await authFetch("/api/admin/companies");
      if (response.ok) {
        const data = await response.json();
        console.log("UsersPage: fetchCompanies data:", data);
        setData(prev => ({ ...prev, companies: data.companies || [] }));
      }
    } catch (err) {
      console.error("Failed to fetch companies:", err);
    }
  };

  const fetchDepartments = async () => {
    try {
      const response = await authFetch("/api/departments");
      if (response.ok) {
        const data = await response.json();
        console.log("UsersPage: fetchDepartments data:", data);
        setData(prev => ({ ...prev, departments: Array.isArray(data) ? data : [] }));
      }
    } catch (err) {
      console.error("Failed to fetch departments:", err);
    }
  };

  const fetchUsers = async () => {
    try {
      setUI(prev => ({ ...prev, loading: true, error: null }));

      const params = new URLSearchParams();
      if (filters.role) params.append("role", filters.role);
      if (filters.status) params.append("status", filters.status);
      if (filters.search) params.append("search", filters.search);
      if (filters.departmentId) params.append("departmentId", filters.departmentId);
      if (filters.companyId) params.append("companyId", filters.companyId);

      const response = await authFetch(`/api/users?${params.toString()}`);

      if (!response.ok) {
        throw new Error(t("error.fetch_users"));
      }

      const data = await response.json();
      console.log("UsersPage: fetchUsers data:", data);
      setData(prev => ({ ...prev, users: Array.isArray(data) ? data : [] }));
    } catch (err) {
      setUI(prev => ({ ...prev, error: err.message }));
    } finally {
      setUI(prev => ({ ...prev, loading: false }));
    }
  };

  const handleEditUser = (user) => {
    editModal.open(user);
  };

  const handleDeleteUser = (user) => {
    setSelection(prev => ({ ...prev, deleteConfirm: user }));
  };

  const handleCancel = () => {
    editModal.close();
    setSelection(prev => ({ ...prev, deleteConfirm: null }));
  };

  const handleSubmit = async (userData) => {
    console.log("=== handleSubmit called ===");
    console.log("editModal.data:", editModal.data);
    console.log("userData received:", userData);

    try {
      setUI(prev => ({ ...prev, formLoading: true }));
      const url = editModal.data
        ? `/api/users/${editModal.data._id}`
        : "/api/users";

      const method = editModal.data ? "PUT" : "POST";

      console.log("Making request to:", url);
      console.log("Method:", method);
      console.log("Body:", userData);

      const response = await authFetch(url, {
        method,
        body: userData,
      });

      console.log("Response status:", response.status);
      console.log("Response ok:", response.ok);

      if (!response.ok) {
        const data = await response.json();
        console.error("Error response:", data);
        throw new Error(data.error || t("error.save_user"));
      }

      const responseData = await response.json();
      console.log("Success response:", responseData);

      await fetchUsers();
      handleCancel();
      alert(t("users.user_updated"));
    } catch (err) {
      console.error("Failed to save user:", err);
      console.error("Error stack:", err.stack);
      alert(err.message);
    } finally {
      setUI(prev => ({ ...prev, formLoading: false }));
      console.log("=== handleSubmit finished ===");
    }
  };

  const confirmDelete = async () => {
    if (!selection.deleteConfirm) return;

    try {
      setUI(prev => ({ ...prev, formLoading: true }));
      const response = await authFetch(`/api/users/${selection.deleteConfirm._id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || t("error.delete_user"));
      }

      await fetchUsers();
      handleCancel();
    } catch (err) {
      console.error("Failed to delete user:", err);
      alert(err.message);
    } finally {
      setUI(prev => ({ ...prev, formLoading: false }));
    }
  };

  return (
    <div style={theme.pageLayout.container}>
      <PageHeader
        icon={theme.icons.users}
        title={t("users.title")}
        subtitle={t("users.subtitle")}
        action={
          <Button
            variant="primary"
            onClick={() => editModal.open(null)}
            icon={theme.icons.add}
          >
            {t("users.add_user")}
          </Button>
        }
      />

      {ui.error && <ErrorBox message={ui.error} />}
      {ui.loading && <Loading />}

      <div style={{
        display: "flex",
        gap: theme.spacing[4],
        marginBottom: theme.spacing[6],
        flexWrap: "wrap",
        backgroundColor: theme.colors.neutral.white,
        padding: theme.spacing[4],
        borderRadius: theme.borderRadius.lg,
        boxShadow: theme.shadows.sm,
        border: `1px solid ${theme.colors.border}`
      }}>
        <input
          type="text"
          placeholder={t("users.search_placeholder")}
          value={filters.search}
          onChange={(e) =>
            setFilters({ ...filters, search: e.target.value })
          }
          style={{
            flex: 1,
            minWidth: "200px",
            padding: theme.spacing[2],
            borderRadius: theme.borderRadius.md,
            border: `1px solid ${theme.colors.border}`,
            fontSize: theme.fontSizes.sm,
            outline: "none"
          }}
        />

        {data.currentUser?.role === 'admin' && (
          <select
            value={filters.companyId}
            onChange={(e) => setFilters({ ...filters, companyId: e.target.value })}
            style={{
              padding: theme.spacing.sm,
              borderRadius: theme.borderRadius.md,
              border: `1px solid ${theme.colors.border}`,
              fontSize: theme.fontSizes.sm,
              backgroundColor: theme.colors.surface,
              minWidth: "150px"
            }}
          >
            <option value="">{t("users.filter.all_companies")}</option>
            {data.companies.map((company) => (
              <option key={company._id} value={company._id}>
                {company.name}
              </option>
            ))}
          </select>
        )}

        <select
          value={filters.role}
          onChange={(e) => setFilters({ ...filters, role: e.target.value })}
          style={{
            padding: theme.spacing.sm,
            borderRadius: theme.borderRadius.md,
            border: `1px solid ${theme.colors.border}`,
            fontSize: theme.fontSizes.sm,
            backgroundColor: theme.colors.surface,
            minWidth: "150px"
          }}
        >
          <option value="">{t("users.filter.all_roles")}</option>
          <option value="user">{t("users.form.roles.user")}</option>
          <option value="manager">{t("users.form.roles.manager")}</option>
          <option value="admin">{t("users.form.roles.admin")}</option>
        </select>
        <select
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          style={{
            padding: theme.spacing.sm,
            borderRadius: theme.borderRadius.md,
            border: `1px solid ${theme.colors.border}`,
            fontSize: theme.fontSizes.sm,
            backgroundColor: theme.colors.surface,
            minWidth: "150px"
          }}
        >
          <option value="">{t("users.filter.all_status")}</option>
          <option value="active">{t("users.form.statuses.active")}</option>
          <option value="pending_verification">{t("users.form.statuses.pending_verification")}</option>
          <option value="pending_approval">{t("users.form.statuses.pending_approval")}</option>
          <option value="suspended">{t("users.form.statuses.suspended")}</option>
          <option value="deleted">{t("users.form.statuses.deleted")}</option>
        </select>
        <select
          value={filters.departmentId}
          onChange={(e) => setFilters({ ...filters, departmentId: e.target.value })}
          style={{
            padding: theme.spacing.sm,
            borderRadius: theme.borderRadius.md,
            border: `1px solid ${theme.colors.border}`,
            fontSize: theme.fontSizes.sm,
            backgroundColor: theme.colors.surface,
            minWidth: "150px"
          }}
        >
          <option value="">{t("users.filter.all_departments")}</option>
          {data.departments.map((dept) => (
            <option key={dept._id} value={dept._id}>
              {dept.name}
            </option>
          ))}
        </select>
      </div>

      <UserTable
        users={data.users}
        onEdit={handleEditUser}
        onDelete={handleDeleteUser}
        loading={ui.loading}
      />

      <Modal
        isOpen={editModal.isOpen}
        onClose={handleCancel}
        title={editModal.data ? t("users.edit_user") : t("users.add_user")}
      >
        <UserForm
          user={editModal.data}
          onSubmit={handleSubmit}
          onCancel={handleCancel}
          loading={ui.formLoading}
          departments={data.departments}
          companies={data.companies}
          currentUser={data.currentUser}
        />
      </Modal>

      {selection.deleteConfirm && (
        <Modal
          isOpen={!!selection.deleteConfirm}
          onClose={() => setSelection(prev => ({ ...prev, deleteConfirm: null }))}
          title={t("users.confirm_delete")}
        >
          <div style={{
            display: "flex",
            flexDirection: "column",
            gap: theme.spacing.md
          }}>
            <p style={{
              fontSize: theme.fontSizes.md,
              color: theme.colors.text.primary
            }}>
              {t("users.delete_confirm_text", { name: selection.deleteConfirm.name, email: selection.deleteConfirm.email })}
            </p>
            <p style={{
              fontSize: theme.fontSizes.sm,
              color: theme.colors.danger,
              backgroundColor: theme.colors.dangerLight,
              padding: theme.spacing.sm,
              borderRadius: theme.borderRadius.md
            }}>
              {t("users.delete_warning")}
            </p>
            <div style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: theme.spacing.sm,
              marginTop: theme.spacing.md
            }}>
              <Button
                variant="ghost"
                onClick={() => setSelection(prev => ({ ...prev, deleteConfirm: null }))}
                disabled={ui.formLoading}
              >
                {t("users.form.cancel")}
              </Button>
              <Button
                variant="danger"
                onClick={confirmDelete}
                loading={ui.formLoading}
              >
                {t("users.delete_user")}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}


