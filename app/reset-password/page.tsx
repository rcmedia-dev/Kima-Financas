"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { confirmPasswordRecovery } from "@/lib/appwrite/auth";

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const userId = searchParams.get("userId") ?? "";
  const secret = searchParams.get("secret") ?? "";
  const hasValidParams = Boolean(userId && secret);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(hasValidParams ? "" : "O link de recuperação está incompleto ou inválido.");
  const [done, setDone] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!hasValidParams) return;
    setError("");
    if (password !== confirmPassword) {
      setError("As palavras-passe não coincidem.");
      return;
    }

    setPending(true);
    try {
      await confirmPasswordRecovery(userId, secret, password);
      setDone(true);
      setTimeout(() => {
        router.replace("/login");
      }, 1800);
    } catch (recoveryError) {
      setError(recoveryError instanceof Error ? recoveryError.message : "Não foi possível redefinir a palavra-passe.");
    } finally {
      setPending(false);
    }
  };

  return (
    <main className="auth-layout">
      <section className="auth-content" style={{ gridColumn: "1 / -1" }}>
        <div className="auth-card">
          <div className="auth-card-heading">
            <span className="auth-card-icon">{done ? "✓" : "🔑"}</span>
            <span className="auth-eyebrow">SEGURANÇA DA CONTA</span>
            <h2>{done ? "Palavra-passe atualizada" : "Nova palavra-passe"}</h2>
            <p>{done ? "A redirecionar para iniciar sessão..." : "Defina uma nova palavra-passe para a sua conta."}</p>
          </div>

          {!done && hasValidParams && (
            <form className="auth-form" onSubmit={handleSubmit}>
              <label className="auth-field">Nova palavra-passe
                <input
                  autoComplete="new-password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Mínimo de 8 caracteres"
                  required
                  minLength={8}
                />
              </label>
              <label className="auth-field">Confirmar nova palavra-passe
                <input
                  autoComplete="new-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Repita a palavra-passe"
                  required
                  minLength={8}
                />
              </label>
              {error && <p className="auth-error" role="alert">{error}</p>}
              <button className="auth-submit" type="submit" disabled={pending}>
                {pending ? "A guardar..." : "Guardar palavra-passe"}
                <span aria-hidden="true">→</span>
              </button>
            </form>
          )}

          {(!hasValidParams || done) && error && <p className="auth-error" role="alert">{error}</p>}

          <p className="auth-switch">
            <Link href="/login">Voltar ao login</Link>
          </p>
        </div>
      </section>
    </main>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<main className="app-loading" role="status">A carregar...</main>}>
      <ResetPasswordContent />
    </Suspense>
  );
}
