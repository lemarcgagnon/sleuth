"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { authFetch } from "@/lib/client/auth";
import Modal from "@/components/common/Modal";
import Loading from "@/components/common/Loading";
import ErrorBox from "@/components/common/ErrorBox";
import CompanyForm from "@/components/admin/CompanyForm";

export default function CompaniesPage() {
    const router = useRouter();
    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [editingCompany, setEditingCompany] = useState(null);

    // Delete confirmation state
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [companyToDelete, setCompanyToDelete] = useState(null);
    const [actionLoading, setActionLoading] = useState(false);

    useEffect(() => {
        fetchCompanies();
    }, []);

    const fetchCompanies = async () => {
        try {
            setLoading(true);
            const response = await authFetch("/api/admin/companies");
            if (!response.ok) throw new Error("Failed to fetch companies");
            const data = await response.json();
            setCompanies(data.companies || []); // Fix: Extract companies array
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleCreate = () => {
        setEditingCompany(null);
        setShowModal(true);
    };

    const handleEdit = (company) => {
        setEditingCompany(company);
        setShowModal(true);
    };

    const handleDeleteClick = (company) => {
        setCompanyToDelete(company);
        setShowDeleteModal(true);
    };

    const handleSubmit = async (formData) => {
        setActionLoading(true);
        try {
            const url = editingCompany
                ? `/api/admin/companies/${editingCompany._id}`
                : "/api/admin/companies";

            const method = editingCompany ? "PUT" : "POST";

            const response = await authFetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(formData),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || "Failed to save company");
            }

            await fetchCompanies();
            setShowModal(false);
        } catch (err) {
            alert(err.message);
        } finally {
            setActionLoading(false);
        }
    };

    const handleConfirmDelete = async () => {
        if (!companyToDelete) return;

        setActionLoading(true);
        try {
            const response = await authFetch(`/api/admin/companies/${companyToDelete._id}`, {
                method: "DELETE",
            });

            if (!response.ok) {
                throw new Error("Failed to delete company");
            }

            await fetchCompanies();
            setShowDeleteModal(false);
            setCompanyToDelete(null);
        } catch (err) {
            alert(err.message);
        } finally {
            setActionLoading(false);
        }
    };

    if (loading) return <Loading />;

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <div>
                    <h1 style={styles.title}>Companies</h1>
                    <p style={styles.subtitle}>Manage all companies in the system</p>
                </div>
                <button onClick={handleCreate} style={styles.createButton}>
                    + Add Company
                </button>
            </div>

            {error && <ErrorBox message={error} onClose={() => setError(null)} />}

            <div style={styles.grid}>
                {companies.map((company) => (
                    <div key={company._id} style={styles.card}>
                        <div style={styles.cardHeader}>
                            <div>
                                <h3 style={styles.cardTitle}>{company.name}</h3>
                                <span style={{
                                    ...styles.badge,
                                    backgroundColor: company.status === 'active' ? '#def7ec' : '#fed7d7',
                                    color: company.status === 'active' ? '#03543f' : '#9b2c2c'
                                }}>
                                    {company.status}
                                </span>
                            </div>
                            <span style={styles.planBadge}>{company.plan}</span>
                        </div>

                        <div style={styles.cardBody}>
                            <div style={styles.statRow}>
                                <span style={styles.statLabel}>Users:</span>
                                <span style={styles.statValue}>{company.usersCount || 0} / {company.maxUsers}</span>
                            </div>
                            <div style={styles.statRow}>
                                <span style={styles.statLabel}>Departments:</span>
                                <span style={styles.statValue}>{company.departmentsCount || 0} / {company.maxDepartments}</span>
                            </div>
                            <div style={styles.statRow}>
                                <span style={styles.statLabel}>Billing:</span>
                                <span style={styles.statValue}>{company.subscriptionStatus}</span>
                            </div>
                        </div>

                        <div style={styles.cardFooter}>
                            <button
                                onClick={() => handleEdit(company)}
                                style={styles.editButton}
                            >
                                Edit
                            </button>
                            <button
                                onClick={() => handleDeleteClick(company)}
                                style={styles.deleteButton}
                            >
                                Delete
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {/* Create/Edit Modal */}
            <Modal
                isOpen={showModal}
                onClose={() => setShowModal(false)}
                title={editingCompany ? "Edit Company" : "Create Company"}
                showFooterClose={false} // Form has its own buttons
            >
                <CompanyForm
                    company={editingCompany}
                    onSubmit={handleSubmit}
                    onCancel={() => setShowModal(false)}
                    loading={actionLoading}
                />
            </Modal>

            {/* Delete Confirmation Modal */}
            <Modal
                isOpen={showDeleteModal}
                onClose={() => setShowDeleteModal(false)}
                title="Delete Company"
                showFooterClose={false}
            >
                <div style={styles.deleteModalContent}>
                    <div style={styles.warningIcon}>⚠️</div>
                    <h3 style={styles.warningTitle}>Are you sure?</h3>
                    <p style={styles.warningText}>
                        You are about to delete <strong>{companyToDelete?.name}</strong>.
                        This will permanently delete all users, departments, and data associated with this company.
                        <br /><br />
                        This action cannot be undone.
                    </p>

                    <div style={styles.deleteActions}>
                        <button
                            onClick={() => setShowDeleteModal(false)}
                            style={styles.cancelButton}
                            disabled={actionLoading}
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleConfirmDelete}
                            style={styles.confirmDeleteButton}
                            disabled={actionLoading}
                        >
                            {actionLoading ? "Deleting..." : "Yes, Delete Company"}
                        </button>
                    </div>
                </div>
            </Modal>
        </div>
    );
}

const styles = {
    container: {
        padding: "2rem",
    },
    header: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-start",
        marginBottom: "2rem",
    },
    title: {
        fontSize: "1.875rem",
        fontWeight: "700",
        color: "#1a202c",
        margin: "0 0 0.5rem 0",
    },
    subtitle: {
        color: "#718096",
        margin: 0,
    },
    createButton: {
        backgroundColor: "#667eea",
        color: "white",
        padding: "0.75rem 1.5rem",
        borderRadius: "8px",
        fontWeight: "600",
        border: "none",
        cursor: "pointer",
        boxShadow: "0 4px 6px rgba(102, 126, 234, 0.25)",
        transition: "all 0.2s",
    },
    grid: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
        gap: "1.5rem",
    },
    card: {
        backgroundColor: "white",
        borderRadius: "12px",
        boxShadow: "0 2px 4px rgba(0,0,0,0.05)",
        border: "1px solid #e2e8f0",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
    },
    cardHeader: {
        padding: "1.25rem",
        borderBottom: "1px solid #edf2f7",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-start",
    },
    cardTitle: {
        fontSize: "1.1rem",
        fontWeight: "600",
        color: "#2d3748",
        margin: "0 0 0.5rem 0",
    },
    badge: {
        fontSize: "0.75rem",
        padding: "0.25rem 0.5rem",
        borderRadius: "9999px",
        fontWeight: "600",
        textTransform: "uppercase",
    },
    planBadge: {
        fontSize: "0.75rem",
        padding: "0.25rem 0.5rem",
        borderRadius: "4px",
        backgroundColor: "#ebf8ff",
        color: "#2b6cb0",
        fontWeight: "600",
        textTransform: "uppercase",
    },
    cardBody: {
        padding: "1.25rem",
        flex: 1,
    },
    statRow: {
        display: "flex",
        justifyContent: "space-between",
        marginBottom: "0.5rem",
        fontSize: "0.9rem",
    },
    statLabel: {
        color: "#718096",
    },
    statValue: {
        fontWeight: "600",
        color: "#2d3748",
    },
    cardFooter: {
        padding: "1rem 1.25rem",
        backgroundColor: "#f7fafc",
        borderTop: "1px solid #edf2f7",
        display: "flex",
        justifyContent: "flex-end",
        gap: "0.75rem",
    },
    editButton: {
        padding: "0.5rem 1rem",
        fontSize: "0.875rem",
        color: "#4a5568",
        backgroundColor: "white",
        border: "1px solid #cbd5e0",
        borderRadius: "6px",
        cursor: "pointer",
        fontWeight: "500",
    },
    deleteButton: {
        padding: "0.5rem 1rem",
        fontSize: "0.875rem",
        color: "#e53e3e",
        backgroundColor: "white",
        border: "1px solid #feb2b2",
        borderRadius: "6px",
        cursor: "pointer",
        fontWeight: "500",
    },
    deleteModalContent: {
        textAlign: "center",
        padding: "1rem",
    },
    warningIcon: {
        fontSize: "3rem",
        marginBottom: "1rem",
    },
    warningTitle: {
        fontSize: "1.5rem",
        fontWeight: "700",
        color: "#1a202c",
        marginBottom: "0.5rem",
    },
    warningText: {
        color: "#4a5568",
        marginBottom: "2rem",
        lineHeight: 1.5,
    },
    deleteActions: {
        display: "flex",
        justifyContent: "center",
        gap: "1rem",
    },
    cancelButton: {
        padding: "0.75rem 1.5rem",
        borderRadius: "6px",
        border: "1px solid #cbd5e0",
        backgroundColor: "white",
        color: "#4a5568",
        fontWeight: "600",
        cursor: "pointer",
    },
    confirmDeleteButton: {
        padding: "0.75rem 1.5rem",
        borderRadius: "6px",
        border: "none",
        backgroundColor: "#e53e3e",
        color: "white",
        fontWeight: "600",
        cursor: "pointer",
    },
};
