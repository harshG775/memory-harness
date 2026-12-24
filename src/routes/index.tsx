import { buttonVariants } from "#/components/ui/button";
import { getSession } from "#/packages/auth/auth.functions";
import { Link } from "@tanstack/react-router";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
    loader: async () => ({ isSignedIn: Boolean(await getSession()) }),
    component: Home,
});

function Home() {
    const { isSignedIn } = Route.useLoaderData();

    return (
        <div className="p-8">
            <h1 className="text-4xl font-bold">Welcome to TanStack Start</h1>
            <p className="mt-4 text-lg">
                Edit <code>src/routes/index.tsx</code> to get started.
            </p>
            <Link to="/dashboard" className={buttonVariants()}>
                {isSignedIn ? "Dashboard" : "Get started"}
            </Link>
        </div>
    );
}
