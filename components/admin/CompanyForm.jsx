"use client";

import { useState, useEffect } from "react";

export default function CompanyForm({ company, onSubmit, onCancel, loading }) {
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
                maxUsers: company.maxUsers || 5,
                maxDepartments: company.maxDepartments || 2,
                billingEmail: company.billingEmail || "",
                subscriptionStatus: company.subscriptionStatus || "active",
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
        if (!formData.name.trim()) newErrors.name = "Company name is required";
        if (!formData.billingEmail.trim()) newErrors.billingEmail = "Billing email is required";
        else if (!/\S+@\S+\.\S+/.test(formData.billingEmail)) newErrors.billingEmail = "Invalid email format";

        if (formData.maxUsers < 1) newErrors.maxUsers = "Must have at least 1 user";
        if (formData.maxDepartments < 1) newErrors.maxDepartments = "Must have at least 1 department";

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
                <h3 style={styles.sectionTitle}>Basic Information</h3>

                <div style={styles.formGroup}>
                    <label style={styles.label}>Company Name *</label>
                    <input
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        style={{
                            ...styles.input,
                            ...(errors.name ? styles.inputError : {}),
                        }}
                        placeholder="e.g. Acme Corp"
                        disabled={loading}
                    />
                    {errors.name && <span style={styles.errorText}>{errors.name}</span>}
                </div>

                <div style={styles.row}>
                    <div style={styles.formGroup}>
                        <label style={styles.label}>Plan</label>
                        <select
                            name="plan"
                            value={formData.plan}
                            onChange={handleChange}
                            style={styles.select}
                            disabled={loading}
                        >
                            <option value="free">Free</option>
                            <option value="starter">Starter</option>
                            <option value="pro">Pro</option>
                            <option value="enterprise">Enterprise</option>
                        </select>
                    </div>

                    <div style={styles.formGroup}>
                        <label style={styles.label}>Status</label>
                        <select
                            name="status"
                            value={formData.status}
                            onChange={handleChange}
                            style={styles.select}
                            disabled={loading}
                        >
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                            <option value="suspended">Suspended</option>
                        </select>
                    </div>
                </div>
            </div>

            <div style={styles.section}>
                <h3 style={styles.sectionTitle}>Limits & Quotas</h3>

                <div style={styles.row}>
                    <div style={styles.formGroup}>
                        <label style={styles.label}>Max Users</label>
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
                        <label style={styles.label}>Max Departments</label>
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
                <h3 style={styles.sectionTitle}>Billing Details</h3>

                <div style={styles.formGroup}>
                    <label style={styles.label}>Billing Email *</label>
                    <input
                        type="email"
                        name="billingEmail"
                        value={formData.billingEmail}
                        onChange={handleChange}
                        style={{
                            ...styles.input,
                            ...(errors.billingEmail ? styles.inputError : {}),
                        }}
                        placeholder="billing@company.com"
                        disabled={loading}
                    />
                    {errors.billingEmail && <span style={styles.errorText}>{errors.billingEmail}</span>}
                </div>

                <div style={styles.formGroup}>
                    <label style={styles.label}>Subscription Status</label>
                    <select
                        name="subscriptionStatus"
                        value={formData.subscriptionStatus}
                        onChange={handleChange}
                        style={styles.select}
                        disabled={loading}
                    >
                        <option value="active">Active</option>
                        <option value="past_due">Past Due</option>
                        <option value="canceled">Canceled</option>
                        <option value="trialing">Trialing</option>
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
                    Cancel
                </button>
                <button
                    type="button"
                    onClick={onCancel}
                    style={styles.closeButton}
                    disabled={loading}
                >
                    Close
                </button>
                <button
                    type="submit"
                    style={{
                        ...styles.submitButton,
                        ...(loading ? styles.submitButtonDisabled : {}),
                    }}
                    disabled={loading}
                >
                    {loading ? "Saving..." : company ? "Update Company" : "Create Company"}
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
