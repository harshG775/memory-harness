import { Link, useLocation } from "@tanstack/react-router";
import { Activity, File, FileText, House, Plus, Trash2, Upload, Wrench } from "lucide-react";

import { ARTIFACT_KINDS, kindOf, type ArtifactKind } from "#/components/artifact-kinds";
import { FileLink } from "#/components/file-link";
import { Logo } from "#/components/logo";
import { FOLDERS, toneOf } from "#/components/memory-folders";
import { TreeFile, TreeFolder } from "#/components/sidebar-tree";
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupAction,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuBadge,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarRail,
    SidebarSeparator,
    SidebarTrigger,
    useSidebar,
} from "#/components/ui/sidebar";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu";
import { UserMenu } from "#/components/user-menu";
import type { ArtifactMimeType } from "#/packages/artifact/artifact-path";
import { MEMORY_FOLDERS, MEMORY_TREE } from "#/packages/memory/virtual-path";
import { toTree, type TreeEntry } from "#/packages/skill/file-tree";

type Props = {
    user: { name: string; email: string };
    memories: { path: string; deletedAt: Date | null }[];
    artifacts: { path: string; mimeType: ArtifactMimeType; deletedAt: Date | null }[];
    skills: { name: string; files: string[] }[];
};

const ITEM = "h-8 gap-3 text-[0.9375rem] hover:bg-sidebar-accent/50";
const SECTION = "font-said text-base font-bold text-sidebar-foreground";
// The line in a folder's colour shows what belongs to it.
const TONE_LINE = "border-l-2 border-l-(--tone)";

export function AppSidebar({ user, memories, artifacts, skills }: Props) {
    const pathname = useLocation({ select: (location) => location.pathname });
    const skillFile = useLocation({ select: (location) => (location.search as { file?: string }).file });
    const { setOpenMobile } = useSidebar();
    const closeOnMobile = () => setOpenMobile(false);
    const liveMemories = memories.filter(({ deletedAt }) => !deletedAt);
    const liveArtifacts = artifacts.filter(({ deletedAt }) => !deletedAt);
    const binCount = memories.length - liveMemories.length + artifacts.length - liveArtifacts.length;
    // Only file types that have something, in the order they are declared.
    const usedKinds = (Object.keys(ARTIFACT_KINDS) as ArtifactKind[]).filter((kind) =>
        liveArtifacts.some(({ mimeType }) => kindOf(mimeType) === kind),
    );
    const viewedFolder = MEMORY_FOLDERS.find((folder) => pathname === `/dashboard/${folder}`);
    const openFile = pathname.startsWith("/dashboard/files/") ? pathname.slice("/dashboard/files/".length) : "";

    const savedFile = (path: string, label: string) => (
        <TreeFile
            key={path}
            label={label}
            icon={FileText}
            isActive={openFile === path}
            link={<FileLink path={path} onClick={closeOnMobile} />}
        />
    );

    // One skill's files and folders. `current` is the file being viewed, if it is in this skill.
    const skillEntries = (name: string, entries: TreeEntry[], current: string | undefined) =>
        entries.map((entry) =>
            entry.entries ? (
                <TreeFolder key={entry.path} label={entry.name} startsOpen={current?.startsWith(`${entry.path}/`)}>
                    {skillEntries(name, entry.entries, current)}
                </TreeFolder>
            ) : (
                <TreeFile
                    key={entry.path}
                    label={entry.name}
                    icon={entry.name.endsWith(".md") ? FileText : File}
                    isActive={current === entry.path}
                    link={
                        <Link
                            to="/dashboard/skills/$name"
                            params={{ name }}
                            search={{ file: entry.path }}
                            onClick={closeOnMobile}
                        />
                    }
                />
            ),
        );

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
                    <SidebarGroupAction
                        aria-label="New memory"
                        title="New memory"
                        render={
                            <Link
                                to="/dashboard/new-memory"
                                search={{ folder: viewedFolder }}
                                onClick={closeOnMobile}
                            />
                        }
                    >
                        <Plus />
                    </SidebarGroupAction>
                    <SidebarMenu className="gap-0.5">
                        {Object.entries(MEMORY_TREE).map(([type, categories]) => (
                            <div key={type} style={toneOf(type)}>
                                <TreeFolder
                                    label={type[0]!.toUpperCase() + type.slice(1)}
                                    startsOpen
                                    lineClassName={TONE_LINE}
                                >
                                    {categories.map((category) => {
                                        const folder = `${type}/${category}`;
                                        const { title, icon } = FOLDERS[category];
                                        const files = liveMemories.filter(({ path }) => path.startsWith(`${folder}/`));
                                        return (
                                            <TreeFolder
                                                key={category}
                                                label={title}
                                                icon={icon}
                                                count={files.length}
                                                isActive={pathname === `/dashboard/${folder}`}
                                                startsOpen={openFile.startsWith(`${folder}/`)}
                                                link={
                                                    <Link
                                                        to="/dashboard/$type/$category"
                                                        params={{ type, category }}
                                                        onClick={closeOnMobile}
                                                    />
                                                }
                                            >
                                                {files.length > 0 &&
                                                    files.map(({ path }) =>
                                                        savedFile(path, path.slice(folder.length + 1)),
                                                    )}
                                            </TreeFolder>
                                        );
                                    })}
                                </TreeFolder>
                            </div>
                        ))}
                    </SidebarMenu>
                </SidebarGroup>

                <SidebarSeparator />
                <SidebarGroup style={toneOf("procedural")}>
                    <SidebarGroupLabel
                        className={`${SECTION} w-fit underline-offset-4 hover:underline`}
                        render={<Link to="/dashboard/skills" onClick={closeOnMobile} />}
                    >
                        Skills
                    </SidebarGroupLabel>
                    <DropdownMenu>
                        <DropdownMenuTrigger
                            render={<SidebarGroupAction aria-label="Add a skill" title="Add a skill" />}
                        >
                            <Plus />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start" className="w-44">
                            <DropdownMenuItem render={<Link to="/dashboard/new-skill" onClick={closeOnMobile} />}>
                                <Plus />
                                Create skill
                            </DropdownMenuItem>
                            <DropdownMenuItem render={<Link to="/dashboard/upload-skill" onClick={closeOnMobile} />}>
                                <Upload />
                                Upload skill
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                    <SidebarMenu className="gap-0.5">
                        {skills.length === 0 && (
                            <p className="px-2 py-1 text-sm text-muted-foreground">
                                Skills you create or upload show up here.
                            </p>
                        )}
                        {skills.map(({ name, files }) => {
                            const isCurrent = pathname === `/dashboard/skills/${name}`;
                            const current = isCurrent ? (skillFile ?? "SKILL.md") : undefined;
                            return (
                                <TreeFolder
                                    key={name}
                                    label={name}
                                    icon={Wrench}
                                    isActive={isCurrent}
                                    startsOpen={isCurrent}
                                    lineClassName={TONE_LINE}
                                    link={
                                        <Link to="/dashboard/skills/$name" params={{ name }} onClick={closeOnMobile} />
                                    }
                                >
                                    {skillEntries(name, toTree(files), current)}
                                </TreeFolder>
                            );
                        })}
                    </SidebarMenu>
                </SidebarGroup>

                <SidebarSeparator />
                <SidebarGroup>
                    <SidebarGroupLabel className={SECTION}>Artifacts</SidebarGroupLabel>
                    {usedKinds.length === 0 && (
                        <p className="px-2 py-1 text-sm text-muted-foreground">
                            Files your AI client saves show up here.
                        </p>
                    )}
                    <SidebarMenu className="gap-0.5">
                        {usedKinds.map((kind) => {
                            const { title, icon } = ARTIFACT_KINDS[kind];
                            const files = liveArtifacts.filter(({ mimeType }) => kindOf(mimeType) === kind);
                            return (
                                <TreeFolder
                                    key={kind}
                                    label={title}
                                    icon={icon}
                                    count={files.length}
                                    isActive={pathname === `/dashboard/artifacts/${kind}`}
                                    startsOpen={files.some(({ path }) => path === openFile)}
                                    link={
                                        <Link
                                            to="/dashboard/artifacts/$kind"
                                            params={{ kind }}
                                            onClick={closeOnMobile}
                                        />
                                    }
                                >
                                    {files.map(({ path }) => savedFile(path, path.slice("artifacts/".length)))}
                                </TreeFolder>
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
