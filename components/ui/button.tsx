import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

const base =
  "inline-flex min-h-12 items-center justify-center gap-2.5 rounded-control px-6 max-[22rem]:px-4 text-[1rem] font-medium leading-tight whitespace-nowrap transition-[background-color,border-color,color,transform] duration-200 ease-route active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50";

const variants = {
  /** Action principale sur fond sombre */
  snow: "bg-neige text-laque hover:bg-white focus-visible:outline-neige",
  /** Action principale sur fond clair */
  black: "bg-laque text-neige hover:bg-ardoise focus-visible:outline-encre",
  /** Action secondaire sur fond sombre */
  ghost: "border border-neige/30 text-neige hover:border-neige/60 hover:bg-neige/8",
  /** Action secondaire sur fond clair */
  outline: "border border-encre/25 text-encre hover:border-encre/60 hover:bg-encre/4",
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
