"use client";

import { useEffect } from "react";
import { globalStyles } from "@/styles/theme";

export default function GlobalStyles() {
    useEffect(() => {
        const styleId = "dashboard-global-styles";
        if (!document.getElementById(styleId)) {
            const style = document.createElement("style");
            style.id = styleId;
            style.innerHTML = globalStyles;
            document.head.appendChild(style);
        }
    }, []);

    return null;
}
