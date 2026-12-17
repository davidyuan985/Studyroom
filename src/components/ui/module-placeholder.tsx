import { ArrowLeft, Sparkles, type LucideIcon } from "lucide-react";
import Link from "next/link";

export function ModulePlaceholder({
  icon: Icon,
  title,
  description,
  features,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  features: string[];
}) {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="rounded-2xl border border-line bg-card p-6 shadow-sm sm:p-10">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-gold/20 px-3 py-1 text-xs font-medium text-accent-deep">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          即将上线
        </span>

        <div className="mt-4 flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-paper-deep text-accent">
            <Icon className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-serif text-2xl font-semibold text-ink sm:text-3xl">
              {title}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft sm:text-base">
              {description}
            </p>
          </div>
        </div>

        <div className="mt-8 rounded-xl border border-line bg-paper/70 p-5">
          <h2 className="text-sm font-semibold text-ink">规划中的能力</h2>
          <ul className="mt-3 space-y-2.5">
            {features.map((feature) => (
              <li
                key={feature}
                className="flex items-start gap-2.5 text-sm leading-relaxed text-ink-soft"
              >
                <span
                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                  aria-hidden="true"
                />
                {feature}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-line px-4 py-2 text-sm text-ink transition hover:border-accent/50 hover:text-accent"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            返回首页
          </Link>
        </div>
      </div>
    </div>
  );
}
