import { AuthShell } from "@/components/auth-shell";
import { LoginForm } from "@/components/login-form";
import { loginStrings } from "./strings";

export default function LoginPage() {
  return (
    <AuthShell {...loginStrings.page} linkHref="/signup">
      <LoginForm />
    </AuthShell>
  );
}
