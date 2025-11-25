"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";

export default function CompanyForm({ company, onSubmit, onCancel, loading }) {
    const t = useTranslations("dashboard");
    const [formData, setFormData] = useState({
        name: "",
        plan: "free",
        status: "active",
        maxUsers: 5,
        maxDepartments: 2,
        billingEmail: "",
        subscriptionStatus: "active",
    });

    const [errors, setErrors] = useState({});

    useEffect(() => {
        if (company) {
            setFormData({
                name: company.name || "",
                plan: company.plan || "free",
                status: company.status || "active",
                // Support both nested (settings.maxUsers) and flat (maxUsers) structures
                maxUsers: company.settings?.maxUsers || company.maxUsers || 5,
                maxDepartments: company.settings?.maxDepartments || company.maxDepartments || 2,
                // Support both nested (billing.billingEmail) and flat (billingEmail) structures
                billingEmail: company.billing?.billingEmail || company.billingEmail || "",
                subscriptionStatus: company.billing?.subscriptionStatus || company.subscriptionStatus || "active",
            });
        }
    }, [company]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
        // Clear error when user types
        if (errors[name]) {
            setErrors((prev) => ({ ...prev, [name]: null }));
        }
    };

    const validate = () => {
        const newErrors = {};
        if (!formData.name.trim()) newErrors.name = t("companies.form.name_required");
        if (!formData.billingEmail.trim()) newErrors.billingEmail = t("companies.form.billing_email_required");
        else if (!/\S+@\S+\.\S+/.test(formData.billingEmail)) newErrors.billingEmail = t("companies.form.billing_email_invalid");

        if (formData.maxUsers < 1) newErrors.maxUsers = t("companies.form.max_users_error");
        if (formData.maxDepartments < 1) newErrors.maxDepartments = t("companies.form.max_departments_error");

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (validate()) {
            onSubmit(formData);
        }
    };

    return (
        <form onSubmit={handleSubmit} style={styles.form}>
            <div style={styles.section}>
                <h3 style={styles.sectionTitle}>{t("companies.form.basic_info")}</h3>

                <div style={styles.formGroup}>
                    <label style={styles.label}>{t("companies.form.name_label")}</label>
                    <input
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        style={{
                            ...styles.input,
                            ...(errors.name ? styles.inputError : {}),
                        }}
                        placeholder={t("companies.form.name_placeholder")}
                        disabled={loading}
                    />
                    {errors.name && <span style={styles.errorText}>{errors.name}</span>}
                </div>

                <div style={styles.row}>
                    <div style={styles.formGroup}>
                        <label style={styles.label}>{t("companies.form.plan_label")}</label>
                        <select
                            name="plan"
                            value={formData.plan}
                            onChange={handleChange}
                            style={styles.select}
                            disabled={loading}
                        >
                            <option value="free">{t("companies.form.plan_free")}</option>
                            <option value="starter">{t("companies.form.plan_starter")}</option>
                            <option value="pro">{t("companies.form.plan_pro")}</option>
                            <option value="enterprise">{t("companies.form.plan_enterprise")}</option>
                        </select>
                    </div>

                    <div style={styles.formGroup}>
                        <label style={styles.label}>{t("companies.form.status_label")}</label>
                        <select
                            name="status"
                            value={formData.status}
                            onChange={handleChange}
                            style={styles.select}
                            disabled={loading}
                        >
                            <option value="active">{t("companies.form.status_active")}</option>
                            <option value="inactive">{t("companies.form.status_inactive")}</option>
                            <option value="suspended">{t("companies.form.status_suspended")}</option>
                        </select>
                    </div>
                </div>
            </div>

            <div style={styles.section}>
                <h3 style={styles.sectionTitle}>{t("companies.form.limits_quotas")}</h3>

                <div style={styles.row}>
                    <div style={styles.formGroup}>
                        <label style={styles.label}>{t("companies.form.max_users_label")}</label>
                        <input
                            type="number"
                            name="maxUsers"
                            value={formData.maxUsers}
                            onChange={handleChange}
                            style={styles.input}
                            min="1"
                            disabled={loading}
                        />
                        {errors.maxUsers && <span style={styles.errorText}>{errors.maxUsers}</span>}
                    </div>

                    <div style={styles.formGroup}>
                        <label style={styles.label}>{t("companies.form.max_departments_label")}</label>
                        <input
                            type="number"
                            name="maxDepartments"
                            value={formData.maxDepartments}
                            onChange={handleChange}
                            style={styles.input}
                            min="1"
                            disabled={loading}
                        />
                        {errors.maxDepartments && <span style={styles.errorText}>{errors.maxDepartments}</span>}
                    </div>
                </div>
            </div>

            <div style={styles.section}>
                <h3 style={styles.sectionTitle}>{t("companies.form.billing_details")}</h3>

                <div style={styles.formGroup}>
                    <label style={styles.label}>{t("companies.form.billing_email_label")}</label>
                    <input
                        type="email"
                        name="billingEmail"
                        value={formData.billingEmail}
                        onChange={handleChange}
                        style={{
                            ...styles.input,
                            ...(errors.billingEmail ? styles.inputError : {}),
                        }}
                        placeholder={t("companies.form.billing_email_placeholder")}
                        disabled={loading}
                    />
                    {errors.billingEmail && <span style={styles.errorText}>{errors.billingEmail}</span>}
                </div>

                <div style={styles.formGroup}>
                    <label style={styles.label}>{t("companies.form.subscription_status_label")}</label>
                    <select
                        name="subscriptionStatus"
                        value={formData.subscriptionStatus}
                        onChange={handleChange}
                        style={styles.select}
                        disabled={loading}
                    >
                        <option value="active">{t("companies.form.subscription_active")}</option>
                        <option value="past_due">{t("companies.form.subscription_past_due")}</option>
                        <option value="canceled">{t("companies.form.subscription_canceled")}</option>
                        <option value="trialing">{t("companies.form.subscription_trialing")}</option>
                    </select>
                </div>
            </div>

            <div style={styles.actions}>
                <button
                    type="button"
                    onClick={onCancel}
                    style={styles.cancelButton}
                    disabled={loading}
                >
                    {t("companies.form.cancel")}
                </button>
                <button
                    type="button"
                    onClick={onCancel}
                    style={styles.closeButton}
                    disabled={loading}
                >
                    {t("companies.form.close")}
                </button>
                <button
                    type="submit"
                    style={{
                        ...styles.submitButton,
                        ...(loading ? styles.submitButtonDisabled : {}),
                    }}
                    disabled={loading}
                >
                    {loading ? t("companies.form.saving") : company ? t("companies.form.update_company") : t("companies.form.create_company")}
                </button>
            </div>
        </form>
    );
}

const styles = {
    form: {
        display: "flex",
        flexDirection: "column",
        gap: "2rem",
    },
    section: {
        display: "flex",
        flexDirection: "column",
        gap: "1rem",
        paddingBottom: "1.5rem",
        borderBottom: "1px solid #e2e8f0",
    },
    sectionTitle: {
        fontSize: "1.1rem",
        fontWeight: "600",
        color: "#2d3748",
        margin: "0 0 0.5rem 0",
    },
    row: {
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: "1rem",
    },
    formGroup: {
        display: "flex",
        flexDirection: "column",
        gap: "0.5rem",
    },
    label: {
        fontSize: "0.875rem",
        fontWeight: "500",
        color: "#4a5568",
    },
    input: {
        padding: "0.75rem",
        borderRadius: "6px",
        border: "1px solid #cbd5e0",
        fontSize: "1rem",
        outline: "none",
        transition: "border-color 0.2s",
    },
    inputError: {
        borderColor: "#e53e3e",
    },
    select: {
        padding: "0.75rem",
        borderRadius: "6px",
        border: "1px solid #cbd5e0",
        fontSize: "1rem",
        backgroundColor: "white",
        outline: "none",
    },
    errorText: {
        fontSize: "0.75rem",
        color: "#e53e3e",
    },
    actions: {
        display: "flex",
        justifyContent: "flex-end",
        gap: "1rem",
        marginTop: "1rem",
        position: "sticky",
        bottom: 0,
        backgroundColor: "#ffffff",
        paddingTop: "1rem",
        zIndex: 10,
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
        transition: "background-color 0.2s",
    },
    closeButton: {
        padding: "0.75rem 1.5rem",
        fontSize: "1rem",
        fontWeight: "600",
        color: "#ffffff",
        backgroundColor: "#DC2626",
        border: "none",
        borderRadius: "6px",
        cursor: "pointer",
        transition: "background-color 0.2s",
    },
    submitButton: {
        padding: "0.75rem 1.5rem",
        fontSize: "1rem",
        fontWeight: "600",
        color: "#ffffff",
        backgroundColor: "#667eea",
        border: "none",
        borderRadius: "6px",
        cursor: "pointer",
        transition: "background-color 0.2s",
    },
    submitButtonDisabled: {
        backgroundColor: "#cbd5e0",
        cursor: "not-allowed",
    },
};
