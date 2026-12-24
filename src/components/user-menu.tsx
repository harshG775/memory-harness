import { useTheme } from "@lonik/themer";
import { ChevronsUpDown, LogOut } from "lucide-react";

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
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "#/components/ui/sidebar";
import { signOut } from "#/packages/auth/auth.functions";

const THEMES = { light: "Light", dark: "Dark", system: "System" };

export function UserMenu({ name, email }: { name: string; email: string }) {
    const { theme, setTheme } = useTheme();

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
                        <DropdownMenuGroup>
                            <DropdownMenuLabel>Theme</DropdownMenuLabel>
                            <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
                                {Object.entries(THEMES).map(([value, label]) => (
                                    <DropdownMenuRadioItem key={value} value={value}>
                                        {label}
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
