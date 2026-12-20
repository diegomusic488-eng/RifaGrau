 "use client";

import { useEffect, useMemo, useState } from "react";
import { Bell, Search, Menu, Ticket, Trophy, Headphones, ArrowUpRight, ShieldCheck, Zap, X, UserRound, ChevronRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Raffle = {
  id: string; title: string; description: string; prize: string; price: number;
  currency: string; sold: number; capacity: number | null; target: number | null;
  status: string; draw_at: string | null; image_url: string | null;
};

const samples: Raffle[] = [
  { id: "sample-1", title: "Moto deportiva 0 km", description: "Una experiencia sobre dos ruedas.", prize: "Moto deportiva", price: 2, currency: "USD", sold: 684, capacity: 1000, target: 1000, status: "active", draw_at: null, image_url: null },
  { id: "sample-2", title: "Premio sorpresa Grau", description: "Una nueva oportunidad para participar.", prize: "Premio sorpresa", price: 1, currency: "USD", sold: 238, capacity: 500, target: 500, status: "active", draw_at: null, image_url: null },
  { id: "sample-3", title: "Gran sorteo especial", description: "Detalles del premio próximamente.", prize: "Gran premio", price: 3, currency: "USD", sold: 72, capacity: null, target: 250, status: "active", draw_at: null, image_url: null }
];

function progress(r: Raffle) {
  const denominator = r.capacity ?? r.target;
  return denominator ? Math.min(100, Math.round((r.sold / denominator) * 100)) : 0;
}

export default function Home() {
  const [raffles, setRaffles] = useState<Raffle[]>(samples);
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;
    let channel: ReturnType<typeof supabase.channel> | undefined;
    (async () => {
      const { data, error } = await supabase.from("raffles")
        .select("id,title,description,prize,price,currency,sold,capacity,target,status,draw_at,image_url")
        .eq("status", "active").order("created_at", { ascending: false });
      if (!error && data) { setRaffles(data as Raffle[]); setConnected(true); }
      channel = supabase.channel("raffles-live")
        .on("postgres_changes", { event: "*", schema: "public", table: "raffles" }, async () => {
          const { data: fresh } = await supabase.from("raffles")
            .select("id,title,description,prize,price,currency,sold,capacity,target,status,draw_at,image_url")
            .eq("status", "active").order("created_at", { ascending: false });
          if (fresh) setRaffles(fresh as Raffle[]);
        }).subscribe();
    })();
    return () => { if (channel) void supabase.removeChannel(channel); };
  }, []);

  const filtered = useMemo(() => raffles.filter(r =>
    `${r.title} ${r.description} ${r.prize}`.toLowerCase().includes(query.toLowerCase())
  ), [raffles, query]);

  return (
    <main className="min-h-screen bg-ink text-white">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-ink/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 md:px-8">
          <a href="#" className="flex items-center gap-2">
            <div className="brand-mark">RG</div>
            <div><div className="text-lg font-black tracking-tight">RIFAS<span className="text-orange">GRAU</span></div><div className="text-[9px] tracking-[.24em] text-slate-400">RIFAS CON ACTITUD</div></div>
          </a>
          <nav className="hidden items-center gap-7 text-sm text-slate-300 md:flex">
            <a className="hover:text-orange" href="#rifas">Rifas</a><a className="hover:text-orange" href="#como">Cómo funciona</a><a className="hover:text-orange" href="#resultados">Resultados</a>
          </nav>
          <div className="flex items-center gap-2">
            <button aria-label="Notificaciones" onClick={() => setNotice("Todavía no tienes notificaciones.")} className="icon-button"><Bell size={18}/></button>
            <button onClick={() => setNotice("Conecta Supabase Auth para habilitar el acceso de usuarios.")} className="hidden rounded-xl border border-white/15 px-4 py-2 text-sm font-semibold hover:border-orange md:block">Iniciar sesión</button>
            <button aria-label="Abrir menú" className="icon-button md:hidden" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={19}/> : <Menu size={19}/>}</button>
          </div>
        </div>
        {menuOpen && <div className="border-t border-white/10 px-5 py-4 md:hidden"><div className="flex flex-col gap-4 text-sm text-slate-300"><a href="#rifas" onClick={() => setMenuOpen(false)}>Rifas</a><a href="#como" onClick={() => setMenuOpen(false)}>Cómo funciona</a><a href="#resultados" onClick={() => setMenuOpen(false)}>Resultados</a></div></div>}
      </header>

      {notice && <div className="fixed left-1/2 top-20 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-between rounded-xl border border-orange/30 bg-navy p-4 text-sm shadow-2xl"><span>{notice}</span><button onClick={() => setNotice("")}><X size={17}/></button></div>}

      <section className="hero-grid relative overflow-hidden">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 md:grid-cols-[1.05fr_.95fr] md:px-8 md:py-24">
          <div className="relative z-10">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-orange/30 bg-orange/10 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-orange"><Zap size={13}/> La emoción comienza aquí</div>
            <h1 className="max-w-2xl text-5xl font-black leading-[1.02] tracking-tight sm:text-6xl md:text-7xl">No es la moto.<br/><span className="orange-text">Eres tú.</span></h1>
            <p className="mt-6 max-w-lg text-base leading-7 text-slate-300 md:text-lg">Participa, elige tus números y vive la emoción de cada sorteo con RifasGrau.</p>
            <a href="#rifas" className="mt-8 inline-flex items-center gap-2 rounded-xl bg-orange px-6 py-3.5 font-extrabold text-ink shadow-lg shadow-orange/20 transition hover:-translate-y-0.5 hover:bg-orange-300">Explorar rifas <ArrowUpRight size={18}/></a>
            <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-xs text-slate-400"><span className="flex items-center gap-2"><ShieldCheck size={15} className="text-emerald-400"/> Transparencia</span><span className="flex items-center gap-2"><Ticket size={15} className="text-orange"/> Tickets digitales</span></div>
          </div>
          <div className="hero-art relative mx-auto flex aspect-[1.1] w-full max-w-xl items-center justify-center">
            <div className="hero-ring"></div><div className="hero-glow"></div>
            <div className="relative z-10 text-center"><div className="text-7xl drop-shadow-2xl md:text-9xl">🏍️</div><div className="mt-4 text-xs font-black tracking-[.45em] text-gold">TU PRÓXIMA HISTORIA</div><div className="mt-2 text-2xl font-black">EMPIEZA AQUÍ</div></div>
            <div className="absolute bottom-8 right-0 rounded-2xl border border-white/10 bg-navy/90 p-4 shadow-2xl"><div className="text-[10px] uppercase tracking-widest text-slate-400">Experiencia</div><div className="mt-1 text-lg font-black text-orange">RifasGrau</div></div>
          </div>
        </div>
      </section>

      <section id="rifas" className="mx-auto max-w-7xl px-4 py-14 md:px-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div><div className="text-xs font-bold uppercase tracking-[.25em] text-orange">Encuentra tu oportunidad</div><h2 className="mt-2 text-3xl font-black md:text-4xl">Rifas disponibles</h2><p className="mt-2 text-sm text-slate-400">Explora las rifas activas y descubre tu próxima oportunidad.</p></div>
          <label className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-white/[.04] px-4 py-3 sm:max-w-xs"><Search size={18} className="text-slate-400"/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar una rifa..." className="w-full bg-transparent text-sm outline-none placeholder:text-slate-500"/></label>
        </div>
        {!connected && <div className="mt-6 rounded-xl border border-gold/20 bg-gold/5 px-4 py-3 text-xs leading-5 text-gold">Vista de inicio de ejemplo. Configura Supabase para cargar rifas reales; estos datos no representan ventas ni sorteos reales.</div>}
        <div className="mt-7 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((r, i) => <article key={r.id} className="raffle-card overflow-hidden rounded-2xl border border-white/10 bg-navy">
            <div className={`raffle-visual visual-${i % 3}`}><div className="absolute left-4 top-4 rounded-full border border-orange/30 bg-ink/70 px-3 py-1 text-[10px] font-black tracking-widest text-orange">● ACTIVA</div><div className="text-7xl">{i % 3 === 0 ? "🏍️" : i % 3 === 1 ? "🎁" : "🏆"}</div><div className="absolute bottom-4 right-4 rounded-lg bg-ink/70 px-3 py-1 text-xs font-bold">{r.prize}</div></div>
            <div className="p-5"><h3 className="text-xl font-extrabold">{r.title}</h3><p className="mt-2 min-h-10 text-sm leading-5 text-slate-400">{r.description}</p>
              <div className="mt-5 flex items-end justify-between"><div><div className="text-[10px] uppercase tracking-widest text-slate-500">Desde</div><div className="mt-1 text-2xl font-black text-orange">{r.currency} {Number(r.price).toFixed(2)}</div></div><div className="text-right"><div className="text-[10px] uppercase tracking-widest text-slate-500">Vendidos</div><div className="mt-1 text-sm font-bold">{r.sold.toLocaleString("es-ES")} {r.capacity ? `/ ${r.capacity.toLocaleString("es-ES")}` : "boletos"}</div></div></div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10"><div className="progress-fill h-full rounded-full" style={{ width: `${progress(r)}%` }}/></div><div className="mt-2 flex justify-between text-xs text-slate-500"><span>{r.capacity || r.target ? `${progress(r)}% de progreso` : "Sin meta configurada"}</span><span>{r.capacity ? `${(r.capacity-r.sold).toLocaleString("es-ES")} disponibles` : "Cupo abierto"}</span></div>
              <button onClick={() => setNotice("La selección y reserva de números se habilitará al conectar el módulo de compras y Supabase.")} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-orange py-3 font-extrabold text-ink transition hover:bg-orange-300">PARTICIPAR <ChevronRight size={17}/></button>
            </div>
          </article>)}
        </div>
        {filtered.length === 0 && <div className="py-16 text-center text-slate-400">No encontramos rifas con esa búsqueda.</div>}
      </section>

      <section id="como" className="border-y border-white/5 bg-[#0B1322] py-14"><div className="mx-auto max-w-7xl px-4 md:px-8"><div className="text-center"><div className="text-xs font-bold uppercase tracking-[.25em] text-orange">Simple y claro</div><h2 className="mt-2 text-3xl font-black">¿Cómo funciona?</h2></div><div className="mt-9 grid gap-4 md:grid-cols-3">{[{n:"01",t:"Elige tu rifa",d:"Explora los premios y revisa las condiciones de cada sorteo.",ic:<Search/>},{n:"02",t:"Selecciona tus números",d:"Escoge tus números disponibles y revisa el resumen.",ic:<Ticket/>},{n:"03",t:"Consulta tu ticket",d:"Sigue el estado de tu participación desde tu cuenta.",ic:<Trophy/>}].map(x=><div key={x.n} className="rounded-2xl border border-white/10 bg-white/[.03] p-6"><div className="flex items-center justify-between text-orange"><span className="text-xs font-black tracking-widest">{x.n}</span>{x.ic}</div><h3 className="mt-5 text-lg font-extrabold">{x.t}</h3><p className="mt-2 text-sm leading-6 text-slate-400">{x.d}</p></div>)}</div></div></section>

      <section id="resultados" className="mx-auto max-w-7xl px-4 py-14 md:px-8"><div className="flex flex-col items-start justify-between gap-4 rounded-3xl border border-orange/20 bg-gradient-to-r from-orange/10 via-navy to-navy p-7 md:flex-row md:items-center md:p-10"><div><div className="text-xs font-bold uppercase tracking-[.25em] text-orange">RifasGrau</div><h2 className="mt-2 text-2xl font-black md:text-3xl">La transparencia es parte del premio.</h2><p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">Los resultados oficiales se publicarán aquí una vez que sean verificados y autorizados por la administración.</p></div><button onClick={() => setNotice("Aún no hay resultados oficiales publicados.")} className="shrink-0 rounded-xl border border-white/15 px-5 py-3 text-sm font-bold hover:border-orange">Ver resultados <ArrowUpRight className="ml-2 inline" size={16}/></button></div></section>

      <footer className="border-t border-white/10 bg-[#070B13]"><div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-8 text-xs text-slate-500 md:flex-row md:items-center md:justify-between md:px-8"><div><div className="font-black tracking-wider text-white">RIFAS<span className="text-orange">GRAU</span></div><div className="mt-1">RifasGrau no es la moto, eres tú.</div></div><div className="flex flex-wrap gap-5"><a href="#legal">Términos</a><a href="#legal">Privacidad</a><a href="#legal">Soporte</a></div><div>© {new Date().getFullYear()} RifasGrau. Todos los derechos reservados.</div></div><div id="legal" className="mx-auto max-w-7xl px-4 pb-6 text-[10px] leading-5 text-slate-600 md:px-8">La participación con dinero real debe permanecer deshabilitada hasta verificar las licencias, autorizaciones, restricciones geográficas, edad mínima y proveedores de pago aplicables en cada jurisdicción.</div></footer>
      <button aria-label="Soporte" onClick={() => setNotice("Centro de soporte: configura el WhatsApp oficial desde el panel de administración.")} className="fixed bottom-5 right-5 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-orange text-ink shadow-xl shadow-orange/20 transition hover:scale-105"><Headphones size={23}/></button>
    </main>
  );
}
