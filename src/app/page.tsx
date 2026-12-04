"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    turnstile?: {
      render: (container: string | HTMLElement, options: {
        sitekey: string;
        callback: (token: string) => void;
        "expired-callback"?: () => void;
        "error-callback"?: (errorCode: string) => void;
        theme?: "light" | "dark" | "auto";
      }) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

type Notice = { kind: "success" | "error"; text: string } | null;

export default function Home() {
  const [conceptTwo, setConceptTwo] = useState(false);
  const [conceptThree, setConceptThree] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaStatus, setCaptchaStatus] = useState(
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
      ? "Carregando verificação de segurança..."
      : "Verificação indisponível: a chave pública do Turnstile não está configurada.",
  );
  const [notice, setNotice] = useState<Notice>(null);
  const [loading, setLoading] = useState(false);
  const widgetId = useRef<string | null>(null);

  /* eslint-disable react-hooks/set-state-in-effect -- read optional visual preview query after hydration to avoid server/client mismatch. */
  useEffect(() => {
    const visual = new URLSearchParams(window.location.search).get("visual");
    setConceptTwo(visual === "2");
    setConceptThree(visual === "3");
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    if (!siteKey) return;

    let attempts = 0;
    let timer: number | undefined;
    let cancelled = false;
    const mount = () => {
      if (cancelled) return;
      if (!window.turnstile) {
        attempts += 1;
        if (attempts < 120) {
          timer = window.setTimeout(mount, 250);
        } else {
          setCaptchaStatus("Não foi possível carregar a verificação. Confira sua conexão e permita challenges.cloudflare.com.");
        }
        return;
      }

      const target = document.getElementById("turnstile-widget");
      if (!target || widgetId.current) return;
      try {
        widgetId.current = window.turnstile.render(target, {
          sitekey: siteKey,
          theme: "light",
          callback: (token) => {
            setCaptchaToken(token);
            setCaptchaStatus("Verificação concluída.");
          },
          "expired-callback": () => {
            setCaptchaToken("");
            setCaptchaStatus("A verificação expirou. Conclua-a novamente.");
          },
          "error-callback": (errorCode) => {
            setCaptchaToken("");
            setCaptchaStatus(`Falha na verificação (código ${errorCode}). Verifique se este domínio está autorizado no widget Cloudflare.`);
          },
        });
      } catch {
        window.setTimeout(() => {
          setCaptchaStatus("O widget de segurança não pôde ser iniciado. Verifique a Site Key e os domínios autorizados no Cloudflare.");
        }, 0);
      }
    };

    mount();
    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
      if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current);
      widgetId.current = null;
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setNotice(null);
    if (!captchaToken) {
      setNotice({ kind: "error", text: "Conclua a verificação de segurança antes de enviar." });
      return;
    }

    const form = new FormData(event.currentTarget);
    const endpoint = process.env.NEXT_PUBLIC_REGISTRATION_FUNCTION_URL;
    const apiKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!endpoint || !apiKey) {
      setNotice({ kind: "error", text: "O formulário ainda está em configuração. Tente novamente em breve." });
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: apiKey },
        body: JSON.stringify({
          full_name: form.get("full_name"),
          email: form.get("email"),
          phone: form.get("phone"),
          years_in_ministry: form.get("years_in_ministry"),
          ministry_summary: form.get("ministry_summary"),
          captcha_token: captchaToken,
          privacy_accepted: form.get("privacy_accepted") === "on",
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Não foi possível enviar sua solicitação.");
      setNotice({ kind: "success", text: result.message ?? "Solicitação recebida." });
      formElement.reset();
      setCaptchaToken("");
      if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current);
    } catch (error) {
      setNotice({
        kind: "error",
        text: error instanceof Error ? error.message : "Falha de comunicação. Tente novamente.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className={`page-shell${conceptTwo ? " concept-two" : ""}${conceptThree ? " concept-three" : ""}`}>
      <header className="topbar public-topbar">
        <a className="brand" href="#inicio" aria-label="Escuta Missionária - início">
          <span className="brand-mark">E</span>
          <span>ESCUTA MISSIONÁRIA</span>
        </a>
        <nav className="public-nav" aria-label="Navegação principal">
          <a className="top-link" href="#projeto">O projeto</a>
          <a className="top-link" href="#como-funciona">Como funciona</a>
          <a className="top-link" href="#participar">Participar</a>
          <a className="top-link nav-login" href="/login">Área restrita</a>
        </nav>
      </header>

      <section className="hero public-hero" id="inicio">
        <div className="hero-inner public-hero-inner">
          <div>
            <div className="eyebrow">Cuidado • Escuta • Conexão</div>
            <h1>Escutar também é uma forma de cuidar.</h1>
            <p>
              Uma iniciativa independente para ouvir histórias, compreender desafios e
              acompanhar a realidade de missionários brasileiros — valorizando quem também
              precisa ser cuidado.
            </p>
            <div className="hero-actions">
              <a className="hero-primary" href="#projeto">Conheça o projeto</a>
              <a className="hero-secondary" href="#participar">Quero participar</a>
            </div>
          </div>
          <div className="hero-visual">
            <img
              className="hero-portrait"
              src="https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1100&q=85"
              alt="Grupo de pessoas reunidas em um momento de convivência"
            />
            <div className="hero-note">
              <span className="hero-note-label">Uma lembrança que nos inspira</span>
              “Cuidar de jardins desconhecidos também faz parte da missão.”
            </div>
            <span className="hero-color-shape hero-color-shape-one" aria-hidden="true" />
            <span className="hero-color-shape hero-color-shape-two" aria-hidden="true" />
          </div>
        </div>
      </section>

      <section className="culture-strip" aria-label="Culturas, pessoas e comunidades">
        <div className="culture-strip-inner">
          <div className="culture-intro">
            <span className="culture-kicker">Muitas culturas. Um só chamado ao cuidado.</span>
            <p>O mundo é feito de histórias, rostos, línguas e formas diferentes de viver. Cada pessoa importa.</p>
          </div>
          <div className="culture-gallery">
            <figure className="culture-image culture-image-wide">
              <img src="https://www.guatemala.com/fotos/2022/07/Color-de-los-hilos-de-textiles-mayas-de-Guatemala.jpg" alt="Artesãs maias e tecidos tradicionais coloridos da Guatemala" loading="lazy" />
              <figcaption>Saberes e culturas</figcaption>
            </figure>
            <figure className="culture-image culture-image-tall">
              <img src="https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=900&q=85" alt="Pessoas reunidas em uma atividade comunitária" loading="lazy" />
              <figcaption>Comunidade e encontro</figcaption>
            </figure>
            <figure className="culture-image culture-image-small">
              <img src="https://images.unsplash.com/photo-1531206715517-5c0ba140b2b8?auto=format&fit=crop&w=900&q=85" alt="Grupo colaborando e compartilhando experiências" loading="lazy" />
              <figcaption>Serviço e conexão</figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section className="public-section project-section" id="projeto">
        <div className="public-section-inner project-grid">
          <div>
            <div className="eyebrow section-eyebrow">O projeto</div>
            <h2>Por trás de cada missão, existe uma história que merece ser ouvida.</h2>
          </div>
          <div className="section-copy">
            <p>
              A Escuta Missionária é uma iniciativa independente de acolhimento,
              escuta e acompanhamento. Queremos abrir espaço para que missionários
              compartilhem sua caminhada, suas experiências e os desafios que fazem
              parte do serviço missionário.
            </p>
            <p>
              Não somos uma agência de envio nem um órgão de fiscalização. Nosso
              propósito é compreender, valorizar e contribuir para uma cultura de
              cuidado com quem serve em diferentes contextos.
            </p>
          </div>
        </div>
      </section>

      <section className="public-section identity-section" aria-labelledby="identity-heading">
        <div className="public-section-inner">
          <div className="section-heading centered">
            <div className="eyebrow section-eyebrow">Nossa identidade</div>
            <h2 id="identity-heading">O que nos move</h2>
          </div>
          <div className="identity-cards">
            <article className="identity-card">
              <span className="identity-number">01</span>
              <h3>Missão</h3>
              <p>Acolher e compreender a realidade de missionários brasileiros por meio da escuta, do acompanhamento e da conexão.</p>
            </article>
            <article className="identity-card">
              <span className="identity-number">02</span>
              <h3>Visão</h3>
              <p>Contribuir para uma cultura missionária em que o cuidado com quem serve seja parte essencial da caminhada.</p>
            </article>
            <article className="identity-card">
              <span className="identity-number">03</span>
              <h3>Valores</h3>
              <p>Respeito, confidencialidade, acolhimento, transparência, serviço e compromisso com a dignidade de cada pessoa.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="public-section process-section" id="como-funciona">
        <div className="public-section-inner">
          <div className="section-heading">
            <div className="eyebrow section-eyebrow">Como funciona</div>
            <h2>Uma caminhada de escuta e acompanhamento</h2>
            <p>Um processo simples, cuidadoso e construído a partir da realidade de cada missionário.</p>
          </div>
          <div className="process-grid">
            <article className="process-step">
              <span>01</span><h3>Compartilhar</h3>
              <p>O missionário apresenta sua trajetória e um pouco do contexto em que atua.</p>
            </article>
            <article className="process-step">
              <span>02</span><h3>Ser ouvido</h3>
              <p>As informações ajudam a compreender experiências, desafios e necessidades.</p>
            </article>
            <article className="process-step">
              <span>03</span><h3>Acompanhar</h3>
              <p>Registros periódicos permitem acompanhar a caminhada ao longo do tempo.</p>
            </article>
            <article className="process-step">
              <span>04</span><h3>Conectar</h3>
              <p>Quando apropriado, a iniciativa busca aproximar pessoas e redes de apoio.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="public-section participation-section" id="participar">
        <div className="public-section-inner participation-grid">
          <div>
            <div className="eyebrow">Faça parte</div>
            <h2>Há diferentes formas de caminhar junto.</h2>
            <p>Conheça a iniciativa, compartilhe com sua comunidade ou, se você é missionário, envie um pedido para participar.</p>
          </div>
          <div className="participation-actions">
            <a className="participation-link" href="#solicitar-acesso">
              <span><strong>Sou missionário</strong><small>Solicitar participação na plataforma</small></span><span aria-hidden="true">↗</span>
            </a>
            <a className="participation-link" href="#colaborar">
              <span><strong>Sou igreja ou apoiador</strong><small>Conhecer formas de caminhar junto</small></span><span aria-hidden="true">↗</span>
            </a>
            <a className="participation-link" href="#projeto">
              <span><strong>Quero conhecer melhor</strong><small>Entender a iniciativa e seus princípios</small></span><span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
      </section>

      <section className="public-section collaboration-section" id="colaborar">
        <div className="public-section-inner project-grid">
          <div>
            <div className="eyebrow section-eyebrow">Igrejas e apoiadores</div>
            <h2>O cuidado missionário também se fortalece em comunidade.</h2>
          </div>
          <div className="section-copy">
            <p>
              Igrejas, comunidades e pessoas que desejam apoiar podem ajudar a tornar
              a iniciativa conhecida, compartilhar a proposta e contribuir para uma
              cultura de cuidado com missionários.
            </p>
            <p>
              A Escuta Missionária está em fase de desenvolvimento. As formas de
              colaboração e os canais oficiais de contato serão apresentados quando
              estiverem definidos.
            </p>
            <a className="hero-secondary" href="#projeto">Conhecer o projeto</a>
          </div>
        </div>
      </section>

      <section className="public-section privacy-section">
        <div className="public-section-inner privacy-message">
          <div className="privacy-symbol" aria-hidden="true">♡</div>
          <div>
            <div className="eyebrow section-eyebrow">Cuidado e responsabilidade</div>
            <h2>Escuta com respeito. Informação com responsabilidade.</h2>
            <p>Relatos e dados pessoais são tratados como informações privadas. A participação não significa autorização para publicar histórias ou compartilhar informações identificáveis.</p>
            <a href="/privacidade">Leia o Aviso de Privacidade →</a>
          </div>
        </div>
      </section>

      <section className="public-section registration-section" id="solicitar-acesso">
        <div className="registration-card">
          <div className="eyebrow" style={{ color: "var(--gold)" }}>Primeiro contato</div>
          <h2>Vamos nos conhecer?</h2>
          <p className="card-intro">
            Este é um pedido inicial de participação. Nossa equipe analisará as informações e,
            se aprovado, enviará um convite individual por e-mail. O envio não cria uma conta automaticamente.
          </p>

          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="full_name">Nome completo *</label>
                <input id="full_name" name="full_name" autoComplete="name" required minLength={2} maxLength={160} />
              </div>
              <div className="field">
                <label htmlFor="email">E-mail *</label>
                <input id="email" name="email" type="email" autoComplete="email" required maxLength={254} />
              </div>
              <div className="field">
                <label htmlFor="phone">Telefone (opcional)</label>
                <input id="phone" name="phone" type="tel" autoComplete="tel" maxLength={40} />
              </div>
              <div className="field">
                <label htmlFor="years_in_ministry">Anos de atuação missionária</label>
                <input id="years_in_ministry" name="years_in_ministry" type="number" min={0} max={80} />
              </div>
              <div className="field full">
                <label htmlFor="ministry_summary">Conte um pouco sobre sua atuação *</label>
                <textarea id="ministry_summary" name="ministry_summary" required minLength={10} maxLength={5000}
                  placeholder="Conte, de forma geral, o foco do seu trabalho missionário e há quanto tempo atua. Não identifique pessoas, locais sensíveis ou comunidades vulneráveis." />
                <span className="hint">Não inclua informações que possam colocar pessoas ou comunidades em risco.</span>
              </div>
              <div className="field full">
                <label className="consent-label">
                  <input type="checkbox" name="privacy_accepted" required />
                  <span>Li e concordo com o uso dos dados para análise desta solicitação e contato sobre a plataforma. Consulte o <a href="/privacidade" target="_blank" rel="noreferrer">Aviso de Privacidade</a>. *</span>
                </label>
              </div>
              <div className="field full">
                <label>Verificação de segurança *</label>
                <div id="turnstile-widget" className="turnstile-slot" />
                <span className="hint" role="status" aria-live="polite">{captchaStatus}</span>
              </div>
              <div className="field full">
                <button className="submit-button" type="submit" disabled={loading}>
                  {loading ? "Enviando..." : "Enviar solicitação"}
                </button>
              </div>
            </div>
            {notice && <div role="status" className={`notice ${notice.kind}`}>{notice.text}</div>}
          </form>

          <div className="privacy-note">
            <strong>Privacidade e cuidado.</strong> Suas informações serão usadas para analisar
            esta solicitação e estabelecer contato sobre a plataforma. Não publicaremos seu nome,
            história ou dados sem consentimento específico. Os direitos de acesso, correção e exclusão serão atendidos por canal oficial, que será informado na versão definitiva do Aviso de Privacidade.
          </div>
        </div>
      </section>

      <footer className="public-footer" id="contato">
        <div className="public-footer-inner">
          <a className="brand footer-brand" href="#inicio"><span className="brand-mark">E</span><span>ESCUTA MISSIONÁRIA</span></a>
          <p>Uma iniciativa independente de escuta, cuidado e conexão.</p>
          <div className="footer-links"><a href="/privacidade">Privacidade</a><a href="/login">Área restrita</a><a href="#inicio">Voltar ao início ↑</a></div>
        </div>
      </footer>
    </main>
  );
}
