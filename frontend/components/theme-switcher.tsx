"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Monitor, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { commonStrings } from "@/components/strings";

const strings = commonStrings.theme;

const OPTIONS = [
  { value: "light", label: strings.light, Icon: Sun },
  { value: "dark", label: strings.dark, Icon: Moon },
  { value: "system", label: strings.system, Icon: Monitor },
] as const;

const subscribe = () => () => {};

export function ThemeSwitcher({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  // The saved preference is unknown on the server, so the icon waits for the
  // client. The button keeps its size, so nothing shifts.
  const isClient = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );
  const current = isClient
    ? OPTIONS.find((option) => option.value === theme)
    : undefined;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-lg"
          className={className}
          aria-label={
            current ? strings.trigger(current.label) : strings.menuLabel
          }
        >
          {current && <current.Icon aria-hidden="true" />}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" aria-label={strings.menuLabel}>
        <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
          {OPTIONS.map(({ value, label, Icon }) => (
            <DropdownMenuRadioItem key={value} value={value} className="py-2">
              <Icon aria-hidden="true" />
              {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
