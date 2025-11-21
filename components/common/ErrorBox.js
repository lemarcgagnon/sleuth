export default function ErrorBox({ message, onClose }) {
    return (
        <div style={styles.container}>
            <div style={styles.icon}>⚠️</div>
            <div style={styles.content}>
                <h3 style={styles.title}>Error</h3>
                <p style={styles.message}>{message || 'An error occurred'}</p>
            </div>
            {onClose && (
                <button onClick={onClose} style={styles.closeButton}>
                    ✕
                </button>
            )}
        </div>
    );
}

const styles = {
    container: {
        display: 'flex',
        alignItems: 'flex-start',
        gap: '1rem',
        padding: '1rem 1.5rem',
        backgroundColor: '#fed7d7',
        border: '2px solid #fc8181',
        borderRadius: '8px',
        margin: '1rem 0',
        position: 'relative',
    },
    icon: {
        fontSize: '1.5rem',
        flexShrink: 0,
    },
    content: {
        flex: 1,
    },
    title: {
        fontSize: '1rem',
        fontWeight: '700',
        color: '#c53030',
        margin: '0 0 0.25rem 0',
    },
    message: {
        fontSize: '0.9rem',
        color: '#742a2a',
        margin: 0,
    },
    closeButton: {
        background: 'transparent',
        border: 'none',
        fontSize: '1.25rem',
        color: '#c53030',
        cursor: 'pointer',
        padding: '0',
        width: '24px',
        height: '24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: 0.7,
        transition: 'opacity 0.2s',
    },
};
