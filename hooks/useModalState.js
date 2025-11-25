import { useState } from 'react';

/**
 * Custom hook for managing modal state
 * Provides consistent modal open/close behavior with optional data handling
 * 
 * @returns {Object} Modal state and control functions
 * @property {boolean} isOpen - Whether the modal is currently open
 * @property {any} data - Optional data associated with the modal (e.g., item being edited)
 * @property {Function} open - Opens the modal with optional initial data
 * @property {Function} close - Closes the modal and clears data
 */
export function useModalState(initialData = null) {
    const [isOpen, setIsOpen] = useState(false);
    const [data, setData] = useState(initialData);

    const open = (initialData = null) => {
        setData(initialData);
        setIsOpen(true);
    };

    const close = () => {
        setIsOpen(false);
        setData(null);
    };

    return { isOpen, data, open, close };
}
