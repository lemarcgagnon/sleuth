"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";
import { authFetch, isAuthenticated, isManager, getUser } from "@/lib/client/auth";
import Loading from "@/components/common/Loading";
import ErrorBox from "@/components/common/ErrorBox";
import Modal from "@/components/common/Modal";
import { theme } from "@/styles/theme";
import PageHeader from "@/components/common/PageHeader";
import Card from "@/components/common/Card";
import Button from "@/components/common/Button";
import Badge from "@/components/common/Badge";

export default function DepartmentsPage() {
  const router = useRouter();
  const t = useTranslations("dashboard");
  const locale = useLocale();
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletingDept, setDeletingDept] = useState(null);

  // Filters & Admin
  const [currentUser, setCurrentUser] = useState(null);
  const [companies, setCompanies] = useState([]);
  const [filters, setFilters] = useState({
    search: "",
    companyId: "",
  });

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    managerId: "",
    parentId: "",
    budget: {
      allocated: 0,
      period: "monthly",
      currency: "USD",
    },
  });
  const [managers, setManagers] = useState([]);
  const [actionLoading, setActionLoading] = useState(false);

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
    setCurrentUser(user);

    fetchDepartments();
    fetchManagers();

    if (user?.role === 'admin') {
      fetchCompanies();
    }
  }, [router, filters.companyId]); // Refetch when company filter changes

  const fetchCompanies = async () => {
    try {
      const response = await authFetch("/api/admin/companies");
      if (response.ok) {
        const data = await response.json();
        setCompanies(data.companies || []); // Fix: Extract companies array
      }
    } catch (err) {
      console.error("Failed to fetch companies:", err);
    }
  };

  const fetchDepartments = async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();
      if (filters.search) params.append("search", filters.search);
      if (filters.companyId) params.append("companyId", filters.companyId);

      console.log("Fetching departments with params:", params.toString());
      const response = await authFetch(`/api/departments?${params.toString()}`);
      console.log("Response status:", response.status);

      if (!response.ok) {
        throw new Error(t("error.fetch_departments"));
      }

      const data = await response.json();
      console.log("Fetched departments data:", data);
      setDepartments(data);
    } catch (err) {
      console.error("Error fetching departments:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchManagers = async () => {
    try {
      const response = await authFetch("/api/users?role=manager");
      if (response.ok) {
        const data = await response.json();
        setManagers(data);
      }
    } catch (err) {
      console.error("Failed to fetch managers:", err);
    }
  };

  const handleCreate = () => {
    setEditingDept(null);
    setFormData({
      name: "",
      description: "",
      managerId: "",
      parentId: "",
      budget: {
        allocated: 0,
        period: "monthly",
        currency: "USD",
      },
    });
    setShowModal(true);
  };

  const handleEdit = (dept) => {
    setEditingDept(dept);

    // Handle managerId - could be object with _id or string
    let managerId = "";
    if (dept.managerId) {
      managerId = typeof dept.managerId === 'object' ? dept.managerId._id : dept.managerId;
    }

    // Handle parentId - could be object with _id or string
    let parentId = "";
    if (dept.parentId) {
      parentId = typeof dept.parentId === 'object' ? dept.parentId._id : dept.parentId;
    }

    setFormData({
      name: dept.name || "",
      description: dept.description || "",
      managerId: managerId,
      parentId: parentId,
      budget: {
        allocated: dept.budget?.allocated || 0,
        period: dept.budget?.period || "monthly",
        currency: dept.budget?.currency || "USD",
      },
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);

    try {
      const url = editingDept
        ? `/api/departments/${editingDept._id}`
        : "/api/departments";
      const method = editingDept ? "PUT" : "POST";

      // Prepare data - convert empty strings to null for optional fields
      const submitData = {
        ...formData,
        managerId: formData.managerId || null,
        parentId: formData.parentId || null,
      };

      console.log(`[Departments] ${method} ${url}`, submitData);

      const response = await authFetch(url, {
        method,
        body: submitData, // authFetch will handle JSON.stringify
      });

      console.log(`[Departments] Response status:`, response.status);

      if (!response.ok) {
        const data = await response.json();
        console.error(`[Departments] Error:`, data);
        throw new Error(data.error || t("error.save_department"));
      }

      const result = await response.json();
      console.log(`[Departments] Success:`, result);

      await fetchDepartments();
      setShowModal(false);
      setEditingDept(null);
      setFormData({
        name: "",
        description: "",
        managerId: "",
        parentId: "",
        budget: {
          allocated: 0,
          period: "monthly",
          currency: "USD",
        },
      });

      // Show success message
      alert(editingDept ? t("departments.updated") : t("departments.created"));
    } catch (err) {
      console.error(`[Departments] Caught error:`, err);
      alert(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (dept) => {
    console.log("[DELETE] Opening delete confirmation for:", dept.name);
    setDeletingDept(dept);
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    if (!deletingDept) return;

    console.log("[DELETE] User confirmed, proceeding with delete for:", deletingDept.name);
    setActionLoading(true);
    setShowDeleteConfirm(false);

    try {
      const response = await authFetch(`/api/departments/${deletingDept._id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || t("error.delete_department"));
      }

      await fetchDepartments();
      alert(t("departments.deleted", { name: deletingDept.name }));
    } catch (err) {
      alert(err.message);
    } finally {
      setActionLoading(false);
      setDeletingDept(null);
    }
  };

  const cancelDelete = () => {
    console.log("[DELETE] User cancelled");
    setShowDeleteConfirm(false);
    setDeletingDept(null);
  };

  if (loading) {
    return <Loading />;
  }

  if (error) {
    return <ErrorBox message={error} />;
  }

  return (
    <div style={theme.pageLayout.container}>
      <PageHeader
        icon={theme.icons.departments}
        title={t("departments.title")}
        subtitle={t("departments.subtitle")}
        action={true}
        actionLabel={t("departments.add_department")}
        onAction={handleCreate}
      />

      <div style={{ display: 'flex', gap: theme.spacing[4], marginBottom: theme.spacing[6], flexWrap: 'wrap' }}>
        <input
          type="text"
          placeholder={t("departments.search_placeholder")}
          value={filters.search}
          onChange={(e) =>
            setFilters({ ...filters, search: e.target.value })
          }
          style={{ ...theme.inputStyles.base, flex: 1, minWidth: '300px' }}
        />

        {currentUser?.role === 'admin' && (
          <select
            value={filters.companyId}
            onChange={(e) => setFilters({ ...filters, companyId: e.target.value })}
            style={theme.inputStyles.base}
          >
            <option value="">{t("departments.all_companies")}</option>
            {companies.map((company) => (
              <option key={company._id} value={company._id}>
                {company.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {departments.length === 0 ? (
        <div style={{ textAlign: 'center', padding: theme.spacing[16], background: theme.colors.neutral.white, borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
          <p style={{ marginBottom: theme.spacing[4], color: theme.colors.neutral.gray500 }}>{t("departments.no_departments")}</p>
          <Button onClick={handleCreate}>
            {t("departments.create_first")}
          </Button>
        </div>
      ) : (
        <div style={theme.gridLayouts.cards}>
          {departments.map((dept) => (
            <Card key={dept._id} style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: theme.spacing[4] }}>
                <h3 style={{ fontSize: theme.fontSizes.xl, fontWeight: theme.fontWeights.bold, color: theme.colors.neutral.gray800, margin: 0 }}>{dept.name}</h3>
                <div style={{ display: 'flex', gap: theme.spacing[2] }}>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => router.push(`/${locale}/dashboard/departments/${dept._id}`)}
                    title={t("departments.view_details")}
                    style={{ padding: theme.spacing[1] }}
                  >
                    {theme.icons.view}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleEdit(dept)}
                    title={t("departments.edit")}
                    style={{ padding: theme.spacing[1] }}
                  >
                    {theme.icons.edit}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(dept)}
                    title={t("departments.delete")}
                    disabled={actionLoading}
                    style={{ padding: theme.spacing[1], color: theme.colors.error.main }}
                  >
                    {theme.icons.delete}
                  </Button>
                </div>
              </div>

              {dept.description && (
                <p style={{ color: theme.colors.neutral.gray600, marginBottom: theme.spacing[4], fontSize: theme.fontSizes.sm, flex: 1 }}>{dept.description}</p>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: theme.spacing[3] }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: theme.fontSizes.sm }}>
                  <span style={{ color: theme.colors.neutral.gray500 }}>{t("departments.members")}:</span>
                  <span style={{ fontWeight: theme.fontWeights.medium, color: theme.colors.neutral.gray800 }}>{dept.memberCount || 0}</span>
                </div>

                {dept.managerId && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: theme.fontSizes.sm }}>
                    <span style={{ color: theme.colors.neutral.gray500 }}>{t("departments.manager")}:</span>
                    <span style={{ fontWeight: theme.fontWeights.medium, color: theme.colors.neutral.gray800 }}>{dept.managerId.name}</span>
                  </div>
                )}

                {dept.parentId && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: theme.fontSizes.sm }}>
                    <span style={{ color: theme.colors.neutral.gray500 }}>{t("departments.parent")}:</span>
                    <span style={{ fontWeight: theme.fontWeights.medium, color: theme.colors.neutral.gray800 }}>{dept.parentId.name}</span>
                  </div>
                )}

                {dept.budget && dept.budget.allocated > 0 && (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: theme.fontSizes.sm }}>
                      <span style={{ color: theme.colors.neutral.gray500 }}>{t("departments.budget")}:</span>
                      <span style={{ fontWeight: theme.fontWeights.medium, color: theme.colors.neutral.gray800 }}>
                        {dept.budget.currency} {dept.budget.spent?.toLocaleString() || 0} / {dept.budget.allocated.toLocaleString()}
                      </span>
                    </div>
                    <div style={{ height: '8px', background: theme.colors.neutral.gray100, borderRadius: '4px', overflow: 'hidden' }}>
                      <div
                        style={{
                          height: '100%',
                          width: `${Math.min(((dept.budget.spent || 0) / dept.budget.allocated) * 100, 100)}%`,
                          backgroundColor: (dept.budget.spent || 0) > dept.budget.allocated
                            ? theme.colors.error.main
                            : (dept.budget.spent || 0) / dept.budget.allocated > 0.8
                              ? theme.colors.warning.main
                              : theme.colors.success.main,
                          transition: 'width 0.3s ease'
                        }}
                      />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: theme.fontSizes.xs, color: theme.colors.neutral.gray500 }}>
                      <span>
                        {Math.round(((dept.budget.spent || 0) / dept.budget.allocated) * 100)}% {t("departments.used")}
                      </span>
                      <span>
                        {t(`departments.form.periods.${dept.budget.period}`)}
                      </span>
                    </div>
                  </>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: theme.fontSizes.sm }}>
                  <span style={{ color: theme.colors.neutral.gray500 }}>{t("departments.status")}:</span>
                  <Badge variant={dept.status === 'active' ? 'success' : 'neutral'}>
                    {t(`departments.form.statuses.${dept.status}`)}
                  </Badge>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={showModal}
        title={editingDept ? t("departments.edit_department") : t("departments.add_department")}
        onClose={() => setShowModal(false)}
      >
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: theme.spacing[4] }}>
          <div>
            <label style={theme.inputStyles.label}>
              {t("departments.table.name")} <span style={{ color: theme.colors.error.main }}>*</span>
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              style={theme.inputStyles.base}
              required
            />
          </div>

          <div>
            <label style={theme.inputStyles.label}>{t("departments.form.description_label")}</label>
            <textarea
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              style={{ ...theme.inputStyles.base, minHeight: '100px', resize: 'vertical' }}
              rows={3}
            />
          </div>

          <div>
            <label style={theme.inputStyles.label}>{t("departments.form.manager_label")}</label>
            <select
              value={formData.managerId}
              onChange={(e) =>
                setFormData({ ...formData, managerId: e.target.value })
              }
              style={theme.inputStyles.base}
            >
              <option value="">{t("departments.form.no_manager")}</option>
              {managers.map((mgr) => (
                <option key={mgr._id} value={mgr._id}>
                  {mgr.name} ({mgr.email})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={theme.inputStyles.label}>{t("departments.form.parent_label")}</label>
            <select
              value={formData.parentId}
              onChange={(e) =>
                setFormData({ ...formData, parentId: e.target.value })
              }
              style={theme.inputStyles.base}
            >
              <option value="">{t("departments.form.no_parent")}</option>
              {departments
                .filter((d) => d._id !== editingDept?._id)
                .map((dept) => (
                  <option key={dept._id} value={dept._id}>
                    {dept.name}
                  </option>
                ))}
            </select>
          </div>

          <div style={{ borderTop: `1px solid ${theme.colors.neutral.gray200}`, paddingTop: theme.spacing[4], marginTop: theme.spacing[2] }}>
            <h3 style={{ fontSize: theme.fontSizes.lg, fontWeight: theme.fontWeights.bold, marginBottom: theme.spacing[4], color: theme.colors.neutral.gray800 }}>{t("departments.form.budget_allocation")}</h3>

            <div style={{ display: 'flex', gap: theme.spacing[4], marginBottom: theme.spacing[4] }}>
              <div style={{ flex: 1 }}>
                <label style={theme.inputStyles.label}>{t("departments.form.budget_amount")}</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.budget.allocated}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      budget: {
                        ...formData.budget,
                        allocated: parseFloat(e.target.value) || 0,
                      },
                    })
                  }
                  style={theme.inputStyles.base}
                  placeholder="0.00"
                />
              </div>

              <div style={{ width: '120px' }}>
                <label style={theme.inputStyles.label}>{t("departments.form.currency")}</label>
                <select
                  value={formData.budget.currency}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      budget: {
                        ...formData.budget,
                        currency: e.target.value,
                      },
                    })
                  }
                  style={theme.inputStyles.base}
                >
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                  <option value="JPY">JPY</option>
                  <option value="CAD">CAD</option>
                  <option value="AUD">AUD</option>
                </select>
              </div>
            </div>

            <div>
              <label style={theme.inputStyles.label}>{t("departments.form.budget_period")}</label>
              <select
                value={formData.budget.period}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    budget: {
                      ...formData.budget,
                      period: e.target.value,
                    },
                  })
                }
                style={theme.inputStyles.base}
              >
                <option value="monthly">{t("departments.form.periods.monthly")}</option>
                <option value="quarterly">{t("departments.form.periods.quarterly")}</option>
                <option value="annual">{t("departments.form.periods.annual")}</option>
                <option value="custom">{t("departments.form.periods.custom")}</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: theme.spacing[3], marginTop: theme.spacing[4] }}>
            <Button
              variant="ghost"
              onClick={() => setShowModal(false)}
              disabled={actionLoading}
            >
              {t("departments.cancel")}
            </Button>
            <Button
              type="submit"
              disabled={actionLoading}
              loading={actionLoading}
            >
              {editingDept ? t("common.actions.update") : t("common.actions.create")}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && deletingDept && (
        <Modal
          isOpen={showDeleteConfirm}
          onClose={cancelDelete}
          title={t("departments.confirm_delete")}
        >
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '3rem', marginBottom: theme.spacing[4] }}>⚠️</div>
            <h3 style={{ fontSize: theme.fontSizes.xl, fontWeight: theme.fontWeights.bold, marginBottom: theme.spacing[2] }}>{t("departments.delete_department")}?</h3>
            <p style={{ color: theme.colors.neutral.gray600, marginBottom: theme.spacing[6] }}>
              {t("departments.delete_warning")} <strong>{deletingDept.name}</strong>?
              {deletingDept.memberCount > 0 && (
                <span style={{ display: 'block', color: theme.colors.error.main, marginTop: theme.spacing[2] }}>
                  {t("departments.member_note", { count: deletingDept.memberCount })}
                </span>
              )}
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: theme.spacing[4] }}>
              <Button
                variant="ghost"
                onClick={cancelDelete}
                disabled={actionLoading}
              >
                {t("departments.cancel")}
              </Button>
              <Button
                variant="danger"
                onClick={confirmDelete}
                loading={actionLoading}
                icon={theme.icons.delete}
              >
                {actionLoading ? t("departments.deleting") : t("departments.yes_delete")}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Debug Info */}
      <div style={{ marginTop: "2rem", padding: "1rem", backgroundColor: "#f7fafc", border: "1px solid #e2e8f0", borderRadius: "8px", fontSize: "0.85rem", fontFamily: "monospace", color: "#4a5568" }}>
        <div style={{ fontWeight: "bold", marginBottom: "0.5rem", color: "#2d3748" }}>Debug Info</div>
        <div>Departments: {departments.length}</div>
        <div>Loading: {loading ? "Yes" : "No"}</div>
        <div>Error: {error || "None"}</div>
        <div>Managers: {managers.length}</div>
        {departments.length > 0 && (
          <details>
            <summary>First Department Raw Data</summary>
            <pre>{JSON.stringify(departments[0], null, 2)}</pre>
          </details>
        )}
      </div>
    </div>
  );
}
