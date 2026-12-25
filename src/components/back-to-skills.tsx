import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

export function BackToSkills() {
    return (
        <Link
            to="/dashboard/skills"
            className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
            <ArrowLeft className="size-4" />
            Skills
        </Link>
    );
}
