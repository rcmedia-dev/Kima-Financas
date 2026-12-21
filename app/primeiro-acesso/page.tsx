"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useEffect, useState } from "react";
import { markLocalInviteSessionValidForSevenDays, signInWithEmail } from "@/lib/appwrite/auth";

function PrimeiroAcessoContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [validating, setValidating] = useState(true);

  useEffect(() => {
    let active = true;
    if (!token) {
      setError("O link do convite está incompleto ou inválido.");
      setValidating(false);
      return;
    }
    fetch(`/api/accountants/invites/validate?token=${encodeURIComponent(token)}`)
      .then(async (response) => {
        const data = await response.json() as { name?: string; email?: string; error?: string };
        if (!response.ok) throw new Error(data.error || "O convite não é válido.");
        if (!active) return;
        setName(data.name ?? "");
        setEmail(data.email ?? "");
      })
      .catch((validationError) => {
        if (active) setError(validationError instanceof Error ? validationError.message : "Não foi possível validar o convite.");
      })
      .finally(() => {
        if (active) setValidating(false);
      });
    return () => { active = false; };
  }, [token]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("A palavra-passe deve ter pelo menos 8 caracteres.");
      return;
    }
    if (password !== confirmPassword) {
      setError("As palavras-passe não coincidem.");
      return;
    }
    setPending(true);
    try {
      const response = await fetch("/api/accountants/invites/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await response.json() as { error?: string; email?: string; name?: string };
      if (!response.ok) throw new Error(data.error || "Não foi possível concluir o primeiro acesso.");

      await signInWithEmail(data.email ?? email, password);
      markLocalInviteSessionValidForSevenDays();
      router.replace("/");
    } catch (accessError) {
      setError(accessError instanceof Error ? accessError.message : "Não foi possível concluir o primeiro acesso.");
    } finally {
      setPending(false);
    }
  };

  return (
    <main className="auth-layout">
      <section className="auth-content" style={{ gridColumn: "1 / -1" }}>
        <div className="auth-card">
          <div className="auth-card-heading">
            <span className="auth-card-icon">C</span>
            <span className="auth-eyebrow">PRIMEIRO ACESSO</span>
            <h2>Ativar conta de contabilista</h2>
          </div>
          {validating ? (
            <p role="status">A validar o convite...</p>
          ) : error && !email ? (
            <div className="form-error" role="alert">{error}</div>
          ) : (
            <form onSubmit={handleSubmit} className="auth-form">
              <label className="form-label">Nome<input value={name} readOnly /></label>
              <label className="form-label">E-mail<input value={email} readOnly /></label>
              <label className="form-label">Nova palavra-passe<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" minLength={8} required /></label>
              <label className="form-label">Confirmar palavra-passe<input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" minLength={8} required /></label>
              {error && <div className="form-error" role="alert">{error}</div>}
              <button className="auth-submit" type="submit" disabled={pending}>{pending ? "A ativar conta..." : "Definir palavra-passe e entrar"}</button>
            </form>
          )}
        </div>
      </section>
    </main>
  );
}

export default function PrimeiroAcessoPage() {
  return (
    <Suspense fallback={<main className="app-loading" role="status">A carregar convite...</main>}>
      <PrimeiroAcessoContent />
    </Suspense>
  );
}
