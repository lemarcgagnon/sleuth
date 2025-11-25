"use client";

import { theme } from "@/styles/theme";
import Button from "./Button";

export default function PageHeader({
    icon,
    title,
    subtitle,
    action,
    actionLabel,
    onAction,
    children, // For extra actions or content
}) {
    return (
        <div style={theme.pageLayout.header}>
            <div>
                <h1 style={theme.pageLayout.title}>
                    {icon && <span>{icon}</span>} {title}
                </h1>
                {subtitle && <p style={theme.pageLayout.subtitle}>{subtitle}</p>}
            </div>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                {children}
                {action && (
                    <Button
                        variant="primary"
                        icon={theme.icons.add}
                        onClick={onAction}
                    >
                        {actionLabel}
                    </Button>
                )}
            </div>
        </div>
    );
}
