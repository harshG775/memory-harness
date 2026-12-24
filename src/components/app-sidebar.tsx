import { Link, useLocation } from "@tanstack/react-router";
import { ChevronRight, House, Trash2 } from "lucide-react";
import { useState } from "react";

import { FOLDERS, toneOf } from "#/components/memory-folders";
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuBadge,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarRail,
    SidebarTrigger,
    useSidebar,
} from "#/components/ui/sidebar";
import { UserMenu } from "#/components/user-menu";
import { MEMORY_TREE } from "#/packages/memory/virtual-path";

type Props = {
    user: { name: string; email: string };
    memories: { path: string; deletedAt: Date | null }[];
};

const ITEM = "h-9 gap-3 text-[0.9375rem] hover:bg-sidebar-accent/50";

export function AppSidebar({ user, memories }: Props) {
    const pathname = useLocation({ select: (location) => location.pathname });
    const { setOpenMobile } = useSidebar();
    const [closed, setClosed] = useState<string[]>([]);
    const closeOnMobile = () => setOpenMobile(false);
    const live = memories.filter(({ deletedAt }) => !deletedAt);
    const binCount = memories.length - live.length;

    const toggle = (type: string) =>
        setClosed((types) => (types.includes(type) ? types.filter((other) => other !== type) : [...types, type]));

    return (
        <Sidebar>
            <SidebarHeader className="h-14 flex-row items-center px-4">
                <SidebarTrigger />
                <Link to="/" className="text-lg font-semibold tracking-tight">
                    memory-harness
                </Link>
            </SidebarHeader>
            <SidebarContent className="gap-0">
                <SidebarGroup>
                    <SidebarMenu>
                        <SidebarMenuItem>
                            <SidebarMenuButton
                                className={ITEM}
                                isActive={pathname === "/dashboard"}
                                render={
                                    <Link to="/dashboard" activeOptions={{ exact: true }} onClick={closeOnMobile} />
                                }
                            >
                                <House />
                                <span>Overview</span>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                            <SidebarMenuButton
                                className={ITEM}
                                isActive={pathname === "/dashboard/bin"}
                                render={<Link to="/dashboard/bin" onClick={closeOnMobile} />}
                            >
                                <Trash2 />
                                <span>Recycle bin</span>
                            </SidebarMenuButton>
                            {binCount > 0 && <SidebarMenuBadge className="top-2!">{binCount}</SidebarMenuBadge>}
                        </SidebarMenuItem>
                    </SidebarMenu>
                </SidebarGroup>
                {Object.entries(MEMORY_TREE).map(([type, categories]) => {
                    const isOpen = !closed.includes(type);
                    return (
                        <SidebarGroup key={type} className="py-1" style={toneOf(type)}>
                            <button
                                type="button"
                                aria-expanded={isOpen}
                                onClick={() => toggle(type)}
                                className="flex h-8 items-center gap-1 rounded-md px-2 text-sm font-medium text-muted-foreground capitalize ring-sidebar-ring outline-hidden hover:text-foreground focus-visible:ring-2"
                            >
                                {type}
                                <ChevronRight className={`size-4 transition-transform ${isOpen ? "rotate-90" : ""}`} />
                            </button>
                            {isOpen && (
                                <SidebarMenu>
                                    {categories.map((category) => {
                                        const folder = `${type}/${category}`;
                                        const { title, icon: Icon } = FOLDERS[category];
                                        const count = live.filter(({ path }) => path.startsWith(`${folder}/`)).length;
                                        return (
                                            <SidebarMenuItem key={category}>
                                                <SidebarMenuButton
                                                    className={`${ITEM} data-active:bg-(--tone)/15`}
                                                    isActive={pathname === `/dashboard/${folder}`}
                                                    render={
                                                        <Link
                                                            to="/dashboard/$type/$category"
                                                            params={{ type, category }}
                                                            onClick={closeOnMobile}
                                                        />
                                                    }
                                                >
                                                    <Icon className="text-(--tone)" />
                                                    <span>{title}</span>
                                                </SidebarMenuButton>
                                                {count > 0 && (
                                                    <SidebarMenuBadge className="top-2!">{count}</SidebarMenuBadge>
                                                )}
                                            </SidebarMenuItem>
                                        );
                                    })}
                                </SidebarMenu>
                            )}
                        </SidebarGroup>
                    );
                })}
            </SidebarContent>
            <SidebarFooter className="border-t">
                <UserMenu name={user.name} email={user.email} />
            </SidebarFooter>
            <SidebarRail />
        </Sidebar>
    );
}
