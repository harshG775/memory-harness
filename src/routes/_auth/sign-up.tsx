import { createFileRoute, useLocation } from "@tanstack/react-router";
import { useState, type SubmitEvent } from "react";
import { AuthShell } from "#/components/auth-shell";
import { CodeForm } from "#/components/code-form";
import { Button } from "#/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "#/components/ui/field";
import { Input } from "#/components/ui/input";
import { authClient } from "#/packages/auth/auth-client";
import { continueAfterAuth, formText, readRedirectSearch, switchPage } from "#/packages/auth/auth-redirect";

export const Route = createFileRoute("/_auth/sign-up")({
    validateSearch: readRedirectSearch,
    component: SignUp,
});

function SignUp() {
    const { redirect } = Route.useSearch();
    // A signed query means an AI client sent the user here to get access.
    const isConnecting = useLocation({ select: (location) => "sig" in location.search });
    // Set once the account exists and is waiting for its code.
    const [email, setEmail] = useState<string>();
    const [error, setError] = useState<string>();
    const [isPending, setIsPending] = useState(false);

    async function handleSignUp(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = event.currentTarget;
        const address = formText(form, "email");
        setError(undefined);
        setIsPending(true);
        const { error: authError } = await authClient.signUp.email({
            name: formText(form, "name"),
            email: address,
            password: formText(form, "password"),
        });
        setIsPending(false);
        if (authError) return setError(authError.message ?? "Something went wrong");
        setEmail(address);
    }

    async function handleCode(otp: string) {
        setError(undefined);
        setIsPending(true);
        const { data, error: authError } = await authClient.emailOtp.verifyEmail({ email: email!, otp });
        setIsPending(false);
        if (authError) return setError(authError.message ?? "Invalid code");
        continueAfterAuth(data, redirect);
    }

    async function resendCode() {
        setError(undefined);
        const { error: authError } = await authClient.emailOtp.sendVerificationOtp({
            email: email!,
            type: "email-verification",
        });
        if (authError) setError(authError.message ?? "Something went wrong");
    }

    if (email) {
        return (
            <AuthShell title="Verify your email">
                <CodeForm
                    email={email}
                    error={error}
                    isPending={isPending}
                    onSubmit={handleCode}
                    onResend={resendCode}
                />
            </AuthShell>
        );
    }

    return (
        <AuthShell
            title="Create your account"
            description={
                isConnecting
                    ? "Create an account to finish connecting your AI client."
                    : "One memory for every AI client you connect."
            }
        >
            <form method="post" onSubmit={handleSignUp}>
                <FieldGroup className="gap-4">
                    <Field>
                        <FieldLabel htmlFor="name">Name</FieldLabel>
                        <Input id="name" name="name" autoComplete="name" className="h-10" required />
                    </Field>
                    <Field>
                        <FieldLabel htmlFor="email">Email</FieldLabel>
                        <Input id="email" name="email" type="email" autoComplete="email" className="h-10" required />
                    </Field>
                    <Field>
                        <FieldLabel htmlFor="password">Password</FieldLabel>
                        <Input
                            id="password"
                            name="password"
                            type="password"
                            autoComplete="new-password"
                            className="h-10"
                            minLength={8}
                            required
                        />
                        <FieldDescription>At least 8 characters.</FieldDescription>
                    </Field>
                    <FieldError>{error}</FieldError>
                    <Button type="submit" size="lg" disabled={isPending}>
                        {isPending ? "Please wait..." : "Create account"}
                    </Button>
                </FieldGroup>
            </form>
            <p className="text-sm text-muted-foreground">
                Already have an account?{" "}
                <Button
                    variant="link"
                    className="h-auto px-0 text-foreground underline"
                    onClick={() => switchPage("/sign-in")}
                >
                    Sign in
                </Button>
            </p>
        </AuthShell>
    );
}
