"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type ItemNav = { href: string; etiqueta: string };

export function NavLateral({ items }: { items: ItemNav[] }) {
  const ruta = usePathname();
  return (
    <nav className="flex flex-col gap-1">
      {items.map((item) => {
        const activo = ruta === item.href || (item.href !== items[0]?.href && ruta.startsWith(`${item.href}/`));
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={activo ? "page" : undefined}
            className={`rounded-base px-3 py-2 text-sm font-medium ${
              activo ? "bg-white/15 text-white" : "text-white/80 hover:bg-white/10 hover:text-white"
            }`}
          >
            {item.etiqueta}
          </Link>
        );
      })}
    </nav>
  );
}
