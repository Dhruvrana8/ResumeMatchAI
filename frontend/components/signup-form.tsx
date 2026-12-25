"use client";

import type React from "react";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Loader2, Check, X } from "lucide-react";
import { signupStrings } from "@/app/signup/strings";

const strings = signupStrings.form;

interface PasswordStrength {
  score: number;
  label: string;
  tone: "error" | "warning" | "success";
}

const TONE_TEXT = {
  error: "text-destructive",
  warning: "text-warning",
  success: "text-success",
};

function calculatePasswordStrength(password: string): PasswordStrength {
  let score = 0;

  if (password.length >= 8) score += 25;
  if (password.length >= 12) score += 15;
  if (/[a-z]/.test(password)) score += 15;
  if (/[A-Z]/.test(password)) score += 15;
  if (/[0-9]/.test(password)) score += 15;
  if (/[^a-zA-Z0-9]/.test(password)) score += 15;

  if (score < 40) return { score, label: strings.weak, tone: "error" };
  if (score < 70) return { score, label: strings.fair, tone: "warning" };
  if (score < 90) return { score, label: strings.good, tone: "success" };
  return { score, label: strings.strong, tone: "success" };
}

export function SignupForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [passwordStrength, setPasswordStrength] = useState<PasswordStrength>({
    score: 0,
    label: "",
    tone: "error",
  });

  useEffect(() => {
    if (password) {
      setPasswordStrength(calculatePasswordStrength(password));
    } else {
      setPasswordStrength({ score: 0, label: "", tone: "error" });
    }
  }, [password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      // Validation
      if (!name || !email || !password || !confirmPassword) {
        setError(strings.missingFields);
        setIsLoading(false);
        return;
      }

      if (password !== confirmPassword) {
        setError(strings.noMatch);
        setIsLoading(false);
        return;
      }

      if (password.length < 8) {
        setError(strings.tooShort);
        setIsLoading(false);
        return;
      }

      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1500));

      // Navigate to dashboard
      router.push("/dashboard");
    } catch (err) {
      setError(strings.failed);
      setIsLoading(false);
    }
  };

  const passwordsMatch =
    password && confirmPassword && password === confirmPassword;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && <Alert variant="destructive">{error}</Alert>}

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="name">{strings.name}</Label>
          <Input
            id="name"
            type="text"
            placeholder={strings.namePlaceholder}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            disabled={isLoading}
            className="h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">{strings.email}</Label>
          <Input
            id="email"
            type="email"
            placeholder={strings.emailPlaceholder}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={isLoading}
            className="h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">{strings.password}</Label>
          <Input
            id="password"
            type="password"
            placeholder={strings.passwordPlaceholder}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            disabled={isLoading}
            className="h-11"
          />

          {password && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">
                  {strings.strength}
                </span>
                <span
                  className={`font-medium ${TONE_TEXT[passwordStrength.tone]}`}
                >
                  {passwordStrength.label}
                </span>
              </div>
              <Progress
                value={passwordStrength.score}
                tone={passwordStrength.tone}
                aria-label={strings.strength}
                className="h-1.5"
              />
              <p className="text-xs text-muted-foreground">
                {strings.strengthHint}
              </p>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirmPassword">{strings.confirmPassword}</Label>
          <div className="relative">
            <Input
              id="confirmPassword"
              type="password"
              placeholder={strings.passwordPlaceholder}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              disabled={isLoading}
              className="h-11 pr-10"
            />
            {confirmPassword && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                {passwordsMatch ? (
                  <Check
                    className="size-5 text-success"
                    role="img"
                    aria-label={strings.match}
                  />
                ) : (
                  <X
                    className="size-5 text-destructive"
                    role="img"
                    aria-label={strings.noMatch}
                  />
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <Button type="submit" className="w-full h-11" disabled={isLoading}>
        {isLoading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            {strings.submitting}
          </>
        ) : (
          strings.submit
        )}
      </Button>

      <p className="text-xs text-center text-muted-foreground">
        {strings.terms}
      </p>
    </form>
  );
}
