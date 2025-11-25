import { useState } from 'react';
import { authFetch } from '@/lib/client/auth';

/**
 * Custom hook for authenticated data fetching with loading and error states
 * Provides consistent error handling and loading states for API calls
 * 
 * @returns {Object} Fetch utilities and state
 * @property {Function} fetchData - Async function to fetch data from authenticated endpoints
 * @property {boolean} loading - Whether a fetch is in progress
 * @property {string|null} error - Error message if fetch failed
 * @property {Function} clearError - Function to clear error state
 */
export function useAuthFetch() {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const fetchData = async (url, options = {}) => {
        setLoading(true);
        setError(null);

        try {
            const res = await authFetch(url, options);

            if (!res.ok) {
                const data = await res.json().catch((err) => {
                    console.error('Failed to parse error response:', err);
                    return {};
                });
                throw new Error(data.error || `Request failed with status ${res.status}`);
            }

            return await res.json();
        } catch (err) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    };

    const clearError = () => setError(null);

    return { fetchData, loading, error, clearError };
}
