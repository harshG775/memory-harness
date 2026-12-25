import { Link, useLocation } from "@tanstack/react-router";
import { Activity, ChevronRight, House, Trash2 } from "lucide-react";
import { useState } from "react";

import { ARTIFACT_KINDS, kindOf, type ArtifactKind } from "#/components/artifact-kinds";
import { Logo } from "#/components/logo";
import { FOLDERS, toneOf } from "#/components/memory-folders";
import { NewMemory } from "#/components/new-memory";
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
    SidebarSeparator,
    SidebarTrigger,
    useSidebar,
} from "#/components/ui/sidebar";
import { UserMenu } from "#/components/user-menu";
import type { ArtifactMimeType } from "#/packages/artifact/artifact-path";
import { MEMORY_TREE } from "#/packages/memory/virtual-path";

type Props = {
    user: { name: string; email: string };
    memories: { path: string; deletedAt: Date | null }[];
    artifacts: { mimeType: ArtifactMimeType; deletedAt: Date | null }[];
};

const ITEM = "h-8 gap-3 text-[0.9375rem] hover:bg-sidebar-accent/50";
const SECTION = "font-said text-base font-bold text-sidebar-foreground";

export function AppSidebar({ user, memories, artifacts }: Props) {
    const pathname = useLocation({ select: (location) => location.pathname });
    const { setOpenMobile } = useSidebar();
    const [closed, setClosed] = useState<string[]>([]);
    const closeOnMobile = () => setOpenMobile(false);
    const liveMemories = memories.filter(({ deletedAt }) => !deletedAt);
    const liveKinds = artifacts.flatMap((file) => (file.deletedAt ? [] : [kindOf(file.mimeType)]));
    const binCount = memories.length - liveMemories.length + artifacts.length - liveKinds.length;
    // Only file types that have something, in the order they are declared.
    const usedKinds = (Object.keys(ARTIFACT_KINDS) as ArtifactKind[]).filter((kind) => liveKinds.includes(kind));

    const toggle = (type: string) =>
        setClosed((types) => (types.includes(type) ? types.filter((other) => other !== type) : [...types, type]));

    return (
        <Sidebar>
            <SidebarHeader className="h-14 flex-row items-center px-4">
                <SidebarTrigger />
                <Link to="/">
                    <Logo />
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
                                isActive={pathname === "/dashboard/activity"}
                                render={<Link to="/dashboard/activity" onClick={closeOnMobile} />}
                            >
                                <Activity />
                                <span>Activity</span>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                    </SidebarMenu>
                </SidebarGroup>

                <SidebarSeparator />
                <SidebarGroup>
                    <SidebarGroupLabel className={SECTION}>Memory</SidebarGroupLabel>
                    <NewMemory onCreated={closeOnMobile} />
                    {Object.entries(MEMORY_TREE).map(([type, categories]) => {
                        const isOpen = !closed.includes(type);
                        return (
                            <div key={type} style={toneOf(type)}>
                                <button
                                    type="button"
                                    aria-expanded={isOpen}
                                    onClick={() => toggle(type)}
                                    className="flex h-8 w-full items-center gap-1 rounded-md px-2 text-sm font-medium text-muted-foreground capitalize ring-sidebar-ring outline-hidden hover:text-foreground focus-visible:ring-2"
                                >
                                    {type}
                                    <ChevronRight
                                        className={`size-4 transition-transform motion-reduce:transition-none ${isOpen ? "rotate-90" : ""}`}
                                    />
                                </button>
                                {isOpen && (
                                    // The line in the type's colour shows which categories belong to it.
                                    <SidebarMenuSub className="mr-0 border-l-2 border-l-(--tone) pr-0">
                                        {categories.map((category) => {
                                            const folder = `${type}/${category}`;
                                            const { title, icon: Icon } = FOLDERS[category];
                                            const count = liveMemories.filter(({ path }) =>
                                                path.startsWith(`${folder}/`),
                                            ).length;
                                            return (
                                                <SidebarMenuSubItem key={category}>
                                                    <SidebarMenuSubButton
                                                        className={`${ITEM} data-active:bg-(--tone)/15 [&>svg]:text-(--tone)`}
                                                        isActive={pathname === `/dashboard/${folder}`}
                                                        render={
                                                            <Link
                                                                to="/dashboard/$type/$category"
                                                                params={{ type, category }}
                                                                onClick={closeOnMobile}
                                                            />
                                                        }
                                                    >
                                                        <Icon />
                                                        <span>{title}</span>
                                                        {count > 0 && (
                                                            <span className="ml-auto text-xs tabular-nums">
                                                                {count}
                                                            </span>
                                                        )}
                                                    </SidebarMenuSubButton>
                                                </SidebarMenuSubItem>
                                            );
                                        })}
                                    </SidebarMenuSub>
                                )}
                            </div>
                        );
                    })}
                </SidebarGroup>

                <SidebarSeparator />
                <SidebarGroup>
                    <SidebarGroupLabel className={SECTION}>Artifacts</SidebarGroupLabel>
                    {usedKinds.length === 0 && (
                        <p className="px-2 py-1 text-sm text-muted-foreground">
                            Files your AI client saves show up here.
                        </p>
                    )}
                    <SidebarMenu>
                        {usedKinds.map((kind) => {
                            const { title, icon: Icon } = ARTIFACT_KINDS[kind];
                            return (
                                <SidebarMenuItem key={kind}>
                                    <SidebarMenuButton
                                        className={ITEM}
                                        isActive={pathname === `/dashboard/artifacts/${kind}`}
                                        render={
                                            <Link
                                                to="/dashboard/artifacts/$kind"
                                                params={{ kind }}
                                                onClick={closeOnMobile}
                                            />
                                        }
                                    >
                                        <Icon className="text-muted-foreground" />
                                        <span>{title}</span>
                                    </SidebarMenuButton>
                                    <SidebarMenuBadge className="top-1.5!">
                                        {liveKinds.filter((other) => other === kind).length}
                                    </SidebarMenuBadge>
                                </SidebarMenuItem>
                            );
                        })}
                    </SidebarMenu>
                </SidebarGroup>
            </SidebarContent>
            {/* The bin stays in view at the bottom, however long the folders get. */}
            <SidebarFooter className="border-t">
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            className={ITEM}
                            isActive={pathname === "/dashboard/bin"}
                            render={<Link to="/dashboard/bin" onClick={closeOnMobile} />}
                        >
                            <Trash2 />
                            <span>Recycle bin</span>
                        </SidebarMenuButton>
                        {binCount > 0 && <SidebarMenuBadge className="top-1.5!">{binCount}</SidebarMenuBadge>}
                    </SidebarMenuItem>
                </SidebarMenu>
                <UserMenu name={user.name} email={user.email} />
            </SidebarFooter>
            <SidebarRail />
        </Sidebar>
    );
}
