"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { asset, mediaSrc as safeSrc } from "../lib/asset";
import { seed } from "../lib/seed";
import InspectGallery from "./InspectGallery";

const NAV = [
  ["finca", "La finca", "The farm"],
  ["proceso", "Proceso", "Process"],
  ["variedades", "Variedades", "Varieties"],
  ["lotes", "Lotes", "Lots"],
  ["galeria", "Galería", "Gallery"],
  ["contacto", "Contacto", "Contact"],
];

const CATS = [
  ["todas", "Todas", "All"],
  ["finca", "Finca", "Farm"],
  ["cosecha", "Cosecha", "Harvest"],
  ["proceso", "Proceso", "Process"],
  ["gente", "Gente", "People"],
];

const STATUS = {
  consulta: ["Bajo consulta", "On request"],
  disponible: ["Disponible", "Available"],
  reservado: ["Reservado", "Reserved"],
  agotado: ["Agotado", "Sold out"],
};

const TICKER = ["Bourbón", "Caturra", "Geisha", "Pache rojo", "Lavado", "Secado al sol", "1,920 msnm", "Chivacabé", "Huehuetenango"];

function tx(value, lang) {
  if (!value) return "";
  if (typeof value === "string") return value;
  return value[lang] || value.es || "";
}

function lotLine(lot, lang) {
  const process = typeof lot.process === "object" ? tx(lot.process, lang) : lang === "en" && lot.process === "Lavado tradicional" ? "Traditional washed" : lot.process;
  const harvest = typeof lot.harvest === "object" ? tx(lot.harvest, lang) : lang === "en" && lot.harvest === "Cosecha en finca" ? "Current harvest" : lot.harvest;
  return [process, harvest, lot.qq ? `${lot.qq} qq` : "", lot.price].filter(Boolean).join(" · ");
}

function copy(value, lang, fallback) {
  const text = tx(value, lang);
  return text || fallback;
}

function Paragraphs({ text }) {
  return String(text || "")
    .split(/\n+/)
    .filter(Boolean)
    .map((paragraph, index) => <p key={index}>{paragraph}</p>);
}

function Title({ text, className }) {
  const parts = String(text || "").split("\n");
  return (
    <h2 className={className}>
      {parts[0]}
      {parts[1] ? (
        <>
          <br />
          <em>{parts.slice(1).join(" ")}</em>
        </>
      ) : null}
    </h2>
  );
}

export default function Landing() {
  const [data, setData] = useState(seed);
  const [lang, setLang] = useState("es");
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const [slide, setSlide] = useState(0);
  const [filter, setFilter] = useState("todas");
  const [lightbox, setLightbox] = useState(-1);
  const [statsOn, setStatsOn] = useState(false);
  const [progress, setProgress] = useState(0);
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState("");
  const [interest, setInterest] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [curtain, setCurtain] = useState("play");
  const curtainTimers = useRef([]);
  const en = lang === "en";

  useEffect(() => {
    const saved = localStorage.getItem("naranjo-lang");
    if (saved === "en" || saved === "es") setLang(saved);
    fetch("/api/content", { cache: "no-store" })
      .then((response) => response.json())
      .then((json) => {
        if (json?.hero) setData(json);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    document.documentElement.lang = en ? "en" : "es";
    localStorage.setItem("naranjo-lang", lang);
  }, [lang, en]);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setCurtain("done");
      return undefined;
    }
    const leave = setTimeout(() => setCurtain("leave"), 1600);
    const done = setTimeout(() => setCurtain("done"), 2800);
    curtainTimers.current = [leave, done];
    return () => curtainTimers.current.forEach(clearTimeout);
  }, []);

  function skipCurtain() {
    curtainTimers.current.forEach(clearTimeout);
    setCurtain("leave");
    curtainTimers.current = [setTimeout(() => setCurtain("done"), 1000)];
  }

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(pointer: fine)").matches;
    if (reduce) return undefined;
    const root = document.documentElement;
    if (fine) root.classList.add("has-cursor");
    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;
    let cx = mx;
    let cy = my;
    let frame = 0;

    const onMove = (event) => {
      mx = event.clientX;
      my = event.clientY;
      root.classList.toggle("cursor-hot", Boolean(event.target.closest?.("a, button")));
      const hero = document.querySelector(".hero");
      if (hero) {
        const box = hero.getBoundingClientRect();
        hero.style.setProperty("--mx", String((event.clientX - box.left) / box.width - 0.5));
        hero.style.setProperty("--my", String((event.clientY - box.top) / box.height - 0.5));
      }
      document.querySelectorAll(".tilting").forEach((node) => {
        node.classList.remove("tilting");
        node.style.transform = "";
      });
      const card = event.target.closest?.(".lot, .cards article");
      if (card && fine) {
        const box = card.getBoundingClientRect();
        const dx = (event.clientX - box.left) / box.width - 0.5;
        const dy = (event.clientY - box.top) / box.height - 0.5;
        card.classList.add("tilting");
        card.style.transform = `perspective(900px) rotateY(${(dx * 7).toFixed(2)}deg) rotateX(${(-dy * 7).toFixed(2)}deg) translateY(-6px)`;
      }
    };

    const tick = () => {
      cx += (mx - cx) * 0.16;
      cy += (my - cy) * 0.16;
      root.style.setProperty("--cx", `${cx}px`);
      root.style.setProperty("--cy", `${cy}px`);
      document.querySelectorAll("[data-parallax]").forEach((node) => {
        const speed = Number(node.dataset.parallax) || 0.12;
        const box = node.getBoundingClientRect();
        const center = box.top + box.height / 2 - window.innerHeight / 2;
        node.style.transform = `translate3d(0, ${(-center * speed).toFixed(1)}px, 0) scale(1.16)`;
      });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("mousemove", onMove);
      root.classList.remove("has-cursor", "cursor-hot");
    };
  }, [data, lang]);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
      const height = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(height > 0 ? (window.scrollY / height) * 100 : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const nodes = document.querySelectorAll(".reveal");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add("in");
        });
      },
      { threshold: 0.16 }
    );
    nodes.forEach((node) => observer.observe(node));
    const stats = document.querySelector("#cifras");
    const statsObserver = new IntersectionObserver(
      (entries) => entries.forEach((entry) => entry.isIntersecting && setStatsOn(true)),
      { threshold: 0.4 }
    );
    if (stats) statsObserver.observe(stats);
    return () => {
      observer.disconnect();
      statsObserver.disconnect();
    };
  }, [data, lang]);

  const slides = useMemo(() => {
    const visible = (data.gallery || []).filter((item) => item.visible !== false && safeSrc(item.src));
    const featured = visible.filter((item) => item.featured);
    return (featured.length ? featured : visible).slice(0, 4);
  }, [data]);

  useEffect(() => {
    if (slides.length < 2) return undefined;
    const timer = setInterval(() => setSlide((current) => (current + 1) % slides.length), 7000);
    return () => clearInterval(timer);
  }, [slides.length]);

  useEffect(() => {
    document.body.style.overflow = menu || lightbox >= 0 || curtain !== "done" ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menu, lightbox, curtain]);

  const gallery = (data.gallery || []).filter((item) => item.visible !== false && safeSrc(item.src));
  const navItems = data.nav?.length ? data.nav : NAV.map(([id, es, english]) => ({ id, es, en: english }));
  const ticker = data.ticker?.length ? data.ticker : TICKER;
  const categories = data.categories?.length ? data.categories : CATS.slice(1).map(([id, es, english]) => ({ id, es, en: english }));
  const shown = gallery.filter((item) => filter === "todas" || item.category === filter);
  const lots = (data.lots || []).filter((item) => item.visible !== false);
  const whatsapp = String(data.contact?.whatsapp || "").replace(/\D/g, "");
  const waText = encodeURIComponent(
    en
      ? "Hello, El Naranjo Farm. I would like to know about your coffee."
      : "Hola, Finca El Naranjo. Quiero información sobre el café."
  );

  function jump(id) {
    setMenu(false);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function askLot(name) {
    setInterest(name);
    jump("contacto");
  }

  async function onSubmit(event) {
    event.preventDefault();
    if (honeypot) {
      setSent(true);
      return;
    }
    const form = new FormData(event.currentTarget);
    setSending(true);
    setFormError("");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.get("name"),
          company: form.get("company"),
          country: form.get("country"),
          email: form.get("email"),
          phone: form.get("phone"),
          lot: form.get("lot"),
          message: form.get("message"),
        }),
      });
      if (response.status === 404 || response.status === 405) {
        setFormError(en ? "The message could not be sent. Please use WhatsApp." : "No se pudo enviar. Escríbenos por WhatsApp.");
        setSending(false);
        return;
      }
      if (!response.ok) {
        setFormError(en ? "Check the name, the message, and the email." : "Revisa el nombre, el mensaje y el correo.");
        setSending(false);
        return;
      }
      setSent(true);
    } catch {
      setFormError(en ? "The message could not be sent. Please use WhatsApp." : "No se pudo enviar. Escríbenos por WhatsApp.");
    }
    setSending(false);
  }

  useEffect(() => {
    function onKey(event) {
      if (lightbox < 0) return;
      if (event.key === "Escape") setLightbox(-1);
      if (event.key === "ArrowRight") setLightbox((index) => (index + 1) % shown.length);
      if (event.key === "ArrowLeft") setLightbox((index) => (index - 1 + shown.length) % shown.length);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox, shown.length]);

  const heroTitle = tx(data.hero?.title, lang).split("\n");

  return (
    <>
      <div className="grain" aria-hidden="true" />
      <div className="cursor" aria-hidden="true" />
      <div className="cursor-dot" aria-hidden="true" />
      {curtain !== "done" ? (
        <div className={`curtain ${curtain === "leave" ? "out" : ""}`}>
          <div className="curtain-panel left" />
          <div className="curtain-panel right" />
          <div className="curtain-mark">
            <img src={asset("/media/logo.png")} alt="" />
            <strong>El Naranjo</strong>
            <span>Huehuetenango · 1,920 msnm</span>
          </div>
          <button type="button" className="curtain-skip" onClick={skipCurtain}>
            {en ? "Enter" : "Entrar"}
          </button>
        </div>
      ) : null}
      <div className="progress" style={{ width: `${progress}%` }} />
      <header className={`nav ${scrolled || menu ? "scrolled" : ""} ${menu ? "open" : ""}`}>
        <a className="brand" href="#inicio" onClick={() => setMenu(false)}>
          <img src={asset("/media/logo.png")} alt="El Naranjo Farm" />
          <span>
            <strong>El Naranjo</strong>
            <small>Huehuetenango</small>
          </span>
        </a>
        <nav className="nav-links">
          {navItems.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={(event) => {
                event.preventDefault();
                jump(item.id);
              }}
            >
              {en ? item.en : item.es}
            </a>
          ))}
        </nav>
        <div className="nav-tools">
          <div className="lang" role="group" aria-label={en ? "Language" : "Idioma"}>
            <button className={!en ? "on" : ""} type="button" onClick={() => setLang("es")}>
              ES
            </button>
            <button className={en ? "on" : ""} type="button" onClick={() => setLang("en")}>
              EN
            </button>
          </div>
          <a className="btn nav-cta" href={whatsapp ? `https://wa.me/${whatsapp}?text=${waText}` : "#contacto"}>
            WhatsApp
          </a>
          <button className="menu-btn" type="button" aria-label={en ? "Menu" : "Menú"} onClick={() => setMenu((open) => !open)}>
            <span />
          </button>
        </div>
      </header>

      <main id="inicio" className={curtain === "play" ? "" : "landed"}>
        <section className="hero" aria-label={en ? "Introduction" : "Inicio"}>
          {slides.map((item, index) => (
            <div className={`hero-slide ${index === slide % slides.length ? "on" : ""}`} key={item.id || item.src}>
              <div className="hero-parallax">
                <img src={safeSrc(item.src)} alt="" />
              </div>
            </div>
          ))}
          <div className="hero-glow" aria-hidden="true" />
          <div className="hero-ghost" aria-hidden="true">NARANJO</div>
          <div className="hero-shade" />
          <div className="hero-copy">
            <p className="hero-kicker">{tx(data.hero?.kicker, lang)}</p>
            <h1>
              {heroTitle[0]}
              {heroTitle[1] ? (
                <>
                  <br />
                  <em>{heroTitle.slice(1).join(" ")}</em>
                </>
              ) : null}
            </h1>
            <p className="hero-sub">{tx(data.hero?.subtitle, lang)}</p>
            <div className="hero-actions">
              <button className="btn" type="button" onClick={() => jump("lotes")}>
                {copy(data.headings?.heroLots, lang, en ? "See the lots" : "Ver lotes")}
              </button>
              <button className="btn ghost" type="button" onClick={() => jump("contacto")}>
                {copy(data.headings?.heroWrite, lang, en ? "Write to the farm" : "Escribir a la finca")}
              </button>
            </div>
            {slides.length > 1 ? (
              <div className="dots">
                {slides.map((item, index) => (
                  <button key={item.id || index} className={index === slide % slides.length ? "on" : ""} type="button" aria-label={`${index + 1}`} onClick={() => setSlide(index)} />
                ))}
              </div>
            ) : null}
          </div>
        </section>

        <div className="marquee" aria-hidden="true">
          <div className="marquee-track">
            {[...ticker, ...ticker].map((item, index) => (
              <span key={`${item}-${index}`}>
                {item}
                <i>·</i>
              </span>
            ))}
          </div>
        </div>
        <div className="marquee marquee-big" aria-hidden="true">
          <div className="marquee-track reverse">
            {[...ticker, ...ticker].map((item, index) => (
              <span key={`b-${item}-${index}`}>{item}</span>
            ))}
          </div>
        </div>

        <div className="stats" id="cifras">
          {(data.stats || []).map((stat) => (
            <article key={tx(stat.label, "es")}>
              <Count value={stat.value} suffix={stat.suffix} active={statsOn} lang={lang} />
              <span>{tx(stat.label, lang)}</span>
            </article>
          ))}
        </div>

        <section id="finca">
          <div className="wrap story">
            <div className="story-photo reveal reveal-clip">
              <img data-parallax="0.14" src={safeSrc(data.about?.image) || asset("/media/founder.jpg")} alt={en ? "The farm" : "La finca"} />
              <div className="photo-cap">{tx(data.contact?.location, lang)}</div>
            </div>
            <div className="reveal">
              <p className="eyebrow">{tx(data.about?.eyebrow, lang)}</p>
              <Title text={tx(data.about?.title, lang)} />
              <div className="prose">
                <Paragraphs text={tx(data.about?.body, lang)} />
              </div>
            </div>
          </div>
        </section>

        <section className="climate" id="microclima">
          <img data-parallax="0.18" src={safeSrc(data.climate?.image) || asset("/media/slope.jpg")} alt="" />
          <div className="shade" />
          <div className="wrap">
            <p className="eyebrow">{tx(data.climate?.eyebrow, lang)}</p>
            <blockquote>{tx(data.climate?.quote, lang)}</blockquote>
            <p>{tx(data.climate?.text, lang)}</p>
          </div>
        </section>

        <section className="band" id="proceso">
          <div className="wrap process">
            <div className="process-photo reveal">
              <img src={safeSrc(data.process?.image) || asset("/media/drying.jpg")} alt={en ? "Coffee drying on raised beds" : "Café secándose en camas elevadas"} />
            </div>
            <div>
              <p className="eyebrow">{tx(data.process?.eyebrow, lang)}</p>
              <Title text={tx(data.process?.title, lang)} />
              <p>{tx(data.process?.intro, lang)}</p>
              <div className="steps">
                {(data.process?.steps || []).map((step, index) => (
                  <article className="step reveal" key={tx(step.title, "es")}>
                    <b>{String(index + 1).padStart(2, "0")}</b>
                    <div>
                      <h3>{tx(step.title, lang)}</h3>
                      <p>{tx(step.text, lang)}</p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="gente">
          <div className="wrap">
            <div className="people-head reveal">
              <p className="eyebrow">{tx(data.people?.eyebrow, lang)}</p>
              <Title text={tx(data.people?.title, lang)} />
              <p>{tx(data.people?.intro, lang)}</p>
            </div>
            <div className="cards">
              {(data.people?.cards || []).map((card) => (
                <article className="reveal" key={tx(card.title, "es")}>
                  <img src={safeSrc(card.image)} alt={tx(card.title, lang)} />
                  <div>
                    <h3>{tx(card.title, lang)}</h3>
                    <p>{tx(card.text, lang)}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="variedades">
          <div className="wrap">
            <div className="reveal">
              <p className="eyebrow">{copy(data.headings?.varieties?.eyebrow, lang, en ? "In the grove" : "En el cafetal")}</p>
              <h2>{copy(data.headings?.varieties?.title, lang, en ? "Varieties grown on the farm." : "Variedades que crecen en la finca.")}</h2>
            </div>
            <div className="variety-grid">
              {(data.varieties || []).map((variety, index) => (
                <article className="reveal" key={variety.name}>
                  <em>0{index + 1}</em>
                  <h3>{variety.name}</h3>
                  <p>{tx(variety.text, lang)}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="band" id="lotes">
          <div className="wrap">
            <div className="lots-head reveal">
              <div>
                <p className="eyebrow">{copy(data.headings?.lots?.eyebrow, lang, en ? "For roasters and buyers" : "Para tostadores y compradores")}</p>
                <h2>{copy(data.headings?.lots?.title, lang, en ? "Lots from the farm." : "Lotes de la finca.")}</h2>
              </div>
              <p>
                {copy(
                  data.headings?.lots?.intro,
                  lang,
                  en
                    ? "Offers for Guatemala and for buyers abroad. Volume and price are confirmed with the farm when a lot is published."
                    : "Oferta para Guatemala y para compradores en el exterior. El volumen y el precio se confirman con la finca cuando el lote está publicado."
                )}
              </p>
            </div>
            {lots.length ? (
              <div className="lot-grid">
                {lots.map((lot) => {
                  const status = data.statuses?.[lot.status] || data.statuses?.consulta;
                  const fallback = STATUS[lot.status] || STATUS.consulta;
                  const label = status ? tx(status, lang) : en ? fallback[1] : fallback[0];
                  return (
                    <article className="lot reveal" key={lot.id}>
                      <header>
                        <span className={`pill ${lot.status || "consulta"}`}>{label}</span>
                        {lot.code ? <span className="meta">{lot.code}</span> : null}
                      </header>
                      <h3>{lot.variety}</h3>
                      <p className="meta">{lotLine(lot, lang)}</p>
                      <p className="notes">{tx(lot.notes, lang)}</p>
                      <button className="btn dark" type="button" onClick={() => askLot(lot.variety)}>
                        {copy(data.headings?.lots?.ask, lang, en ? "Ask about this lot" : "Consultar este lote")}
                      </button>
                    </article>
                  );
                })}
              </div>
            ) : (
              <p>{copy(data.headings?.lots?.empty, lang, en ? "The farm has not published lots yet. Write to us and we will share the current offer." : "La finca todavía no publica lotes. Escríbenos y te compartimos la oferta vigente.")}</p>
            )}
          </div>
        </section>

        <section id="galeria">
          <div className="wrap">
            <div className="reveal">
              <p className="eyebrow">{copy(data.headings?.gallery?.eyebrow, lang, en ? "The farm, in pictures" : "La finca, en fotos")}</p>
              <h2>{copy(data.headings?.gallery?.title, lang, en ? "Chivacabé, up close." : "Chivacabé, de cerca.")}</h2>
            </div>
            <div className="filters">
              {[{ id: "todas", es: "Todas", en: "All" }, ...categories].filter((item) => item.id === "todas" || gallery.some((photo) => photo.category === item.id)).map((item) => (
                <button key={item.id} className={filter === item.id ? "on" : ""} type="button" onClick={() => setFilter(item.id)}>
                  {en ? item.en : item.es}
                </button>
              ))}
            </div>
            <p className="inspect-hint desk">
              {en
                ? "Move across the photo. A slit shows the next one, in color and at the same size. The list changes the plate. Click to open it."
                : "Recorre la foto. Una ranura muestra la siguiente, a color y al mismo tamaño. El listado cambia de lámina. Clic para abrirla."}
            </p>
            <p className="inspect-hint touch">
              {en
                ? "Swipe the photo or tap a number. Click the picture to open it."
                : "Desliza la foto o toca un número. Clic en la imagen para abrirla."}
            </p>
          </div>
          <div className="wrap">
            <InspectGallery items={shown} lang={lang} en={en} onOpen={setLightbox} />
          </div>
        </section>

        <section id="contacto">
          <div className="wrap contact">
            <div>
              <p className="eyebrow">{copy(data.headings?.contact?.eyebrow, lang, en ? "Contact" : "Contacto")}</p>
              <h2>{copy(data.headings?.contact?.title, lang, en ? "Write from Guatemala or from abroad." : "Escríbenos desde Guatemala o desde afuera.")}</h2>
              <p>
                {copy(
                  data.headings?.contact?.intro,
                  lang,
                  en
                    ? "The farm receives visitors near the capital of Huehuetenango. Call, write on WhatsApp, or leave your details."
                    : "La finca recibe visitas, cerca de la cabecera de Huehuetenango. Llama, escribe por WhatsApp o deja tus datos."
                )}
              </p>
              <ul className="contact-list">
                <li>
                  <span>{en ? "Phone" : "Teléfono"}</span>
                  <a href={`tel:${String(data.contact?.phone || "").replace(/\s/g, "")}`}>{data.contact?.phone}</a>
                </li>
                <li>
                  <span>{en ? "Place" : "Lugar"}</span>
                  <strong>{tx(data.contact?.location, lang)}</strong>
                </li>
                {data.contact?.email ? (
                  <li>
                    <span>{en ? "Email" : "Correo"}</span>
                    <a href={`mailto:${data.contact.email}`}>{data.contact.email}</a>
                  </li>
                ) : null}
              </ul>
              <a className="btn" href={data.contact?.maps || "#"} target="_blank" rel="noreferrer">
                {copy(data.headings?.contact?.map, lang, en ? "Open the map" : "Abrir el mapa")}
              </a>
            </div>
            {sent ? (
              <div className="thanks">
                <h3 className="serif">{en ? "Message received." : "Mensaje recibido."}</h3>
                <p>
                  {en
                    ? "The farm will see it in its desk. If you prefer a faster reply, write on WhatsApp."
                    : "La finca lo verá en su escritorio. Si prefieres respuesta más rápida, escribe por WhatsApp."}
                </p>
                {whatsapp ? (
                  <a className="btn" href={`https://wa.me/${whatsapp}?text=${waText}`}>
                    WhatsApp
                  </a>
                ) : null}
              </div>
            ) : (
              <form onSubmit={onSubmit}>
                <label>
                  {en ? "Name" : "Nombre"}
                  <input name="name" required autoComplete="name" />
                </label>
                <label>
                  {en ? "Company" : "Empresa"}
                  <input name="company" autoComplete="organization" />
                </label>
                <label>
                  {en ? "Country" : "País"}
                  <input name="country" autoComplete="country-name" />
                </label>
                <label>
                  {en ? "Phone" : "Teléfono"}
                  <input name="phone" autoComplete="tel" />
                </label>
                <label className="wide">
                  {en ? "Email" : "Correo"}
                  <input name="email" type="email" autoComplete="email" />
                </label>
                <label className="wide">
                  {en ? "Interest" : "Interés"}
                  <select name="lot" value={interest} onChange={(event) => setInterest(event.target.value)}>
                    <option value="">{en ? "General" : "General"}</option>
                    {lots.map((lot) => (
                      <option key={lot.id} value={lot.variety}>
                        {lot.variety}
                      </option>
                    ))}
                    <option value={en ? "Visit" : "Visita"}>{en ? "Visit the farm" : "Visitar la finca"}</option>
                  </select>
                </label>
                <label className="wide">
                  {en ? "Message" : "Mensaje"}
                  <textarea name="message" required />
                </label>
                <input className="hp" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(event) => setHoneypot(event.target.value)} aria-hidden="true" />
                {formError ? <p className="form-error">{formError}</p> : null}
                <button className="btn" type="submit" disabled={sending}>
                  {sending ? (en ? "Sending…" : "Enviando…") : en ? "Send" : "Enviar"}
                </button>
              </form>
            )}
          </div>
        </section>
      </main>

      {lightbox >= 0 && shown[lightbox] ? (
        <div className="lightbox" role="dialog" aria-modal="true">
          <button className="nav-arrow" type="button" onClick={() => setLightbox((index) => (index - 1 + shown.length) % shown.length)} aria-label={en ? "Previous" : "Anterior"}>
            ‹
          </button>
          <figure>
            <img src={safeSrc(shown[lightbox].src)} alt={tx(shown[lightbox].caption, lang)} />
          </figure>
          <button className="nav-arrow" type="button" onClick={() => setLightbox((index) => (index + 1) % shown.length)} aria-label={en ? "Next" : "Siguiente"}>
            ›
          </button>
          <button className="close-lite" type="button" onClick={() => setLightbox(-1)} aria-label={en ? "Close" : "Cerrar"}>
            ×
          </button>
          <figcaption>{tx(shown[lightbox].caption, lang)}</figcaption>
        </div>
      ) : null}

      <footer className="site">
        <div className="wrap foot">
          <div className="foot-brand">
            <img src={asset("/media/logo.png")} alt="" />
            <div>
              <strong>{data.footer?.name || "Finca El Naranjo"}</strong>
              <div>{copy(data.footer?.line, lang, en ? "Specialty coffee · Huehuetenango" : "Café de especialidad · Huehuetenango")}</div>
            </div>
          </div>
          <div>
            {data.contact?.phone} · <a href={asset("/admin")}>{en ? "Farm desk" : "Acceso finca"}</a>
          </div>
        </div>
      </footer>

      {whatsapp ? (
        <a className="wa" href={`https://wa.me/${whatsapp}?text=${waText}`} target="_blank" rel="noreferrer">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M20 11.5A8.5 8.5 0 0 1 6.7 18.3L4 20l1.8-2.6A8.5 8.5 0 1 1 20 11.5Zm-8.5 7a7 7 0 1 0-6.1-3.6l.2.4-1 1.6 1.7-.9.4.2a7 7 0 0 0 4.8 1.3Zm3.8-5.2c-.2-.1-1.2-.6-1.4-.7-.2-.1-.3-.1-.5.1l-.6.7c-.1.2-.3.2-.5.1a5.7 5.7 0 0 1-2.8-2.4c-.2-.3 0-.4.1-.6l.4-.5.1-.3c0-.1 0-.3-.1-.4l-.7-1.6c-.2-.4-.4-.4-.5-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 1.9s.8 2.2.9 2.3c.1.2 1.6 2.5 3.9 3.4 1.4.5 1.9.6 2.6.5.4-.1 1.2-.5 1.4-1 .2-.5.2-.9.1-1 0-.1-.2-.1-.4-.2Z" />
          </svg>
          <span>WhatsApp</span>
        </a>
      ) : null}
    </>
  );
}

function Count({ value, suffix, active, lang }) {
  const target = Number(value);
  const [current, setCurrent] = useState(0);
  useEffect(() => {
    if (!active || !Number.isFinite(target)) return undefined;
    let frame;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / 1100);
      const eased = 1 - (1 - progress) ** 3;
      setCurrent(Math.round(target * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, target]);
  const isYear = target >= 1900 && target <= 2100 && !suffix;
  const shown = !Number.isFinite(target)
    ? value
    : isYear
      ? String(current)
      : current.toLocaleString(lang === "en" ? "en-US" : "es-GT");
  return (
    <strong>
      {shown}
      {suffix || ""}
    </strong>
  );
}
