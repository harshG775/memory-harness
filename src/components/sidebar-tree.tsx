import { ChevronRight, Folder, FolderOpen, type LucideIcon } from "lucide-react";
import { useState, type ReactElement, type ReactNode } from "react";

import { SidebarMenuSub, SidebarMenuSubButton, SidebarMenuSubItem } from "#/components/ui/sidebar";
import { cn } from "#/lib/utils";

const ROW =
    "h-8 min-w-0 gap-2 text-[0.9375rem] hover:bg-sidebar-accent/50 data-active:bg-(--tone,var(--foreground))/15";
// Icons take the tone of the folder they are in, where one is set.
const ICON = "[&>svg]:text-(--tone,var(--muted-foreground))";

function Chevron({ isOpen }: { isOpen: boolean }) {
    return (
        <ChevronRight
            className={cn("size-3.5 transition-transform motion-reduce:transition-none", isOpen && "rotate-90")}
        />
    );
}

type TreeFolderProps = {
    label: string;
    // Left out, it is a folder that opens and closes.
    icon?: LucideIcon;
    // Where its name goes. Left out, the whole row opens and closes it.
    link?: ReactElement;
    isActive?: boolean;
    count?: number;
    // Followed until the user opens or closes it themselves.
    startsOpen?: boolean;
    // Colour of the line beside its contents, and of the icons.
    lineClassName?: string;
    children?: ReactNode;
};

export function TreeFolder({
    label,
    icon,
    link,
    isActive,
    count,
    startsOpen = false,
    lineClassName,
    children,
}: TreeFolderProps) {
    const [chosen, setChosen] = useState<boolean>();
    const isOpen = chosen ?? startsOpen;
    const Icon = icon ?? (isOpen ? FolderOpen : Folder);
    const toggle = () => setChosen(!isOpen);
    const hasContent = Boolean(children);

    const content = (
        <>
            <Icon />
            <span className="truncate">{label}</span>
            {Boolean(count) && <span className="ml-auto pl-1 text-xs tabular-nums">{count}</span>}
        </>
    );

    return (
        <SidebarMenuSubItem>
            <div className="flex items-center">
                {link && hasContent ? (
                    <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-label={`Files in ${label}`}
                        onClick={toggle}
                        className="flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground ring-sidebar-ring outline-hidden hover:bg-sidebar-accent/50 hover:text-foreground focus-visible:ring-2"
                    >
                        <Chevron isOpen={isOpen} />
                    </button>
                ) : (
                    link && <span className="size-6 shrink-0" />
                )}
                {link ? (
                    <SidebarMenuSubButton className={cn(ROW, ICON, "flex-1")} isActive={isActive} render={link}>
                        {content}
                    </SidebarMenuSubButton>
                ) : (
                    <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={toggle}
                        className={cn(
                            "flex w-full items-center rounded-md px-1 text-left ring-sidebar-ring outline-hidden hover:bg-sidebar-accent/50 focus-visible:ring-2",
                            "h-8 gap-2 text-[0.9375rem] [&>svg]:size-4 [&>svg]:shrink-0",
                            ICON,
                        )}
                    >
                        <span className="-mr-1 text-muted-foreground">
                            <Chevron isOpen={isOpen} />
                        </span>
                        {content}
                    </button>
                )}
            </div>
            {isOpen && hasContent && (
                <SidebarMenuSub className={cn("mr-0 ml-3 gap-0.5 pr-0 pl-1.5", lineClassName)}>
                    {children}
                </SidebarMenuSub>
            )}
        </SidebarMenuSubItem>
    );
}

type TreeFileProps = { label: string; icon: LucideIcon; link: ReactElement; isActive: boolean };

export function TreeFile({ label, icon: Icon, link, isActive }: TreeFileProps) {
    return (
        <SidebarMenuSubItem>
            {/* The space lines the icon up with the folders, which have a chevron. */}
            <div className="flex items-center">
                <span className="size-6 shrink-0" />
                <SidebarMenuSubButton
                    className={cn(ROW, ICON, "h-7 flex-1 text-sm")}
                    isActive={isActive}
                    title={label}
                    render={link}
                >
                    <Icon />
                    <span>{label}</span>
                </SidebarMenuSubButton>
            </div>
        </SidebarMenuSubItem>
    );
}
