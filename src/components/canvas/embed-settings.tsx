import { useState, type SubmitEvent } from "react";

import { CopyLine } from "#/components/copy-line";
import { useReloadFiles } from "#/components/reload-files";
import { Button } from "#/components/ui/button";
import { DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "#/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "#/components/ui/field";
import { Input } from "#/components/ui/input";
import { setEmbedDomains } from "#/packages/artifact/artifact.functions";
import type { ArtifactPath } from "#/packages/artifact/artifact-path";
import { embedCode, MAX_DOMAINS, parseDomains } from "#/packages/canvas/embed";

type EmbedSettingsProps = {
    path: ArtifactPath;
    publication: { id: string; embedDomains: string[] };
    onBack: () => void;
};

// Which sites may frame a published artifact, and the code to put on them.
export function EmbedSettings({ path, publication, onBack }: EmbedSettingsProps) {
    const reload = useReloadFiles();
    const saved = publication.embedDomains.join(", ");
    const [text, setText] = useState(saved);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string>();
    const name = path.slice(path.lastIndexOf("/") + 1);
    const code = embedCode(`${location.origin}/public/artifacts/${publication.id}/embed`, name);

    async function save(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        const { domains, invalid } = parseDomains(text);
        if (invalid) return setError(`"${invalid}" isn't a website address. Use one like www.example.com.`);
        if (domains.length > MAX_DOMAINS) return setError(`Add ${MAX_DOMAINS} domains at most.`);
        setIsSaving(true);
        setError(undefined);
        try {
            await setEmbedDomains({ data: { path, domains } });
            await reload();
            setText(domains.join(", "));
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : "Something went wrong");
        }
        setIsSaving(false);
    }

    return (
        <>
            <DialogHeader>
                <DialogTitle>Get embed code</DialogTitle>
                <DialogDescription>
                    Shows the published version on your own site. Anyone who reads the code can also open the public
                    link.
                </DialogDescription>
            </DialogHeader>
            <form id="embed-form" onSubmit={save}>
                <Field>
                    <FieldLabel htmlFor="embed-domains">Allowed domains</FieldLabel>
                    <Input
                        id="embed-domains"
                        value={text}
                        onChange={(event) => setText(event.target.value)}
                        placeholder="www.example.com, www.myblog.com"
                        autoComplete="off"
                        spellCheck={false}
                    />
                    <FieldDescription>
                        Only these domains can embed it. Separate them with commas. With none, embedding is off.
                    </FieldDescription>
                    <FieldError>{error}</FieldError>
                </Field>
            </form>
            {saved ? (
                <CopyLine key={code} text={code} />
            ) : (
                <p className="text-muted-foreground">Save a domain to get the code.</p>
            )}
            <DialogFooter>
                <Button variant="ghost" onClick={onBack}>
                    Back
                </Button>
                <Button type="submit" form="embed-form" disabled={isSaving || text === saved}>
                    {isSaving ? "Saving..." : "Save"}
                </Button>
            </DialogFooter>
        </>
    );
}
