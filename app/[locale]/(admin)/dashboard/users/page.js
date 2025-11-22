"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import UserTable from "@/components/admin/UserTable";
import UserForm from "@/components/admin/UserForm";
import Modal from "@/components/common/Modal";
import Loading from "@/components/common/Loading";
import ErrorBox from "@/components/common/ErrorBox";
import { authFetch, isAuthenticated, isManager, getUser } from "@/lib/client/auth";

export default function UsersPage() {
  const router = useRouter();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [formLoading, setFormLoading] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [bulkAction, setBulkAction] = useState("");

  const [departments, setDepartments] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);

  const [filters, setFilters] = useState({
    role: "",
    status: "",
    search: "",
    departmentId: "",
    companyId: "",
  });

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push("/login");
      return;
    }

    if (!isManager()) {
      router.push("/chat");
      return;
    }

    const user = getUser();
    setCurrentUser(user);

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
        setCompanies(data.companies || []);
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
        setDepartments(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error("Failed to fetch departments:", err);
    }
  };

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();
      if (filters.role) params.append("role", filters.role);
      if (filters.status) params.append("status", filters.status);
      if (filters.search) params.append("search", filters.search);
      if (filters.departmentId) params.append("departmentId", filters.departmentId);
      if (filters.companyId) params.append("companyId", filters.companyId);

      const response = await authFetch(`/api/users?${params.toString()}`);

      if (!response.ok) {
        throw new Error("Failed to fetch users");
      }

      const data = await response.json();
      console.log("UsersPage: fetchUsers data:", data);
      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEditUser = (user) => {
    setSelectedUser(user);
    setIsModalOpen(true);
  };

  const handleDeleteUser = (user) => {
    setDeleteConfirm(user);
  };

  const handleCancel = () => {
    setIsModalOpen(false);
    setSelectedUser(null);
    setDeleteConfirm(null);
  };

  const handleSubmit = async (userData) => {
    console.log("=== handleSubmit called ===");
    console.log("selectedUser:", selectedUser);
    console.log("userData received:", userData);

    try {
      setFormLoading(true);
      const url = selectedUser
        ? `/api/users/${selectedUser._id}`
        : "/api/users";

      const method = selectedUser ? "PUT" : "POST";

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
        throw new Error(data.error || "Failed to save user");
      }

      const responseData = await response.json();
      console.log("Success response:", responseData);

      await fetchUsers();
      handleCancel();
      alert("User updated successfully!");
    } catch (err) {
      console.error("Failed to save user:", err);
      console.error("Error stack:", err.stack);
      alert(err.message);
    } finally {
      setFormLoading(false);
      console.log("=== handleSubmit finished ===");
    }
  };

  const confirmDelete = async () => {
    if (!deleteConfirm) return;

    try {
      setFormLoading(true);
      const response = await authFetch(`/api/users/${deleteConfirm._id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to delete user");
      }

      await fetchUsers();
      handleCancel();
    } catch (err) {
      console.error("Failed to delete user:", err);
      alert(err.message);
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Users</h1>
          <p style={styles.subtitle}>Manage users and their roles</p>
        </div>
        <button onClick={() => { setSelectedUser(null); setIsModalOpen(true); }} style={styles.addButton}>
          Add New User
        </button>
      </div>

      <div style={styles.filters}>
        <input
          type="text"
          placeholder="Search by name or email..."
          value={filters.search}
          onChange={(e) =>
            setFilters({ ...filters, search: e.target.value })
          }
          style={styles.searchInput}
        />

        {currentUser?.role === 'admin' && (
          <select
            value={filters.companyId}
            onChange={(e) => setFilters({ ...filters, companyId: e.target.value })}
            style={styles.filterSelect}
          >
            <option value="">All Companies</option>
            {companies.map((company) => (
              <option key={company._id} value={company._id}>
                {company.name}
              </option>
            ))}
          </select>
        )}

        <select
          value={filters.role}
          onChange={(e) => setFilters({ ...filters, role: e.target.value })}
          style={styles.filterSelect}
        >
          <option value="">All Roles</option>
          <option value="user">User</option>
          <option value="manager">Manager</option>
          <option value="admin">Admin</option>
        </select>
        <select
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          style={styles.filterSelect}
        >
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="pending_verification">Pending Verification</option>
          <option value="pending_approval">Pending Approval</option>
          <option value="suspended">Suspended</option>
          <option value="deleted">Deleted</option>
        </select>
        <select
          value={filters.departmentId}
          onChange={(e) => setFilters({ ...filters, departmentId: e.target.value })}
          style={styles.filterSelect}
        >
          <option value="">All Departments</option>
          {departments.map((dept) => (
            <option key={dept._id} value={dept._id}>
              {dept.name}
            </option>
          ))}
        </select>
      </div>

      <UserTable
        users={users}
        onEdit={handleEditUser}
        onDelete={handleDeleteUser}
        loading={loading}
      />

      <Modal
        isOpen={isModalOpen}
        onClose={handleCancel}
        title={selectedUser ? "Edit User" : "Add New User"}
      >
        <UserForm
          user={selectedUser}
          onSubmit={handleSubmit}
          onCancel={handleCancel}
          loading={formLoading}
          departments={departments}
        />
      </Modal>

      {deleteConfirm && (
        <Modal
          isOpen={!!deleteConfirm}
          onClose={() => setDeleteConfirm(null)}
          title="Confirm Delete"
        >
          <div style={styles.deleteConfirm}>
            <p style={styles.deleteText}>
              Are you sure you want to delete{" "}
              <strong>{deleteConfirm.name}</strong> ({deleteConfirm.email})?
            </p>
            <p style={styles.deleteWarning}>
              This will also delete all their conversations and cannot be
              undone.
            </p>
            <div style={styles.deleteActions}>
              <button
                onClick={() => setDeleteConfirm(null)}
                style={styles.cancelButton}
                disabled={formLoading}
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                style={styles.deleteButton}
                disabled={formLoading}
              >
                {formLoading ? "Deleting..." : "Delete User"}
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
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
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
  addButton: {
    padding: "0.75rem 1.5rem",
    fontSize: "1rem",
    fontWeight: "600",
    color: "#ffffff",
    backgroundColor: "#667eea",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    transition: "background-color 0.2s",
    boxShadow: "0 2px 4px rgba(102, 126, 234, 0.2)",
  },
  filters: {
    display: "flex",
    gap: "1rem",
    marginBottom: "1.5rem",
    flexWrap: "wrap",
  },
  searchInput: {
    flex: "1",
    minWidth: "300px",
    padding: "0.75rem",
    fontSize: "1rem",
    border: "2px solid #e2e8f0",
    borderRadius: "8px",
    outline: "none",
  },
  filterSelect: {
    padding: "0.75rem",
    fontSize: "1rem",
    border: "2px solid #e2e8f0",
    borderRadius: "8px",
    outline: "none",
    backgroundColor: "#ffffff",
    cursor: "pointer",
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
  deleteButton: {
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
