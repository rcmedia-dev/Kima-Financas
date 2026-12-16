"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { acceptCompanyInvite } from "@/lib/appwrite/teams";

function AcceptInviteContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const teamId = searchParams.get("teamId") ?? "";
  const membershipId = searchParams.get("membershipId") ?? "";
  const userId = searchParams.get("userId") ?? "";
  const secret = searchParams.get("secret") ?? "";
  const hasValidParams = Boolean(teamId && membershipId && userId && secret);

  const [status, setStatus] = useState<"loading" | "success" | "error">(hasValidParams ? "loading" : "error");
  const [message, setMessage] = useState(
    hasValidParams ? "A confirmar o seu convite para a equipa..." : "O link do convite está incompleto ou inválido.",
  );

  useEffect(() => {
    if (!hasValidParams) return;

    let active = true;
    acceptCompanyInvite(teamId, membershipId, userId, secret)
      .then(() => {
        if (!active) return;
        setStatus("success");
        setMessage("Convite aceite com sucesso! Já pode aceder ao espaço financeiro da empresa.");
        setTimeout(() => {
          if (active) router.replace("/");
        }, 1800);
      })
      .catch((error) => {
        if (!active) return;
        console.error("Erro ao aceitar convite no Appwrite Teams.", error);
        setStatus("error");
        setMessage(error instanceof Error ? error.message : "Não foi possível confirmar o convite. Tente iniciar sessão e abrir o link novamente.");
      });

    return () => {
      active = false;
    };
  }, [hasValidParams, membershipId, router, secret, teamId, userId]);

  return (
    <main className="auth-layout">
      <section className="auth-content" style={{ gridColumn: "1 / -1" }}>
        <div className="auth-card">
          <div className="auth-card-heading">
            <span className="auth-card-icon">{status === "success" ? "✓" : status === "error" ? "!" : "…"}</span>
            <span className="auth-eyebrow">EQUIPA E ACESSOS</span>
            <h2>{status === "success" ? "Convite aceite" : status === "error" ? "Convite inválido" : "A confirmar convite"}</h2>
            <p>{message}</p>
          </div>

          {status !== "loading" && (
            <div style={{ display: "flex", gap: "12px", marginTop: "16px" }}>
              <Link className="auth-submit" href="/" style={{ textDecoration: "none", justifyContent: "center" }}>
                Ir para o Kima Finance →
              </Link>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

export default function AcceptInvitePage() {
  return (
    <Suspense fallback={<main className="app-loading" role="status">A carregar convite...</main>}>
      <AcceptInviteContent />
    </Suspense>
  );
}
