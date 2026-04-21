import React, { useEffect, useMemo, useState } from "react";
import "./NexusCryptoDashboard.css";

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

function useMercadoCrypto() {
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

type TarjetaResumenProps = {
  titulo: string;
  valorPrincipal: string;
  valorSecundario: string;
};

function TarjetaResumen({
  titulo,
  valorPrincipal,
  valorSecundario,
}: TarjetaResumenProps) {
  return (
    <div className="summary-card">
      <p className="summary-card__title">{titulo}</p>
      <p className="summary-card__value">{valorPrincipal}</p>
      <p className="summary-card__subtitle">{valorSecundario}</p>
    </div>
  );
}

type CampoProps = {
  label: string;
  children: React.ReactNode;
};

function Campo({ label, children }: CampoProps) {
  return (
    <label className="field">
      <span className="field__label">{label}</span>
      {children}
    </label>
  );
}

type CajaProps = {
  titulo: string;
  children: React.ReactNode;
  ladoDerecho?: React.ReactNode;
};

function Caja({ titulo, children, ladoDerecho }: CajaProps) {
  return (
    <section className="card-box">
      <div className="card-box__header">
        <h2 className="card-box__title">{titulo}</h2>
        {ladoDerecho}
      </div>
      {children}
    </section>
  );
}

function TablaVacia({ mensaje }: { mensaje: string }) {
  return <div className="empty-box">{mensaje}</div>;
}

export default function NexusCryptoDashboard() {
  const { monedas, estado, error, cargarMonedas } = useMercadoCrypto();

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

  const precioBitcoin = monedas.find((m) => m.id === "bitcoin")?.current_price ?? 0;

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
    <div className="page">
      <div className="page__container">
        <header className="topbar">
          <div className="brand">
            <div className="brand__icon">₿</div>
            <div>
              <h1 className="brand__title">NEXUSCRYPTO</h1>
              <p className="brand__subtitle">
                Panel simple para practicar operaciones con criptomonedas
              </p>
            </div>
          </div>

          <div className="topbar__actions">
            <button className="pill-button">Ver Nivel 1</button>
            <div className="user-pill">Sebastián Magarín</div>
          </div>
        </header>

        <div className="content-grid">
          <div className="left-column">
            <TarjetaResumen
              titulo="Saldo en Bitcoin (BTC)"
              valorPrincipal={`${formatearCantidadCrypto(saldoBTC)} BTC`}
              valorSecundario={`≈ ${formatearDinero(
                saldoBTC * precioBitcoin
              )} | Saldo total ${formatearDinero(saldoGeneralUSD)}`}
            />

            <Caja titulo="Operar Mercado">
              <div className="form-layout">
                <Campo label="Moneda (id)">
                  <select
                    value={monedaSeleccionadaId}
                    onChange={(e) => setMonedaSeleccionadaId(e.target.value)}
                    className="input"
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
                    className="input input--readonly"
                  />
                </Campo>

                <Campo label="Operación">
                  <select
                    value={tipoOperacion}
                    onChange={(e) => setTipoOperacion(e.target.value as OpcionOperacion)}
                    className="input"
                  >
                    <option value="Comprar">Comprar</option>
                    <option value="Vender">Vender</option>
                  </select>
                </Campo>

                <Campo label="Cantidad">
                  <input
                    type="number"
                    min="0"
                    step="0.00000001"
                    value={cantidad}
                    onChange={(e) => setCantidad(e.target.value)}
                    className="input"
                  />
                </Campo>

                <div className="operation-box">
                  <p>
                    Total estimado: <strong>{formatearDinero(totalOperacion)}</strong>
                  </p>
                  {monedaSeleccionada && (
                    <p className="operation-box__detail">
                      {monedaSeleccionada.name} · {monedaSeleccionada.symbol.toUpperCase()} · cambio
                      24h {monedaSeleccionada.price_change_percentage_24h?.toFixed(2) ?? 0}%
                    </p>
                  )}
                </div>

                <button
                  onClick={ejecutarOperacion}
                  disabled={!monedaSeleccionada || cantidadNumero <= 0}
                  className="primary-button"
                >
                  Ejecutar Orden
                </button>
              </div>
            </Caja>
          </div>

          <div className="right-column">
            <Caja
              titulo="Historial de Movimientos"
              ladoDerecho={
                <div className="toolbar">
                  <input
                    value={textoBusqueda}
                    onChange={(e) => setTextoBusqueda(e.target.value)}
                    placeholder="Buscar por categoría..."
                    className="input toolbar__search"
                  />
                  <button onClick={limpiarHistorial} className="secondary-button">
                    Limpiar Historial
                  </button>
                </div>
              }
            >
              {movimientosFiltrados.length === 0 ? (
                <TablaVacia mensaje="No hay órdenes ejecutadas." />
              ) : (
                <div className="table-wrapper">
                  <div className="table-header table-grid">
                    <span>Tipo</span>
                    <span>Moneda</span>
                    <span>Cantidad</span>
                    <span>Precio</span>
                    <span>Total</span>
                    <span>Fecha</span>
                  </div>

                  <div>
                    {movimientosFiltrados.map((movimiento) => (
                      <div key={movimiento.id} className="table-row table-grid">
                        <span>{movimiento.tipo}</span>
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
                <button onClick={cargarMonedas} className="secondary-button">
                  Actualizar precios
                </button>
              }
            >
              {estado === "loading" && <TablaVacia mensaje="Cargando precios del mercado..." />}
              {estado === "error" && <TablaVacia mensaje={error} />}
              {estado === "success" && (
                <div className="market-grid">
                  {monedas.map((moneda) => (
                    <button
                      key={moneda.id}
                      onClick={() => setMonedaSeleccionadaId(moneda.id)}
                      className="coin-card"
                    >
                      <div className="coin-card__top">
                        <img src={moneda.image} alt={moneda.name} className="coin-card__image" />
                        <div>
                          <p className="coin-card__name">{moneda.name}</p>
                          <p className="coin-card__symbol">{moneda.symbol}</p>
                        </div>
                      </div>

                      <div className="coin-card__bottom">
                        <p className="coin-card__price">{formatearDinero(moneda.current_price)}</p>
                        <p
                          className={
                            moneda.price_change_percentage_24h >= 0
                              ? "coin-card__change coin-card__change--up"
                              : "coin-card__change coin-card__change--down"
                          }
                        >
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