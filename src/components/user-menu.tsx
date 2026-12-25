import { Link } from "@tanstack/react-router";
import { ChevronsUpDown, LogOut, Plug } from "lucide-react";

import { ThemeToggle } from "#/components/theme-toggle";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "#/components/ui/sidebar";
import { signOut } from "#/packages/auth/auth.functions";

export function UserMenu({ name, email }: { name: string; email: string }) {
    const { setOpenMobile } = useSidebar();

    async function handleSignOut() {
        await signOut();
        window.location.assign("/sign-in");
    }

    return (
        <SidebarMenu>
            <SidebarMenuItem>
                <DropdownMenu>
                    <DropdownMenuTrigger render={<SidebarMenuButton size="lg" />}>
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary font-medium text-primary-foreground uppercase">
                            {(name || email).charAt(0)}
                        </span>
                        <span className="flex-1 truncate font-medium">{name || email}</span>
                        <ChevronsUpDown className="text-muted-foreground" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent side="top" className="w-60">
                        <DropdownMenuGroup>
                            <DropdownMenuLabel className="truncate">{email}</DropdownMenuLabel>
                        </DropdownMenuGroup>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem render={<Link to="/dashboard/apps" />} onClick={() => setOpenMobile(false)}>
                            <Plug />
                            Connected apps
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuGroup>
                            <DropdownMenuLabel>Theme</DropdownMenuLabel>
                            <ThemeToggle inMenu className="mx-1 mb-1" />
                        </DropdownMenuGroup>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={handleSignOut}>
                            <LogOut />
                            Sign out
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </SidebarMenuItem>
        </SidebarMenu>
    );
}
