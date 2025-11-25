"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { authFetch } from "@/lib/client/auth";
import Modal from "@/components/common/Modal";
import Loading from "@/components/common/Loading";
import ErrorBox from "@/components/common/ErrorBox";
import CompanyForm from "@/components/admin/CompanyForm";
import { useModalState } from "@/hooks/useModalState";
import { theme } from "@/styles/theme";
import PageHeader from "@/components/common/PageHeader";
import Card from "@/components/common/Card";
import Button from "@/components/common/Button";
import Badge from "@/components/common/Badge";

export default function CompaniesPage() {
    const router = useRouter();
    const t = useTranslations("dashboard");

    // UI State
    const [ui, setUI] = useState({
        loading: true,
        error: null,
        actionLoading: false
    });

    // Data State
    const [data, setData] = useState({
        companies: []
    });

    // Selection State
    const [selection, setSelection] = useState({
        deleteConfirm: null
    });

    // Modal State (already optimized)
    const editModal = useModalState();
    const deleteModal = useModalState();

    useEffect(() => {
        fetchCompanies();
    }, []);

    const fetchCompanies = async () => {
        try {
            setUI(prev => ({ ...prev, loading: true, error: null }));
            const response = await authFetch("/api/admin/companies");
            if (!response.ok) throw new Error("Failed to fetch companies");
            const data = await response.json();
            setData({ companies: data.companies || [] });
        } catch (err) {
            setUI(prev => ({ ...prev, error: err.message }));
        } finally {
            setUI(prev => ({ ...prev, loading: false }));
        }
    };

    const handleCreate = () => {
        editModal.open(null);
    };

    const handleEdit = (company) => {
        editModal.open(company);
    };

    const handleDeleteClick = (company) => {
        deleteModal.open(company);
    };

    const handleSubmit = async (formData) => {
        setUI(prev => ({ ...prev, actionLoading: true }));
        try {
            // Transform flat structure to nested structure expected by API
            const payload = {
                name: formData.name,
                plan: formData.plan,
                status: formData.status,
                settings: {
                    maxUsers: formData.maxUsers,
                    maxDepartments: formData.maxDepartments,
                },
                billing: {
                    billingEmail: formData.billingEmail,
                    subscriptionStatus: formData.subscriptionStatus,
                },
            };

            const url = editModal.data
                ? `/api/admin/companies/${editModal.data._id}`
                : "/api/admin/companies";

            const method = editModal.data ? "PUT" : "POST";

            const response = await authFetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || "Failed to save company");
            }

            await fetchCompanies();
            editModal.close();
        } catch (err) {
            alert(err.message);
        } finally {
            setUI(prev => ({ ...prev, actionLoading: false }));
        }
    };

    const handleConfirmDelete = async () => {
        if (!deleteModal.data) return;

        setUI(prev => ({ ...prev, actionLoading: true }));
        try {
            const response = await authFetch(`/api/admin/companies/${deleteModal.data._id}`, {
                method: "DELETE",
            });

            if (!response.ok) {
                throw new Error("Failed to delete company");
            }

            await fetchCompanies();
            deleteModal.close();
        } catch (err) {
            alert(err.message);
        } finally {
            setUI(prev => ({ ...prev, actionLoading: false }));
        }
    };

    if (ui.loading) return <Loading />;

    return (
        <div style={theme.pageLayout.container}>
            <PageHeader
                icon={theme.icons.companies}
                title={t("companies.title")}
                subtitle={t("companies.subtitle")}
                action={true}
                actionLabel={t("companies.add_company")}
                onAction={handleCreate}
            />

            {ui.error && <ErrorBox message={ui.error} onClose={() => setUI(prev => ({ ...prev, error: null }))} />}

            <div style={theme.gridLayouts.cards}>
                {data.companies.map((company) => (
                    <Card key={company._id} style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: theme.spacing[4] }}>
                            <h3 style={{ fontSize: theme.fontSizes.xl, fontWeight: theme.fontWeights.bold, color: theme.colors.neutral.gray800, margin: 0 }}>
                                {company.name}
                            </h3>
                            <div style={{ display: 'flex', gap: theme.spacing[2] }}>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleEdit(company)}
                                    title={t("companies.card.edit")}
                                    style={{ padding: theme.spacing[1] }}
                                >
                                    {theme.icons.edit}
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleDeleteClick(company)}
                                    title={t("companies.card.delete")}
                                    style={{ padding: theme.spacing[1], color: theme.colors.error.main }}
                                >
                                    {theme.icons.delete}
                                </Button>
                            </div>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: theme.spacing[3] }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: theme.fontSizes.sm }}>
                                <span style={{ color: theme.colors.neutral.gray500 }}>{t("companies.card.plan")}</span>
                                <Badge variant="info" style={{ fontSize: theme.fontSizes.xs }}>
                                    {t(`companies.form.plan_${company.plan}`)}
                                </Badge>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: theme.fontSizes.sm }}>
                                <span style={{ color: theme.colors.neutral.gray500 }}>{t("companies.card.users")}</span>
                                <span style={{ fontWeight: theme.fontWeights.medium, color: theme.colors.neutral.gray800 }}>
                                    {company.usersCount || 0} <span style={{ color: theme.colors.neutral.gray400 }}>/ {company.settings?.maxUsers || company.maxUsers || '-'}</span>
                                </span>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: theme.fontSizes.sm }}>
                                <span style={{ color: theme.colors.neutral.gray500 }}>{t("companies.card.departments")}</span>
                                <span style={{ fontWeight: theme.fontWeights.medium, color: theme.colors.neutral.gray800 }}>
                                    {company.departmentsCount || 0} <span style={{ color: theme.colors.neutral.gray400 }}>/ {company.settings?.maxDepartments || company.maxDepartments || '-'}</span>
                                </span>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: theme.fontSizes.sm }}>
                                <span style={{ color: theme.colors.neutral.gray500 }}>{t("companies.card.billing")}</span>
                                <span style={{ fontWeight: theme.fontWeights.medium, color: theme.colors.neutral.gray800 }}>
                                    {company.subscriptionStatus ? t(`companies.form.subscription_${company.subscriptionStatus}`) : '-'}
                                </span>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: theme.fontSizes.sm }}>
                                <span style={{ color: theme.colors.neutral.gray500 }}>{t("companies.card.status")}</span>
                                <Badge
                                    variant={company.status === 'active' ? 'success' : 'error'}
                                >
                                    {t(`companies.form.status_${company.status}`)}
                                </Badge>
                            </div>
                        </div>
                    </Card>
                ))}
            </div>

            {/* Create/Edit Modal */}
            <Modal
                isOpen={editModal.isOpen}
                onClose={editModal.close}
                title={editModal.data ? t("companies.edit_company") : t("companies.add_company")}
            >
                <CompanyForm
                    company={editModal.data}
                    onSubmit={handleSubmit}
                    onCancel={editModal.close}
                    loading={ui.actionLoading}
                />
            </Modal>

            {/* Delete Confirmation Modal */}
            <Modal
                isOpen={deleteModal.isOpen}
                onClose={deleteModal.close}
                title={t("companies.confirm_delete")}
            >
                <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '3rem', marginBottom: theme.spacing[4] }}>⚠️</div>
                    <h3 style={{ fontSize: theme.fontSizes.xl, fontWeight: theme.fontWeights.bold, marginBottom: theme.spacing[2] }}>{t("companies.delete_company")}?</h3>
                    <p style={{ color: theme.colors.neutral.gray600, marginBottom: theme.spacing[6] }}>
                        {t("companies.delete_warning")} <strong>{deleteModal.data?.name}</strong>?
                        {t("companies.cannot_undo")}
                    </p>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: theme.spacing[4] }}>
                        <Button
                            variant="secondary"
                            onClick={deleteModal.close}
                            disabled={ui.actionLoading}
                        >
                            {t("companies.cancel")}
                        </Button>
                        <Button
                            variant="danger"
                            onClick={handleConfirmDelete}
                            loading={ui.actionLoading}
                            icon={theme.icons.delete}
                        >
                            {ui.actionLoading ? t("companies.deleting") : t("companies.yes_delete")}
                        </Button>
                    </div>
                </div>
            </Modal>
        </div>
    );
}

