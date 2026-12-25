import type { ReactNode } from "react";

export function Panel({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="h-full rounded-xl border bg-card p-6 shadow-xs">
      <h3 className="type-card-title mb-4">{title}</h3>
      {children}
    </section>
  );
}
