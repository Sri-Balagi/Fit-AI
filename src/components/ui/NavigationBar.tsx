"use client";

import { Home, Activity, User, Camera, MessageSquare } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { useTranslation } from "@/lib/i18n";

export function NavigationBar() {
    const pathname = usePathname();
    const { t } = useTranslation();

    const navItems = [
        { name: t("home"), href: "/dashboard", icon: Home },
        { name: t("activity"), href: "/activity", icon: Activity },
        { name: "Vision", href: "/workout/vision", icon: Camera },
        { name: t("coach"), href: "/coach", icon: MessageSquare },
        { name: t("profile"), href: "/profile", icon: User },
    ];

    return (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-md">
            <nav className="glass-card rounded-full px-6 py-4 flex justify-between items-center shadow-2xl shadow-black/50">
                {navItems.map((item) => {
                    const isActive = pathname === item.href;
                    const Icon = item.icon;

                    return (
                        <Link key={item.name} href={item.href} className="relative group">
                            <div className="relative z-10 p-2 text-white/60 group-hover:text-white transition-colors duration-200">
                                <Icon
                                    size={24}
                                    className={isActive ? "text-ios-blue" : "text-white/60"}
                                    strokeWidth={isActive ? 2.5 : 2}
                                />

                                {/* Active Indicator Dot */}
                                {isActive && (
                                    <motion.div
                                        layoutId="nav-indicator"
                                        className="absolute -bottom-1 left-0 right-0 h-1 w-1 bg-ios-blue rounded-full mx-auto"
                                    />
                                )}
                            </div>
                        </Link>
                    );
                })}
            </nav>
        </div>
    );
}
