export default function Modal({ isOpen, title, onClose, children, showFooterClose = false }) {
    if (!isOpen) return null;

    return (
        <>
            <div style={styles.overlay} onClick={onClose} />
            <div
                style={styles.modal}
                onClick={(e) => e.stopPropagation()}
                onKeyDown={(e) => {
                    // Only close on Escape key, prevent other keys from bubbling
                    if (e.key === 'Escape') {
                        onClose();
                    }
                    e.stopPropagation();
                }}
            >
                <div style={styles.header}>
                    <h2 style={styles.title}>{title}</h2>
                    <button onClick={onClose} style={styles.closeButton}>
                        ✕
                    </button>
                </div>
                <div style={styles.content}>
                    {children}
                </div>
                {showFooterClose && (
                    <div style={styles.footer}>
                        <button onClick={onClose} style={styles.footerCloseButton}>
                            Close
                        </button>
                    </div>
                )}
            </div>
        </>
    );
}

const styles = {
    overlay: {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        zIndex: 999,
        backdropFilter: 'blur(4px)',
    },
    modal: {
        position: 'fixed',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        backgroundColor: '#ffffff',
        borderRadius: '12px',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
        zIndex: 1000,
        maxWidth: '600px',
        width: '90%',
        maxHeight: '90vh',
        overflow: 'auto',
    },
    header: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '1.5rem',
        borderBottom: '1px solid #e2e8f0',
    },
    title: {
        fontSize: '1.5rem',
        fontWeight: '700',
        color: '#1a202c',
        margin: 0,
    },
    closeButton: {
        background: 'transparent',
        border: 'none',
        fontSize: '1.5rem',
        color: '#718096',
        cursor: 'pointer',
        padding: '0',
        width: '32px',
        height: '32px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: '4px',
        transition: 'background-color 0.2s',
    },
    content: {
        padding: '1.5rem',
    },
    footer: {
        display: 'flex',
        justifyContent: 'flex-end',
        padding: '1rem 1.5rem',
        borderTop: '1px solid #e2e8f0',
        backgroundColor: '#f7fafc',
    },
    footerCloseButton: {
        padding: '0.625rem 1.25rem',
        backgroundColor: '#DC2626',
        color: 'white',
        border: 'none',
        borderRadius: '6px',
        fontSize: '0.95rem',
        fontWeight: '500',
        cursor: 'pointer',
        transition: 'background-color 0.2s',
        '&:hover': {
            backgroundColor: '#B91C1C',
        },
    },
};
