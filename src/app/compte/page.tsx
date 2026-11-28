import { requireUser } from "@/lib/auth";
import PasswordForm from "./PasswordForm";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await requireUser();
  return (
    <div style={{ maxWidth: 480 }}>
      <h1>Mon compte</h1>
      <p className="muted">{user.name} · {user.email}</p>
      <h2>Changer de mot de passe</h2>
      <PasswordForm />
    </div>
  );
}
