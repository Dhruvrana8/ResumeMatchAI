import { AuthShell } from "@/components/auth-shell";
import { SignupForm } from "@/components/signup-form";
import { signupStrings } from "./strings";

export default function SignupPage() {
  return (
    <AuthShell {...signupStrings.page} linkHref="/login">
      <SignupForm />
    </AuthShell>
  );
}
