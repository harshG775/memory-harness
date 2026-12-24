import { useTheme } from "@lonik/themer";
import { Link } from "@tanstack/react-router";
import { ChevronsUpDown, LogOut, Monitor, Moon, Plug, Sun } from "lucide-react";

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "#/components/ui/sidebar";
import { signOut } from "#/packages/auth/auth.functions";

const THEMES = {
    light: { label: "Light", icon: Sun },
    dark: { label: "Dark", icon: Moon },
    system: { label: "System", icon: Monitor },
};

export function UserMenu({ name, email }: { name: string; email: string }) {
    const { theme, setTheme } = useTheme();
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
                            {/* A switch in one row. Only the chosen theme shows its name. */}
                            <DropdownMenuRadioGroup
                                value={theme}
                                onValueChange={setTheme}
                                className="mx-1 mb-1 flex gap-1 rounded-lg bg-muted p-1"
                            >
                                {Object.entries(THEMES).map(([value, { label, icon: Icon }]) => (
                                    <DropdownMenuRadioItem
                                        key={value}
                                        value={value}
                                        title={label}
                                        className="justify-center px-2.5 text-muted-foreground focus:bg-transparent focus:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-checked:flex-1 data-checked:bg-background data-checked:text-foreground data-checked:shadow-sm data-checked:focus:bg-background dark:data-checked:bg-input/50 dark:data-checked:focus:bg-input/50 *:data-[slot=dropdown-menu-radio-item-indicator]:hidden"
                                    >
                                        <Icon />
                                        <span className={value === theme ? undefined : "sr-only"}>{label}</span>
                                    </DropdownMenuRadioItem>
                                ))}
                            </DropdownMenuRadioGroup>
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
