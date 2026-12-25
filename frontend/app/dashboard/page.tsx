import { DashboardNav } from "@/components/dashboard-nav";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  BarChart3,
  CheckCircle2,
  FileCheck,
  FileText,
  Sparkles,
  Target,
  TrendingUp,
  Upload,
} from "lucide-react";
import { dashboardStrings as strings } from "./strings";

const STATS = [
  { ...strings.stats.resumes, Icon: FileText },
  { ...strings.stats.score, Icon: Target },
  { ...strings.stats.applications, Icon: TrendingUp },
  { ...strings.stats.interviews, Icon: CheckCircle2 },
];

const ACTIONS = [
  { ...strings.actions.upload, Icon: Upload, variant: "default" },
  { ...strings.actions.analyze, Icon: BarChart3, variant: "outline" },
  { ...strings.actions.match, Icon: Target, variant: "outline" },
] as const;

const ACTIVITY = [
  { ...strings.activity.analyzed, Icon: FileCheck, tone: "success" },
  { ...strings.activity.uploaded, Icon: Upload, tone: "info" },
  { ...strings.activity.optimized, Icon: Sparkles, tone: "warning" },
] as const;

export default function DashboardPage() {
  return (
    <div className="min-h-screen bg-background">
      <DashboardNav />

      <main className="container mx-auto max-w-7xl space-y-10 px-4 py-8">
        <div>
          <h1 className="type-page-title">{strings.title}</h1>
          <p className="mt-2 text-subtle-foreground">{strings.subtitle}</p>
        </div>

        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STATS.map(({ label, value, change, note, Icon }) => (
            <Card key={label} className="gap-2 px-6 py-5">
              <dt className="flex items-center justify-between text-sm font-medium text-subtle-foreground">
                {label}
                <Icon
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
              </dt>
              <dd>
                <span className="block text-2xl font-semibold tabular-nums">
                  {value}
                </span>
                <span className="type-caption text-muted-foreground">
                  {change && (
                    <span className="font-medium text-success">{change} </span>
                  )}
                  {note}
                </span>
              </dd>
            </Card>
          ))}
        </dl>

        <section>
          <h2 className="type-section-title mb-4">{strings.quickActions}</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {ACTIONS.map(({ title, description, button, Icon, variant }) => (
              <Card key={title}>
                <CardHeader>
                  <h3 className="type-card-title">{title}</h3>
                  <CardDescription>{description}</CardDescription>
                </CardHeader>
                <CardContent className="mt-auto">
                  <Button variant={variant} className="w-full">
                    <Icon aria-hidden="true" />
                    {button}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section>
          <h2 className="type-section-title mb-4">{strings.recentActivity}</h2>
          <Card className="py-0">
            <ul className="divide-y">
              {ACTIVITY.map(({ title, detail, status, time, Icon, tone }) => (
                <li key={title} className="flex items-start gap-4 px-6 py-5">
                  <Icon
                    className="mt-0.5 size-5 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{title}</p>
                    <p className="text-sm break-words text-muted-foreground">
                      {detail}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <Badge variant={tone}>{status}</Badge>
                      <span className="type-caption text-muted-foreground">
                        {time}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      </main>
    </div>
  );
}
