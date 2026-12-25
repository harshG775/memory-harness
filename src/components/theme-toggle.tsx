import { useTheme } from "@lonik/themer";
import { useHydrated } from "@tanstack/react-router";
import { Monitor, Moon, Sun } from "lucide-react";

import { Button } from "#/components/ui/button";
import { DropdownMenuRadioGroup, DropdownMenuRadioItem } from "#/components/ui/dropdown-menu";
import { cn } from "#/lib/utils";

const THEMES = [
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
    { value: "system", label: "System", icon: Monitor },
];

const TRACK = "flex w-fit gap-0.5 rounded-lg bg-muted p-0.5";
const OPTION =
    "h-7 justify-center gap-1.5 rounded-md px-2 py-0 text-xs font-medium text-muted-foreground data-chosen:bg-background data-chosen:text-foreground data-chosen:shadow-sm data-chosen:hover:bg-background dark:data-chosen:bg-input/50 dark:data-chosen:hover:bg-input/50";
// A menu item brings its own focus colours and check mark, which a switch doesn't want.
const MENU_OPTION =
    "focus:bg-transparent focus:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-chosen:focus:bg-background dark:data-chosen:focus:bg-input/50 *:data-[slot=dropdown-menu-radio-item-indicator]:hidden";

/** Only the chosen theme shows its name. Set `inMenu` inside a dropdown menu, so its arrow keys reach the options. */
export function ThemeToggle({ inMenu = false, className }: { inMenu?: boolean; className?: string }) {
    const { theme, setTheme } = useTheme();
    // The server doesn't know the saved theme, so nothing is marked as chosen until the browser takes over.
    const isHydrated = useHydrated();

    const options = THEMES.map(({ value, label, icon: Icon }) => {
        const isChosen = isHydrated && theme === value;
        const content = (
            <>
                <Icon className="size-3.5" />
                <span className={isChosen ? undefined : "sr-only"}>{label}</span>
            </>
        );

        return inMenu ? (
            <DropdownMenuRadioItem
                key={value}
                value={value}
                title={label}
                data-chosen={isChosen || undefined}
                className={cn(OPTION, MENU_OPTION)}
            >
                {content}
            </DropdownMenuRadioItem>
        ) : (
            <Button
                key={value}
                variant="ghost"
                size="sm"
                title={label}
                aria-pressed={isChosen}
                data-chosen={isChosen || undefined}
                onClick={() => setTheme(value)}
                className={OPTION}
            >
                {content}
            </Button>
        );
    });

    return inMenu ? (
        <DropdownMenuRadioGroup value={theme} onValueChange={setTheme} className={cn(TRACK, className)}>
            {options}
        </DropdownMenuRadioGroup>
    ) : (
        <div role="group" aria-label="Theme" className={cn(TRACK, className)}>
            {options}
        </div>
    );
}
