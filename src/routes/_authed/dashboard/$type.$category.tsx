import { createFileRoute, getRouteApi, Link, notFound } from "@tanstack/react-router";

import { MEMORY_FOLDERS, type MemoryFolder } from "#/packages/memory/virtual-path";

export const Route = createFileRoute("/_authed/dashboard/$type/$category")({
    beforeLoad: ({ params }) => {
        if (!MEMORY_FOLDERS.includes(`${params.type}/${params.category}` as MemoryFolder)) throw notFound();
    },
    component: Folder,
});

const dashboard = getRouteApi("/_authed/dashboard");

function Folder() {
    const { type, category } = Route.useParams();
    const prefix = `${type}/${category}/`;
    const files = dashboard.useLoaderData().memories.filter(({ path }) => path.startsWith(prefix));

    if (files.length === 0) {
        return (
            <div className="space-y-2">
                <p className="font-medium">This folder is empty.</p>
                <p className="text-muted-foreground">
                    Connected clients can't save memories yet, only ping the server.{" "}
                    <Link to="/dashboard" className="text-foreground underline underline-offset-4">
                        Connect a client
                    </Link>
                </p>
            </div>
        );
    }

    return (
        <table className="w-full text-sm">
            <thead className="border-b text-left text-muted-foreground">
                <tr>
                    <th className="py-2 font-medium">File</th>
                    <th className="py-2 font-medium">Updated</th>
                    <th className="py-2 text-right font-medium">Size</th>
                </tr>
            </thead>
            <tbody className="divide-y">
                {files.map((file) => (
                    <tr key={file.path}>
                        <td className="py-2 pr-4 font-mono break-all">{file.path.slice(prefix.length)}</td>
                        <td className="py-2 pr-4 whitespace-nowrap">{file.updatedAt.toISOString().slice(0, 10)}</td>
                        <td className="py-2 text-right whitespace-nowrap tabular-nums">{file.sizeBytes} B</td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}
