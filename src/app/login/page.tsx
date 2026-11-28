import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import LoginForm from "./LoginForm";

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/");
  return (
    <div className="login card">
      <h1>Connexion</h1>
      <p className="muted">Réservé aux associés.</p>
      <LoginForm />
    </div>
  );
}
