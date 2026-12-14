"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BreadcrumbItem, BreadcrumbLink, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { activeItem } from "@/lib/backstage-nav";

/** The group and, on a detail page, the list it belongs to, ahead of the page title in the breadcrumb. */
export function NavCrumb() {
  const pathname = usePathname();
  const found = activeItem(pathname);
  if (!found) return null;
  const detail = pathname !== found.item.href;
  return (
    <>
      <BreadcrumbItem className="hidden md:inline-flex">{found.group.label}</BreadcrumbItem>
      <BreadcrumbSeparator className="hidden md:block" />
      {detail ? (
        <>
          <BreadcrumbItem className="hidden md:inline-flex">
            <BreadcrumbLink render={<Link href={found.item.href} />}>{found.item.label}</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator className="hidden md:block" />
        </>
      ) : null}
    </>
  );
}
