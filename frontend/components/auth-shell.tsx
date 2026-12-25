import type { ReactNode } from "react";
import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { commonStrings } from "@/components/strings";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";

interface AuthShellProps {
  title: string;
  description: string;
  prompt: string;
  linkLabel: string;
  linkHref: string;
  children: ReactNode;
}

/** Shared frame for the login and signup screens. */
export function AuthShell({
  title,
  description,
  prompt,
  linkLabel,
  linkHref,
  children,
}: AuthShellProps) {
  return (
    <div className="relative flex min-h-screen items-center justify-center px-4 py-16">
      <ThemeSwitcher className="absolute top-4 right-4" />
      <main className="w-full max-w-md">
        <div className="mb-8 flex items-center justify-center gap-3">
          <BrandMark />
          <span className="type-section-title">{commonStrings.brand}</span>
        </div>

        <Card>
          <CardHeader className="text-center">
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            <CardDescription>{description}</CardDescription>
          </CardHeader>
          <CardContent>{children}</CardContent>
        </Card>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          {prompt}{" "}
          <Link
            href={linkHref}
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            {linkLabel}
          </Link>
        </p>
      </main>
    </div>
  );
}
