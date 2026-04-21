import React, { useEffect, useMemo, useState } from "react";

type Moneda = {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  price_change_percentage_24h: number;
};

type Movimiento = {
  id: number;
  tipo: "Compra" | "Venta";
  moneda: string;
  simbolo: string;
  cantidad: number;
  precioUnitario: number;
  total: number;
  fecha: string;
};

type OpcionOperacion = "Comprar" | "Vender";

type EstadoCarga = "idle" | "loading" | "success" | "error";

const monedasIniciales = ["bitcoin", "ethereum", "tether", "solana", "ripple"];

function formatearDinero(valor: number, moneda = "USD") {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: moneda,
    maximumFractionDigits: 2,
  }).format(valor);
}

function formatearCantidadCrypto(valor: number) {
  return new Intl.NumberFormat("es-CO", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 8,
  }).format(valor);
}

function crearId() {
  return Date.now() + Math.floor(Math.random() * 1000);
}

function calcularTotal(cantidad: number, precio: number) {
  return cantidad * precio;
}

function crearMovimiento(datos: {
  tipo: OpcionOperacion;
  moneda: string;
  simbolo: string;
  cantidad: number;
  precioUnitario: number;
}): Movimiento {
  return {
    id: crearId(),
    tipo: datos.tipo === "Comprar" ? "Compra" : "Venta",
    moneda: datos.moneda,
    simbolo: datos.simbolo,
    cantidad: datos.cantidad,
    precioUnitario: datos.precioUnitario,
    total: calcularTotal(datos.cantidad, datos.precioUnitario),
    fecha: new Date().toLocaleString("es-CO"),
  };
}

function obtenerSaldoTotal(movimientos: Movimiento[]) {
  return movimientos.reduce((acumulado, movimiento) => {
    if (movimiento.tipo === "Compra") return acumulado + movimiento.total;
    return acumulado - movimiento.total;
  }, 0);
}

function obtenerSaldoPorMoneda(movimientos: Movimiento[], idMoneda: string) {
  return movimientos.reduce((acumulado, movimiento) => {
    if (movimiento.moneda !== idMoneda) return acumulado;
    if (movimiento.tipo === "Compra") return acumulado + movimiento.cantidad;
    return acumulado - movimiento.cantidad;
  }, 0);
}

function usarMercadoCrypto() {
  const [monedas, setMonedas] = useState<Moneda[]>([]);
  const [estado, setEstado] = useState<EstadoCarga>("idle");
  const [error, setError] = useState("");

  async function cargarMonedas() {
    try {
      setEstado("loading");
      setError("");

      const respuesta = await fetch(
        `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${monedasIniciales.join(",")}&order=market_cap_desc&per_page=5&page=1&sparkline=false`
      );

      if (!respuesta.ok) {
        throw new Error("No fue posible consultar la información del mercado.");
      }

      const datos = await respuesta.json();
      setMonedas(datos);
      setEstado("success");
    } catch (e) {
      setEstado("error");
      setError(e instanceof Error ? e.message : "Ocurrió un error inesperado.");
    }
  }

  useEffect(() => {
    cargarMonedas();
  }, []);

  return { monedas, estado, error, cargarMonedas };
}

function TarjetaResumen({
  titulo,
  valorPrincipal,
  valorSecundario,
}: {
  titulo: string;
  valorPrincipal: string;
  valorSecundario: string;
}) {
  return (
    <div className="rounded-3xl bg-neutral-700 p-6 text-white shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-300">{titulo}</p>
      <p className="mt-3 text-4xl font-bold">{valorPrincipal}</p>
      <p className="mt-2 text-sm text-neutral-300">{valorSecundario}</p>
    </div>
  );
}

function Campo({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-neutral-700">{label}</span>
      {children}
    </label>
  );
}

function Caja({
  titulo,
  children,
  ladoDerecho,
}: {
  titulo: string;
  children: React.ReactNode;
  ladoDerecho?: React.ReactNode;
}) {
  return (
    <section className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm">
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2 className="text-2xl font-semibold text-neutral-800">{titulo}</h2>
        {ladoDerecho}
      </div>
      {children}
    </section>
  );
}

function TablaVacia({ mensaje }: { mensaje: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-neutral-300 px-6 py-10 text-center text-neutral-500">
      {mensaje}
    </div>
  );
}

export default function NexusCryptoApp() {
  const { monedas, estado, error, cargarMonedas } = usarMercadoCrypto();

  const [monedaSeleccionadaId, setMonedaSeleccionadaId] = useState("bitcoin");
  const [tipoOperacion, setTipoOperacion] = useState<OpcionOperacion>("Comprar");
  const [cantidad, setCantidad] = useState("1");
  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
  const [textoBusqueda, setTextoBusqueda] = useState("");

  const monedaSeleccionada = useMemo(() => {
    return monedas.find((moneda) => moneda.id === monedaSeleccionadaId) ?? null;
  }, [monedas, monedaSeleccionadaId]);

  const precioActual = monedaSeleccionada?.current_price ?? 0;
  const cantidadNumero = Number(cantidad) || 0;
  const totalOperacion = calcularTotal(cantidadNumero, precioActual);
  const saldoBTC = obtenerSaldoPorMoneda(movimientos, "bitcoin");
  const saldoGeneralUSD = obtenerSaldoTotal(movimientos);

  const movimientosFiltrados = useMemo(() => {
    const texto = textoBusqueda.trim().toLowerCase();
    if (!texto) return movimientos;

    return movimientos.filter((movimiento) => {
      return (
        movimiento.moneda.toLowerCase().includes(texto) ||
        movimiento.simbolo.toLowerCase().includes(texto) ||
        movimiento.tipo.toLowerCase().includes(texto)
      );
    });
  }, [movimientos, textoBusqueda]);

  function limpiarHistorial() {
    setMovimientos([]);
  }

  function ejecutarOperacion() {
    if (!monedaSeleccionada) return;
    if (cantidadNumero <= 0) return;

    const nuevoMovimiento = crearMovimiento({
      tipo: tipoOperacion,
      moneda: monedaSeleccionada.id,
      simbolo: monedaSeleccionada.symbol.toUpperCase(),
      cantidad: cantidadNumero,
      precioUnitario: monedaSeleccionada.current_price,
    });

    setMovimientos((actual) => [nuevoMovimiento, ...actual]);
    setCantidad("1");
  }

  return (
    <div className="min-h-screen bg-neutral-100 p-6 text-neutral-900 md:p-10">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-col gap-4 rounded-3xl bg-neutral-800 px-6 py-5 text-white shadow-sm md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-400 text-lg font-bold text-neutral-900">
              ₿
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">NEXUSCRYPTO</h1>
              <p className="text-sm text-neutral-300">Panel simple para practicar operaciones con criptomonedas</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button className="rounded-full border border-amber-300 bg-amber-400/10 px-4 py-2 text-sm font-medium text-amber-200">
              Ver Nivel 1
            </button>
            <div className="rounded-full border border-neutral-600 px-4 py-2 text-sm text-neutral-200">
              Sebastián Magarín
            </div>
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
          <div className="space-y-6">
            <TarjetaResumen
              titulo="Saldo en Bitcoin (BTC)"
              valorPrincipal={`${formatearCantidadCrypto(saldoBTC)} BTC`}
              valorSecundario={`≈ ${formatearDinero(saldoBTC * (monedas.find((m) => m.id === "bitcoin")?.current_price ?? 0))} | Saldo total ${formatearDinero(saldoGeneralUSD)}`}
            />

            <Caja titulo="Operar Mercado">
              <div className="space-y-4">
                <Campo label="Moneda (id)">
                  <select
                    value={monedaSeleccionadaId}
                    onChange={(e) => setMonedaSeleccionadaId(e.target.value)}
                    className="w-full rounded-2xl border border-neutral-300 px-4 py-3 outline-none transition focus:border-neutral-500"
                  >
                    {monedas.map((moneda) => (
                      <option key={moneda.id} value={moneda.id}>
                        {moneda.name}
                      </option>
                    ))}
                  </select>
                </Campo>

                <Campo label="Precio actual">
                  <input
                    value={precioActual ? formatearDinero(precioActual) : "Cargando..."}
                    readOnly
                    className="w-full rounded-2xl border border-neutral-300 bg-neutral-50 px-4 py-3 outline-none"
                  />
                </Campo>

                <Campo label="Operación">
                  <select
                    value={tipoOperacion}
                    onChange={(e) => setTipoOperacion(e.target.value as OpcionOperacion)}
                    className="w-full rounded-2xl border border-neutral-300 px-4 py-3 outline-none transition focus:border-neutral-500"
                  >
                    <option value="Comprar">Comprar Bitcoin</option>
                    <option value="Vender">Vender Bitcoin</option>
                  </select>
                </Campo>

                <Campo label="Cantidad">
                  <input
                    type="number"
                    min="0"
                    step="0.00000001"
                    value={cantidad}
                    onChange={(e) => setCantidad(e.target.value)}
                    className="w-full rounded-2xl border border-neutral-300 px-4 py-3 outline-none transition focus:border-neutral-500"
                  />
                </Campo>

                <div className="rounded-2xl bg-neutral-50 p-4 text-sm text-neutral-700">
                  <p>Total estimado: <span className="font-semibold">{formatearDinero(totalOperacion)}</span></p>
                  {monedaSeleccionada && (
                    <p className="mt-1 text-neutral-500">
                      {monedaSeleccionada.name} · {monedaSeleccionada.symbol.toUpperCase()} · cambio 24h {monedaSeleccionada.price_change_percentage_24h?.toFixed(2) ?? 0}%
                    </p>
                  )}
                </div>

                <button
                  onClick={ejecutarOperacion}
                  disabled={!monedaSeleccionada || cantidadNumero <= 0}
                  className="w-full rounded-2xl bg-amber-400 px-4 py-3 font-semibold text-neutral-900 transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Ejecutar Orden
                </button>
              </div>
            </Caja>
          </div>

          <div className="space-y-6">
            <Caja
              titulo="Historial de Movimientos"
              ladoDerecho={
                <div className="flex flex-col gap-3 md:flex-row">
                  <input
                    value={textoBusqueda}
                    onChange={(e) => setTextoBusqueda(e.target.value)}
                    placeholder="Buscar por categoría..."
                    className="rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none transition focus:border-neutral-500"
                  />
                  <button
                    onClick={limpiarHistorial}
                    className="rounded-2xl border border-neutral-300 px-4 py-3 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50"
                  >
                    Limpiar Historial
                  </button>
                </div>
              }
            >
              {movimientosFiltrados.length === 0 ? (
                <TablaVacia mensaje="No hay órdenes ejecutadas." />
              ) : (
                <div className="overflow-hidden rounded-2xl border border-neutral-200">
                  <div className="grid grid-cols-6 gap-4 bg-neutral-50 px-4 py-3 text-sm font-semibold text-neutral-700">
                    <span>Tipo</span>
                    <span>Moneda</span>
                    <span>Cantidad</span>
                    <span>Precio</span>
                    <span>Total</span>
                    <span>Fecha</span>
                  </div>

                  <div className="divide-y divide-neutral-200">
                    {movimientosFiltrados.map((movimiento) => (
                      <div key={movimiento.id} className="grid grid-cols-6 gap-4 px-4 py-4 text-sm text-neutral-700">
                        <span className="font-medium">{movimiento.tipo}</span>
                        <span>{movimiento.simbolo}</span>
                        <span>{formatearCantidadCrypto(movimiento.cantidad)}</span>
                        <span>{formatearDinero(movimiento.precioUnitario)}</span>
                        <span>{formatearDinero(movimiento.total)}</span>
                        <span>{movimiento.fecha}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Caja>

            <Caja
              titulo="Mercado disponible"
              ladoDerecho={
                <button
                  onClick={cargarMonedas}
                  className="rounded-2xl border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50"
                >
                  Actualizar precios
                </button>
              }
            >
              {estado === "loading" && <TablaVacia mensaje="Cargando precios del mercado..." />}
              {estado === "error" && <TablaVacia mensaje={error} />}
              {estado === "success" && (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {monedas.map((moneda) => (
                    <button
                      key={moneda.id}
                      onClick={() => setMonedaSeleccionadaId(moneda.id)}
                      className="rounded-2xl border border-neutral-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-neutral-300"
                    >
                      <div className="flex items-center gap-3">
                        <img src={moneda.image} alt={moneda.name} className="h-10 w-10 rounded-full" />
                        <div>
                          <p className="font-semibold text-neutral-800">{moneda.name}</p>
                          <p className="text-sm uppercase text-neutral-500">{moneda.symbol}</p>
                        </div>
                      </div>

                      <div className="mt-4 space-y-1">
                        <p className="text-lg font-bold text-neutral-900">{formatearDinero(moneda.current_price)}</p>
                        <p className={`text-sm font-medium ${moneda.price_change_percentage_24h >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                          {moneda.price_change_percentage_24h?.toFixed(2) ?? 0}% en 24h
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </Caja>
          </div>
        </div>
      </div>
    </div>
  );
}
