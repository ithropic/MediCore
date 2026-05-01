import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface IconTileProps {
  icon: LucideIcon;
  tone?: "blue" | "rose" | "cream" | "mint" | "violet";
  size?: "sm" | "md" | "lg";
  className?: string;
}

const tones: Record<string, string> = {
  blue: "from-[#5B9BD5] to-[#3A7BD5] text-white",
  rose: "from-[#FF8FA3] to-[#E85C7C] text-white",
  cream: "from-[#FFF7ED] to-[#F5E6D3] text-[#A0826D]",
  mint: "from-[#A8E6CF] to-[#56C596] text-white",
  violet: "from-[#B5A4E8] to-[#7E6DD1] text-white",
};

const sizes = {
  sm: "h-9 w-9 rounded-xl",
  md: "h-11 w-11 rounded-2xl",
  lg: "h-14 w-14 rounded-[20px]",
};

const iconSizes = { sm: 16, md: 20, lg: 24 };

const IconTile = ({ icon: Icon, tone = "blue", size = "md", className }: IconTileProps) => {
  return (
    <div
      className={cn(
        "flex items-center justify-center bg-gradient-to-br shadow-lg",
        tones[tone],
        sizes[size],
        className
      )}
      style={{ boxShadow: "0 6px 16px -4px rgba(31,42,55,0.18), inset 0 1px 1px rgba(255,255,255,0.4)" }}
    >
      <Icon size={iconSizes[size]} strokeWidth={2.2} />
    </div>
  );
};

export default IconTile;
