import { BrandMark } from "@/components/brand-mark";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { landingStrings } from "./strings";

// TODO: Add navigation
export function Header() {
  return (
    <header className="sticky top-0 z-50 flex items-center justify-between border-b bg-card px-4 py-3 lg:px-20">
      <div className="flex items-center gap-3">
        <BrandMark />
        <span className="text-lg font-semibold tracking-tight">
          {landingStrings.header.title}
        </span>
      </div>
      <ThemeSwitcher />
    </header>
  );
}
