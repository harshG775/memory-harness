import { Link } from "@tanstack/react-router";
import { Ellipsis } from "lucide-react";

import { useConfirmAction, type ConfirmAction } from "#/components/confirm-action";
import { Button } from "#/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu";
import { FieldError } from "#/components/ui/field";

type Row = { id: string; path: string; name: string; date: string; sizeBytes: number; actions: ConfirmAction[] };

export function FileTable({ dateLabel, rows }: { dateLabel: string; rows: Row[] }) {
    const { ask, error, dialog } = useConfirmAction();

    return (
        <div className="space-y-3">
            <FieldError>{error}</FieldError>
            <table className="w-full text-sm">
                <thead className="border-b text-left text-muted-foreground">
                    <tr>
                        <th className="py-2 font-medium">File</th>
                        <th className="py-2 font-medium">{dateLabel}</th>
                        <th className="py-2 text-right font-medium">Size</th>
                        <th className="py-2">
                            <span className="sr-only">Actions</span>
                        </th>
                    </tr>
                </thead>
                <tbody className="divide-y">
                    {rows.map((row) => (
                        <tr key={row.id}>
                            <td className="py-2 pr-4 font-mono break-all">
                                <Link
                                    to="/dashboard/files/$"
                                    params={{ _splat: row.path }}
                                    className="underline-offset-4 hover:underline"
                                >
                                    {row.name}
                                </Link>
                            </td>
                            <td className="py-2 pr-4 whitespace-nowrap">{row.date}</td>
                            <td className="py-2 text-right whitespace-nowrap tabular-nums">{row.sizeBytes} B</td>
                            <td className="w-0 py-2 pl-4 text-right">
                                <DropdownMenu>
                                    <DropdownMenuTrigger
                                        render={
                                            <Button
                                                variant="ghost"
                                                size="icon-sm"
                                                aria-label={`Actions for ${row.name}`}
                                            />
                                        }
                                    >
                                        <Ellipsis />
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" className="w-44">
                                        {row.actions.map((action) => (
                                            <DropdownMenuItem
                                                key={action.label}
                                                variant={action.isDestructive ? "destructive" : "default"}
                                                onClick={() => ask(action)}
                                            >
                                                <action.icon />
                                                {action.label}
                                            </DropdownMenuItem>
                                        ))}
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
            {dialog}
        </div>
    );
}
