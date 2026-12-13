import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Sign In | HubFlow Operations",
  description:
    "Sign in to HubFlow Multi-Hub Fleet & Operations for Admins, Managers, and Operators",
};

export default function LoginPage() {
  return <LoginForm />;
}
