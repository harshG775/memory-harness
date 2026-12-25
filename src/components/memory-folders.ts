import { Briefcase, Hash, MessagesSquare, UserRound, Users, Wrench, type LucideIcon } from "lucide-react";
import type { CSSProperties } from "react";

import { FOLDER_ABOUT, type MemoryCategory } from "#/packages/memory/virtual-path";

// Sets `--tone` to the colour of a memory type, defined in styles.css.
export const toneOf = (type: string) => ({ "--tone": `var(--${type})` }) as CSSProperties;

type Folder = { title: string; icon: LucideIcon; about: string; prompt: string };

export const FOLDERS: Record<MemoryCategory, Folder> = {
    you: {
        title: "You",
        icon: UserRound,
        about: FOLDER_ABOUT.you,
        prompt: "save how I like my code written to semantic/you/preferences.md",
    },
    people: {
        title: "People",
        icon: Users,
        about: FOLDER_ABOUT.people,
        prompt: "save what I've told you about my teammate to semantic/people/teammate.md",
    },
    topics: {
        title: "Topics",
        icon: Hash,
        about: FOLDER_ABOUT.topics,
        prompt: "save what we worked out about this subject to semantic/topics/my-subject.md",
    },
    areas: {
        title: "Areas",
        icon: Briefcase,
        about: FOLDER_ABOUT.areas,
        prompt: "save where this project stands to semantic/areas/my-project.md",
    },
    sessions: {
        title: "Sessions",
        icon: MessagesSquare,
        about: FOLDER_ABOUT.sessions,
        prompt: "save a summary of this conversation to episodic/sessions/today.md",
    },
    skills: {
        title: "Skills",
        icon: Wrench,
        about: FOLDER_ABOUT.skills,
        prompt: "save the steps we just followed to procedural/skills/my-task.md",
    },
};
