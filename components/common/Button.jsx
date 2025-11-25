"use client";

import { useState } from "react";
import { theme } from "@/styles/theme";

export default function Button({
    variant = "primary", // primary, secondary, ghost, danger
    size = "base", // base (can be extended)
    icon,
    children,
    disabled,
    loading,
    onClick,
    style = {},
    type = "button",
    ...props
}) {
    const [isHovered, setIsHovered] = useState(false);

    // Get base styles for the variant
    const variantStyles = theme.buttonStyles[variant] || theme.buttonStyles.primary;

    // Combine styles based on state
    const combinedStyles = {
        ...variantStyles.base,
        ...(isHovered && !disabled && !loading ? variantStyles.hover : {}),
        ...(disabled || loading ? variantStyles.disabled : {}),
        ...style,
    };

    return (
        <button
            type={type}
            style={combinedStyles}
            disabled={disabled || loading}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onClick={onClick}
            {...props}
        >
            {loading ? (
                <span style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <span className="animate-spin">⌛</span> {children}
                </span>
            ) : (
                <>
                    {icon && <span>{icon}</span>}
                    {children}
                </>
            )}
        </button>
    );
}
