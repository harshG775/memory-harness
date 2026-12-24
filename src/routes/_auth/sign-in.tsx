import { createFileRoute } from "@tanstack/react-router";
import { useState, type SubmitEvent } from "react";
import { CodeForm } from "#/components/code-form";
import { Button } from "#/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "#/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "#/components/ui/field";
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
            <Card className="w-full max-w-sm">
                <CardHeader>
                    <CardTitle>
                        <h1>Check your code</h1>
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <CodeForm
                        email={email}
                        error={error}
                        isPending={isPending}
                        onSubmit={handleCode}
                        onResend={() => sendCode(step)}
                    />
                </CardContent>
                <CardFooter className="justify-center">
                    <Button variant="link" onClick={() => show("password")}>
                        Back to sign in
                    </Button>
                </CardFooter>
            </Card>
        );
    }

    const withPassword = step === "password";

    return (
        <Card className="w-full max-w-sm">
            <CardHeader>
                <CardTitle>
                    <h1>Sign in</h1>
                </CardTitle>
            </CardHeader>
            <CardContent>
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
                                    required
                                />
                            </Field>
                        )}
                        <FieldError>{error}</FieldError>
                        <Button type="submit" disabled={isPending}>
                            {isPending ? "Please wait..." : withPassword ? "Sign in" : "Send code"}
                        </Button>
                    </FieldGroup>
                </form>
            </CardContent>
            <CardFooter className="flex-col gap-2">
                <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => show(withPassword ? "request-code" : "password")}
                >
                    {withPassword ? "Sign in with a code" : "Sign in with a password"}
                </Button>
                <Button variant="link" onClick={() => switchPage("/sign-up")}>
                    Create your account
                </Button>
            </CardFooter>
        </Card>
    );
}
