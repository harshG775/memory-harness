import { Link, useLocation } from "@tanstack/react-router";

import { Button } from "#/components/ui/button";
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuBadge,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSub,
    SidebarMenuSubButton,
    SidebarMenuSubItem,
    SidebarRail,
    useSidebar,
} from "#/components/ui/sidebar";
import { signOut } from "#/packages/auth/auth.functions";
import { MEMORY_TREE } from "#/packages/memory/virtual-path";

type Props = { email: string; memories: { path: string; deletedAt: Date | null }[] };

export function AppSidebar({ email, memories }: Props) {
    const pathname = useLocation({ select: (location) => location.pathname });
    const { setOpenMobile } = useSidebar();
    const closeOnMobile = () => setOpenMobile(false);
    const live = memories.filter(({ deletedAt }) => !deletedAt);
    const binCount = memories.length - live.length;

    async function handleSignOut() {
        await signOut();
        window.location.assign("/sign-in");
    }

    return (
        <Sidebar>
            <SidebarHeader>
                <Link to="/" className="px-2 py-1 font-semibold">
                    memory-harness
                </Link>
            </SidebarHeader>
            <SidebarContent>
                <SidebarGroup>
                    <SidebarMenu>
                        <SidebarMenuItem>
                            <SidebarMenuButton
                                isActive={pathname === "/dashboard"}
                                render={<Link to="/dashboard" onClick={closeOnMobile} />}
                            >
                                Overview
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                            <SidebarMenuButton
                                isActive={pathname === "/dashboard/bin"}
                                render={<Link to="/dashboard/bin" onClick={closeOnMobile} />}
                            >
                                Recycle bin
                            </SidebarMenuButton>
                            {binCount > 0 && <SidebarMenuBadge>{binCount}</SidebarMenuBadge>}
                        </SidebarMenuItem>
                    </SidebarMenu>
                </SidebarGroup>
                <SidebarGroup>
                    <SidebarGroupLabel>Memory</SidebarGroupLabel>
                    <SidebarMenu className="font-mono">
                        {Object.entries(MEMORY_TREE).map(([type, categories]) => (
                            <SidebarMenuItem key={type}>
                                <div className="px-2 py-1 text-sm">{type}/</div>
                                <SidebarMenuSub>
                                    {categories.map((category) => {
                                        const folder = `${type}/${category}`;
                                        const count = live.filter(({ path }) => path.startsWith(`${folder}/`)).length;
                                        return (
                                            <SidebarMenuSubItem key={category}>
                                                <SidebarMenuSubButton
                                                    isActive={pathname === `/dashboard/${folder}`}
                                                    render={
                                                        <Link
                                                            to="/dashboard/$type/$category"
                                                            params={{ type, category }}
                                                            onClick={closeOnMobile}
                                                        />
                                                    }
                                                >
                                                    <span className="flex-1">{category}/</span>
                                                    {count > 0 && <span className="text-xs tabular-nums">{count}</span>}
                                                </SidebarMenuSubButton>
                                            </SidebarMenuSubItem>
                                        );
                                    })}
                                </SidebarMenuSub>
                            </SidebarMenuItem>
                        ))}
                    </SidebarMenu>
                </SidebarGroup>
            </SidebarContent>
            <SidebarFooter>
                <p className="truncate px-2 text-sm text-muted-foreground" title={email}>
                    {email}
                </p>
                <Button variant="ghost" className="justify-start" onClick={handleSignOut}>
                    Sign out
                </Button>
            </SidebarFooter>
            <SidebarRail />
        </Sidebar>
    );
}
