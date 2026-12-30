import { Sparkles } from "lucide-react";

export function BrandLogo({
  size = "md",
  subtitle,
}: {
  size?: "sm" | "md" | "lg";
  subtitle?: string;
}) {
  const box =
    size === "sm"
      ? "h-8 w-8 rounded-lg"
      : size === "lg"
        ? "h-11 w-11 rounded-2xl"
        : "h-9 w-9 rounded-xl";
  const icon = size === "sm" ? "h-4 w-4" : size === "lg" ? "h-6 w-6" : "h-5 w-5";
  const text =
    size === "sm" ? "text-base" : size === "lg" ? "text-2xl" : "text-lg";

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`${box} inline-flex items-center justify-center bg-gradient-to-br from-indigo-600 to-blue-600 text-white shadow-sm shadow-indigo-200`}
      >
        <Sparkles className={icon} />
      </span>
      <span className="leading-tight">
        <span className={`block font-bold tracking-tight text-slate-900 ${text}`}>
          Brief<span className="text-indigo-600">Ready</span>
        </span>
        {subtitle && (
          <span className="block text-[11px] font-medium text-slate-500">
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
}
