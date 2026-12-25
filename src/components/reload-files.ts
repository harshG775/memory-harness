import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";

// After a file changes: reloads the dashboard lists, the open page and every canvas tab.
export function useReloadFiles() {
    const router = useRouter();
    const queryClient = useQueryClient();

    return () =>
        Promise.all([
            queryClient.invalidateQueries({ queryKey: ["file"] }),
            queryClient.invalidateQueries({ queryKey: ["publication"] }),
            router.invalidate(),
        ]);
}
