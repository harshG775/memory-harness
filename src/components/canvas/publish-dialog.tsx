import { queryOptions, useQuery } from "@tanstack/react-query";
import { Code, Globe } from "lucide-react";
import { useState } from "react";

import { EmbedSettings } from "#/components/canvas/embed-settings";
import { CopyLine } from "#/components/copy-line";
import { useReloadFiles } from "#/components/reload-files";
import { Button } from "#/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "#/components/ui/dialog";
import { FieldError } from "#/components/ui/field";
import { getPublication, publishArtifact, unpublishArtifact } from "#/packages/artifact/artifact.functions";
import type { ArtifactPath } from "#/packages/artifact/artifact-path";

const publicationQuery = (path: ArtifactPath) =>
    queryOptions({
        queryKey: ["publication", path],
        queryFn: async () => (await getPublication({ data: { path } })) ?? null,
    });

type PublishButtonProps = { path: ArtifactPath; version: number; isDirty: boolean };

export function PublishButton({ path, version, isDirty }: PublishButtonProps) {
    const reload = useReloadFiles();
    const { data: publication, isPending } = useQuery(publicationQuery(path));
    const [isOpen, setIsOpen] = useState(false);
    const [isWorking, setIsWorking] = useState(false);
    const [isEmbedding, setIsEmbedding] = useState(false);
    const [error, setError] = useState<string>();
    const isOutdated = publication && publication.publishedVersion !== version;

    async function run(action: () => Promise<{ isStale?: boolean } | void>) {
        setIsWorking(true);
        setError(undefined);
        try {
            const result = await action();
            if (result?.isStale) setError("The file changed in the meantime. Check it, then try again.");
            await reload();
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : "Something went wrong");
        }
        setIsWorking(false);
    }

    const publish = () => run(() => publishArtifact({ data: { path, version } }));

    return (
        <>
            <Button variant="secondary" size="sm" disabled={isPending} onClick={() => setIsOpen(true)}>
                <Globe />
                {publication ? "Published" : "Publish"}
            </Button>
            <Dialog
                open={isOpen}
                onOpenChange={(next) => {
                    setIsOpen(next);
                    setIsEmbedding(false);
                }}
            >
                <DialogContent>
                    {isEmbedding && publication ? (
                        <EmbedSettings path={path} publication={publication} onBack={() => setIsEmbedding(false)} />
                    ) : (
                        <>
                            <DialogHeader>
                                <DialogTitle>{publication ? "Published" : "Publish this file"}</DialogTitle>
                                <DialogDescription>
                                    Anyone with the link can view the published version, without signing in. They can't
                                    edit it. Don't publish anything private.
                                </DialogDescription>
                            </DialogHeader>
                            {publication && (
                                <CopyLine
                                    key={publication.id}
                                    text={`${location.origin}/public/artifacts/${publication.id}`}
                                />
                            )}
                            {publication && (
                                <Button
                                    variant="outline"
                                    className="justify-self-start"
                                    onClick={() => setIsEmbedding(true)}
                                >
                                    <Code />
                                    Get embed code
                                </Button>
                            )}
                            {isOutdated && (
                                <p>The file changed since you published it. The link still shows the old version.</p>
                            )}
                            {isDirty && (
                                <p className="text-muted-foreground">Save your changes first to publish them.</p>
                            )}
                            <FieldError>{error}</FieldError>
                            <DialogFooter>
                                {publication ? (
                                    <>
                                        <Button
                                            variant="destructive"
                                            disabled={isWorking}
                                            onClick={() => run(() => unpublishArtifact({ data: { path } }))}
                                        >
                                            Unpublish
                                        </Button>
                                        {isOutdated && (
                                            <Button disabled={isWorking || isDirty} onClick={publish}>
                                                Update
                                            </Button>
                                        )}
                                    </>
                                ) : (
                                    <Button disabled={isWorking || isDirty} onClick={publish}>
                                        {isWorking ? "Publishing..." : "Publish"}
                                    </Button>
                                )}
                            </DialogFooter>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}
