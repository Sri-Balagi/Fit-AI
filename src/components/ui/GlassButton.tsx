import { motion, HTMLMotionProps } from "framer-motion";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

interface GlassButtonProps extends HTMLMotionProps<"button"> {
    children: React.ReactNode;
    className?: string;
    variant?: "primary" | "secondary" | "ghost";
}

export function GlassButton({ children, className, variant = "primary", ...props }: GlassButtonProps) {
    const variants = {
        primary: "bg-ios-blue text-white shadow-lg shadow-ios-blue/30 border-none",
        secondary: "bg-white/10 text-white border border-white/10 backdrop-blur-md",
        ghost: "bg-transparent text-ios-blue hover:bg-white/5",
    };

    return (
        <motion.button
            whileTap={{ scale: 0.96 }}
            whileHover={{ scale: 1.02 }}
            className={cn(
                "px-6 py-3 rounded-full font-semibold text-sm transition-all flex items-center justify-center gap-2",
                variants[variant],
                className
            )}
            {...props}
        >
            {children}
        </motion.button>
    );
}
