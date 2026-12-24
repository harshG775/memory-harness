import { Briefcase, Hash, MessagesSquare, UserRound, Users, Wrench, type LucideIcon } from "lucide-react";
import type { CSSProperties } from "react";

import type { MemoryCategory } from "#/packages/memory/virtual-path";

// Sets `--tone` to the colour of a memory type, defined in styles.css.
export const toneOf = (type: string) => ({ "--tone": `var(--${type})` }) as CSSProperties;

type Folder = { title: string; icon: LucideIcon; about: string; prompt: string };

export const FOLDERS: Record<MemoryCategory, Folder> = {
    you: {
        title: "You",
        icon: UserRound,
        about: "Facts about you and how you like things done.",
        prompt: "save how I like my code written to semantic/you/preferences.md",
    },
    people: {
        title: "People",
        icon: Users,
        about: "People you know and what matters about them.",
        prompt: "save what I've told you about my teammate to semantic/people/teammate.md",
    },
    topics: {
        title: "Topics",
        icon: Hash,
        about: "Subjects you keep coming back to.",
        prompt: "save what we worked out about this subject to semantic/topics/my-subject.md",
    },
    areas: {
        title: "Areas",
        icon: Briefcase,
        about: "Projects and responsibilities that are still going.",
        prompt: "save where this project stands to semantic/areas/my-project.md",
    },
    sessions: {
        title: "Sessions",
        icon: MessagesSquare,
        about: "What happened and what was decided in past conversations.",
        prompt: "save a summary of this conversation to episodic/sessions/today.md",
    },
    skills: {
        title: "Skills",
        icon: Wrench,
        about: "Steps to repeat a task the way you want it done.",
        prompt: "save the steps we just followed to procedural/skills/my-task.md",
    },
};
