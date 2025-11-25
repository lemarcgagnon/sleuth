"use client";

import { theme } from "@/styles/theme";

export default function Badge({
    variant = "neutral", // success, error, warning, info, neutral
    icon,
    children,
    style = {},
    ...props
}) {
    const baseStyles = theme.badgeStyles.base;
    const variantStyles = theme.badgeStyles[variant] || theme.badgeStyles.neutral;

    const combinedStyles = {
        ...baseStyles,
        ...variantStyles,
        ...style,
    };

    return (
        <span style={combinedStyles} {...props}>
            {icon && <span>{icon}</span>}
            {children}
        </span>
    );
}
