"use client";

import { theme } from "@/styles/theme";
import Card from "./Card";

export default function StatsGrid({ stats }) {
    return (
        <div style={theme.gridLayouts.stats}>
            {stats.map((stat, index) => (
                <Card
                    key={stat.id || index}
                    variant="stat"
                    style={{ animationDelay: `${index * 0.1}s` }} // Staggered animation
                >
                    <div style={{ fontSize: '2.5rem', opacity: 0.8 }}>
                        {stat.icon}
                    </div>
                    <div>
                        <div style={{
                            fontSize: '2rem',
                            fontWeight: '800',
                            color: theme.colors.neutral.gray800,
                            lineHeight: 1.2
                        }}>
                            {stat.value}
                        </div>
                        <div style={{
                            fontSize: '0.875rem',
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em',
                            color: theme.colors.neutral.gray500,
                            marginTop: '0.25rem'
                        }}>
                            {stat.label}
                        </div>
                    </div>
                </Card>
            ))}
        </div>
    );
}
