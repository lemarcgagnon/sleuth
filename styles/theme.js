// Design System Theme
// This file centralizes all design tokens for the dashboard
// BASED ON GOLD STANDARD: /dashboard/departments/page.js

export const theme = {
    // Color System
    colors: {
        primary: {
            main: '#667eea',        // Matches createButton
            dark: '#5a67d8',        // Slightly darker for hover
            light: '#7f9cf5',
        },
        neutral: {
            white: '#ffffff',
            gray50: '#f7fafc',      // Backgrounds
            gray100: '#edf2f7',
            gray200: '#e2e8f0',     // Borders
            gray300: '#cbd5e0',
            gray400: '#a0aec0',
            gray500: '#718096',     // Subtitles
            gray600: '#4a5568',
            gray700: '#2d3748',
            gray800: '#1a202c',     // Titles
            gray900: '#171923',
        },
        success: {
            main: '#48bb78',
            light: '#68d391',
            bg: '#def7ec',
            text: '#03543f',
        },
        error: {
            main: '#f56565',
            light: '#fc8181',
            bg: '#fed7d7',
            text: '#9b2c2c',
        },
        warning: {
            main: '#ed8936',
            light: '#f6ad55',
            bg: '#feebc8',
            text: '#c05621',
        },
        info: {
            main: '#4299e1',
            light: '#63b3ed',
            bg: '#bee3f8',
            text: '#2c5282',
        },
        border: '#e2e8f0',      // Alias for gray200
        text: {
            primary: '#1a202c', // gray800
            secondary: '#718096', // gray500
            tertiary: '#a0aec0', // gray400
        },
        background: '#f7fafc', // gray50
        surface: '#ffffff', // white
    },


    // Gradients (Removed as per user request)
    gradients: {
        primary: '#667eea',
        success: '#48bb78',
        error: '#f56565',
        warning: '#ed8936',
        info: '#4299e1',
        glass: '#ffffff',
    },

    // Typography
    fonts: {
        sans: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
        mono: '"SF Mono", "Monaco", "Inconsolata", "Fira Code", monospace',
    },
    fontSizes: {
        xs: '0.75rem',      // 12px
        sm: '0.875rem',     // 14px
        base: '1rem',       // 16px
        lg: '1.125rem',     // 18px
        xl: '1.25rem',      // 20px
        '2xl': '1.5rem',    // 24px
        '3xl': '2rem',      // 32px
        '4xl': '2.5rem',    // 40px
    },
    fontWeights: {
        normal: 400,
        medium: 500,
        semibold: 600,
        bold: 700,
        extrabold: 800,
    },

    // Spacing
    spacing: {
        0: '0',
        1: '0.25rem',   // 4px
        2: '0.5rem',    // 8px
        3: '0.75rem',   // 12px
        4: '1rem',      // 16px
        5: '1.25rem',   // 20px
        6: '1.5rem',    // 24px
        8: '2rem',      // 32px
        10: '2.5rem',   // 40px
        12: '3rem',     // 48px
        16: '4rem',     // 64px
        20: '5rem',     // 80px

        // Aliases
        xs: '0.25rem',
        sm: '0.5rem',
        md: '1rem',
        lg: '1.5rem',
        xl: '2rem',
        '2xl': '3rem',
        '3xl': '4rem',
    },

    // Border Radius
    borderRadius: {
        none: '0',
        sm: '0.125rem', // 2px
        base: '0.25rem', // 4px
        md: '0.375rem', // 6px
        lg: '0.5rem',   // 8px
        xl: '0.75rem',  // 12px
        '2xl': '1rem',  // 16px
        full: '9999px',
    },

    // Shadows
    shadows: {
        none: 'none',
        sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        base: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
        md: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
        lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
        xl: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
        '2xl': '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        inner: 'inset 0 2px 4px 0 rgba(0, 0, 0, 0.06)',
        outline: '0 0 0 3px rgba(66, 153, 225, 0.5)',
    },

    // Icons
    icons: {
        dashboard: '📊',
        users: '👥',
        companies: '🏢',
        departments: '🗂️',
        conversations: '💬',
        analytics: '📈',
        settings: '⚙️',
        add: '➕',
        edit: '✏️',
        delete: '🗑️',
        view: '👁️',
        save: '💾',
        cancel: '❌',
        search: '🔍',
        filter: '🔽',
        refresh: '🔄',
        success: '✅',
        error: '❌',
        warning: '⚠️',
        info: 'ℹ️',
        verified: '✓',
        unverified: '✗',
        messages: '💬',
        tokens: '🪙',
        money: '💰',
        email: '📧',
        phone: '📱',
        calendar: '📅',
        clock: '🕐',
        home: '🏠',
        logout: '🚪',
        profile: '👤',
        notification: '🔔',
        star: '⭐',
        lock: '🔒',
        unlock: '🔓',
    },

    // Layouts
    pageLayout: {
        container: {
            padding: '2rem', // Matches departments page
            maxWidth: '1400px',
            margin: '0 auto',
            animation: 'fadeIn 0.5s ease',
        },
        header: {
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            marginBottom: '2rem',
        },
        title: {
            fontSize: '2rem',
            fontWeight: '700',
            color: '#1a202c',
            margin: 0,
        },
        subtitle: {
            fontSize: '1rem',
            color: '#718096',
            marginTop: '0.5rem',
        },
    },

    gridLayouts: {
        stats: {
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '1.5rem',
            marginBottom: '2rem',
        },
        info: {
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '1.5rem',
        },
        cards: {
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
            gap: '1.5rem',
        },
    },

    // Component Styles
    buttonStyles: {
        primary: {
            base: {
                padding: '0.75rem 1.5rem',
                fontSize: '1rem',
                fontWeight: '600',
                color: '#ffffff',
                backgroundColor: '#667eea',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                transition: 'background-color 0.2s',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                boxShadow: 'none', // Removed shadow to match departments
            },
            hover: {
                backgroundColor: '#5a67d8',
                transform: 'none', // Removed transform
                boxShadow: 'none',
            },
            disabled: {
                backgroundColor: '#cbd5e0',
                cursor: 'not-allowed',
            },
        },
        secondary: {
            base: {
                padding: '0.75rem 1.5rem',
                borderRadius: '6px', // Match departments
                border: '1px solid #D1D5DB', // Match departments
                background: '#F3F4F6', // Match departments
                color: '#374151', // Match departments
                fontWeight: '600', // Match departments (500 in file, but 600 is close enough or should I use 500?)
                fontSize: '1rem',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
            },
            hover: {
                background: '#e5e7eb',
                color: '#1f2937',
            },
            disabled: {
                opacity: 0.6,
                cursor: 'not-allowed',
            },
        },
        ghost: {
            base: {
                padding: '0.25rem', // Match user/conversations icon buttons
                borderRadius: '6px',
                border: 'none',
                background: 'transparent',
                color: '#475569',
                fontWeight: '600',
                fontSize: '1rem',
                cursor: 'pointer',
                transition: 'opacity 0.2s',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.25rem',
                opacity: 0.6,
            },
            hover: {
                opacity: 1,
                background: 'transparent',
            },
        },
        danger: {
            base: {
                padding: '0.75rem 1.5rem',
                borderRadius: '6px', // Match departments
                border: 'none',
                background: '#DC2626', // Match departments (rgb(220, 38, 38))
                color: '#ffffff',
                fontWeight: '600', // Match departments (500 in file)
                fontSize: '1rem',
                cursor: 'pointer',
                transition: 'background-color 0.2s',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                boxShadow: 'none',
            },
            hover: {
                background: '#b91c1c',
            },
        },
    },

    cardStyles: {
        base: {
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            padding: '1.5rem',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
            transition: 'box-shadow 0.2s',
            border: 'none', // Removed border to match departments
        },
        stat: {
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            padding: '1.5rem',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
            transition: 'box-shadow 0.2s',
            display: 'flex',
            alignItems: 'center',
            gap: '1.5rem',
            border: 'none',
        },
        gradient: {
            backgroundColor: '#667eea',
            borderRadius: '12px',
            padding: '1.5rem',
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
            color: '#ffffff',
        },
    },

    badgeStyles: {
        base: {
            padding: '0.25rem 0.75rem',
            borderRadius: '9999px',
            fontSize: '0.875rem',
            fontWeight: '600',
            textTransform: 'capitalize',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.25rem',
        },
        success: {
            backgroundColor: '#def7ec',
            color: '#03543f',
            border: 'none',
        },
        error: {
            backgroundColor: '#fed7d7',
            color: '#9b2c2c',
            border: 'none',
        },
        warning: {
            backgroundColor: '#feebc8',
            color: '#c05621',
            border: 'none',
        },
        info: {
            backgroundColor: '#bee3f8',
            color: '#2c5282',
            border: 'none',
        },
        neutral: {
            backgroundColor: '#edf2f7',
            color: '#4a5568',
            border: 'none',
        },
    },

    inputStyles: {
        base: {
            width: '100%',
            padding: '0.75rem',
            fontSize: '1rem',
            border: '2px solid #e2e8f0',
            borderRadius: '8px',
            outline: 'none',
            backgroundColor: '#ffffff',
            transition: 'border-color 0.2s',
        },
        focus: {
            borderColor: '#667eea',
            boxShadow: 'none',
        },
        error: {
            borderColor: '#f56565',
        },
        disabled: {
            backgroundColor: '#f7fafc',
            cursor: 'not-allowed',
        },
        label: {
            display: 'block',
            fontSize: '0.875rem',
            fontWeight: '600',
            color: '#4a5568',
            marginBottom: '0.5rem',
        },
    },

    modalStyles: {
        overlay: {
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            animation: 'fadeIn 0.2s ease',
        },
        content: {
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            padding: '2rem',
            maxWidth: '500px',
            width: '90%',
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
            animation: 'slideUp 0.2s ease',
            position: 'relative',
            maxHeight: '90vh',
            overflowY: 'auto',
        },
    },
};

// Animation keyframes
export const globalStyles = `
  @keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }
  
  @keyframes slideUp {
    from { transform: translateY(20px); opacity: 0; }
    to { transform: translateY(0); opacity: 1; }
  }
  
  /* Scrollbar styling */
  ::-webkit-scrollbar {
    width: 8px;
    height: 8px;
  }
  ::-webkit-scrollbar-track {
    background: #f1f5f9;
  }
  ::-webkit-scrollbar-thumb {
    background: #cbd5e0;
    border-radius: 4px;
  }
  ::-webkit-scrollbar-thumb:hover {
    background: #94a3b8;
  }
`;
