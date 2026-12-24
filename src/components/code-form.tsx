import { REGEXP_ONLY_DIGITS } from "input-otp";
import { useState, type SubmitEvent } from "react";
import { Button } from "#/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "#/components/ui/field";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "#/components/ui/input-otp";

// better-auth's default code length.
const CODE_LENGTH = 6;

type CodeFormProps = {
    email: string;
    error?: string;
    isPending: boolean;
    onSubmit: (code: string) => void;
    onResend: () => void;
};

export function CodeForm({ email, error, isPending, onSubmit, onResend }: CodeFormProps) {
    const [code, setCode] = useState("");

    function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        onSubmit(code);
    }

    return (
        <form method="post" onSubmit={handleSubmit}>
            <FieldGroup className="gap-4">
                <Field>
                    <FieldLabel htmlFor="code">Code</FieldLabel>
                    <InputOTP
                        id="code"
                        maxLength={CODE_LENGTH}
                        pattern={REGEXP_ONLY_DIGITS}
                        value={code}
                        onChange={setCode}
                        containerClassName="w-full"
                        autoFocus
                    >
                        <InputOTPGroup className="w-full">
                            {Array.from({ length: CODE_LENGTH }, (_, index) => (
                                <InputOTPSlot key={index} index={index} className="font-stored h-12 flex-1 text-lg" />
                            ))}
                        </InputOTPGroup>
                    </InputOTP>
                    <FieldDescription>
                        Enter the code for {email}. Email isn't set up yet, so it's printed in the server terminal.
                    </FieldDescription>
                    <FieldError>{error}</FieldError>
                </Field>
                <Button type="submit" size="lg" disabled={isPending || code.length < CODE_LENGTH}>
                    {isPending ? "Please wait..." : "Verify"}
                </Button>
                <Button type="button" variant="ghost" disabled={isPending} onClick={onResend}>
                    Send a new code
                </Button>
            </FieldGroup>
        </form>
    );
}
