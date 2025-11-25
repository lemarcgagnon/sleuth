"use client";

import { theme } from "@/styles/theme";

export default function Card({
    variant = "base", // base, stat, gradient
    children,
    style = {},
    className = "",
    onClick,
    ...props
}) {
    const baseStyles = theme.cardStyles[variant] || theme.cardStyles.base;

    const combinedStyles = {
        ...baseStyles,
        ...(onClick ? { cursor: "pointer" } : {}),
        ...style,
    };

    return (
        <div
            style={combinedStyles}
            className={className}
            onClick={onClick}
            {...props}
        >
            {children}
        </div>
    );
}
