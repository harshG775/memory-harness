import { createFileRoute } from "@tanstack/react-router";
import { useState, type SubmitEvent } from "react";
import { CodeForm } from "#/components/code-form";
import { Button } from "#/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "#/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "#/components/ui/field";
import { Input } from "#/components/ui/input";
import { authClient } from "#/packages/auth/auth-client";
import { continueAfterAuth, formText, readRedirectSearch, switchPage } from "#/packages/auth/auth-redirect";

export const Route = createFileRoute("/_auth/sign-up")({
    validateSearch: readRedirectSearch,
    component: SignUp,
});

function SignUp() {
    const { redirect } = Route.useSearch();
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
            <Card className="w-full max-w-sm">
                <CardHeader>
                    <CardTitle>
                        <h1>Verify your email</h1>
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <CodeForm
                        email={email}
                        error={error}
                        isPending={isPending}
                        onSubmit={handleCode}
                        onResend={resendCode}
                    />
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="w-full max-w-sm">
            <CardHeader>
                <CardTitle>
                    <h1>Create your account</h1>
                </CardTitle>
            </CardHeader>
            <CardContent>
                <form method="post" onSubmit={handleSignUp}>
                    <FieldGroup className="gap-4">
                        <Field>
                            <FieldLabel htmlFor="name">Name</FieldLabel>
                            <Input id="name" name="name" autoComplete="name" required />
                        </Field>
                        <Field>
                            <FieldLabel htmlFor="email">Email</FieldLabel>
                            <Input id="email" name="email" type="email" autoComplete="email" required />
                        </Field>
                        <Field>
                            <FieldLabel htmlFor="password">Password</FieldLabel>
                            <Input
                                id="password"
                                name="password"
                                type="password"
                                autoComplete="new-password"
                                minLength={8}
                                required
                            />
                        </Field>
                        <FieldError>{error}</FieldError>
                        <Button type="submit" disabled={isPending}>
                            {isPending ? "Please wait..." : "Sign up"}
                        </Button>
                    </FieldGroup>
                </form>
            </CardContent>
            <CardFooter className="justify-center">
                <Button variant="link" onClick={() => switchPage("/sign-in")}>
                    Already have an account? Sign in
                </Button>
            </CardFooter>
        </Card>
    );
}
