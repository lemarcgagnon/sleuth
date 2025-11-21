"use client";

import { useState, useEffect } from "react";
import { getUser } from "@/lib/client/auth";

export default function UserForm({ user, onSubmit, onCancel, loading, departments: departmentsProp }) {
  const currentUser = getUser();
  const isManager = currentUser?.role === "manager";

  const [formData, setFormData] = useState({
    // Basic Info
    email: "",
    password: "",
    confirmPassword: "",
    name: "",
    firstName: "",
    lastName: "",
    phone: "",
    dateOfBirth: "",
    company: "",
    company_id: "",
    departmentId: "",
    jobTitle: "",
    role: "user",
    status: "active",

    // Admin-only fields
    emailVerified: false,
    tokenBalance: "",
    tokenLimit: "",
    subscriptionPlan: "free",
    subscriptionStatus: "active",

    // Billing Address
    billingCompany: "",
    billingLine1: "",
    billingLine2: "",
    billingCity: "",
    billingState: "",
    billingPostalCode: "",
    billingCountry: "",
    taxId: "",
    vatNumber: "",

    // Shipping Address
    sameAsBilling: true,
    shippingLine1: "",
    shippingLine2: "",
    shippingCity: "",
    shippingState: "",
    shippingPostalCode: "",
    shippingCountry: "",
    shippingPhone: "",
    shippingInstructions: "",
  });

  const [companies, setCompanies] = useState([]);
  const [departments, setDepartments] = useState([]);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(null);
  const [errors, setErrors] = useState({});
  const [activeTab, setActiveTab] = useState("basic");

  useEffect(() => {
    // Fetch companies for dropdown
    const fetchCompanies = async () => {
      try {
        const token = localStorage.getItem("token");
        const response = await fetch("/api/admin/companies", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (response.ok) {
          const data = await response.json();
          // API returns { companies: [...], pagination: {...} }
          setCompanies(Array.isArray(data.companies) ? data.companies : []);
        } else {
          console.error("Failed to fetch companies:", response.status);
          setCompanies([]);
        }
      } catch (error) {
        console.error("Failed to fetch companies:", error);
        setCompanies([]);
      }
    };

    // Fetch departments for dropdown
    const fetchDepartments = async () => {
      if (departmentsProp && departmentsProp.length > 0) {
        setDepartments(departmentsProp);
        return;
      }

      try {
        const token = localStorage.getItem("token");
        const response = await fetch("/api/departments", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (response.ok) {
          const data = await response.json();
          setDepartments(Array.isArray(data) ? data : []);
        } else {
          console.error("Failed to fetch departments:", response.status);
          setDepartments([]);
        }
      } catch (error) {
        console.error("Failed to fetch departments:", error);
        setDepartments([]);
      }
    };

    fetchCompanies();
    fetchDepartments();

    if (user) {
      console.log("[UserForm] Loading user into form:", user.email);
      setFormData({
        email: user.email || "",
        password: "", // Always clear password when loading user
        confirmPassword: "", // Always clear confirm password
        name: user.name || "",
        firstName: user.firstName || "",
        lastName: user.lastName || "",
        phone: user.phone || "",
        dateOfBirth: user.dateOfBirth
          ? new Date(user.dateOfBirth).toISOString().split("T")[0]
          : "",
        company: user.company || "",
        company_id: user.company_id?._id || user.company_id || "",
        departmentId: user.departmentId?._id || user.departmentId || "",
        jobTitle: user.jobTitle || "",
        role: user.role || "user",
        status: user.status || "active",

        // Admin fields
        emailVerified: user.emailVerified || false,
        tokenBalance: user.tokens?.balance?.toString() || "",
        tokenLimit: user.tokens?.limit?.toString() || "",
        subscriptionPlan: user.subscription?.plan || "free",
        subscriptionStatus: user.subscription?.status || "active",

        // Billing
        billingCompany: user.billing?.company || "",
        billingLine1: user.billing?.address?.line1 || "",
        billingLine2: user.billing?.address?.line2 || "",
        billingCity: user.billing?.address?.city || "",
        billingState: user.billing?.address?.state || "",
        billingPostalCode: user.billing?.address?.postalCode || "",
        billingCountry: user.billing?.address?.country || "",
        taxId: user.billing?.taxId || "",
        vatNumber: user.billing?.vatNumber || "",

        // Shipping
        sameAsBilling: !user.shipping?.address?.line1,
        shippingLine1: user.shipping?.address?.line1 || "",
        shippingLine2: user.shipping?.address?.line2 || "",
        shippingCity: user.shipping?.address?.city || "",
        shippingState: user.shipping?.address?.state || "",
        shippingPostalCode: user.shipping?.address?.postalCode || "",
        shippingCountry: user.shipping?.address?.country || "",
        shippingPhone: user.shipping?.phone || "",
        shippingInstructions: user.shipping?.instructions || "",
      });
    } else {
      // Reset form when no user (creating new)
      console.log("[UserForm] Resetting form for new user");
    }

    // Always clear validation errors when user changes
    setErrors({});
    setPasswordStrength(null);
  }, [user]);

  const evaluatePasswordStrength = (password) => {
    let score = 0;
    let feedback = [];

    if (password.length >= 8) score += 20;
    else feedback.push("At least 8 characters");

    if (/[A-Z]/.test(password)) score += 20;
    else feedback.push("One uppercase letter");

    if (/[a-z]/.test(password)) score += 20;
    else feedback.push("One lowercase letter");

    if (/\d/.test(password)) score += 20;
    else feedback.push("One number");

    if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      score += 20;
    } else {
      feedback.push("One special character");
    }

    let strength = "weak";
    let color = "#e53e3e";
    if (score >= 80) {
      strength = "strong";
      color = "#48bb78";
    } else if (score >= 60) {
      strength = "good";
      color = "#ed8936";
    } else if (score >= 40) {
      strength = "fair";
      color = "#ecc94b";
    }

    return { score, strength, color, feedback };
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const newValue = type === "checkbox" ? checked : value;

    setFormData((prev) => ({
      ...prev,
      [name]: newValue,
    }));

    // Clear error for this field
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }

    // Password strength
    if (name === "password" && value) {
      setPasswordStrength(evaluatePasswordStrength(value));
    } else if (name === "password" && !value) {
      setPasswordStrength(null);
    }

    // Copy billing to shipping if same
    if (name === "sameAsBilling" && checked) {
      setFormData((prev) => ({
        ...prev,
        shippingLine1: prev.billingLine1,
        shippingLine2: prev.billingLine2,
        shippingCity: prev.billingCity,
        shippingState: prev.billingState,
        shippingPostalCode: prev.billingPostalCode,
        shippingCountry: prev.billingCountry,
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    // Email validation
    if (!formData.email) {
      newErrors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = "Invalid email format";
    }

    // Password validation (only for new users)
    if (!user) {
      if (!formData.password) {
        newErrors.password = "Password is required";
      } else if (formData.password.length < 8) {
        newErrors.password = "Password must be at least 8 characters";
      }

      if (formData.password !== formData.confirmPassword) {
        newErrors.confirmPassword = "Passwords do not match";
      }
    } else if (formData.password && formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match";
    }

    // Name validation
    if (!formData.name) {
      newErrors.name = "Name is required";
    }

    // Phone validation (optional but format check if provided)
    if (formData.phone && !/^[\d\s\-\+\(\)]+$/.test(formData.phone)) {
      newErrors.phone = "Invalid phone number format";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    console.log("[UserForm] handleSubmit called");
    console.log("[UserForm] Event:", e);
    e.preventDefault();

    console.log("[UserForm] Form validation starting...");
    console.log("[UserForm] Current formData:", {
      hasPassword: !!formData.password,
      hasConfirmPassword: !!formData.confirmPassword,
      passwordsMatch: formData.password === formData.confirmPassword,
      email: formData.email,
      name: formData.name
    });

    if (!validateForm()) {
      console.log("[UserForm] Form validation FAILED");
      console.log("[UserForm] Detailed Errors:", JSON.stringify(errors, null, 2));
      // Show specific error to user
      const errorMessages = Object.values(errors).join(', ');
      alert(`Validation failed: ${errorMessages}`);
      return;
    }
    console.log("[UserForm] Form validation PASSED");

    // Prepare data for submission
    console.log("[UserForm] Preparing submit data...");
    const submitData = {
      email: formData.email,
      name: formData.name,
      firstName: formData.firstName,
      lastName: formData.lastName,
      phone: formData.phone,
      dateOfBirth: formData.dateOfBirth || null,
      company: formData.company,
      company_id: formData.company_id || null,
      departmentId: formData.departmentId || null,
      jobTitle: formData.jobTitle,
      role: formData.role,
      status: formData.status,

      // Admin fields
      emailVerified: formData.emailVerified,
      tokens: {
        balance: formData.tokenBalance ? parseInt(formData.tokenBalance) : undefined,
        limit: formData.tokenLimit ? parseInt(formData.tokenLimit) : undefined,
      },
      subscription: {
        plan: formData.subscriptionPlan,
        status: formData.subscriptionStatus,
      },

      billing: {
        company: formData.billingCompany,
        address: {
          line1: formData.billingLine1,
          line2: formData.billingLine2,
          city: formData.billingCity,
          state: formData.billingState,
          postalCode: formData.billingPostalCode,
          country: formData.billingCountry,
        },
        taxId: formData.taxId,
        vatNumber: formData.vatNumber,
      },
      shipping: formData.sameAsBilling
        ? {
          address: {
            line1: formData.billingLine1,
            line2: formData.billingLine2,
            city: formData.billingCity,
            state: formData.billingState,
            postalCode: formData.billingPostalCode,
            country: formData.billingCountry,
          },
          phone: formData.phone,
        }
        : {
          address: {
            line1: formData.shippingLine1,
            line2: formData.shippingLine2,
            city: formData.shippingCity,
            state: formData.shippingState,
            postalCode: formData.shippingPostalCode,
            country: formData.shippingCountry,
          },
          phone: formData.shippingPhone,
          instructions: formData.shippingInstructions,
        },
    };

    // Only include password if it's set
    if (formData.password) {
      submitData.password = formData.password;
    }

    console.log("[UserForm] Final submitData:", submitData);
    console.log("[UserForm] Calling onSubmit...");
    onSubmit(submitData);
    console.log("[UserForm] onSubmit called successfully");
  };

  const renderBasicInfo = () => (
    <div style={styles.section}>
      <h3 style={styles.sectionTitle}>Basic Information</h3>

      <div style={styles.row}>
        <div style={styles.formGroup}>
          <label style={styles.label}>
            Email <span style={styles.required}>*</span>
          </label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            style={errors.email ? styles.inputError : styles.input}
            placeholder="user@example.com"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck="false"
          />
          {errors.email && <span style={styles.error}>{errors.email}</span>}
        </div>

        <div style={styles.formGroup}>
          <label style={styles.label}>
            Full Name <span style={styles.required}>*</span>
          </label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            style={errors.name ? styles.inputError : styles.input}
            placeholder="John Doe"
          />
          {errors.name && <span style={styles.error}>{errors.name}</span>}
        </div>
      </div>

      <div style={styles.row}>
        <div style={styles.formGroup}>
          <label style={styles.label}>First Name</label>
          <input
            type="text"
            name="firstName"
            value={formData.firstName}
            onChange={handleChange}
            style={styles.input}
            placeholder="John"
          />
        </div>

        <div style={styles.formGroup}>
          <label style={styles.label}>Last Name</label>
          <input
            type="text"
            name="lastName"
            value={formData.lastName}
            onChange={handleChange}
            style={styles.input}
            placeholder="Doe"
          />
        </div>
      </div>

      <div style={styles.row}>
        <div style={styles.formGroup}>
          <label style={styles.label}>Phone</label>
          <input
            type="tel"
            name="phone"
            value={formData.phone}
            onChange={handleChange}
            style={errors.phone ? styles.inputError : styles.input}
            placeholder="+1 (555) 123-4567"
          />
          {errors.phone && <span style={styles.error}>{errors.phone}</span>}
        </div>

        <div style={styles.formGroup}>
          <label style={styles.label}>Date of Birth</label>
          <input
            type="date"
            name="dateOfBirth"
            value={formData.dateOfBirth}
            onChange={handleChange}
            style={styles.input}
          />
        </div>
      </div>

      <div style={styles.row}>
        <div style={styles.formGroup}>
          <label style={styles.label}>Company</label>
          <input
            type="text"
            name="company"
            value={formData.company}
            onChange={handleChange}
            style={styles.input}
            placeholder="Acme Inc."
          />
        </div>

        <div style={styles.formGroup}>
          <label style={styles.label}>Job Title</label>
          <input
            type="text"
            name="jobTitle"
            value={formData.jobTitle}
            onChange={handleChange}
            style={styles.input}
            placeholder="Software Engineer"
          />
        </div>
      </div>

      <div style={styles.row}>
        <div style={styles.formGroup}>
          <label style={styles.label}>
            Password {!user && <span style={styles.required}>*</span>}
          </label>
          <div style={styles.passwordContainer}>
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              value={formData.password}
              onChange={handleChange}
              style={errors.password ? styles.inputError : styles.input}
              placeholder={user ? "Leave blank to keep current" : "Min 8 characters"}
              autoComplete="new-password"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              style={styles.passwordToggle}
            >
              {showPassword ? "👁️" : "👁️‍🗨️"}
            </button>
          </div>
          {errors.password && <span style={styles.error}>{errors.password}</span>}
          {user && (
            <small style={styles.hint}>Leave blank to keep current password</small>
          )}
          {passwordStrength && (
            <div style={styles.strengthIndicator}>
              <div style={styles.strengthBar}>
                <div
                  style={{
                    ...styles.strengthBarFill,
                    width: `${passwordStrength.score}%`,
                    backgroundColor: passwordStrength.color,
                  }}
                />
              </div>
              <div
                style={{
                  ...styles.strengthLabel,
                  color: passwordStrength.color,
                }}
              >
                {passwordStrength.strength.toUpperCase()}
              </div>
            </div>
          )}
        </div>

        <div style={styles.formGroup}>
          <label style={styles.label}>
            Confirm Password {!user && <span style={styles.required}>*</span>}
          </label>
          <div style={styles.passwordContainer}>
            <input
              type={showConfirmPassword ? "text" : "password"}
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleChange}
              style={errors.confirmPassword ? styles.inputError : styles.input}
              placeholder="Re-enter password"
              autoComplete="new-password"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              style={styles.passwordToggle}
            >
              {showConfirmPassword ? "👁️" : "👁️‍🗨️"}
            </button>
          </div>
          {errors.confirmPassword && (
            <span style={styles.error}>{errors.confirmPassword}</span>
          )}
        </div>
      </div>

      <div style={styles.row}>
        <div style={styles.formGroup}>
          <label style={styles.label}>
            Role <span style={styles.required}>*</span>
          </label>
          <select
            name="role"
            value={formData.role}
            onChange={handleChange}
            style={styles.input}
            disabled={isManager && (user?.role === "manager" || user?.role === "admin")}
          >
            <option value="user">User</option>
            {!isManager && <option value="manager">Manager</option>}
            {!isManager && <option value="admin">Admin</option>}
          </select>
          {isManager && (user?.role === "manager" || user?.role === "admin") && (
            <small style={styles.hint}>
              Managers cannot modify manager or admin roles
            </small>
          )}
        </div>

        <div style={styles.formGroup}>
          <label style={styles.label}>
            Status <span style={styles.required}>*</span>
          </label>
          <select
            name="status"
            value={formData.status}
            onChange={handleChange}
            style={styles.input}
          >
            <option value="active">Active</option>
            <option value="pending_verification">Pending Verification</option>
            <option value="pending_approval">Pending Approval</option>
            <option value="suspended">Suspended</option>
            <option value="deleted">Deleted</option>
          </select>
        </div>
      </div>

      <h3 style={styles.sectionTitle}>Company & Department</h3>
      <div style={styles.row}>
        <div style={styles.formGroup}>
          <label style={styles.label}>Company</label>
          <select
            name="company_id"
            value={formData.company_id}
            onChange={handleChange}
            style={styles.input}
          >
            <option value="">No Company</option>
            {Array.isArray(companies) && companies.map((company) => (
              <option key={company._id} value={company._id}>
                {company.name} ({company.plan} plan)
              </option>
            ))}
          </select>
        </div>

        <div style={styles.formGroup}>
          <label style={styles.label}>Department</label>
          <select
            name="departmentId"
            value={formData.departmentId}
            onChange={handleChange}
            style={styles.input}
          >
            <option value="">No Department</option>
            {Array.isArray(departments) && departments.map((dept) => (
              <option key={dept._id} value={dept._id}>
                {dept.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <h3 style={styles.sectionTitle}>Admin Controls</h3>
      <div style={styles.row}>
        <div style={styles.formGroup}>
          <div style={styles.checkboxGroup}>
            <input
              type="checkbox"
              name="emailVerified"
              id="emailVerified"
              checked={formData.emailVerified}
              onChange={handleChange}
              style={styles.checkbox}
            />
            <label htmlFor="emailVerified" style={styles.checkboxLabel}>
              Email Verified
            </label>
          </div>
        </div>
      </div>

      <div style={styles.row}>
        <div style={styles.formGroup}>
          <label style={styles.label}>Token Balance</label>
          <input
            type="number"
            name="tokenBalance"
            value={formData.tokenBalance}
            onChange={handleChange}
            style={styles.input}
            placeholder="1000"
            min="0"
          />
        </div>

        <div style={styles.formGroup}>
          <label style={styles.label}>Token Limit</label>
          <input
            type="number"
            name="tokenLimit"
            value={formData.tokenLimit}
            onChange={handleChange}
            style={styles.input}
            placeholder="1000"
            min="0"
          />
        </div>
      </div>

      <div style={styles.row}>
        <div style={styles.formGroup}>
          <label style={styles.label}>Subscription Plan</label>
          <select
            name="subscriptionPlan"
            value={formData.subscriptionPlan}
            onChange={handleChange}
            style={styles.input}
          >
            <option value="free">Free</option>
            <option value="starter">Starter</option>
            <option value="pro">Pro</option>
            <option value="enterprise">Enterprise</option>
          </select>
        </div>

        <div style={styles.formGroup}>
          <label style={styles.label}>Subscription Status</label>
          <select
            name="subscriptionStatus"
            value={formData.subscriptionStatus}
            onChange={handleChange}
            style={styles.input}
          >
            <option value="active">Active</option>
            <option value="cancelled">Cancelled</option>
            <option value="expired">Expired</option>
            <option value="past_due">Past Due</option>
          </select>
        </div>
      </div>
    </div>
  );

  const renderBillingInfo = () => (
    <div style={styles.section}>
      <h3 style={styles.sectionTitle}>Billing Information</h3>

      <div style={styles.formGroup}>
        <label style={styles.label}>Company Name</label>
        <input
          type="text"
          name="billingCompany"
          value={formData.billingCompany}
          onChange={handleChange}
          style={styles.input}
          placeholder="Company name for invoices"
        />
      </div>

      <div style={styles.formGroup}>
        <label style={styles.label}>Address Line 1</label>
        <input
          type="text"
          name="billingLine1"
          value={formData.billingLine1}
          onChange={handleChange}
          style={styles.input}
          placeholder="123 Main Street"
        />
      </div>

      <div style={styles.formGroup}>
        <label style={styles.label}>Address Line 2</label>
        <input
          type="text"
          name="billingLine2"
          value={formData.billingLine2}
          onChange={handleChange}
          style={styles.input}
          placeholder="Suite 100"
        />
      </div>

      <div style={styles.row}>
        <div style={styles.formGroup}>
          <label style={styles.label}>City</label>
          <input
            type="text"
            name="billingCity"
            value={formData.billingCity}
            onChange={handleChange}
            style={styles.input}
            placeholder="San Francisco"
          />
        </div>

        <div style={styles.formGroup}>
          <label style={styles.label}>State/Province</label>
          <input
            type="text"
            name="billingState"
            value={formData.billingState}
            onChange={handleChange}
            style={styles.input}
            placeholder="CA"
          />
        </div>
      </div>

      <div style={styles.row}>
        <div style={styles.formGroup}>
          <label style={styles.label}>Postal Code</label>
          <input
            type="text"
            name="billingPostalCode"
            value={formData.billingPostalCode}
            onChange={handleChange}
            style={styles.input}
            placeholder="94102"
          />
        </div>

        <div style={styles.formGroup}>
          <label style={styles.label}>Country</label>
          <input
            type="text"
            name="billingCountry"
            value={formData.billingCountry}
            onChange={handleChange}
            style={styles.input}
            placeholder="United States"
          />
        </div>
      </div>

      <div style={styles.row}>
        <div style={styles.formGroup}>
          <label style={styles.label}>Tax ID</label>
          <input
            type="text"
            name="taxId"
            value={formData.taxId}
            onChange={handleChange}
            style={styles.input}
            placeholder="12-3456789"
          />
        </div>

        <div style={styles.formGroup}>
          <label style={styles.label}>VAT Number</label>
          <input
            type="text"
            name="vatNumber"
            value={formData.vatNumber}
            onChange={handleChange}
            style={styles.input}
            placeholder="EU123456789"
          />
        </div>
      </div>
    </div>
  );

  const renderShippingInfo = () => (
    <div style={styles.section}>
      <h3 style={styles.sectionTitle}>Shipping Information</h3>

      <div style={styles.checkboxGroup}>
        <input
          type="checkbox"
          name="sameAsBilling"
          id="sameAsBilling"
          checked={formData.sameAsBilling}
          onChange={handleChange}
          style={styles.checkbox}
        />
        <label htmlFor="sameAsBilling" style={styles.checkboxLabel}>
          Same as billing address
        </label>
      </div>

      {!formData.sameAsBilling && (
        <>
          <div style={styles.formGroup}>
            <label style={styles.label}>Address Line 1</label>
            <input
              type="text"
              name="shippingLine1"
              value={formData.shippingLine1}
              onChange={handleChange}
              style={styles.input}
              placeholder="123 Main Street"
            />
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Address Line 2</label>
            <input
              type="text"
              name="shippingLine2"
              value={formData.shippingLine2}
              onChange={handleChange}
              style={styles.input}
              placeholder="Apt 4B"
            />
          </div>

          <div style={styles.row}>
            <div style={styles.formGroup}>
              <label style={styles.label}>City</label>
              <input
                type="text"
                name="shippingCity"
                value={formData.shippingCity}
                onChange={handleChange}
                style={styles.input}
                placeholder="San Francisco"
              />
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>State/Province</label>
              <input
                type="text"
                name="shippingState"
                value={formData.shippingState}
                onChange={handleChange}
                style={styles.input}
                placeholder="CA"
              />
            </div>
          </div>

          <div style={styles.row}>
            <div style={styles.formGroup}>
              <label style={styles.label}>Postal Code</label>
              <input
                type="text"
                name="shippingPostalCode"
                value={formData.shippingPostalCode}
                onChange={handleChange}
                style={styles.input}
                placeholder="94102"
              />
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>Country</label>
              <input
                type="text"
                name="shippingCountry"
                value={formData.shippingCountry}
                onChange={handleChange}
                style={styles.input}
                placeholder="United States"
              />
            </div>
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Shipping Phone</label>
            <input
              type="tel"
              name="shippingPhone"
              value={formData.shippingPhone}
              onChange={handleChange}
              style={styles.input}
              placeholder="+1 (555) 123-4567"
            />
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Delivery Instructions</label>
            <textarea
              name="shippingInstructions"
              value={formData.shippingInstructions}
              onChange={handleChange}
              style={styles.textarea}
              placeholder="Leave package at front door"
              rows={3}
            />
          </div>
        </>
      )}
    </div>
  );

  return (
    <form onSubmit={handleSubmit} style={styles.form} autoComplete="off">
      <div style={styles.tabs}>
        <button
          type="button"
          onClick={() => setActiveTab("basic")}
          style={activeTab === "basic" ? styles.tabActive : styles.tab}
        >
          Basic Info
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("billing")}
          style={activeTab === "billing" ? styles.tabActive : styles.tab}
        >
          Billing
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("shipping")}
          style={activeTab === "shipping" ? styles.tabActive : styles.tab}
        >
          Shipping
        </button>
      </div>

      <div style={styles.tabContent}>
        {activeTab === "basic" && renderBasicInfo()}
        {activeTab === "billing" && renderBillingInfo()}
        {activeTab === "shipping" && renderShippingInfo()}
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
          {loading ? "Saving..." : user ? "Update User" : "Create User"}
        </button>
      </div>
    </form>
  );
}

const styles = {
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "1.5rem",
  },
  tabs: {
    display: "flex",
    gap: "0.5rem",
    borderBottom: "2px solid #e2e8f0",
    marginBottom: "1rem",
  },
  tab: {
    padding: "0.75rem 1.5rem",
    fontSize: "0.95rem",
    fontWeight: "600",
    color: "#718096",
    backgroundColor: "transparent",
    border: "none",
    borderBottom: "2px solid transparent",
    cursor: "pointer",
    transition: "all 0.2s",
    marginBottom: "-2px",
  },
  tabActive: {
    padding: "0.75rem 1.5rem",
    fontSize: "0.95rem",
    fontWeight: "600",
    color: "#667eea",
    backgroundColor: "transparent",
    border: "none",
    borderBottom: "2px solid #667eea",
    cursor: "pointer",
    transition: "all 0.2s",
    marginBottom: "-2px",
  },
  tabContent: {
    maxHeight: "400px",
    overflowY: "auto",
    padding: "0.5rem 0",
    marginBottom: "1rem",
  },
  section: {
    display: "flex",
    flexDirection: "column",
    gap: "1rem",
  },
  sectionTitle: {
    fontSize: "1.1rem",
    fontWeight: "700",
    color: "#1a202c",
    marginBottom: "0.5rem",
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
    fontSize: "0.9rem",
    fontWeight: "600",
    color: "#1a202c",
  },
  required: {
    color: "#e53e3e",
  },
  input: {
    padding: "0.75rem",
    fontSize: "0.95rem",
    border: "2px solid #e2e8f0",
    borderRadius: "6px",
    outline: "none",
    transition: "border-color 0.2s",
    fontFamily: "inherit",
  },
  inputError: {
    padding: "0.75rem",
    fontSize: "0.95rem",
    border: "2px solid #e53e3e",
    borderRadius: "6px",
    outline: "none",
    transition: "border-color 0.2s",
    fontFamily: "inherit",
  },
  textarea: {
    padding: "0.75rem",
    fontSize: "0.95rem",
    border: "2px solid #e2e8f0",
    borderRadius: "6px",
    outline: "none",
    transition: "border-color 0.2s",
    fontFamily: "inherit",
    resize: "vertical",
  },
  passwordContainer: {
    position: "relative",
  },
  passwordToggle: {
    position: "absolute",
    right: "0.75rem",
    top: "50%",
    transform: "translateY(-50%)",
    background: "none",
    border: "none",
    cursor: "pointer",
    fontSize: "1.2rem",
    padding: "0.25rem",
  },
  hint: {
    fontSize: "0.875rem",
    color: "#718096",
  },
  error: {
    fontSize: "0.875rem",
    color: "#e53e3e",
    fontWeight: "500",
  },
  strengthIndicator: {
    marginTop: "0.5rem",
  },
  strengthBar: {
    width: "100%",
    height: "6px",
    backgroundColor: "#e2e8f0",
    borderRadius: "3px",
    overflow: "hidden",
  },
  strengthBarFill: {
    height: "100%",
    transition: "all 0.3s ease",
  },
  strengthLabel: {
    fontSize: "0.8rem",
    fontWeight: "600",
    marginTop: "0.25rem",
  },
  checkboxGroup: {
    display: "flex",
    alignItems: "center",
    gap: "0.75rem",
    marginBottom: "1rem",
  },
  checkbox: {
    width: "18px",
    height: "18px",
    cursor: "pointer",
  },
  checkboxLabel: {
    fontSize: "0.95rem",
    color: "#2d3748",
    cursor: "pointer",
  },
  actions: {
    display: "flex",
    gap: "1rem",
    justifyContent: "flex-end",
    marginTop: "1rem",
    paddingTop: "1rem",
    borderTop: "2px solid #e2e8f0",
    position: "sticky",
    bottom: 0,
    backgroundColor: "#ffffff",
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
