
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Raffle = {
  id: string;
  title: string;
  description: string;
  prize: string;
  price: number;
  currency: string;
  sold: number;
  capacity: number | null;
  target: number | null;
  status: string;
  image_url: string | null;
  number_digits: number;
};

type PaymentMethod = {
  id: string;
  country_name: string;
  name: string;
  currency: string;
  instructions: string;
  account_holder: string | null;
  account_details: Record<string, string>;
};

export default function Home() {
  const supabase = useMemo(() => createClient(), []);

  const [raffles, setRaffles] = useState<Raffle[]>([]);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  const [selected, setSelected] = useState<Raffle | null>(null);
  const [available, setAvailable] = useState<number[]>([]);
  const [chosen, setChosen] = useState<number[]>([]);
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [methodId, setMethodId] = useState("");
  const [orderId, setOrderId] = useState("");
  const [proof, setProof] = useState<File | null>(null);
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function load() {
    if (!supabase) {
      setMessage("No se pudo conectar con Supabase. Revisa las variables de Vercel.");
      setLoading(false);
      return;
    }

    const [{ data }, { data: auth }] = await Promise.all([
      supabase.from("raffles").select("*")
        .eq("status", "active")
        .order("created_at", { ascending: false }),
      supabase.auth.getUser()
    ]);

    setRaffles((data || []) as Raffle[]);
    setUser(auth.user);
    setLoading(false);
  }

  useEffect(() => {
    void load();

    if (!supabase) return;

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => data.subscription.unsubscribe();
  }, [supabase]);

  async function openRaffle(raffle: Raffle) {
    if (!supabase) return;

    setSelected(raffle);
    setChosen([]);
    setOrderId("");
    setProof(null);
    setMessage("Cargando números disponibles...");

    const { data, error } = await supabase.rpc(
      "get_available_numbers",
      { p_raffle_id: raffle.id, p_limit: 250 }
    );

    if (error) {
      setMessage("No se pudieron cargar los números disponibles.");
      return;
    }

    setAvailable(
      (data || []).map((item: any) =>
        Number(typeof item === "object" ? item.number_value ?? item : item)
      )
    );

    const { data: paymentMethods } = await supabase
      .from("payment_methods")
      .select("*")
      .eq("is_active", true)
      .eq("currency", raffle.currency);

    setMethods((paymentMethods || []) as PaymentMethod[]);
    setMethodId(paymentMethods?.[0]?.id || "");
    setMessage("");
  }

  async function reserve() {
    if (!user) {
      window.location.href = "/login";
      return;
    }

    if (!supabase || !selected || !chosen.length) {
      setMessage("Selecciona al menos un número.");
      return;
    }

    setBusy(true);

    const { data, error } = await supabase.rpc(
      "reserve_raffle_numbers",
      {
        p_raffle_id: selected.id,
        p_numbers: chosen
      }
    );

    setBusy(false);

    if (error) {
      setMessage(error.message);
      return;
    }

    setOrderId(String(data));
    setMessage("Números reservados. Ahora puedes enviar tu comprobante.");
  }

  async function sendProof() {
    if (!supabase || !user || !selected || !orderId || !proof || !methodId) {
      setMessage("Selecciona el método de pago y la foto del comprobante.");
      return;
    }

    if (
      !["image/jpeg", "image/png", "image/webp"].includes(proof.type) ||
      proof.size > 5 * 1024 * 1024
    ) {
      setMessage("La imagen debe ser JPG, PNG o WEBP y pesar máximo 5 MB.");
      return;
    }

    setBusy(true);

    const path = `${user.id}/${orderId}/${Date.now()}-${proof.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;

    const { error: uploadError } = await supabase.storage
      .from("payment-proofs")
      .upload(path, proof, {
        contentType: proof.type,
        upsert: false
      });

    if (uploadError) {
      setBusy(false);
      setMessage(uploadError.message);
      return;
    }

    const { error } = await supabase.rpc("submit_payment_proof", {
      p_order_id: orderId,
      p_proof_path: path,
      p_payment_method_id: methodId,
      p_reference: reference
    });

    setBusy(false);

    if (error) {
      setMessage(error.message);
      return;
    }

    setMessage("Comprobante enviado. Espera la revisión del administrador.");
  }

  const filtered = raffles.filter((raffle) =>
    `${raffle.title} ${raffle.description} ${raffle.prize}`
      .toLowerCase()
      .includes(query.toLowerCase())
  );

  function percentage(raffle: Raffle) {
    const limit = raffle.capacity ?? raffle.target;
    return limit
      ? Math.min(100, Math.round((Number(raffle.sold || 0) / limit) * 100))
      : 0;
  }

  return (
    <main className="min-h-screen bg-[#080d18] text-white">

      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#080d18]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4">

          <Link href="/" className="text-xl font-black tracking-tight">
            RIFAS<span className="text-orange-400">GRAU</span>
          </Link>

          <nav className="hidden items-center gap-5 text-sm sm:flex">
            <Link href="/" className="text-slate-300">Inicio</Link>
            <Link href="/account" className="text-slate-300">Mis tickets</Link>

            {user ? (
              <>
                <Link href="/account" className="rounded-lg bg-white/10 px-4 py-2">
                  Mi cuenta
                </Link>
                <button
                  onClick={async () => {
                    await supabase?.auth.signOut();
                    setUser(null);
                  }}
                  className="rounded-lg border border-white/20 px-4 py-2"
                >
                  Salir
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="rounded-lg border border-orange-400 px-4 py-2 font-bold text-orange-300">
                  Iniciar sesión
                </Link>
                <Link href="/login" className="rounded-lg bg-orange-400 px-4 py-2 font-black text-slate-950">
                  Crear cuenta
                </Link>
              </>
            )}
          </nav>

          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="rounded-lg border border-white/20 px-4 py-2 text-sm font-bold sm:hidden"
          >
            {menuOpen ? "Cerrar ✕" : "Menú ☰"}
          </button>
        </div>

        {menuOpen && (
          <div className="border-t border-white/10 bg-[#101b30] p-4 sm:hidden">
            <div className="flex flex-col gap-3">
              <Link onClick={() => setMenuOpen(false)} href="/" className="rounded-lg bg-white/5 p-3">
                Inicio
              </Link>
              <Link onClick={() => setMenuOpen(false)} href="/account" className="rounded-lg bg-white/5 p-3">
                Mis tickets / Mi cuenta
              </Link>
              {!user ? (
                <>
                  <Link onClick={() => setMenuOpen(false)} href="/login" className="rounded-lg border border-orange-400 p-3 text-center font-bold text-orange-300">
                    Iniciar sesión
                  </Link>
                  <Link onClick={() => setMenuOpen(false)} href="/login" className="rounded-lg bg-orange-400 p-3 text-center font-black text-slate-950">
                    Crear cuenta
                  </Link>
                </>
              ) : (
                <button
                  onClick={async () => {
                    await supabase?.auth.signOut();
                    setUser(null);
                    setMenuOpen(false);
                  }}
                  className="rounded-lg bg-white/10 p-3 text-left"
                >
                  Cerrar sesión
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:py-24">
        <p className="font-bold uppercase tracking-[.25em] text-orange-300">
          Bienvenido a RifasGrau
        </p>

        <h1 className="mt-4 max-w-3xl text-4xl font-black leading-tight sm:text-6xl">
          Participa, elige tus números y
          <span className="text-orange-400"> gana grandes premios.</span>
        </h1>

        <p className="mt-5 max-w-2xl text-slate-300">
          Descubre nuestras rifas disponibles y participa de forma sencilla.
          Revisa los detalles y las condiciones de cada sorteo.
        </p>

        {!user && (
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/login" className="rounded-xl bg-orange-400 px-6 py-3 font-black text-slate-950">
              Iniciar sesión
            </Link>
            <Link href="/login" className="rounded-xl border border-white/20 px-6 py-3 font-bold">
              Crear cuenta
            </Link>
          </div>
        )}

        <div className="mt-10 max-w-md">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar una rifa..."
            className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 outline-none focus:border-orange-400"
          />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-20">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-black">Rifas disponibles</h2>
          <button onClick={() => void load()} className="text-sm text-orange-300">
            Actualizar
          </button>
        </div>

        {loading && <p className="text-slate-400">Cargando rifas...</p>}

        {!loading && !filtered.length && (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6 text-slate-300">
            Todavía no hay rifas activas publicadas.
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((raffle, index) => (
            <article key={raffle.id} className="overflow-hidden rounded-2xl border border-white/10 bg-[#101b30]">
              <div className="grid min-h-44 place-items-center bg-gradient-to-br from-[#263b56] to-[#101b30] text-7xl">
                {raffle.image_url ? (
                  <img src={raffle.image_url} alt={raffle.prize} className="h-48 w-full object-cover" />
                ) : (
                  ["🏍️", "🎁", "🏆"][index % 3]
                )}
              </div>

              <div className="p-5">
                <p className="text-xs font-bold uppercase tracking-widest text-emerald-300">
                  ● Activa
                </p>
                <h3 className="mt-2 text-xl font-black">{raffle.title}</h3>
                <p className="mt-2 text-sm text-slate-400">{raffle.description}</p>

                <div className="mt-5 flex justify-between">
                  <div>
                    <p className="text-xs text-slate-500">Premio</p>
                    <p className="font-bold">{raffle.prize}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500">Por número</p>
                    <p className="text-xl font-black text-orange-300">
                      {raffle.currency} {Number(raffle.price).toFixed(2)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full bg-orange-400" style={{ width: `${percentage(raffle)}%` }} />
                </div>
                <p className="mt-2 text-xs text-slate-400">
                  {percentage(raffle)}% vendido · {raffle.sold} confirmados
                </p>

                <button
                  onClick={() => void openRaffle(raffle)}
                  className="mt-5 w-full rounded-xl bg-orange-400 py-3 font-black text-slate-950"
                >
                  Elegir números
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {selected && (
        <div className="fixed inset-0 z-40 overflow-y-auto bg-black/80 p-3 sm:p-8">
          <div className="mx-auto my-5 max-w-2xl rounded-2xl border border-white/10 bg-[#101b30] p-5 sm:p-7">

            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-orange-300">Participar</p>
                <h2 className="mt-1 text-2xl font-black">{selected.title}</h2>
                <p className="mt-1 text-sm text-slate-400">
                  {selected.currency} {Number(selected.price).toFixed(2)} por número
                </p>
              </div>
              <button onClick={() => setSelected(null)} className="rounded-lg border border-white/20 px-3 py-2">
                Cerrar
              </button>
            </div>

            {!orderId && (
              <>
                <p className="mt-5 text-sm text-slate-300">
                  Selecciona los números disponibles (máximo 20).
                </p>

                <div className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-8">
                  {available.map((number) => (
                    <button
                      key={number}
                      onClick={() => setChosen((old) =>
                        old.includes(number)
                          ? old.filter((value) => value !== number)
                          : old.length >= 20
                            ? old
                            : [...old, number]
                      )}
                      className={`rounded-lg border py-2 text-sm font-bold ${
                        chosen.includes(number)
                          ? "border-orange-300 bg-orange-400 text-slate-950"
                          : "border-white/10 bg-white/5"
                      }`}
                    >
                      {String(number).padStart(selected.number_digits || 1, "0")}
                    </button>
                  ))}
                </div>

                <p className="mt-4 text-sm">
                  Elegidos: <b>{chosen.length}</b> · Total: <b>{selected.currency} {(chosen.length * Number(selected.price)).toFixed(2)}</b>
                </p>

                <button
                  disabled={busy}
                  onClick={() => void reserve()}
                  className="mt-4 w-full rounded-xl bg-orange-400 py-3 font-black text-slate-950 disabled:opacity-50"
                >
                  {busy ? "Procesando..." : user ? "Reservar números" : "Inicia sesión para reservar"}
                </button>
              </>
            )}

            {orderId && (
              <div className="mt-5">
                <p className="rounded-xl bg-amber-300/10 p-3 text-sm text-amber-100">
                  Reserva creada. El pago todavía no está confirmado.
                </p>

                <label className="mt-4 block text-sm font-bold">
                  Método de pago
                  <select
                    value={methodId}
                    onChange={(event) => setMethodId(event.target.value)}
                    className="mt-2 w-full rounded-lg bg-[#080d18] p-3"
                  >
                    {methods.map((method) => (
                      <option key={method.id} value={method.id}>
                        {method.country_name} · {method.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="mt-4 block text-sm font-bold">
                  Referencia de pago
                  <input
                    value={reference}
                    onChange={(event) => setReference(event.target.value)}
                    className="mt-2 w-full rounded-lg bg-[#080d18] p-3"
                  />
                </label>

                <label className="mt-4 block text-sm font-bold">
                  Foto del comprobante
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) => setProof(event.target.files?.[0] || null)}
                    className="mt-2 block w-full text-sm"
                  />
                </label>

                <button
                  disabled={busy}
                  onClick={() => void sendProof()}
                  className="mt-4 w-full rounded-xl bg-orange-400 py-3 font-black text-slate-950"
                >
                  {busy ? "Enviando..." : "Enviar comprobante"}
                </button>
              </div>
            )}

            {message && (
              <p className="mt-4 rounded-xl border border-white/10 bg-white/5 p-3 text-sm">
                {message}
              </p>
            )}
          </div>
        </div>
      )}

      <footer className="border-t border-white/10 px-4 py-8 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} RifasGrau. Participación sujeta a términos y leyes aplicables.
      </footer>
    </main>
  );
}
 
