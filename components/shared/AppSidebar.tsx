"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NavUser } from "@/components/shared/NavUser";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { UPCOMING_MODULES, visibleNavItems } from "@/lib/navigation";
import type { Role } from "@/lib/roles";

const GROUP_LABEL_CLASS = "text-[11px] leading-[13px] font-semibold tracking-[0.04em] text-placeholder uppercase";
// 44 px touch target on mobile; desktop keeps 34 px.
const ITEM_CLASS = "h-8.5 gap-2.5 rounded-lg px-2.5 max-md:h-11";

function CollapseButton() {
  const { state } = useSidebar();
  const label = state === "collapsed" ? "Expandir barra lateral" : "Contraer barra lateral";
  return (
    <SidebarTrigger
      aria-label={label}
      title={label}
      className="hidden h-8 w-10 text-muted-foreground hover:bg-sidebar-accent active:scale-[0.97] md:inline-flex"
    />
  );
}

// Filters navigation only; access is enforced on the server by each route (D14).
// Collapsible to icons (screen 13): 260 px expanded, 64 px collapsed (widths set in the dashboard layout).
export function AppSidebar({ role }: { role: Role }) {
  const pathname = usePathname();

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="gap-2 px-3 pt-5 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:px-2">
        <div className="flex items-center gap-2 group-data-[collapsible=icon]:flex-col">
          {/* Expanded: full logo (viewBox 1692 × 572), light/dark swapped by CSS (R4). */}
          <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
            <Image
              src="/brand/madre-logo.svg"
              alt="Centro Psicológico MADRE"
              width={1692}
              height={572}
              loading="eager"
              className="h-auto w-full dark:hidden"
            />
            <Image
              src="/brand/madre-logo-dark.svg"
              alt="Centro Psicológico MADRE"
              width={1692}
              height={572}
              loading="eager"
              className="hidden h-auto w-full dark:block"
            />
          </div>
          {/* Collapsed (64 px): mark only. */}
          <Image
            src="/brand/madre-mark.svg"
            alt="MADRE"
            width={28}
            height={28}
            loading="eager"
            className="hidden size-7 shrink-0 group-data-[collapsible=icon]:block"
          />
          <CollapseButton />
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className={GROUP_LABEL_CLASS}>
            General
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {visibleNavItems(role).map((item) => {
                const active = pathname === item.href;
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      isActive={active}
                      tooltip={item.title}
                      render={<Link href={item.href} />}
                      className={`${ITEM_CLASS} data-active:font-semibold data-active:[&_svg]:text-primary`}
                    >
                      <item.icon strokeWidth={1.75} className="size-4.5!" />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        {/* Informative only: no link and no action until each module exists (RN-08). */}
        <SidebarGroup className="group-data-[collapsible=icon]:hidden">
          <SidebarGroupLabel className={GROUP_LABEL_CLASS}>Próximamente</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {UPCOMING_MODULES.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    type="button"
                    aria-disabled
                    className={`${ITEM_CLASS} text-muted-foreground aria-disabled:opacity-100`}
                  >
                    <item.icon strokeWidth={1.75} className="size-4.5!" />
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                  <SidebarMenuBadge className="text-muted-foreground max-md:peer-data-[size=default]/menu-button:top-3">
                    Pronto
                  </SidebarMenuBadge>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-3 group-data-[collapsible=icon]:p-2">
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  );
}
