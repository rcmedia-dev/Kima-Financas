"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useEffect, useState, type FormEvent } from "react";
import { createAccountAndSignIn, getCurrentSession, requestPasswordRecovery, signInWithEmail } from "@/lib/appwrite/auth";

function PasswordVisibilityIcon({ visible }: { visible: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
      <circle cx="12" cy="12" r="2.8" />
      {visible && <path d="M4 4l16 16" />}
    </svg>
  );
}

function AuthIllustration() {
  return (
    <div className="auth-illustration" aria-hidden="true">
      <svg viewBox="0 0 430 300" role="presentation" focusable="false">
        <style>{`
          .auth-chart-line {
            stroke-dasharray: 440;
            stroke-dashoffset: 440;
            animation: auth-chart-line-reveal 4.8s cubic-bezier(.22, 1, .36, 1) infinite;
          }
          .auth-chart-line-secondary {
            stroke-dasharray: 220;
            stroke-dashoffset: 220;
            animation: auth-chart-line-reveal-secondary 4.8s cubic-bezier(.22, 1, .36, 1) infinite;
          }
          .auth-chart-area {
            animation: auth-chart-area-reveal 4.8s ease-in-out infinite;
          }
          .auth-chart-point {
            transform-box: fill-box;
            transform-origin: center;
            animation: auth-chart-point-pulse 2.4s ease-in-out infinite;
          }
          .auth-chart-bar {
            transform-box: fill-box;
            transform-origin: center bottom;
            animation: auth-chart-bar-rise 4.2s cubic-bezier(.22, 1, .36, 1) infinite;
          }
          .auth-chart-bar:nth-child(2) { animation-delay: .12s; }
          .auth-chart-bar:nth-child(3) { animation-delay: .24s; }
          .auth-chart-bar:nth-child(4) { animation-delay: .36s; }
          .auth-chart-bar:nth-child(5) { animation-delay: .48s; }
          @keyframes auth-chart-line-reveal {
            0%, 10% { stroke-dashoffset: 440; }
            62%, 82% { stroke-dashoffset: 0; }
            100% { stroke-dashoffset: -440; }
          }
          @keyframes auth-chart-line-reveal-secondary {
            0%, 18% { stroke-dashoffset: 220; }
            66%, 82% { stroke-dashoffset: 0; }
            100% { stroke-dashoffset: -220; }
          }
          @keyframes auth-chart-area-reveal {
            0%, 12% { opacity: 0; }
            58%, 82% { opacity: 1; }
            100% { opacity: 0; }
          }
          @keyframes auth-chart-point-pulse {
            0%, 100% { opacity: .55; transform: scale(.72); }
            50% { opacity: 1; transform: scale(1.18); }
          }
          @keyframes auth-chart-bar-rise {
            0%, 14% { opacity: .25; transform: scaleY(.08); }
            58%, 82% { opacity: 1; transform: scaleY(1); }
            100% { opacity: .25; transform: scaleY(.08); }
          }
        `}</style>
        <defs>
          <linearGradient id="authIllGlass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffffff" stopOpacity=".36" />
            <stop offset="1" stopColor="#ffffff" stopOpacity=".14" />
          </linearGradient>
          <linearGradient id="authIllLine" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#8ef0ff" />
            <stop offset=".55" stopColor="#8ad2ff" />
            <stop offset="1" stopColor="#7bbde8" />
          </linearGradient>
          <linearGradient id="authIllArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8ef0ff" stopOpacity=".34" />
            <stop offset="1" stopColor="#8ef0ff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="authIllBar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#aaeaff" stopOpacity=".95" />
            <stop offset="1" stopColor="#49769f" stopOpacity=".45" />
          </linearGradient>
        </defs>

        <g fill="none" stroke="#ffffff">
          <circle cx="344" cy="72" r="86" strokeOpacity=".14" />
          <circle cx="344" cy="72" r="118" strokeOpacity=".07" />
        </g>

        <g fill="none" stroke="#a7dbff" strokeLinecap="round">
          <path d="M120 268C118 226 168 196 232 176" strokeOpacity=".38" strokeDasharray="2 7" />
          <path d="M282 140C300 158 312 176 318 198" strokeOpacity=".3" strokeDasharray="2 7" />
        </g>

        <g fill="#8ef0ff" fillOpacity=".6">
          <circle cx="120" cy="268" r="7" />
          <circle cx="318" cy="198" r="5" />
        </g>
        <g fill="#d9f7ff">
          <circle cx="120" cy="268" r="3.2" />
          <circle cx="318" cy="198" r="2.4" />
        </g>

        <g>
          <rect x="42" y="92" width="232" height="152" rx="16" fill="url(#authIllGlass)" stroke="#ffffff" strokeOpacity=".42" />
          <rect x="58" y="108" width="18" height="18" rx="5" fill="#9fe8ff" fillOpacity=".85" />
          <rect x="86" y="110" width="86" height="5" rx="2.5" fill="#ffffff" fillOpacity=".55" />
          <rect x="86" y="120" width="52" height="4" rx="2" fill="#ffffff" fillOpacity=".26" />
          <path className="auth-chart-area" d="M58 204C74 196 82 180 96 176C110 172 118 190 128 188C140 186 152 160 166 158C182 156 190 172 204 170C222 167 238 154 256 146V232H58Z" fill="url(#authIllArea)" />
          <path d="M58 204C74 196 82 180 96 176C110 172 118 190 128 188C140 186 152 160 166 158C182 156 190 172 204 170C222 167 238 154 256 146" fill="none" stroke="#8ef0ff" strokeWidth="5" strokeLinecap="round" strokeOpacity=".26" />
          <path className="auth-chart-line" d="M58 204C74 196 82 180 96 176C110 172 118 190 128 188C140 186 152 160 166 158C182 156 190 172 204 170C222 167 238 154 256 146" fill="none" stroke="url(#authIllLine)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M58 216C86 212 108 200 132 206C160 213 190 196 214 200C232 203 244 196 256 194" fill="none" stroke="#ffffff" strokeWidth="1.5" strokeOpacity=".34" strokeLinecap="round" />
          <circle className="auth-chart-point" cx="166" cy="158" r="4.6" fill="#ffffff" />
          <circle cx="166" cy="158" r="8" fill="none" stroke="#ffffff" strokeOpacity=".45" />
        </g>

        <g>
          <rect x="258" y="40" width="132" height="92" rx="14" fill="url(#authIllGlass)" stroke="#ffffff" strokeOpacity=".38" />
          <rect x="272" y="56" width="52" height="5" rx="2.5" fill="#ffffff" fillOpacity=".52" />
          <rect x="272" y="66" width="30" height="4" rx="2" fill="#ffffff" fillOpacity=".24" />
          <path className="auth-chart-line-secondary" d="M272 114C286 108 292 98 304 100C314 102 320 110 332 104C344 98 350 84 362 86C370 87 372 82 376 80" fill="none" stroke="url(#authIllLine)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </g>

        <g>
          <rect x="246" y="168" width="158" height="92" rx="14" fill="url(#authIllGlass)" stroke="#ffffff" strokeOpacity=".38" />
          <rect x="262" y="184" width="40" height="4.5" rx="2.25" fill="#ffffff" fillOpacity=".5" />
          <rect x="262" y="193" width="24" height="3.5" rx="1.75" fill="#ffffff" fillOpacity=".22" />
          <g fill="url(#authIllBar)">
            <rect className="auth-chart-bar" x="262" y="228" width="12" height="18" rx="3" />
            <rect className="auth-chart-bar" x="282" y="216" width="12" height="30" rx="3" />
            <rect className="auth-chart-bar" x="302" y="222" width="12" height="24" rx="3" />
            <rect className="auth-chart-bar" x="322" y="206" width="12" height="40" rx="3" />
            <rect className="auth-chart-bar" x="342" y="212" width="12" height="34" rx="3" />
          </g>
          <path d="M262 246H370" stroke="#ffffff" strokeOpacity=".18" strokeWidth="1" />
        </g>
      </svg>
    </div>
  );
}

export default function AuthPage({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const isSignup = mode === "signup";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    let active = true;
    getCurrentSession()
      .then((session) => {
        if (active && session) router.replace("/");
      })
      .catch((sessionError) => {
        if (!active) return;
        console.error("Não foi possível restaurar a sessão.", sessionError);
        startTransition(() => setError(sessionError instanceof Error ? sessionError.message : "Não foi possível restaurar a sessão."));
      });
    return () => {
      active = false;
    };
  }, [router]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setNotice("");

    if (recoveryMode) {
      setPending(true);
      try {
        await requestPasswordRecovery(email);
        setNotice("Se existir uma conta com este e-mail, receberá um link para redefinir a palavra-passe.");
      } catch (recoveryError) {
        setError(recoveryError instanceof Error ? recoveryError.message : "Não foi possível enviar o e-mail de recuperação.");
      } finally {
        setPending(false);
      }
      return;
    }

    if (isSignup && password !== confirmPassword) {
      setError("As palavras-passe não coincidem.");
      return;
    }
    if (isSignup && name.trim().length < 2) {
      setError("Indique o seu nome.");
      return;
    }

    setPending(true);
    try {
      if (isSignup) await createAccountAndSignIn(name, email, password);
      else await signInWithEmail(email, password);
      router.replace("/");
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : "Não foi possível concluir a operação.");
    } finally {
      setPending(false);
    }
  };

  return (
    <main className="auth-layout">
      <section className="auth-brand-panel">
        <Link className="auth-brand" href="/login" aria-label="Kima Finance">
          <span className="brand-mark">k</span>
          <span>kima<span className="brand-light">finance</span></span>
        </Link>
        <div className="auth-brand-copy">
          <span className="auth-eyebrow">GESTÃO FINANCEIRA PARA EMPRESAS</span>
          <h1>Clareza para decidir.<br />Controlo para crescer.</h1>
          <p>Organize a tesouraria e a contabilidade da sua empresa num só lugar.</p>
          <div className="auth-benefits">
            <span><i>✓</i> Financeiro e contabilidade sincronizados</span>
            <span><i>✓</i> Relatórios prontos para apoiar decisões</span>
            <span><i>✓</i> Feito para empresas angolanas</span>
          </div>
          <AuthIllustration />
        </div>
        <div className="auth-brand-footer">Kima Finance <span>·</span> Gestão financeira</div>
      </section>

      <section className="auth-content">
        <div className="auth-card">
          <div className="auth-card-heading">
            <span className="auth-card-icon">{recoveryMode ? "✉" : isSignup ? "＋" : "↗"}</span>
            <span className="auth-eyebrow">{recoveryMode ? "RECUPERAR ACESSO" : isSignup ? "COMECE AGORA" : "BEM-VINDO DE VOLTA"}</span>
            <h2>{recoveryMode ? "Recuperar palavra-passe" : isSignup ? "Criar conta" : "Iniciar sessão"}</h2>
            <p>{recoveryMode ? "Indique o seu e-mail para receber o link de redefinição." : isSignup ? "Preencha os dados para criar a sua conta." : "Aceda ao espaço financeiro da sua empresa."}</p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            {isSignup && !recoveryMode && (
              <label className="auth-field">Nome completo
                <input autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex.: Joana Manuel" required minLength={2} />
              </label>
            )}
            <label className="auth-field">E-mail
              <input autoComplete="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="nome@empresa.ao" required />
            </label>
            {!recoveryMode && (
              <label className="auth-field">Palavra-passe
                <span className="auth-password-field">
                  <input autoComplete={isSignup ? "new-password" : "current-password"} type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Mínimo de 8 caracteres" required minLength={8} />
                  <button type="button" className="auth-password-toggle" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Ocultar palavra-passe" : "Mostrar palavra-passe"} aria-pressed={showPassword} title={showPassword ? "Ocultar palavra-passe" : "Mostrar palavra-passe"}>
                    <PasswordVisibilityIcon visible={showPassword} />
                  </button>
                </span>
              </label>
            )}
            {isSignup && !recoveryMode && (
              <label className="auth-field">Confirmar palavra-passe
                <span className="auth-password-field">
                  <input autoComplete="new-password" type={showConfirmPassword ? "text" : "password"} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Repita a palavra-passe" required minLength={8} />
                  <button type="button" className="auth-password-toggle" onClick={() => setShowConfirmPassword((visible) => !visible)} aria-label={showConfirmPassword ? "Ocultar palavra-passe" : "Mostrar palavra-passe"} aria-pressed={showConfirmPassword} title={showConfirmPassword ? "Ocultar palavra-passe" : "Mostrar palavra-passe"}>
                    <PasswordVisibilityIcon visible={showConfirmPassword} />
                  </button>
                </span>
              </label>
            )}
            {!isSignup && !recoveryMode && (
              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "-4px" }}>
                <button
                  type="button"
                  className="text-button"
                  onClick={() => {
                    setRecoveryMode(true);
                    setError("");
                    setNotice("");
                  }}
                >
                  Esqueceu a palavra-passe?
                </button>
              </div>
            )}
            {error && <p className="auth-error" role="alert">{error}</p>}
            {notice && <p className="auth-demo-notice" role="status">{notice}</p>}
            <button className="auth-submit" type="submit" disabled={pending}>
              {pending ? "A processar..." : recoveryMode ? "Enviar link de recuperação" : isSignup ? "Criar conta" : "Entrar"}
              <span aria-hidden="true">→</span>
            </button>
          </form>

          {recoveryMode ? (
            <p className="auth-switch">
              Lembrou-se da palavra-passe?{" "}
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  setRecoveryMode(false);
                  setError("");
                  setNotice("");
                }}
              >
                Voltar ao login
              </button>
            </p>
          ) : (
            <p className="auth-switch">
              {isSignup ? "Já tem uma conta?" : "Ainda não tem uma conta?"}{" "}
              <Link href={isSignup ? "/login" : "/signup"}>{isSignup ? "Iniciar sessão" : "Criar conta"}</Link>
            </p>
          )}
        </div>
        <p className="auth-legal">© 2026 Kima Finance <span>·</span> Gestão financeira simplificada</p>
      </section>
    </main>
  );
}
