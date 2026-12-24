import { createFileRoute, useLocation } from "@tanstack/react-router";
import { useState, type SubmitEvent } from "react";
import { AuthShell } from "#/components/auth-shell";
import { CodeForm } from "#/components/code-form";
import { Button } from "#/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel, FieldSeparator } from "#/components/ui/field";
import { Input } from "#/components/ui/input";
import { authClient } from "#/packages/auth/auth-client";
import { continueAfterAuth, formText, readRedirectSearch, switchPage } from "#/packages/auth/auth-redirect";

export const Route = createFileRoute("/_auth/sign-in")({
    validateSearch: readRedirectSearch,
    component: SignIn,
});

type Step = "password" | "request-code" | "sign-in-code" | "verify-email";

function SignIn() {
    const { redirect } = Route.useSearch();
    // A signed query means an AI client sent the user here to get access.
    const isConnecting = useLocation({ select: (location) => "sig" in location.search });
    const [step, setStep] = useState<Step>("password");
    const [email, setEmail] = useState("");
    const [error, setError] = useState<string>();
    const [isPending, setIsPending] = useState(false);

    async function run<T>(request: () => Promise<{ data: T; error: { message?: string } | null }>) {
        setError(undefined);
        setIsPending(true);
        const { data, error: authError } = await request();
        setIsPending(false);
        if (authError) setError(authError.message ?? "Something went wrong");
        else return { data };
    }

    async function sendCode(next: "sign-in-code" | "verify-email", to = email) {
        const type = next === "sign-in-code" ? "sign-in" : "email-verification";
        if (await run(() => authClient.emailOtp.sendVerificationOtp({ email: to, type }))) setStep(next);
    }

    async function handlePassword(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        const password = formText(event.currentTarget, "password");
        setError(undefined);
        setIsPending(true);
        const { data, error: authError } = await authClient.signIn.email({ email, password });
        setIsPending(false);

        if (authError?.code === "EMAIL_NOT_VERIFIED") return sendCode("verify-email");
        if (authError) return setError(authError.message ?? "Something went wrong");
        continueAfterAuth(data, redirect);
    }

    async function handleCode(otp: string) {
        const result = await run<unknown>(() =>
            step === "verify-email"
                ? authClient.emailOtp.verifyEmail({ email, otp })
                : authClient.signIn.emailOtp({ email, otp }),
        );
        if (result) continueAfterAuth(result.data, redirect);
    }

    function show(next: Step) {
        setError(undefined);
        setStep(next);
    }

    if (step === "sign-in-code" || step === "verify-email") {
        return (
            <AuthShell title="Enter your code">
                <CodeForm
                    email={email}
                    error={error}
                    isPending={isPending}
                    onSubmit={handleCode}
                    onResend={() => sendCode(step)}
                />
                <Button variant="link" className="px-0 text-foreground underline" onClick={() => show("password")}>
                    Back to sign in
                </Button>
            </AuthShell>
        );
    }

    const withPassword = step === "password";

    return (
        <AuthShell
            title="Sign in"
            description={
                isConnecting
                    ? "Sign in to finish connecting your AI client."
                    : "See what your assistants remember about you."
            }
        >
            <form
                method="post"
                onSubmit={
                    withPassword
                        ? handlePassword
                        : (event) => {
                              event.preventDefault();
                              void sendCode("sign-in-code");
                          }
                }
            >
                <FieldGroup className="gap-4">
                    <Field>
                        <FieldLabel htmlFor="email">Email</FieldLabel>
                        <Input
                            id="email"
                            name="email"
                            type="email"
                            autoComplete="email"
                            className="h-10"
                            required
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                        />
                    </Field>
                    {withPassword && (
                        <Field>
                            <FieldLabel htmlFor="password">Password</FieldLabel>
                            <Input
                                id="password"
                                name="password"
                                type="password"
                                autoComplete="current-password"
                                className="h-10"
                                required
                            />
                        </Field>
                    )}
                    <FieldError>{error}</FieldError>
                    <Button type="submit" size="lg" disabled={isPending}>
                        {isPending ? "Please wait..." : withPassword ? "Sign in" : "Send code"}
                    </Button>
                    <FieldSeparator>or</FieldSeparator>
                    <Button
                        type="button"
                        variant="outline"
                        size="lg"
                        onClick={() => show(withPassword ? "request-code" : "password")}
                    >
                        {withPassword ? "Sign in with a code" : "Sign in with a password"}
                    </Button>
                </FieldGroup>
            </form>
            <p className="text-sm text-muted-foreground">
                New here?{" "}
                <Button
                    variant="link"
                    className="h-auto px-0 text-foreground underline"
                    onClick={() => switchPage("/sign-up")}
                >
                    Create your account
                </Button>
            </p>
        </AuthShell>
    );
}
