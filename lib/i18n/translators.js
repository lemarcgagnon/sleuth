/**
 * i18n Translation Helpers
 * Centralized helpers for translating database-returned values
 */

/**
 * Translate user role
 * @param {Function} t - Translation function from useTranslations
 * @param {string} role - Role value from database (user, manager, admin)
 * @returns {string} Translated role
 */
export function translateRole(t, role) {
    if (!role) return '';
    return t(`users.form.roles.${role.toLowerCase()}`);
}

/**
 * Translate user status
 * @param {Function} t - Translation function from useTranslations
 * @param {string} status - Status value from database
 * @returns {string} Translated status
 */
export function translateStatus(t, status) {
    if (!status) return '';
    return t(`users.form.statuses.${status.toLowerCase()}`);
}

/**
 * Translate department status
 * @param {Function} t - Translation function from useTranslations
 * @param {string} status - Department status value from database
 * @returns {string} Translated department status
 */
export function translateDepartmentStatus(t, status) {
    if (!status) return '';
    return t(`departments.statuses.${status.toLowerCase()}`);
}

/**
 * Translate company status
 * @param {Function} t - Translation function from useTranslations
 * @param {string} status - Company status value from database
 * @returns {string} Translated company status
 */
export function translateCompanyStatus(t, status) {
    if (!status) return '';
    return t(`companies.statuses.${status.toLowerCase()}`);
}

/**
 * Translate subscription plan
 * @param {Function} t - Translation function from useTranslations
 * @param {string} plan - Plan value from database (free, starter, pro, enterprise)
 * @returns {string} Translated plan
 */
export function translatePlan(t, plan) {
    if (!plan) return '';
    return t(`users.form.plans.${plan.toLowerCase()}`);
}

/**
 * Translate subscription status
 * @param {Function} t - Translation function from useTranslations
 * @param {string} status - Subscription status from database
 * @returns {string} Translated subscription status
 */
export function translateSubStatus(t, status) {
    if (!status) return '';
    return t(`users.form.sub_statuses.${status.toLowerCase()}`);
}
