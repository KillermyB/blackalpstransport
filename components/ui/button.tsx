import Link from "@/components/ui/link";
import type { ComponentProps, ReactNode } from "react";

/* Le survol (.btn dans globals.css) : le noir et le blanc s'inversent, coupés en biais comme la pente de la crête.
   `btn-invert` : le biais inverse aussi le mot, lettre par lettre. `--btn-ink` est la couleur du mot sous le biais ; ici, elle ne change pas. */
const base =
  "btn inline-flex min-h-12 items-center justify-center gap-2.5 max-[22rem]:gap-2 rounded-control px-6 max-[22rem]:px-4 text-[1rem] font-medium leading-tight whitespace-nowrap active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 [&>svg]:shrink-0";

const variants = {
  /** Action principale sur fond sombre. Le blanc inversé par #f5f5f5 donne la laque de la page, pas un noir plus noir. */
  snow: "border border-neige bg-neige text-laque btn-invert [--btn-fill:#f5f5f5] [--btn-ink:var(--color-laque)] focus-visible:outline-neige",
  /** Action principale sur fond clair. Au survol, noir pur dessous : son inverse est le blanc de la page. */
  black: "border border-laque bg-laque hover:bg-black text-neige btn-invert [--btn-fill:var(--color-neige)] [--btn-ink:var(--color-neige)] focus-visible:outline-encre",
  /** Action secondaire sur fond sombre */
  ghost: "border border-neige/30 text-neige btn-invert [--btn-fill:var(--color-neige)] [--btn-ink:var(--color-neige)] hover:border-neige",
  /** Action secondaire sur fond clair : fond transparent sur du blanc, il n'y a rien à inverser, le mot change de couleur. */
  outline: "border border-encre/25 text-encre [--btn-fill:var(--color-laque)] [--btn-ink:var(--color-neige)] hover:border-laque",
} as const;

export type ButtonVariant = keyof typeof variants;

export const buttonClass = (variant: ButtonVariant = "snow", className = "") =>
  `${base} ${variants[variant]} ${className}`;

export function ButtonLink({
  href, variant, className, children, ...rest
}: { href: string; variant?: ButtonVariant; className?: string; children: ReactNode } & Omit<ComponentProps<"a">, "href">) {
  const cls = buttonClass(variant, className);
  return href.startsWith("/") ? (
    <Link href={href} className={cls} {...rest}>{children}</Link>
  ) : (
    <a href={href} className={cls} {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})} {...rest}>
      {children}
    </a>
  );
}

export function Button({
  variant, className, type = "button", ...rest
}: { variant?: ButtonVariant } & ComponentProps<"button">) {
  return <button type={type} className={buttonClass(variant, className)} {...rest} />;
}
