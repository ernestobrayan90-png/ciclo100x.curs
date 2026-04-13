import { useState, useEffect, useRef, createContext, useContext } from "react";

// ── DESIGN TOKENS ──────────────────────────────────────────────────────────────
const T = {
  gold:"#D4AF6A", goldBright:"#F0C96E", goldDim:"#A07840", goldGlow:"rgba(212,175,106,0.15)",
  dark:"#080B0F", d1:"#0C1018", d2:"#111820", d3:"#182030", d4:"#1E2A3C", d5:"#253348",
  green:"#4ABA8C", red:"#E05252", blue:"#5B9BD5", purple:"#9B7FD4",
  orange:"#E6883A", white:"#E8EDF4", dim:"#4A5870", dim2:"#8898B0",
  navy:"#0A1628", navyLight:"#0F1E35",
  accent:"#C5A055",
};

// ── FONTS ─────────────────────────────────────────────────────────────────────
const FONT_DISPLAY = "'Cormorant Garamond', 'Book Antiqua', Georgia, serif";
const FONT_BODY = "'Crimson Pro', 'Palatino Linotype', Georgia, serif";
const FONT_MONO = "'JetBrains Mono', 'Fira Code', 'Courier New', monospace";

// ── AUTH CONTEXT ───────────────────────────────────────────────────────────────
const AuthCtx = createContext(null);
const useAuth = () => useContext(AuthCtx);

// ── STORAGE ────────────────────────────────────────────────────────────────────
const DB = {
  getUsers:    () => { try { return JSON.parse(localStorage.getItem("c100x_users")||"[]"); } catch { return []; } },
  saveUsers:   (u) => localStorage.setItem("c100x_users", JSON.stringify(u)),
  getSession:  () => { try { return JSON.parse(localStorage.getItem("c100x_session")||"null"); } catch { return null; } },
  saveSession: (u) => localStorage.setItem("c100x_session", JSON.stringify(u)),
  clearSession:()  => localStorage.removeItem("c100x_session"),
  initAdmin:   () => {
    const users = DB.getUsers();
    if (!users.find(u=>u.username==="admin")) {
      DB.saveUsers([...users, { id:"admin_001", username:"admin", email:"admin@ciclo100x.com", password:btoa("Admin2024!"), role:"admin", name:"Administrador", nivel:"X", joinedAt:new Date().toISOString(), lastLogin:null, progress:{}, quizScores:[], active:true }]);
    }
  },
};

const useLocalStorage = (key, def) => {
  const [v, setV] = useState(() => { try { const s=localStorage.getItem(key); return s?JSON.parse(s):def; } catch { return def; } });
  const set = (val) => { const next=typeof val==="function"?val(v):val; setV(next); try { localStorage.setItem(key,JSON.stringify(next)); } catch {} };
  return [v, set];
};

// ── NIVELES ────────────────────────────────────────────────────────────────────
const NIVELES = [
  {n:"X",  c:"$10",     ac:"$300",        aa:"$200",        sig:"$20"},
  {n:"0",  c:"$20",     ac:"$600",        aa:"$400",        sig:"$40"},
  {n:"1",  c:"$40",     ac:"$1,500",      aa:"$1,000",      sig:"$100"},
  {n:"2",  c:"$100",    ac:"$3,750",      aa:"$2,500",      sig:"$250"},
  {n:"3",  c:"$250",    ac:"$7,500",      aa:"$5,000",      sig:"$500"},
  {n:"4",  c:"$500",    ac:"$15,000",     aa:"$10,000",     sig:"$1,000"},
  {n:"5",  c:"$1,000",  ac:"$37,500",     aa:"$25,000",     sig:"$2,500"},
  {n:"6",  c:"$2,500",  ac:"$75,000",     aa:"$50,000",     sig:"$5,000"},
  {n:"7",  c:"$5,000",  ac:"$150,000",    aa:"$100,000",    sig:"$10,000"},
  {n:"8",  c:"$10,000", ac:"$375,000",    aa:"$250,000",    sig:"$25,000"},
  {n:"9",  c:"$25,000", ac:"$750,000",    aa:"$500,000",    sig:"$50,000"},
  {n:"10", c:"$50,000", ac:"$1,500,000",  aa:"$1,000,000",  sig:"$100,000"},
];

// ── QUIZ DATA ──────────────────────────────────────────────────────────────────
const PREGUNTAS = [
  {cat:"trading",q:"¿Qué es el trading?",ops:["Apostar al azar","Comprar y vender activos para obtener ganancia del movimiento de precios","Solo para expertos en matemáticas","Jugar en la bolsa"],c:1,exp:"Trading es aprovechar los movimientos de precio de activos. No es azar — tiene reglas y estrategia."},
  {cat:"trading",q:"¿Qué es un pip en trading?",ops:["Una moneda virtual","La unidad mínima de movimiento de precio","Un tipo de indicador","El nombre de una orden"],c:1,exp:"Un pip es la unidad más pequeña de cambio en el precio. Con 0.01 lotes, cada pip vale $0.01."},
  {cat:"trading",q:"¿Qué es el Take Profit (TP)?",ops:["El precio donde cierras con pérdida","El precio donde cierras automáticamente con ganancia","El costo de la operación","El tamaño del lote"],c:1,exp:"El TP cierra la operación automáticamente tomando la ganancia. En Ciclo100x: 666 pips = $6.66."},
  {cat:"trading",q:"¿Qué es el Stop Loss (SL)?",ops:["Una orden de compra","El nivel donde cierras automáticamente para limitar pérdida","El beneficio máximo","Una comisión del broker"],c:1,exp:"El SL cierra la operación si el precio va en tu contra. En Ciclo100x: 1000 pips = $10."},
  {cat:"trading",q:"¿Qué es el apalancamiento?",ops:["Una comisión extra","Operar con más dinero del que tienes depositado","El tamaño de la cuenta","Un tipo de análisis"],c:1,exp:"Permite controlar posiciones grandes con poco capital. Exness ofrece hasta 1:2000."},
  {cat:"trading",q:"¿Qué es el win rate?",ops:["El porcentaje de ganancia por operación","El porcentaje de operaciones ganadoras","La velocidad del mercado","El límite de pérdida mensual"],c:1,exp:"Win rate = porcentaje de operaciones ganadoras. Ciclo100x tiene un win rate histórico de 80-90%."},
  {cat:"ciclo",q:"¿A qué hora exacta entras al mercado en el Ciclo100x?",ops:["7:30am","8:10am","9:00am","8:00am"],c:1,exp:"8:10am hora México = apertura NY. El oro hace sus movimientos más fuertes ahí."},
  {cat:"ciclo",q:"¿Cuántos timeframes debes analizar antes de entrar?",ops:["Solo 1H","4H y 1H","4H, 2H y 1H","Solo 4H"],c:2,exp:"4H + 2H + 1H deben coincidir en color. Luego bajas a 1M para ejecutar."},
  {cat:"ciclo",q:"¿Qué haces si las velas no coinciden?",ops:["Entras con mitad del lote","Esperas 30 minutos","No operas ese día","Buscas otra señal"],c:2,exp:"Si no coinciden — no operas ese día. La duda también es un NO automático."},
  {cat:"ciclo",q:"¿Cuántos pips de TP tiene el sistema?",ops:["500","800","666","1000"],c:2,exp:"TP = 666 pips = $6.66 de ganancia con 0.01 lotes."},
  {cat:"ciclo",q:"¿Por qué te vas a hacer el desayuno?",ops:["Para ahorrar tiempo","Para eliminar interferencia emocional","Porque el trade dura mucho","Por rutina"],c:1,exp:"Al irte físicamente eliminas la posibilidad de interferir con el sistema."},
  {cat:"ciclo",q:"¿Cuántos SL en un mes activan la regla de parar?",ops:["5","10","3","7"],c:3,exp:"7 SL en un mes = paras el resto del mes. Protege la psicología y el capital."},
  {cat:"cuentas",q:"¿Cuántas cuentas opera el sistema?",ops:["1","2","3","4"],c:2,exp:"3 cuentas: Normal, Agresiva y Cajero. Las 3 hacen el mismo trade."},
  {cat:"cuentas",q:"¿Qué porcentaje de los retiros de la Cajero va al bolsillo?",ops:["50%","25%","100%","75%"],c:3,exp:"75% al bolsillo personal y 25% a la Cuenta Normal."},
  {cat:"cuentas",q:"¿Cuándo retiras de la Cuenta Cajero?",ops:["Cada semana fijo","Solo cuando el saldo supera el capital base","Al final de cada mes","Después de cada TP"],c:1,exp:"Solo retiras cuando el saldo supera el capital base (High Water Mark)."},
  {cat:"niveles",q:"¿Cuánto capital operativo tiene el Nivel X?",ops:["$5","$10","$20","$50"],c:1,exp:"$10 es el capital del Nivel X. Con 0.01 lotes ganas $6.66 por TP."},
  {cat:"niveles",q:"¿Cuál es la meta de acumulación del Nivel X (Normal)?",ops:["$200","$600","$300","$150"],c:2,exp:"$300 = siguiente capital ($20) × 15 SL de blindaje."},
  {cat:"niveles",q:"¿En qué nivel alcanzas $750/mes de retiro?",ops:["Nivel 0","Nivel 1","Entre Nivel 2 y 3","Nivel 4"],c:2,exp:"Los $750/mes se cruzan entre el Nivel 2 y 3 de la Cuenta Cajero."},
  {cat:"psicologia",q:"¿Qué es un 'día azul'?",ops:["Un día con muchas ganancias","Mente no clara → no operas","Día con noticias importantes","Día de análisis"],c:1,exp:"Día azul = mente no clara, cansado o mal día personal. No operas."},
  {cat:"psicologia",q:"¿Cuál es el mayor enemigo del Ciclo100x?",ops:["El mercado","El broker","La impaciencia del propio trader","Las noticias"],c:2,exp:"El único que puede romper el sistema eres tú mismo."},
];

// ── GLOBAL STYLES ─────────────────────────────────────────────────────────────
const globalStyleSheet = `
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;0,700;1,300;1,400;1,500&family=Crimson+Pro:ital,wght@0,300;0,400;0,600;1,300;1,400&family=JetBrains+Mono:wght@300;400;500&display=swap');
  
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  
  ::-webkit-scrollbar { width: 6px; }
  ::-webkit-scrollbar-track { background: #080B0F; }
  ::-webkit-scrollbar-thumb { background: #253348; border-radius: 3px; }
  ::-webkit-scrollbar-thumb:hover { background: #D4AF6A44; }

  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(16px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes shimmer {
    0%   { background-position: -200% center; }
    100% { background-position: 200% center; }
  }
  @keyframes pulse-gold {
    0%, 100% { box-shadow: 0 0 0 0 rgba(212,175,106,0); }
    50%       { box-shadow: 0 0 0 8px rgba(212,175,106,0.08); }
  }
  @keyframes spin {
    to { transform: rotate(360deg); }
  }
  .fade-up { animation: fadeUp 0.5s ease both; }
  .fade-up-d1 { animation: fadeUp 0.5s 0.1s ease both; }
  .fade-up-d2 { animation: fadeUp 0.5s 0.2s ease both; }
  .fade-up-d3 { animation: fadeUp 0.5s 0.3s ease both; }

  .nav-btn { transition: all 0.2s ease; }
  .nav-btn:hover { color: #D4AF6A !important; }
  .nav-btn.active { background: linear-gradient(135deg, #D4AF6A18, #D4AF6A08) !important; border-color: #D4AF6A44 !important; color: #D4AF6A !important; }

  .card-hover { transition: all 0.25s ease; }
  .card-hover:hover { transform: translateY(-2px); box-shadow: 0 12px 40px rgba(0,0,0,0.4); border-color: #D4AF6A22 !important; }

  .btn-primary { transition: all 0.2s ease; }
  .btn-primary:hover { filter: brightness(1.12); transform: translateY(-1px); box-shadow: 0 8px 24px rgba(212,175,106,0.25); }
  .btn-primary:active { transform: translateY(0); }

  .btn-ghost { transition: all 0.2s ease; }
  .btn-ghost:hover { background: rgba(212,175,106,0.08) !important; color: #D4AF6A !important; border-color: #D4AF6A44 !important; }

  .quiz-opt { transition: all 0.18s ease; cursor: pointer; }
  .quiz-opt:hover { background: rgba(212,175,106,0.06) !important; border-color: #D4AF6A44 !important; }

  .ornament { 
    background: linear-gradient(90deg, transparent, #D4AF6A, transparent);
    height: 1px;
  }

  .gold-text {
    background: linear-gradient(135deg, #D4AF6A, #F0C96E, #A07840, #D4AF6A);
    background-size: 300% auto;
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }

  input, select { transition: border-color 0.2s, box-shadow 0.2s; }
  input:focus, select:focus {
    border-color: #D4AF6A66 !important;
    box-shadow: 0 0 0 3px rgba(212,175,106,0.08) !important;
    outline: none;
  }
`;

// ── ESTILOS ────────────────────────────────────────────────────────────────────
const S = {
  app:  {
    background: T.dark,
    minHeight: "100vh",
    color: T.white,
    fontFamily: FONT_BODY,
    backgroundImage: `
      radial-gradient(ellipse at 20% 0%, rgba(212,175,106,0.04) 0%, transparent 50%),
      radial-gradient(ellipse at 80% 100%, rgba(91,155,213,0.03) 0%, transparent 50%)
    `,
  },
  card: (extra={}) => ({
    background: `linear-gradient(135deg, ${T.d2}, ${T.d1})`,
    border: `1px solid rgba(212,175,106,0.1)`,
    borderRadius: 16,
    padding: "1.75rem",
    backdropFilter: "blur(8px)",
    ...extra,
  }),
  cardGlass: (extra={}) => ({
    background: `rgba(15, 30, 53, 0.6)`,
    border: `1px solid rgba(212,175,106,0.12)`,
    borderRadius: 16,
    padding: "1.75rem",
    backdropFilter: "blur(12px)",
    ...extra,
  }),
  inp: (extra={}) => ({
    width: "100%",
    background: `rgba(37, 51, 72, 0.5)`,
    border: `1px solid rgba(212,175,106,0.15)`,
    borderRadius: 10,
    padding: "0.8rem 1.1rem",
    color: T.white,
    fontSize: "0.95rem",
    outline: "none",
    fontFamily: FONT_BODY,
    boxSizing: "border-box",
    ...extra,
  }),
  btn: (bg=T.gold, color=T.dark, extra={}) => ({
    background: bg,
    color,
    border: "none",
    borderRadius: 10,
    padding: "0.8rem 1.75rem",
    fontWeight: "600",
    fontSize: "0.9rem",
    cursor: "pointer",
    fontFamily: FONT_DISPLAY,
    letterSpacing: "0.05em",
    ...extra,
  }),
  lbl: {
    fontFamily: FONT_MONO,
    fontSize: "0.58rem",
    letterSpacing: "0.38em",
    color: T.gold,
    textTransform: "uppercase",
    marginBottom: "0.6rem",
    display: "block",
    opacity: 0.85,
  },
  pill: (c) => ({
    background: c+"18",
    color: c,
    border: `1px solid ${c}33`,
    padding: "0.2rem 0.7rem",
    borderRadius: 6,
    fontSize: "0.68rem",
    fontFamily: FONT_MONO,
    display: "inline-block",
    letterSpacing: "0.05em",
  }),
  divider: {
    height: 1,
    background: `linear-gradient(90deg,transparent,${T.gold}30,transparent)`,
    margin: "2.25rem 0",
  },
  g2: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: "1.25rem" },
  g3: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(195px,1fr))", gap: "1rem" },
  h1: { fontFamily: FONT_DISPLAY, fontSize: "clamp(2.5rem,8vw,4.5rem)", fontWeight: "300", lineHeight: 1.05, letterSpacing: "-0.02em" },
  h2: { fontFamily: FONT_DISPLAY, fontSize: "clamp(1.6rem,4vw,2.75rem)", fontWeight: "400", lineHeight: 1.1, marginBottom: "0.85rem", letterSpacing: "-0.01em" },
  h3: { fontFamily: FONT_DISPLAY, fontSize: "1.35rem", fontWeight: "500", lineHeight: 1.2, marginBottom: "0.5rem" },
  pg: { maxWidth: 900, margin: "0 auto", padding: "2.5rem 1.5rem" },
  body: { color: T.dim2, lineHeight: 1.75, fontSize: "0.95rem", fontFamily: FONT_BODY },
};

// ── INJECT STYLES ─────────────────────────────────────────────────────────────
const STYLE_ID = "ciclo100x-global-styles";
function StyleInjector() {
  useEffect(() => {
    if (document.getElementById(STYLE_ID)) return; // ya existe, no duplicar
    const el = document.createElement("style");
    el.id = STYLE_ID;
    el.textContent = globalStyleSheet;
    document.head.appendChild(el);
    return () => {
      const existing = document.getElementById(STYLE_ID);
      if (existing) existing.remove();
    };
  }, []);
  return null;
}

// ── COMPONENTES UI ─────────────────────────────────────────────────────────────
function Input({ label, type="text", value, onChange, placeholder, error, icon }) {
  const [show, setShow] = useState(false);
  const isPass = type === "password";
  return (
    <div style={{ marginBottom: "1.1rem" }}>
      {label && <label style={{ ...S.lbl, marginBottom: "0.45rem" }}>{label}</label>}
      <div style={{ position: "relative" }}>
        {icon && <span style={{ position: "absolute", left: "1rem", top: "50%", transform: "translateY(-50%)", fontSize: "0.95rem", pointerEvents: "none", opacity: 0.5 }}>{icon}</span>}
        <input
          type={isPass && show ? "text" : type}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          style={S.inp({ paddingLeft: icon ? "2.75rem" : "1.1rem", paddingRight: isPass ? "3rem" : "1.1rem", borderColor: error ? T.red + "66" : "rgba(212,175,106,0.15)" })}
        />
        {isPass && (
          <button onClick={() => setShow(!show)} style={{ position: "absolute", right: "1rem", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: T.dim2, fontSize: "0.85rem", padding: 0 }}>
            {show ? "🙈" : "👁️"}
          </button>
        )}
      </div>
      {error && <div style={{ color: T.red, fontSize: "0.78rem", marginTop: "0.35rem", fontFamily: FONT_MONO }}>⚠ {error}</div>}
    </div>
  );
}

function Badge({ text, color=T.gold }) {
  return <span style={S.pill(color)}>{text}</span>;
}

function Avatar({ name, size=36 }) {
  const initials = (name || "?").split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
  const colors = [T.blue, T.green, T.purple, T.orange, T.gold];
  const bg = colors[name ? name.charCodeAt(0) % colors.length : 0];
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%",
      background: `linear-gradient(135deg, ${bg}, ${bg}88)`,
      display: "flex", alignItems: "center", justifyContent: "center",
      fontWeight: "700", fontSize: size * 0.36, color: T.dark,
      flexShrink: 0, fontFamily: FONT_MONO,
      border: `2px solid ${bg}33`,
      boxShadow: `0 4px 12px ${bg}22`,
    }}>{initials}</div>
  );
}

// ── DECORATIVE ELEMENTS ────────────────────────────────────────────────────────
function GoldDivider({ width="100%", margin="1.5rem 0" }) {
  return (
    <div style={{ margin, width, display: "flex", alignItems: "center", gap: "0.75rem" }}>
      <div style={{ flex: 1, height: 1, background: `linear-gradient(90deg, transparent, ${T.gold}30)` }} />
      <div style={{ width: 4, height: 4, borderRadius: "50%", background: T.gold, opacity: 0.5 }} />
      <div style={{ flex: 1, height: 1, background: `linear-gradient(90deg, ${T.gold}30, transparent)` }} />
    </div>
  );
}

function SectionTag({ text }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.75rem" }}>
      <div style={{ width: 24, height: 1, background: T.gold, opacity: 0.5 }} />
      <span style={{ ...S.lbl, marginBottom: 0 }}>{text}</span>
    </div>
  );
}

// ── NAVBAR ─────────────────────────────────────────────────────────────────────
const NAVITEMS = [
  { id: "inicio",        label: "Inicio" },
  { id: "curso_general", label: "📚 Curso Trading" },
  { id: "curso",         label: "🎯 Ciclo100x" },
  { id: "trading",       label: "Trading" },
  { id: "estrategia",    label: "Estrategia" },
  { id: "cuentas",       label: "Cuentas" },
  { id: "niveles",       label: "Niveles" },
  { id: "reglas",        label: "Reglas" },
  { id: "rutina",        label: "Rutina" },
  { id: "proyeccion",    label: "Proyección" },
  { id: "bitacora",      label: "Bitácora" },
  { id: "quiz",          label: "Quiz" },
];

function Navbar({ sec, setSec, user, onLogout, onProfile }) {
  return (
    <nav style={{
      background: `rgba(8, 11, 15, 0.95)`,
      borderBottom: `1px solid rgba(212,175,106,0.12)`,
      padding: "0.6rem 1.25rem",
      display: "flex",
      gap: "0.2rem",
      flexWrap: "wrap",
      justifyContent: "center",
      position: "sticky",
      top: 0,
      zIndex: 100,
      backdropFilter: "blur(20px)",
    }}>
      {/* Logo */}
      <div style={{ display: "flex", alignItems: "center", marginRight: "0.5rem" }}>
        <span style={{ fontFamily: FONT_DISPLAY, fontSize: "1.05rem", fontWeight: "600", color: T.gold, letterSpacing: "0.08em" }}>C100X</span>
      </div>

      {NAVITEMS.map(item => (
        <button
          key={item.id}
          onClick={() => setSec(item.id)}
          className={`nav-btn${sec === item.id ? " active" : ""}`}
          style={{
            background: "transparent",
            color: sec === item.id ? T.gold : T.dim2,
            border: `1px solid ${sec === item.id ? T.gold + "44" : "transparent"}`,
            borderRadius: "8px",
            padding: "0.35rem 0.7rem",
            cursor: "pointer",
            fontSize: "0.72rem",
            fontFamily: FONT_MONO,
            letterSpacing: "0.06em",
            fontWeight: sec === item.id ? "500" : "300",
            whiteSpace: "nowrap",
          }}
        >
          {item.label}
        </button>
      ))}

      <div style={{ marginLeft: "auto", display: "flex", gap: "0.4rem", alignItems: "center" }}>
        <button onClick={onProfile} className="btn-ghost" style={{ background: "transparent", border: `1px solid rgba(212,175,106,0.2)`, borderRadius: 8, padding: "0.35rem 0.75rem", cursor: "pointer", color: T.dim2, fontSize: "0.72rem", fontFamily: FONT_MONO, display: "flex", alignItems: "center", gap: "0.4rem" }}>
          <Avatar name={user.name} size={18} />
          <span>{user.name.split(" ")[0]}</span>
        </button>
        {user.role === "admin" && (
          <button onClick={() => setSec("admin")} className="btn-ghost" style={{ background: "transparent", border: `1px solid ${T.red}33`, borderRadius: 8, padding: "0.35rem 0.65rem", cursor: "pointer", color: T.red, fontSize: "0.72rem", fontFamily: FONT_MONO }}>⚙</button>
        )}
        <button onClick={onLogout} className="btn-ghost" style={{ background: "transparent", border: `1px solid rgba(255,255,255,0.08)`, borderRadius: 8, padding: "0.35rem 0.65rem", cursor: "pointer", color: T.dim, fontSize: "0.72rem" }}>↩</button>
      </div>
    </nav>
  );
}

// ── AUTH SCREEN ────────────────────────────────────────────────────────────────
function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", username: "", email: "", password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const set = (k) => (v) => setForm(f => ({ ...f, [k]: v }));

  function validate() {
    const e = {};
    if (mode === "register") {
      if (!form.name.trim()) e.name = "El nombre es requerido";
      if (form.username.length < 3) e.username = "Mínimo 3 caracteres";
      if (!/^[a-zA-Z0-9_]+$/.test(form.username)) e.username = "Solo letras, números y _";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Email inválido";
      if (form.password.length < 6) e.password = "Mínimo 6 caracteres";
      if (form.password !== form.confirm) e.confirm = "Las contraseñas no coinciden";
    } else {
      if (!form.username.trim()) e.username = "Ingresa tu usuario o email";
      if (!form.password.trim()) e.password = "Ingresa tu contraseña";
    }
    return e;
  }

  function handleSubmit() {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setErrors({}); setLoading(true);
    setTimeout(() => {
      const users = DB.getUsers();
      if (mode === "register") {
        if (users.find(u => u.username === form.username || u.email === form.email)) { setErrors({ username: "Usuario o email ya registrado" }); setLoading(false); return; }
        const nu = { id: `user_${Date.now()}`, username: form.username.toLowerCase(), email: form.email.toLowerCase(), password: btoa(form.password), role: "student", name: form.name, nivel: "X", joinedAt: new Date().toISOString(), lastLogin: new Date().toISOString(), progress: {}, quizScores: [], active: true };
        DB.saveUsers([...users, nu]); DB.saveSession(nu); onAuth(nu);
      } else {
        const id = form.username.toLowerCase();
        const user = users.find(u => (u.username === id || u.email === id) && u.password === btoa(form.password));
        if (!user) { setErrors({ password: "Credenciales incorrectas" }); setLoading(false); return; }
        if (!user.active) { setErrors({ password: "Cuenta desactivada." }); setLoading(false); return; }
        const updated = { ...user, lastLogin: new Date().toISOString() };
        DB.saveUsers(users.map(u => u.id === user.id ? updated : u)); DB.saveSession(updated); onAuth(updated);
      }
      setLoading(false);
    }, 600);
  }

  return (
    <div style={{
      minHeight: "100vh",
      background: T.dark,
      backgroundImage: `
        radial-gradient(ellipse at 30% 20%, rgba(212,175,106,0.06) 0%, transparent 55%),
        radial-gradient(ellipse at 70% 80%, rgba(91,155,213,0.04) 0%, transparent 55%)
      `,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      padding: "2rem 1.25rem",
    }}>
      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: "3rem" }} className="fade-up">
        <div style={{ fontFamily: FONT_MONO, fontSize: "0.62rem", letterSpacing: "0.6em", color: T.gold, opacity: 0.6, marginBottom: "1rem", textTransform: "uppercase" }}>Academia de Trading</div>
        <h1 style={{ ...S.h1, color: T.white, marginBottom: "0.25rem" }}>
          CICLO<span className="gold-text">100X</span>
        </h1>
        <div style={{ fontFamily: FONT_DISPLAY, fontSize: "1.1rem", color: T.dim2, fontStyle: "italic", fontWeight: "300", marginBottom: "1.5rem" }}>
          El sistema. La disciplina. La libertad.
        </div>
        <div className="ornament" style={{ width: 120, margin: "0 auto" }} />
      </div>

      {/* Card */}
      <div style={{ ...S.card(), width: "100%", maxWidth: 420 }} className="fade-up-d1">
        {/* Tabs */}
        <div style={{ display: "flex", background: "rgba(37,51,72,0.4)", borderRadius: 10, padding: 4, marginBottom: "1.75rem", border: `1px solid rgba(212,175,106,0.08)` }}>
          {[["login", "Iniciar sesión"], ["register", "Crear cuenta"]].map(([m, l]) => (
            <button key={m} onClick={() => { setMode(m); setErrors({}); }}
              style={{
                flex: 1, padding: "0.55rem", border: "none", borderRadius: 8, cursor: "pointer",
                fontFamily: FONT_DISPLAY, fontWeight: mode === m ? "600" : "300",
                fontSize: "0.88rem",
                background: mode === m ? `linear-gradient(135deg, ${T.gold}, ${T.goldDim})` : "transparent",
                color: mode === m ? T.dark : T.dim2,
                transition: "all 0.25s",
                letterSpacing: "0.03em",
              }}>{l}</button>
          ))}
        </div>

        {mode === "register" && <Input label="Nombre completo" value={form.name} onChange={set("name")} placeholder="Tu nombre completo" icon="👤" error={errors.name} />}
        <Input label={mode === "login" ? "Usuario o Email" : "Nombre de usuario"} value={form.username} onChange={set("username")} placeholder={mode === "login" ? "usuario o email" : "solo_letras_y_numeros"} icon="🔑" error={errors.username} />
        {mode === "register" && <Input label="Email" type="email" value={form.email} onChange={set("email")} placeholder="tu@email.com" icon="📧" error={errors.email} />}
        <Input label="Contraseña" type="password" value={form.password} onChange={set("password")} placeholder="••••••••" error={errors.password} />
        {mode === "register" && <Input label="Confirmar contraseña" type="password" value={form.confirm} onChange={set("confirm")} placeholder="••••••••" error={errors.confirm} />}

        <button onClick={handleSubmit} disabled={loading} className="btn-primary" style={{
          ...S.btn(`linear-gradient(135deg, ${T.gold}, ${T.goldDim})`, T.dark, { width: "100%", padding: "0.95rem", fontSize: "0.95rem", marginTop: "0.5rem", opacity: loading ? 0.7 : 1, letterSpacing: "0.08em" })
        }}>
          {loading ? "⏳ Procesando..." : mode === "login" ? "→ Entrar a la Academia" : "→ Crear mi cuenta"}
        </button>

        {mode === "login" && (
          <div style={{ marginTop: "1.5rem", padding: "1rem 1.1rem", background: "rgba(37,51,72,0.3)", borderRadius: 10, fontSize: "0.78rem", fontFamily: FONT_MONO, color: T.dim2, lineHeight: 1.9, border: `1px solid rgba(212,175,106,0.08)` }}>
            <div style={{ color: T.gold, marginBottom: "0.35rem", fontSize: "0.58rem", letterSpacing: "0.3em" }}>ACCESO DEMO</div>
            <div>Usuario: <span style={{ color: T.white }}>admin</span></div>
            <div>Contraseña: <span style={{ color: T.white }}>contacta al administrador</span></div>
          </div>
        )}
      </div>

      <div style={{ marginTop: "2rem", fontFamily: FONT_MONO, fontSize: "0.6rem", letterSpacing: "0.25em", color: T.dim, opacity: 0.5 }}>
        XAUUSD · EXNESS MT5 · 8:10AM MÉXICO
      </div>
    </div>
  );
}

// ── PROFILE MODAL ──────────────────────────────────────────────────────────────
function ProfileModal({ user, onClose, onUpdate }) {
  const [tab, setTab] = useState("perfil");
  const [form, setForm] = useState({ name: user.name, email: user.email, newPass: "", confirmPass: "" });
  const [nivel, setNivel] = useState(user.nivel);
  const [msg, setMsg] = useState(""); const [err, setErr] = useState("");

  function saveProfile() {
    if (form.newPass && form.newPass !== form.confirmPass) { setErr("Las contraseñas no coinciden"); return; }
    const users = DB.getUsers();
    const updated = { ...user, name: form.name, email: form.email, nivel, ...(form.newPass ? { password: btoa(form.newPass) } : {}) };
    DB.saveUsers(users.map(u => u.id === user.id ? updated : u)); DB.saveSession(updated);
    onUpdate(updated); setMsg("✓ Perfil actualizado"); setErr(""); setTimeout(() => setMsg(""), 3000);
  }

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.88)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: "1rem", backdropFilter: "blur(4px)" }}>
      <div style={{ ...S.card(), width: "100%", maxWidth: 460, maxHeight: "85vh", overflowY: "auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
            <Avatar name={user.name} size={44} />
            <div>
              <div style={{ fontFamily: FONT_DISPLAY, fontWeight: "600", fontSize: "1.1rem" }}>{user.name}</div>
              <div style={{ fontSize: "0.72rem", color: T.dim2, fontFamily: FONT_MONO, marginTop: "0.15rem" }}>@{user.username} · Nivel {user.nivel}</div>
            </div>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", color: T.dim, cursor: "pointer", fontSize: "1.1rem", padding: "0.25rem" }}>✕</button>
        </div>

        <div style={{ display: "flex", background: "rgba(37,51,72,0.4)", borderRadius: 10, padding: 4, marginBottom: "1.5rem", gap: 3 }}>
          {[["perfil", "Perfil"], ["nivel", "Nivel"], ["historial", "Historial"]].map(([t, l]) => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: "0.45rem", border: "none", borderRadius: 7, cursor: "pointer", fontFamily: FONT_DISPLAY, fontSize: "0.82rem", background: tab === t ? `linear-gradient(135deg, ${T.gold}, ${T.goldDim})` : "transparent", color: tab === t ? T.dark : T.dim2, transition: "all 0.2s" }}>{l}</button>
          ))}
        </div>

        {msg && <div style={{ background: `${T.green}12`, border: `1px solid ${T.green}33`, borderRadius: 10, padding: "0.75rem 1rem", marginBottom: "1rem", fontSize: "0.82rem", color: T.green, fontFamily: FONT_MONO }}>{msg}</div>}
        {err && <div style={{ background: `${T.red}12`, border: `1px solid ${T.red}33`, borderRadius: 10, padding: "0.75rem 1rem", marginBottom: "1rem", fontSize: "0.82rem", color: T.red, fontFamily: FONT_MONO }}>⚠ {err}</div>}

        {tab === "perfil" && (<>
          <Input label="Nombre completo" value={form.name} onChange={v => setForm(f => ({ ...f, name: v }))} icon="👤" />
          <Input label="Email" type="email" value={form.email} onChange={v => setForm(f => ({ ...f, email: v }))} icon="📧" />
          <GoldDivider margin="1.25rem 0" />
          <div style={{ ...S.lbl, marginBottom: "0.75rem" }}>Cambiar contraseña (opcional)</div>
          <Input label="Nueva contraseña" type="password" value={form.newPass} onChange={v => setForm(f => ({ ...f, newPass: v }))} placeholder="Dejar vacío para no cambiar" />
          <Input label="Confirmar nueva contraseña" type="password" value={form.confirmPass} onChange={v => setForm(f => ({ ...f, confirmPass: v }))} placeholder="••••••••" />
          <button onClick={saveProfile} className="btn-primary" style={S.btn(`linear-gradient(135deg,${T.gold},${T.goldDim})`, T.dark, { width: "100%", padding: "0.85rem" })}>Guardar cambios</button>
        </>)}

        {tab === "nivel" && (<>
          <SectionTag text="Selecciona tu nivel actual" />
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "1.25rem" }}>
            {NIVELES.map(n => (
              <button key={n.n} onClick={() => setNivel(n.n)} style={{ background: nivel === n.n ? `linear-gradient(135deg,${T.gold},${T.goldDim})` : "transparent", color: nivel === n.n ? T.dark : T.gold, border: `1px solid ${T.gold}33`, borderRadius: 8, padding: "0.4rem 0.85rem", cursor: "pointer", fontFamily: FONT_MONO, fontWeight: "600", fontSize: "0.82rem", transition: "all 0.2s" }}>{n.n}</button>
            ))}
          </div>
          <button onClick={saveProfile} className="btn-primary" style={S.btn(`linear-gradient(135deg,${T.gold},${T.goldDim})`, T.dark, { width: "100%", padding: "0.85rem" })}>Actualizar nivel</button>
        </>)}

        {tab === "historial" && (
          user.quizScores?.length === 0 ? (
            <div style={{ textAlign: "center", color: T.dim, padding: "2rem", fontFamily: FONT_MONO, fontSize: "0.8rem" }}>Sin resultados de quiz aún</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
              {[...(user.quizScores || [])].reverse().slice(0, 10).map((s, i) => (
                <div key={i} style={{ background: "rgba(37,51,72,0.3)", borderRadius: 10, padding: "0.85rem 1rem", display: "flex", justifyContent: "space-between", alignItems: "center", border: `1px solid rgba(212,175,106,0.08)` }}>
                  <div>
                    <div style={{ fontSize: "0.88rem", fontWeight: "600", fontFamily: FONT_DISPLAY }}>{s.cat === "todo" ? "Quiz Completo" : `Quiz: ${s.cat}`}</div>
                    <div style={{ fontSize: "0.72rem", color: T.dim2, fontFamily: FONT_MONO, marginTop: "0.1rem" }}>{new Date(s.date).toLocaleDateString("es-MX")}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ color: s.pct >= 75 ? T.green : s.pct >= 50 ? T.gold : T.red, fontWeight: "700", fontSize: "1.1rem", fontFamily: FONT_MONO }}>{s.pct}%</div>
                    <div style={{ fontSize: "0.72rem", color: T.dim2 }}>{s.score}/{s.total}</div>
                  </div>
                </div>
              ))}
            </div>
          )
        )}
      </div>
    </div>
  );
}

// ── CANDLESTICK CHART ──────────────────────────────────────────────────────────
function CandleChart({ candles, width=320, height=180, showLabels=true, animate=false }) {
  const [frame, setFrame] = useState(animate ? 0 : candles.length);
  useEffect(() => { if (!animate) return; if (frame < candles.length) { const t = setTimeout(() => setFrame(f => f + 1), 350); return () => clearTimeout(t); }; }, [frame, animate, candles.length]);
  const visible = candles.slice(0, frame);
  if (!visible.length) return <div style={{ width, height, background: "rgba(37,51,72,0.3)", borderRadius: 10 }} />;
  const allP = visible.flatMap(c => [c.high, c.low]);
  const minP = Math.min(...allP), maxP = Math.max(...allP), range = maxP - minP || 1;
  const pad = { t: 16, b: 24, l: 8, r: 8 }, cH = height - pad.t - pad.b, cW = width - pad.l - pad.r;
  const cw = Math.max(8, cW / candles.length - 3), gap = cW / candles.length;
  const py = (p) => pad.t + cH - ((p - minP) / range) * cH, px = (i) => pad.l + i * gap + gap / 2;
  const grids = Array.from({ length: 4 }, (_, i) => minP + (range * i) / 3);
  return (
    <svg width={width} height={height} style={{ background: "rgba(24,32,48,0.8)", borderRadius: 10, display: "block", border: `1px solid rgba(212,175,106,0.08)` }}>
      {grids.map((p, i) => <g key={i}><line x1={pad.l} x2={width - pad.r} y1={py(p)} y2={py(p)} stroke="rgba(212,175,106,0.08)" strokeWidth={0.5} strokeDasharray="3,3" />{showLabels && <text x={width - pad.r + 2} y={py(p) + 4} fill={T.dim} fontSize={9} fontFamily={FONT_MONO}>{p.toFixed(0)}</text>}</g>)}
      {visible.map((c, i) => { const bull = c.close >= c.open, col = bull ? T.green : T.red, bT = py(Math.max(c.open, c.close)), bB = py(Math.min(c.open, c.close)); return (<g key={i}><line x1={px(i)} x2={px(i)} y1={py(c.high)} y2={py(c.low)} stroke={col} strokeWidth={1.5} /><rect x={px(i) - cw / 2} y={bT} width={cw} height={Math.max(2, bB - bT)} fill={col} rx={1} opacity={0.85} /></g>); })}
      {showLabels && visible.map((c, i) => i % Math.ceil(visible.length / 5) === 0 && <text key={i} x={px(i)} y={height - 6} fill={T.dim} fontSize={8} fontFamily={FONT_MONO} textAnchor="middle">{c.label || ""}</text>)}
    </svg>
  );
}

// ── MINI QUIZ ──────────────────────────────────────────────────────────────────
// BUG FIX: Score was calculated incorrectly on last question due to async state.
// Now tracks final score via ref-style accumulation and calls onComplete reliably.
function MiniQuiz({ questions, onComplete }) {
  const [qi, setQi] = useState(0);
  const [sel, setSel] = useState(null);
  const [correct, setCorrect] = useState(0); // renamed from score for clarity
  const [done, setDone] = useState(false);
  const [finalPct, setFinalPct] = useState(0);

  function answer(idx) {
    if (sel !== null) return;
    setSel(idx);
  }

  function next() {
    // Calculate this question's result synchronously before state update
    const isCorrect = sel === questions[qi].c;
    const newCorrect = correct + (isCorrect ? 1 : 0);

    if (qi + 1 >= questions.length) {
      // Last question — compute final and mark done
      const pct = Math.round((newCorrect / questions.length) * 100);
      setFinalPct(pct);
      setCorrect(newCorrect);
      setDone(true);
      onComplete(pct); // always fires, always with correct value
    } else {
      setCorrect(newCorrect);
      setQi(q => q + 1);
      setSel(null);
    }
  }

  if (done) {
    return (
      <div style={{ background: "rgba(24,32,48,0.6)", borderRadius: 14, padding: "1.5rem", textAlign: "center", border: `1px solid rgba(212,175,106,0.1)` }}>
        <div style={{ fontSize: "2.5rem", marginBottom: "0.5rem" }}>{finalPct >= 80 ? "🏆" : finalPct >= 60 ? "💪" : "📚"}</div>
        <div style={{ color: finalPct >= 80 ? T.green : finalPct >= 60 ? T.gold : T.red, fontWeight: "700", fontSize: "2rem", fontFamily: FONT_MONO }}>{finalPct}%</div>
        <div style={{ color: T.white, marginTop: "0.5rem", fontFamily: FONT_DISPLAY, fontSize: "1rem" }}>
          {finalPct >= 80 ? "¡Lección dominada!" : finalPct >= 60 ? "¡Bien! Puedes continuar." : "Repasa antes de continuar."}
        </div>
      </div>
    );
  }

  const q = questions[qi];
  const ok = sel === q.c;
  return (
    <div style={{ background: "rgba(24,32,48,0.6)", borderRadius: 14, padding: "1.5rem", border: `1px solid rgba(212,175,106,0.1)` }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.75rem" }}>
        <span style={{ fontFamily: FONT_MONO, fontSize: "0.65rem", color: T.gold, letterSpacing: "0.1em" }}>QUIZ · {qi + 1}/{questions.length}</span>
        <span style={{ fontFamily: FONT_MONO, fontSize: "0.65rem", color: T.dim2 }}>{correct} correctas</span>
      </div>
      <div style={{ height: 2, background: "rgba(37,51,72,0.6)", borderRadius: 2, marginBottom: "1.1rem", overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${(qi / questions.length) * 100}%`, background: `linear-gradient(90deg, ${T.gold}, ${T.goldBright})`, borderRadius: 2, transition: "width 0.4s" }} />
      </div>
      <p style={{ color: T.white, fontSize: "0.95rem", lineHeight: 1.6, marginBottom: "1rem", fontWeight: "500", fontFamily: FONT_DISPLAY }}>{q.q}</p>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem", marginBottom: "0.85rem" }}>
        {q.ops.map((op, i) => {
          let bg = "rgba(37,51,72,0.4)", border = "rgba(212,175,106,0.1)", col = T.dim2;
          if (sel !== null) {
            if (i === q.c) { bg = `${T.green}15`; border = T.green + "66"; col = T.green; }
            else if (i === sel && i !== q.c) { bg = `${T.red}15`; border = T.red + "66"; col = T.red; }
          }
          return (
            <button key={i} onClick={() => answer(i)} className={sel === null ? "quiz-opt" : ""}
              style={{ background: bg, border: `1px solid ${border}`, borderRadius: 10, padding: "0.7rem 1rem", color: col, textAlign: "left", cursor: sel === null ? "pointer" : "default", fontSize: "0.88rem", fontFamily: FONT_BODY, display: "flex", gap: "0.65rem", alignItems: "center" }}>
              <span style={{ fontFamily: FONT_MONO, fontSize: "0.7rem", flexShrink: 0, color: border === "rgba(212,175,106,0.1)" ? T.dim : col, opacity: 0.85 }}>
                {sel !== null && i === q.c ? "✓" : sel === i ? "✗" : String.fromCharCode(65 + i)}
              </span>
              {op}
            </button>
          );
        })}
      </div>
      {sel !== null && (
        <div>
          <div style={{ background: ok ? `${T.green}10` : `${T.red}10`, border: `1px solid ${ok ? T.green : T.red}33`, borderRadius: 10, padding: "0.85rem 1rem", marginBottom: "0.75rem", fontSize: "0.85rem", color: T.white, lineHeight: 1.65, fontFamily: FONT_BODY }}>
            <span style={{ fontFamily: FONT_MONO, fontSize: "0.62rem", color: ok ? T.green : T.red, display: "block", marginBottom: "0.3rem", letterSpacing: "0.1em" }}>{ok ? "✓ CORRECTO" : "✗ INCORRECTO"}</span>
            {q.exp}
          </div>
          <button onClick={next} className="btn-primary" style={S.btn(`linear-gradient(135deg,${T.gold},${T.goldDim})`, T.dark, { width: "100%", fontSize: "0.88rem" })}>
            {qi + 1 >= questions.length ? "Ver resultado →" : "Siguiente →"}
          </button>
        </div>
      )}
    </div>
  );
}

// ── PAIR QUIZ (reemplaza MatchExercise — sin drag & drop, 100% confiable) ─────────
// Muestra cada definición una por una y el alumno elige el término correcto entre opciones.
function PairQuiz({ pairs, onComplete }) {
  const [qi, setQi] = useState(0);
  const [sel, setSel] = useState(null);
  const [correct, setCorrect] = useState(0);
  const [done, setDone] = useState(false);

  // FIX: options stored in state — never re-shuffled during render, only on question change
  const buildOptions = (idx) => {
    const correctTerm = pairs[idx].term;
    const distractors = pairs
      .map(p => p.term)
      .filter(t => t !== correctTerm)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    return [...distractors, correctTerm].sort(() => Math.random() - 0.5);
  };
  const [options, setOptions] = useState(() => buildOptions(0));

  function pick(term) {
    if (sel !== null) return;
    setSel(term);
    if (term === pairs[qi].term) setCorrect(c => c + 1);
  }

  function next() {
    if (qi + 1 >= pairs.length) { setDone(true); onComplete(); }
    else {
      const nextQi = qi + 1;
      setQi(nextQi);
      setSel(null);
      setOptions(buildOptions(nextQi));
    }
  }
  }

  if (done) return (
    <div style={{ background: "rgba(24,32,48,0.6)", borderRadius: 14, padding: "1.5rem", textAlign: "center" }}>
      <div style={{ fontSize: "2.5rem" }}>🎯</div>
      <div style={{ color: T.green, fontWeight: "700", marginTop: "0.5rem", fontFamily: FONT_DISPLAY, fontSize: "1.1rem" }}>
        ¡Completado! {correct}/{pairs.length} correctas
      </div>
    </div>
  );

  const q = pairs[qi];
  const isOk = sel === q.term;
  return (
    <div style={{ background: "rgba(24,32,48,0.6)", borderRadius: 14, padding: "1.5rem", border: `1px solid rgba(212,175,106,0.1)` }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.75rem" }}>
        <span style={{ fontFamily: FONT_MONO, fontSize: "0.65rem", color: T.gold, letterSpacing: "0.1em" }}>
          CONCEPTO · {qi + 1}/{pairs.length}
        </span>
        <span style={{ fontFamily: FONT_MONO, fontSize: "0.65rem", color: T.dim2 }}>{correct} correctas</span>
      </div>
      <div style={{ height: 2, background: "rgba(37,51,72,0.6)", borderRadius: 2, marginBottom: "1.1rem", overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${(qi / pairs.length) * 100}%`, background: `linear-gradient(90deg, ${T.gold}, ${T.goldBright})`, borderRadius: 2, transition: "width 0.4s" }} />
      </div>
      <p style={{ color: T.dim2, fontSize: "0.82rem", fontFamily: FONT_MONO, letterSpacing: "0.06em", marginBottom: "0.5rem", textTransform: "uppercase" }}>¿Qué término corresponde a esta definición?</p>
      <div style={{ ...S.card({ marginBottom: "1.1rem", padding: "1rem 1.25rem", borderLeft: `3px solid ${T.gold}44` }) }}>
        <p style={{ color: T.white, fontSize: "0.95rem", lineHeight: 1.65, margin: 0, fontFamily: FONT_BODY }}>{q.def}</p>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem", marginBottom: "0.85rem" }}>
        {options.map((term, i) => {
          let bg = "rgba(37,51,72,0.4)", border = "rgba(212,175,106,0.1)", col = T.dim2;
          if (sel !== null) {
            if (term === q.term) { bg = `${T.green}15`; border = T.green + "66"; col = T.green; }
            else if (term === sel) { bg = `${T.red}15`; border = T.red + "66"; col = T.red; }
          }
          return (
            <button key={i} onClick={() => pick(term)} className={sel === null ? "quiz-opt" : ""}
              style={{ background: bg, border: `1px solid ${border}`, borderRadius: 10, padding: "0.7rem 1rem", color: col, textAlign: "left", cursor: sel === null ? "pointer" : "default", fontSize: "0.88rem", fontFamily: FONT_MONO, fontWeight: "600", display: "flex", gap: "0.65rem", alignItems: "center" }}>
              <span style={{ opacity: 0.6, fontSize: "0.72rem" }}>
                {sel !== null && term === q.term ? "✓" : sel === term ? "✗" : String.fromCharCode(65 + i)}
              </span>
              {term}
            </button>
          );
        })}
      </div>
      {sel !== null && (
        <div>
          <div style={{ background: isOk ? `${T.green}10` : `${T.red}10`, border: `1px solid ${isOk ? T.green : T.red}33`, borderRadius: 10, padding: "0.75rem 1rem", marginBottom: "0.75rem", fontSize: "0.85rem", color: T.white, fontFamily: FONT_BODY }}>
            <span style={{ fontFamily: FONT_MONO, fontSize: "0.62rem", color: isOk ? T.green : T.red, display: "block", marginBottom: "0.2rem" }}>
              {isOk ? "✓ CORRECTO" : `✗ INCORRECTO — la respuesta era: ${q.term}`}
            </span>
            {q.def}
          </div>
          <button onClick={next} className="btn-primary" style={S.btn(`linear-gradient(135deg,${T.gold},${T.goldDim})`, T.dark, { width: "100%", fontSize: "0.88rem" })}>
            {qi + 1 >= pairs.length ? "Ver resultado →" : "Siguiente →"}
          </button>
        </div>
      )}
    </div>
  );
}

// ── TRADE SIMULATOR ────────────────────────────────────────────────────────────
function TradeSimulator({ onComplete }) {
  const scenarios = [
    { id: 1, name: "Oro — Apertura NY", price: 2345.50, tp: 2352.16, sl: 2335.50, desc: "4H, 2H y 1H están en verde. Sin noticias rojas. ¿Qué haces?", correctDir: "buy", exp: "Con las 3 velas en VERDE debes entrar en BUY. Confluencia alcista confirmada." },
    { id: 2, name: "Oro — Señal bajista", price: 2310.00, tp: 2303.34, sl: 2320.00, desc: "Las 3 velas apuntan hacia abajo. No hay noticias rojas.", correctDir: "sell", exp: "Con las 3 velas en ROJO entras en SELL. Confluencia bajista perfecta." },
    { id: 3, name: "Oro — Velas mixtas", price: 2380.00, tp: null, sl: null, desc: "4H está verde, pero 2H está roja. ¿Qué dice el sistema?", correctDir: "skip", exp: "La regla es absoluta: si los 3 timeframes NO coinciden, no operas ese día." },
  ];
  const [si, setSi] = useState(0);
  const [chosen, setChosen] = useState(null);
  const [result, setResult] = useState(null);
  const [allDone, setAllDone] = useState(false);
  const [score, setScore] = useState(0);
  const sc = scenarios[si];

  function choose(dir) {
    if (chosen) return;
    setChosen(dir);
    const isCorrect = dir === sc.correctDir;
    if (isCorrect) setScore(s => s + 1);
    setResult(isCorrect ? "correct" : "incorrect");
  }
  function next() {
    if (si + 1 >= scenarios.length) { setAllDone(true); onComplete(); }
    else { setSi(i => i + 1); setChosen(null); setResult(null); }
  }

  if (allDone) return (
    <div style={{ background: "rgba(24,32,48,0.6)", borderRadius: 14, padding: "1.5rem", textAlign: "center" }}>
      <div style={{ fontSize: "2.5rem" }}>🎯</div>
      <div style={{ color: T.green, fontWeight: "700", marginTop: "0.5rem", fontFamily: FONT_DISPLAY, fontSize: "1.1rem" }}>Simulador completado — {score}/3</div>
    </div>
  );
  return (
    <div style={{ background: "rgba(24,32,48,0.6)", borderRadius: 14, padding: "1.5rem", border: `1px solid rgba(212,175,106,0.1)` }}>
      <div style={{ fontFamily: FONT_MONO, fontSize: "0.62rem", color: T.gold, marginBottom: "0.85rem", letterSpacing: "0.2em" }}>SIMULADOR — ESCENARIO {si + 1}/3</div>
      <div style={{ background: "rgba(37,51,72,0.4)", borderRadius: 10, padding: "0.9rem 1rem", marginBottom: "1.1rem", border: `1px solid rgba(212,175,106,0.08)` }}>
        <div style={{ color: T.gold, fontWeight: "600", marginBottom: "0.5rem", fontFamily: FONT_DISPLAY, fontSize: "1rem" }}>{sc.name}</div>
        <p style={{ color: T.dim2, margin: 0, lineHeight: 1.7, fontFamily: FONT_BODY, fontSize: "0.9rem" }}>{sc.desc}</p>
        {sc.tp && <div style={{ marginTop: "0.65rem", color: T.dim2, fontFamily: FONT_MONO, fontSize: "0.78rem" }}>
          Precio: <span style={{ color: T.white }}>{sc.price}</span> · TP: <span style={{ color: T.green }}>{sc.tp}</span> · SL: <span style={{ color: T.red }}>{sc.sl}</span>
        </div>}
      </div>
      {!chosen && (
        <div style={{ display: "flex", gap: "0.6rem" }}>
          <button onClick={() => choose("buy")} className="btn-primary" style={S.btn(`linear-gradient(135deg,${T.green},#3AA070)`, T.dark, { flex: 1 })}>📈 Comprar</button>
          <button onClick={() => choose("sell")} className="btn-primary" style={S.btn(`linear-gradient(135deg,${T.red},#C03030)`, T.white, { flex: 1 })}>📉 Vender</button>
          <button onClick={() => choose("skip")} className="btn-ghost" style={S.btn("transparent", T.dim2, { flex: 1, border: `1px solid rgba(212,175,106,0.15)` })}>⏭ No operar</button>
        </div>
      )}
      {result && (
        <div>
          <div style={{ background: result === "correct" ? `${T.green}10` : `${T.red}10`, border: `1px solid ${result === "correct" ? T.green : T.red}44`, borderRadius: 12, padding: "1rem", marginBottom: "0.85rem" }}>
            <div style={{ fontSize: "2rem", marginBottom: "0.3rem", textAlign: "center" }}>{result === "correct" ? "✅" : "❌"}</div>
            <div style={{ color: result === "correct" ? T.green : T.red, fontWeight: "700", fontFamily: FONT_DISPLAY, fontSize: "1rem", textAlign: "center" }}>{result === "correct" ? "¡Correcto!" : "Incorrecto"}</div>
            <div style={{ color: T.dim2, fontSize: "0.83rem", marginTop: "0.45rem", fontFamily: FONT_BODY, lineHeight: 1.6 }}>
              {sc.exp} {result !== "correct" && <span style={{ color: T.gold }}>La acción correcta era: <strong>{sc.correctDir === "buy" ? "COMPRAR" : sc.correctDir === "sell" ? "VENDER" : "NO OPERAR"}</strong></span>}
            </div>
          </div>
          <button onClick={next} className="btn-primary" style={S.btn(`linear-gradient(135deg,${T.gold},${T.goldDim})`, T.dark, { width: "100%" })}>
            {si + 1 >= scenarios.length ? "Ver resultado →" : "Siguiente escenario →"}
          </button>
        </div>
      )}
    </div>
  );
}

// ── RISK CALC EXERCISE ─────────────────────────────────────────────────────────
function RiskCalcExercise({ onComplete }) {
  const correct = { lote: "0.01", tp: "6.66", sl: "10" };
  const [vals, setVals] = useState({ lote: "", tp: "", sl: "" });
  const [checked, setChecked] = useState(false);
  const [done, setDone] = useState(false);
  const inpOk = (k) => checked && vals[k].replace("$", "").trim() === correct[k];
  const inpErr = (k) => checked && vals[k].replace("$", "").trim() !== correct[k];
  function check() {
    setChecked(true);
    if (Object.keys(correct).every(k => vals[k].replace("$", "").trim() === correct[k])) {
      setTimeout(() => { setDone(true); onComplete(); }, 600);
    }
  }
  function reset() { setVals({ lote: "", tp: "", sl: "" }); setChecked(false); }
  if (done) return (
    <div style={{ background: "rgba(24,32,48,0.6)", borderRadius: 14, padding: "1.5rem", textAlign: "center" }}>
      <div style={{ fontSize: "2.5rem" }}>🧮</div>
      <div style={{ color: T.green, fontWeight: "700", marginTop: "0.5rem", fontFamily: FONT_DISPLAY, fontSize: "1.1rem" }}>¡Cálculos correctos!</div>
    </div>
  );
  return (
    <div style={{ background: "rgba(24,32,48,0.6)", borderRadius: 14, padding: "1.5rem", border: `1px solid rgba(212,175,106,0.1)` }}>
      <SectionTag text="Ejercicio — Calcula el riesgo" />
      <p style={{ color: T.dim2, fontSize: "0.88rem", lineHeight: 1.7, marginBottom: "1.1rem", fontFamily: FONT_BODY }}>Con capital de $10 en XAUUSD y 0.01 lotes, completa los valores del Ciclo100x:</p>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem", marginBottom: "1.1rem" }}>
        {[["lote", "Tamaño del lote a usar"], ["tp", "Ganancia si el TP se activa ($) — 666 pips"], ["sl", "Pérdida si el SL se activa ($) — 1000 pips"]].map(([key, label]) => (
          <div key={key}>
            <label style={{ display: "block", fontFamily: FONT_MONO, fontSize: "0.6rem", color: T.dim2, marginBottom: "0.35rem", letterSpacing: "0.12em", textTransform: "uppercase" }}>{label}</label>
            <input value={vals[key]} onChange={e => setVals(v => ({ ...v, [key]: e.target.value }))}
              style={{ ...S.inp({ background: inpOk(key) ? `${T.green}08` : inpErr(key) ? `${T.red}08` : "rgba(37,51,72,0.4)", borderColor: inpOk(key) ? T.green + "55" : inpErr(key) ? T.red + "55" : "rgba(212,175,106,0.15)" }) }} />
            {inpErr(key) && <div style={{ fontSize: "0.73rem", color: T.red, marginTop: "0.25rem", fontFamily: FONT_MONO }}>Respuesta correcta: {correct[key]}</div>}
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: "0.5rem" }}>
        <button onClick={check} className="btn-primary" style={S.btn(`linear-gradient(135deg,${T.gold},${T.goldDim})`, T.dark, { flex: 1 })}>Verificar cálculos</button>
        {checked && <button onClick={reset} className="btn-ghost" style={S.btn("transparent", T.dim2, { border: `1px solid rgba(212,175,106,0.15)` })}>Reintentar</button>}
      </div>
    </div>
  );
}

// ── TIMEFRAME SORTER ───────────────────────────────────────────────────────────
function TimeframeSorter({ onComplete }) {
  // Reemplazado: sin drag & drop. El alumno elige el orden con botones.
  const correct = ["4H", "2H", "1H", "1M"];
  const [options] = useState(() => [...correct].sort(() => Math.random() - 0.5));
  const [selected, setSelected] = useState([]); // orden elegido por el alumno
  const [checked, setChecked] = useState(false);
  const [done, setDone] = useState(false);

  function pick(tf) {
    if (checked) return;
    if (selected.includes(tf)) {
      setSelected(s => s.filter(x => x !== tf)); // deseleccionar
    } else if (selected.length < correct.length) {
      setSelected(s => [...s, tf]);
    }
  }

  function check() {
    if (selected.length < correct.length) return;
    setChecked(true);
    if (selected.join(",") === correct.join(",")) {
      setTimeout(() => { setDone(true); onComplete(); }, 700);
    }
  }

  function reset() { setSelected([]); setChecked(false); }

  const isOk = checked && selected.join(",") === correct.join(",");

  if (done) return (
    <div style={{ background: "rgba(24,32,48,0.6)", borderRadius: 14, padding: "1.5rem", textAlign: "center" }}>
      <div style={{ fontSize: "2.5rem" }}>⏱️</div>
      <div style={{ color: T.green, fontWeight: "700", marginTop: "0.5rem", fontFamily: FONT_DISPLAY, fontSize: "1.1rem" }}>¡Orden correcto!</div>
    </div>
  );

  return (
    <div style={{ background: "rgba(24,32,48,0.6)", borderRadius: 14, padding: "1.5rem", border: `1px solid rgba(212,175,106,0.1)` }}>
      <SectionTag text="Ordenar — Timeframes del Ciclo100x" />
      <p style={{ color: T.dim2, fontSize: "0.88rem", lineHeight: 1.6, marginBottom: "0.75rem", fontFamily: FONT_BODY }}>
        Toca los timeframes en orden: del análisis general al de ejecución.
      </p>

      {/* Zona de seleccionados — muestra el orden elegido */}
      <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem", minHeight: 52, alignItems: "center", background: "rgba(37,51,72,0.3)", borderRadius: 10, padding: "0.6rem 0.85rem", border: `1px dashed rgba(212,175,106,0.2)`, flexWrap: "wrap" }}>
        {selected.length === 0
          ? <span style={{ color: T.dim, fontFamily: FONT_MONO, fontSize: "0.72rem" }}>Aquí aparecerá tu orden...</span>
          : selected.map((tf, i) => (
            <span key={tf} style={{ background: checked ? (correct[i] === tf ? `${T.green}20` : `${T.red}20`) : `${T.gold}15`, border: `1px solid ${checked ? (correct[i] === tf ? T.green : T.red) : T.gold}44`, borderRadius: 8, padding: "0.4rem 0.85rem", fontFamily: FONT_MONO, fontWeight: "700", color: checked ? (correct[i] === tf ? T.green : T.red) : T.gold, fontSize: "0.95rem" }}>
              {i + 1}. {tf}
            </span>
          ))
        }
      </div>

      {/* Botones de opciones */}
      <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem", flexWrap: "wrap" }}>
        {options.map(tf => {
          const isSelected = selected.includes(tf);
          return (
            <button key={tf} onClick={() => pick(tf)} disabled={checked}
              style={{ background: isSelected ? `${T.blue}20` : "rgba(37,51,72,0.4)", border: `1px solid ${isSelected ? T.blue : "rgba(212,175,106,0.2)"}`, borderRadius: 10, padding: "0.75rem 1.1rem", fontFamily: FONT_MONO, fontWeight: "700", fontSize: "1rem", color: isSelected ? T.blue : T.gold, cursor: checked ? "default" : "pointer", opacity: isSelected ? 0.5 : 1, transition: "all 0.15s" }}>
              {tf}
            </button>
          );
        })}
      </div>

      {checked && !isOk && (
        <div style={{ background: `${T.red}10`, border: `1px solid ${T.red}33`, borderRadius: 10, padding: "0.75rem", marginBottom: "0.85rem", fontSize: "0.82rem", color: T.red, fontFamily: FONT_MONO }}>
          Orden correcto: {correct.join(" → ")}
        </div>
      )}

      <div style={{ display: "flex", gap: "0.5rem" }}>
        <button onClick={check} disabled={selected.length < correct.length || checked} className="btn-primary"
          style={S.btn(selected.length < correct.length || checked ? "rgba(37,51,72,0.5)" : `linear-gradient(135deg,${T.gold},${T.goldDim})`, selected.length < correct.length || checked ? T.dim : T.dark, { flex: 1 })}>
          Verificar orden
        </button>
        {checked && !isOk && (
          <button onClick={reset} className="btn-ghost"
            style={S.btn("transparent", T.dim2, { border: `1px solid rgba(212,175,106,0.15)` })}>Reintentar</button>
        )}
      </div>
    </div>
  );
}


// ── FILL BLANK ─────────────────────────────────────────────────────────────────
function FillBlank({ sentences, onComplete }) {
  const [vals, setVals] = useState(() => sentences.map(() => ""));
  const [checked, setChecked] = useState(false);
  const [done, setDone] = useState(false);
  function check() {
    setChecked(true);
    if (sentences.every((s, i) => vals[i].toLowerCase().trim() === s.answer.toLowerCase())) {
      setTimeout(() => { setDone(true); onComplete(); }, 600);
    }
  }
  function reset() { setVals(sentences.map(() => "")); setChecked(false); }
  if (done) return (
    <div style={{ background: "rgba(24,32,48,0.6)", borderRadius: 14, padding: "1.5rem", textAlign: "center" }}>
      <div style={{ fontSize: "2.5rem" }}>✍️</div>
      <div style={{ color: T.green, fontWeight: "700", marginTop: "0.5rem", fontFamily: FONT_DISPLAY, fontSize: "1.1rem" }}>¡Completado!</div>
    </div>
  );
  const allOk = sentences.every((s, i) => vals[i].toLowerCase().trim() === s.answer.toLowerCase());
  return (
    <div style={{ background: "rgba(24,32,48,0.6)", borderRadius: 14, padding: "1.5rem", border: `1px solid rgba(212,175,106,0.1)` }}>
      <SectionTag text="Completa los espacios" />
      <div style={{ display: "flex", flexDirection: "column", gap: "0.9rem", marginBottom: "1.1rem" }}>
        {sentences.map((s, i) => {
          const ok = checked && vals[i].toLowerCase().trim() === s.answer.toLowerCase();
          const err = checked && vals[i].toLowerCase().trim() !== s.answer.toLowerCase();
          return (
            <div key={i}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap", fontSize: "0.92rem", color: T.dim2, lineHeight: 2.2, fontFamily: FONT_BODY }}>
                <span>{s.before}</span>
                <input value={vals[i]} onChange={e => { const nv = [...vals]; nv[i] = e.target.value; setVals(nv); }}
                  style={{ background: ok ? `${T.green}10` : err ? `${T.red}10` : "rgba(37,51,72,0.4)", border: `1px solid ${ok ? T.green + "55" : err ? T.red + "55" : "rgba(212,175,106,0.2)"}`, borderRadius: 8, padding: "0.3rem 0.65rem", color: T.white, fontSize: "0.9rem", outline: "none", fontFamily: FONT_MONO, width: 120, textAlign: "center" }} />
                <span>{s.after}</span>
              </div>
              {err && <div style={{ fontSize: "0.73rem", color: T.red, fontFamily: FONT_MONO }}>Respuesta: {s.answer}</div>}
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", gap: "0.5rem" }}>
        <button onClick={check} className="btn-primary" style={S.btn(`linear-gradient(135deg,${T.gold},${T.goldDim})`, T.dark, { flex: 1 })}>Verificar</button>
        {checked && !allOk && <button onClick={reset} className="btn-ghost" style={S.btn("transparent", T.dim2, { border: `1px solid rgba(212,175,106,0.15)` })}>Reintentar</button>}
      </div>
    </div>
  );
}

// ── LIVE CHART ─────────────────────────────────────────────────────────────────
// BUG FIX: onComplete was called inside SVG animation loop causing stale closure.
// Now managed cleanly via ref to avoid double-calls.
function LiveChart({ onComplete }) {
  const [phase, setPhase] = useState(0);
  const [running, setRunning] = useState(false);
  const [prices, setPrices] = useState([2340]);
  const [tradeResult, setTradeResult] = useState(null);
  const completedRef = useRef(false);
  const ENTRY = 2340, TP = 2346.66, SL = 2330;

  useEffect(() => {
    if (!running || tradeResult) return;
    const t = setInterval(() => {
      setPrices(p => {
        const last = p[p.length - 1];
        const move = (Math.random() - 0.42) * 3;
        const next = +(last + move).toFixed(2);
        const np = [...p, next];
        if (next >= TP && !tradeResult) { setTradeResult("tp"); setRunning(false); }
        if (next <= SL && !tradeResult) { setTradeResult("sl"); setRunning(false); }
        return np.slice(-40);
      });
    }, 120);
    return () => clearInterval(t);
  }, [running, tradeResult]);

  function openTrade() { setRunning(true); setPhase(1); }
  function reset() { setPrices([2340]); setTradeResult(null); setRunning(false); setPhase(0); completedRef.current = false; }
  function handleComplete() {
    if (!completedRef.current) { completedRef.current = true; onComplete(); }
  }

  const w = 300, h = 140, last = prices[prices.length - 1];
  const minP = Math.min(...prices, SL - 2), maxP = Math.max(...prices, TP + 2), range = maxP - minP || 1;
  const py = (p) => h - ((p - minP) / range) * h;
  const px = (i) => (i / (40 - 1)) * w;

  return (
    <div style={{ background: "rgba(24,32,48,0.6)", borderRadius: 14, padding: "1.5rem", border: `1px solid rgba(212,175,106,0.1)` }}>
      <div style={{ fontFamily: FONT_MONO, fontSize: "0.62rem", color: T.gold, marginBottom: "0.85rem", letterSpacing: "0.2em" }}>SIMULADOR EN VIVO — XAUUSD</div>
      {phase === 0 && (
        <>
          <p style={{ color: T.dim2, fontSize: "0.88rem", lineHeight: 1.7, marginBottom: "1.1rem", fontFamily: FONT_BODY }}>Observa un trade en tiempo real. Abre la posición y mira cómo el precio llega al TP (+$6.66) o activa el SL (-$10).</p>
          <div style={{ background: "rgba(37,51,72,0.3)", borderRadius: 10, padding: "0.85rem 1rem", marginBottom: "1.1rem", border: `1px solid rgba(212,175,106,0.08)` }}>
            {[["Entrada", ENTRY.toFixed(2), T.white], ["TP (+666 pips)", `${TP.toFixed(2)} (+$6.66)`, T.green], ["SL (-1000 pips)", `${SL.toFixed(2)} (-$10.00)`, T.red]].map(([k, v, c]) => (
              <div key={k} style={{ display: "flex", justifyContent: "space-between", marginTop: "0.35rem", fontFamily: FONT_MONO, fontSize: "0.82rem" }}>
                <span style={{ color: T.dim2 }}>{k}</span><span style={{ color: c }}>{v}</span>
              </div>
            ))}
          </div>
          <button onClick={openTrade} className="btn-primary" style={S.btn(`linear-gradient(135deg,${T.green},#3AA070)`, T.dark, { width: "100%" })}>📈 Abrir COMPRA (BUY) a {ENTRY}</button>
        </>
      )}
      {phase === 1 && (
        <>
          <svg width={w} height={h} style={{ background: "rgba(24,32,48,0.8)", borderRadius: 10, display: "block", marginBottom: "0.85rem", border: `1px solid rgba(212,175,106,0.08)` }}>
            <line x1={0} x2={w} y1={py(TP)} y2={py(TP)} stroke={T.green} strokeWidth={1} strokeDasharray="4,3" opacity={0.6} />
            <text x={2} y={py(TP) - 3} fill={T.green} fontSize={8} fontFamily={FONT_MONO}>TP {TP}</text>
            <line x1={0} x2={w} y1={py(SL)} y2={py(SL)} stroke={T.red} strokeWidth={1} strokeDasharray="4,3" opacity={0.6} />
            <text x={2} y={py(SL) + 10} fill={T.red} fontSize={8} fontFamily={FONT_MONO}>SL {SL}</text>
            <line x1={0} x2={w} y1={py(ENTRY)} y2={py(ENTRY)} stroke={T.gold} strokeWidth={1} strokeDasharray="2,4" opacity={0.45} />
            {prices.length > 1 && <polyline points={prices.map((p, i) => `${px(i)},${py(p)}`).join(" ")} fill="none" stroke={T.blue} strokeWidth={2} />}
            <circle cx={px(prices.length - 1)} cy={py(last)} r={3} fill={last >= ENTRY ? T.green : T.red} />
          </svg>
          <div style={{ background: "rgba(37,51,72,0.3)", borderRadius: 10, padding: "0.75rem 1rem", marginBottom: "0.85rem", display: "flex", justifyContent: "space-between", fontFamily: FONT_MONO, border: `1px solid rgba(212,175,106,0.08)` }}>
            <div>
              <div style={{ fontSize: "0.62rem", color: T.dim, marginBottom: "0.15rem", letterSpacing: "0.1em" }}>PRECIO ACTUAL</div>
              <div style={{ fontSize: "1rem", color: T.white, fontWeight: "600" }}>{last.toFixed(2)}</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: "0.62rem", color: T.dim, marginBottom: "0.15rem", letterSpacing: "0.1em" }}>P&L ESTIMADO</div>
              <div style={{ fontSize: "1rem", color: last >= ENTRY ? T.green : T.red, fontWeight: "600" }}>
                {last >= ENTRY ? "+" : ""}{((last - ENTRY) * 0.01).toFixed(2)}$
              </div>
            </div>
          </div>
          {!tradeResult && <div style={{ textAlign: "center", fontFamily: FONT_MONO, fontSize: "0.75rem", color: T.dim2, padding: "0.5rem" }}>⏳ Trade abierto… esperando TP o SL</div>}
          {tradeResult && (
            <>
              <div style={{ background: tradeResult === "tp" ? `${T.green}10` : `${T.red}10`, border: `1px solid ${tradeResult === "tp" ? T.green : T.red}44`, borderRadius: 12, padding: "1rem", marginBottom: "0.85rem", textAlign: "center" }}>
                <div style={{ fontSize: "2rem", marginBottom: "0.3rem" }}>{tradeResult === "tp" ? "🎉" : "💸"}</div>
                <div style={{ color: tradeResult === "tp" ? T.green : T.red, fontWeight: "700", fontSize: "1rem", fontFamily: FONT_DISPLAY }}>
                  {tradeResult === "tp" ? "¡TP alcanzado! +$6.66" : "SL activado — perdiste $10"}
                </div>
                <div style={{ color: T.dim2, fontSize: "0.82rem", marginTop: "0.3rem", fontFamily: FONT_BODY }}>
                  {tradeResult === "tp" ? "Anota en el journal: TP ✅" : "Anota la causa en el journal: ¿Mente/Velas/Noticia/Mercado?"}
                </div>
              </div>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <button onClick={reset} className="btn-ghost" style={S.btn("transparent", T.dim2, { flex: 1, border: `1px solid rgba(212,175,106,0.15)` })}>Intentar de nuevo</button>
                <button onClick={handleComplete} className="btn-primary" style={S.btn(`linear-gradient(135deg,${T.gold},${T.goldDim})`, T.dark, { flex: 1 })}>Completar →</button>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

// ── CANDLE BUILDER ─────────────────────────────────────────────────────────────
// BUG FIX: Previously blocked if user answered incorrectly — now shows retry button.
function CandleBuilder({ onComplete }) {
  const [si, setSi] = useState(0);
  const [sel, setSel] = useState(null);
  const [done, setDone] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const scenarios = [
    { q: "¿Qué tipo de vela es esta?", candles: [{ open: 100, high: 115, low: 95, close: 112, label: "?" }], options: ["Vela alcista (verde) — precio subió", "Vela bajista (roja) — precio bajó", "No hay forma de saberlo"], correct: 0, exp: "El precio cerró (112) MÁS ALTO que donde abrió (100) → vela VERDE/ALCISTA. Los compradores ganaron." },
    { q: "¿Qué representa el 'cuerpo' de una vela japonesa?", candles: [{ open: 110, high: 118, low: 98, close: 102, label: "?" }], options: ["La distancia entre máximo y mínimo", "La distancia entre apertura y cierre", "Solo el precio de cierre"], correct: 1, exp: "El CUERPO es la diferencia entre apertura y cierre. Las mechas (líneas delgadas) muestran máximo y mínimo." },
  ];
  const sc = scenarios[si];
  function pick(i) {
    if (sel !== null) return;
    setSel(i);
    setAttempts(a => a + 1);
  }
  function handleNext() {
    if (si + 1 < scenarios.length) { setSi(s => s + 1); setSel(null); }
    else { setDone(true); onComplete(); }
  }
  function retry() { setSel(null); }

  if (done) return (
    <div style={{ background: "rgba(24,32,48,0.6)", borderRadius: 14, padding: "1.5rem", textAlign: "center" }}>
      <div style={{ fontSize: "2.5rem" }}>🕯️</div>
      <div style={{ color: T.green, fontWeight: "700", marginTop: "0.5rem", fontFamily: FONT_DISPLAY, fontSize: "1.1rem" }}>¡Velas dominadas!</div>
    </div>
  );
  const isCorrect = sel === sc.correct;
  return (
    <div style={{ background: "rgba(24,32,48,0.6)", borderRadius: 14, padding: "1.5rem", border: `1px solid rgba(212,175,106,0.1)` }}>
      <SectionTag text={`Escenario ${si + 1}/${scenarios.length}`} />
      <div style={{ marginBottom: "1rem" }}>
        <CandleChart candles={sc.candles} width={300} height={140} animate={false} />
      </div>
      <p style={{ color: T.white, fontFamily: FONT_DISPLAY, fontSize: "1rem", marginBottom: "1rem" }}>{sc.q}</p>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem", marginBottom: "0.85rem" }}>
        {sc.options.map((op, i) => {
          let bg = "rgba(37,51,72,0.4)", border = "rgba(212,175,106,0.1)", col = T.dim2;
          if (sel !== null) {
            if (i === sc.correct) { bg = `${T.green}15`; border = T.green + "55"; col = T.green; }
            else if (i === sel && i !== sc.correct) { bg = `${T.red}15`; border = T.red + "55"; col = T.red; }
          }
          return (
            <button key={i} onClick={() => pick(i)} className={sel === null ? "quiz-opt" : ""}
              style={{ background: bg, border: `1px solid ${border}`, borderRadius: 10, padding: "0.7rem 1rem", color: col, textAlign: "left", cursor: sel === null ? "pointer" : "default", fontSize: "0.88rem", fontFamily: FONT_BODY }}>
              {op}
            </button>
          );
        })}
      </div>
      {sel !== null && (
        <div>
          <div style={{ background: isCorrect ? `${T.green}10` : `${T.red}10`, border: `1px solid ${isCorrect ? T.green : T.red}33`, borderRadius: 10, padding: "0.75rem", fontSize: "0.85rem", color: T.dim2, fontFamily: FONT_BODY, marginBottom: "0.75rem" }}>
            <span style={{ fontFamily: FONT_MONO, fontSize: "0.62rem", color: isCorrect ? T.green : T.red, display: "block", marginBottom: "0.3rem" }}>{isCorrect ? "✓ CORRECTO" : "✗ INCORRECTO"}</span>
            {sc.exp}
          </div>
          {isCorrect ? (
            <button onClick={handleNext} className="btn-primary" style={S.btn(`linear-gradient(135deg,${T.gold},${T.goldDim})`, T.dark, { width: "100%" })}>
              {si + 1 >= scenarios.length ? "Completar →" : "Siguiente →"}
            </button>
          ) : (
            <button onClick={retry} className="btn-ghost" style={S.btn("transparent", T.dim2, { width: "100%", border: `1px solid rgba(212,175,106,0.2)` })}>
              Intentar de nuevo →
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ── PATTERN RECOGNITION — NEW EXERCISE ────────────────────────────────────────
// Teaches: support/resistance, trend recognition, entry signals
function PatternRecognition({ onComplete }) {
  const patterns = [
    {
      title: "Soporte y Resistencia",
      desc: "El precio ha tocado el nivel 2330 tres veces y ha rebotado hacia arriba. Este nivel es un SOPORTE. ¿Qué esperas si el precio vuelve a ese nivel?",
      candles: [
        { open: 2335, high: 2348, low: 2330, close: 2344, label: "1" },
        { open: 2344, high: 2355, low: 2338, close: 2340, label: "2" },
        { open: 2340, high: 2342, low: 2330, close: 2338, label: "3" },
        { open: 2338, high: 2350, low: 2335, close: 2347, label: "4" },
        { open: 2347, high: 2358, low: 2330, close: 2332, label: "5" },
      ],
      options: ["El precio romperá hacia abajo definitivamente", "Probablemente rebotará hacia arriba (soporte)", "El precio se quedará exactamente en 2330"],
      correct: 1,
      exp: "Un SOPORTE es un nivel donde el precio ha rebotado varias veces. Los compradores 'defienden' ese precio. Aunque puede romperse, lo más probable es que rebote."
    },
    {
      title: "Tendencia alcista",
      desc: "Mira la secuencia de velas. ¿Qué tipo de tendencia ves?",
      candles: [
        { open: 2300, high: 2312, low: 2295, close: 2308, label: "1" },
        { open: 2308, high: 2325, low: 2305, close: 2320, label: "2" },
        { open: 2320, high: 2338, low: 2316, close: 2334, label: "3" },
        { open: 2334, high: 2350, low: 2330, close: 2346, label: "4" },
        { open: 2346, high: 2362, low: 2342, close: 2358, label: "5" },
      ],
      options: ["Tendencia bajista — el precio está cayendo", "Tendencia lateral — el precio no se mueve", "Tendencia alcista — el precio hace máximos cada vez más altos"],
      correct: 2,
      exp: "Tendencia ALCISTA: cada vela verde cierra más arriba que la anterior. El precio hace 'máximos más altos' y 'mínimos más altos'. En Ciclo100x, esta sería señal de BUY si 4H, 2H y 1H están todas verdes."
    },
  ];

  const [pi, setPi] = useState(0);
  const [sel, setSel] = useState(null);
  const [done, setDone] = useState(false);
  const p = patterns[pi];
  const isOk = sel === p.correct;

  function pick(i) { if (sel !== null) return; setSel(i); }
  function next() {
    if (pi + 1 >= patterns.length) { setDone(true); onComplete(); }
    else { setPi(i => i + 1); setSel(null); }
  }
  function retry() { setSel(null); }

  if (done) return (
    <div style={{ background: "rgba(24,32,48,0.6)", borderRadius: 14, padding: "1.5rem", textAlign: "center" }}>
      <div style={{ fontSize: "2.5rem" }}>📐</div>
      <div style={{ color: T.green, fontWeight: "700", marginTop: "0.5rem", fontFamily: FONT_DISPLAY, fontSize: "1.1rem" }}>¡Patrones identificados!</div>
    </div>
  );
  return (
    <div style={{ background: "rgba(24,32,48,0.6)", borderRadius: 14, padding: "1.5rem", border: `1px solid rgba(212,175,106,0.1)` }}>
      <SectionTag text={`Análisis Técnico · ${pi + 1}/${patterns.length}`} />
      <div style={{ color: T.gold, fontFamily: FONT_DISPLAY, fontWeight: "600", fontSize: "1rem", marginBottom: "0.5rem" }}>{p.title}</div>
      <div style={{ marginBottom: "0.85rem" }}>
        <CandleChart candles={p.candles} width={320} height={160} animate={true} />
      </div>
      <p style={{ color: T.white, fontFamily: FONT_DISPLAY, fontSize: "0.95rem", lineHeight: 1.6, marginBottom: "0.85rem" }}>{p.desc}</p>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem", marginBottom: "0.85rem" }}>
        {p.options.map((op, i) => {
          let bg = "rgba(37,51,72,0.4)", border = "rgba(212,175,106,0.1)", col = T.dim2;
          if (sel !== null) {
            if (i === p.correct) { bg = `${T.green}15`; border = T.green + "55"; col = T.green; }
            else if (i === sel && i !== p.correct) { bg = `${T.red}15`; border = T.red + "55"; col = T.red; }
          }
          return (
            <button key={i} onClick={() => pick(i)} className={sel === null ? "quiz-opt" : ""}
              style={{ background: bg, border: `1px solid ${border}`, borderRadius: 10, padding: "0.7rem 1rem", color: col, textAlign: "left", cursor: sel === null ? "pointer" : "default", fontSize: "0.88rem", fontFamily: FONT_BODY }}>
              {String.fromCharCode(65 + i)}. {op}
            </button>
          );
        })}
      </div>
      {sel !== null && (
        <div>
          <div style={{ background: isOk ? `${T.green}10` : `${T.red}10`, border: `1px solid ${isOk ? T.green : T.red}33`, borderRadius: 10, padding: "0.75rem", fontSize: "0.85rem", color: T.dim2, fontFamily: FONT_BODY, marginBottom: "0.75rem" }}>
            <span style={{ fontFamily: FONT_MONO, fontSize: "0.62rem", color: isOk ? T.green : T.red, display: "block", marginBottom: "0.3rem" }}>{isOk ? "✓ CORRECTO" : "✗ INCORRECTO"}</span>
            {p.exp}
          </div>
          {isOk ? (
            <button onClick={next} className="btn-primary" style={S.btn(`linear-gradient(135deg,${T.gold},${T.goldDim})`, T.dark, { width: "100%" })}>
              {pi + 1 >= patterns.length ? "Completar →" : "Siguiente →"}
            </button>
          ) : (
            <button onClick={retry} className="btn-ghost" style={S.btn("transparent", T.dim2, { width: "100%", border: `1px solid rgba(212,175,106,0.2)` })}>
              Intentar de nuevo →
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ── LECCIONES DATA ─────────────────────────────────────────────────────────────
const LESSONS_DATA = [
  // ── ETAPA 1: FUNDAMENTOS ──
  {
    id: "l1", etapa: 1, num: "1.1", title: "¿Qué es el Trading?", icon: "📊", xp: 50,
    content: [
      { type: "text", title: "Definición simple", body: "Trading es comprar y vender activos financieros — oro, divisas, acciones — para obtener ganancias del movimiento de precios.\n\nNo es suerte: es análisis + disciplina. La analogía perfecta: compras naranjas a $1 y las vendes a $1.50. Eso es trading, pero con oro, desde tu computadora, en segundos." },
      { type: "text", title: "¿Por qué sube y baja el precio?", body: "Oferta y demanda. Si muchos quieren comprar → precio sube. Si muchos quieren vender → precio baja.\n\nEl mercado del oro mueve más de $100 mil millones AL DÍA. Los bancos y fondos institucionales son los que realmente lo mueven. Ciclo100x se monta en esa corriente." },
      { type: "chart", title: "El precio del oro en acción", candles: [{ open: 2300, high: 2318, low: 2295, close: 2313, label: "L" }, { open: 2313, high: 2328, low: 2308, close: 2324, label: "M" }, { open: 2324, high: 2326, low: 2312, close: 2315, label: "M" }, { open: 2315, high: 2335, low: 2312, close: 2331, label: "J" }, { open: 2331, high: 2345, low: 2326, close: 2340, label: "V" }], animate: true },
      { type: "quiz", questions: [{ q: "¿Qué es el trading en su forma más simple?", ops: ["Jugar lotería con activos", "Comprar barato y vender caro (o vender caro y comprar barato)", "Solo para matemáticos expertos", "Adivinar hacia dónde va el mercado"], c: 1, exp: "Trading = aprovechar movimientos de precio con análisis y estrategia. No es adivinanza — tiene reglas claras." }, { q: "¿En qué activo opera el Ciclo100x?", ops: ["Acciones de Apple (AAPL)", "Bitcoin (BTC)", "XAUUSD — Oro vs Dólar", "Euro/Dólar (EURUSD)"], c: 2, exp: "XAUUSD = Oro vs Dólar americano. Es el activo más líquido y con mayor volumen en la apertura de la sesión de Nueva York — perfecto para el sistema." }] },
    ]
  },
  {
    id: "l2", etapa: 1, num: "1.2", title: "Glosario esencial", icon: "📖", xp: 60,
    content: [
      { type: "text", title: "El vocabulario del trader", body: "Antes de operar, necesitas dominar el idioma. Cada término tiene impacto directo en tus operaciones reales. Sin entender estos conceptos no puedes ejecutar el sistema correctamente." },
      { type: "pairquiz", pairs: [{ term: "Pip", def: "Unidad mínima de movimiento de precio" }, { term: "Lote", def: "Cantidad del activo que compras o vendes" }, { term: "Spread", def: "Diferencia entre precio de compra y de venta" }, { term: "Broker", def: "Empresa intermediaria que te conecta al mercado" }] },
      { type: "fillblank", sentences: [{ before: "Con 0.01 lotes en XAUUSD, cada pip vale $", after: ".", answer: "0.01" }, { before: "El Ciclo100x usa el broker", after: "para operar.", answer: "Exness" }, { before: "El TP del Ciclo100x es de", after: "pips.", answer: "666" }] },
    ]
  },
  {
    id: "l3", etapa: 1, num: "1.3", title: "Velas japonesas", icon: "🕯️", xp: 70,
    content: [
      { type: "text", title: "El lenguaje visual del mercado", body: "Las velas japonesas son la representación visual del precio. Cada vela muestra 4 datos: apertura, cierre, máximo y mínimo.\n\nEl COLOR revela el resultado: Verde (alcista) = compradores ganaron. Roja (bajista) = vendedores ganaron.\n\nEn Ciclo100x, necesitas ver si las velas de 4H, 2H y 1H son del mismo color para confirmar la entrada." },
      { type: "chart", title: "Tendencia bajista — 5 velas rojas seguidas", candles: [{ open: 2360, high: 2365, low: 2348, close: 2350, label: "1" }, { open: 2350, high: 2354, low: 2338, close: 2340, label: "2" }, { open: 2340, high: 2344, low: 2328, close: 2330, label: "3" }, { open: 2330, high: 2334, low: 2318, close: 2320, label: "4" }, { open: 2320, high: 2323, low: 2308, close: 2310, label: "5" }], animate: true },
      { type: "candle_builder" },
    ]
  },
  // ── ETAPA 2: EL SISTEMA ──
  {
    id: "l4", etapa: 2, num: "2.1", title: "La entrada perfecta", icon: "🎯", xp: 80,
    content: [
      { type: "text", title: "Los 5 pasos del Ciclo100x", body: "El sistema tiene una entrada muy específica. Cada paso es obligatorio:\n\n1️⃣ Revisa ForexFactory — ¿hay noticias rojas antes de 8:30am?\n2️⃣ Analiza el 4H — ¿verde o rojo?\n3️⃣ Confirma en 2H y 1H — ¿mismo color?\n4️⃣ Si coinciden → entra en 1M a las 8:10am\n5️⃣ Haz el desayuno — aleja de la pantalla\n\nSi tienes duda en cualquier paso → NO operas ese día." },
      { type: "timeframe_sorter" },
      { type: "simulator" },
    ]
  },
  {
    id: "l5", etapa: 2, num: "2.2", title: "TP, SL y Gestión de Riesgo", icon: "🛡️", xp: 90,
    content: [
      { type: "text", title: "Los límites que te protegen", body: "El TP (Take Profit) cierra tu operación automáticamente con ganancia. El SL (Stop Loss) limita tu pérdida máxima.\n\nEn Ciclo100x:\n• TP = 666 pips → +$6.66 con 0.01 lotes\n• SL = 1,000 pips → -$10.00 con 0.01 lotes\n\nParece asimétrico pero funciona: con 85% de win rate ganas consistentemente." },
      { type: "risk_calc" },
      { type: "live_chart" },
    ]
  },
  // ── ETAPA 3: ESTRUCTURA FINANCIERA ──
  {
    id: "l6", etapa: 3, num: "3.1", title: "Las 3 cuentas", icon: "💳", xp: 100,
    content: [
      { type: "text", title: "Normal · Agresiva · Cajero", body: "El sistema opera 3 cuentas simultáneas, cada una con función específica:\n\n🔵 NORMAL — crece despacio, blindaje de 15 SL\n🔴 AGRESIVA — sube de nivel rápido, blindaje de 10 SL\n💰 CAJERO — distribuye: 75% al bolsillo, 25% a la Normal\n\nLas 3 hacen el MISMO trade el mismo día a la misma hora." },
      { type: "quiz", questions: [{ q: "¿Cuántas cuentas opera el Ciclo100x simultáneamente?", ops: ["1 — solo una cuenta para todo", "2 — una para ganar, una para ahorrar", "3 — Normal, Agresiva y Cajero", "4 — una por cada objetivo"], c: 2, exp: "3 cuentas con funciones distintas pero haciendo el mismo trade. Esta estructura separa acumulación, crecimiento y retiros — haciendo el sistema autosuficiente." }, { q: "¿Qué porcentaje de los retiros de la Cajero va directamente a tu bolsillo?", ops: ["50% — mitad para ti", "25% — la minoría para ti", "100% — todo para ti", "75% — la mayoría para ti"], c: 3, exp: "75% al bolsillo personal y 25% se reinvierte en la Cuenta Normal para acelerarla. Con el tiempo la Cajero genera ingresos crecientes sin inyectar dinero externo." }] },
    ]
  },
  // ── ETAPA 4: ANÁLISIS TÉCNICO (NUEVA) ──
  {
    id: "l7", etapa: 4, num: "4.1", title: "Tendencias y Patrones", icon: "📈", xp: 110,
    content: [
      { type: "text", title: "Leer el mercado como un mapa", body: "El análisis técnico es el estudio del gráfico para identificar hacia dónde se dirige el precio. Se basa en un principio simple: la historia tiende a repetirse.\n\nLos 3 tipos de tendencia:\n📈 ALCISTA — el precio hace máximos y mínimos cada vez más altos\n📉 BAJISTA — el precio hace máximos y mínimos cada vez más bajos\n➡️ LATERAL — el precio oscila entre dos niveles sin dirección\n\nCiclo100x solo opera cuando hay tendencia CLARA." },
      { type: "pattern_recognition" },
      { type: "text", title: "Soportes y Resistencias", body: "Un SOPORTE es un nivel de precio donde el mercado ha rebotado hacia arriba varias veces. Los compradores 'defienden' ese precio.\n\nUna RESISTENCIA es un nivel donde el mercado ha rebotado hacia abajo varias veces. Los vendedores 'atacan' desde ahí.\n\nCuando el precio rompe un soporte → suele acelerar hacia abajo.\nCuando el precio rompe una resistencia → suele acelerar hacia arriba.\n\nEn Ciclo100x usamos la confluencia de velas para confirmar, no los niveles específicos. Pero entender soportes y resistencias te ayuda a tener contexto del mercado." },
      { type: "quiz", questions: [{ q: "Una tendencia ALCISTA se caracteriza por:", ops: ["Máximos cada vez más bajos", "Máximos y mínimos cada vez más altos", "El precio moviéndose de lado", "Velas alternando verde y roja"], c: 1, exp: "Tendencia alcista = escalera hacia arriba. Cada 'pico' es más alto que el anterior, y cada 'valle' también es más alto. Es la huella visual de los compradores dominando." }, { q: "¿Qué es un nivel de Soporte?", ops: ["Un nivel donde el precio suele caer bruscamente", "Un nivel donde el precio ha rebotado hacia arriba varias veces", "El precio mínimo histórico del activo", "Una zona donde el broker no permite operar"], c: 1, exp: "Soporte = 'piso' del mercado. Los compradores defienden ese nivel comprando cuando el precio llega ahí. No es infalible, pero estadísticamente tiende a provocar rebotes." }] },
    ]
  },
  {
    id: "l8", etapa: 4, num: "4.2", title: "Confluencia y Timing", icon: "⚡", xp: 120,
    content: [
      { type: "text", title: "¿Por qué la confluencia es todo?", body: "Confluencia = cuando múltiples señales apuntan en la MISMA dirección al MISMO tiempo.\n\nEn Ciclo100x:\n4H verde + 2H verde + 1H verde = confluencia alcista → BUY\n4H rojo + 2H rojo + 1H rojo = confluencia bajista → SELL\n\nCuando hay confluencia, estás operando CON los institucionales (bancos, fondos). Ellos ya eligieron la dirección. Tú solo te montas en la corriente.\n\nSin confluencia → NO operas. Nunca. Sin excepción." },
      { type: "chart", title: "Confluencia perfecta — las 3 velas en verde", candles: [{ open: 2340, high: 2358, low: 2336, close: 2354, label: "4H ✅" }, { open: 2354, high: 2371, low: 2350, close: 2367, label: "2H ✅" }, { open: 2367, high: 2383, low: 2363, close: 2379, label: "1H ✅" }], animate: false },
      { type: "text", title: "El timing: ¿Por qué exactamente las 8:10am?", body: "El mercado opera 24 horas pero no todas las horas son iguales:\n\n🌏 Sesión Tokio (12am-9am México): volumen bajo, movimientos erráticos\n🌍 Sesión Londres (3am-12pm México): comienza a activarse\n🌎 Sesión Nueva York (8am-5pm México): MÁXIMO volumen\n\nA las 8:10am México = 9:10am Eastern = apertura de NY. En ese momento los fondos institucionales americanos se posicionan masivamente. El oro hace su movimiento más limpio y predecible del día.\n\nNo es un horario arbitrario — es el momento exacto donde la confluencia tiene mayor probabilidad de mantenerse." },
      { type: "quiz", questions: [{ q: "¿Qué significa 'confluencia' en el Ciclo100x?", ops: ["Que el precio está en un soporte importante", "Que 4H, 2H y 1H apuntan en la misma dirección", "Que no hay noticias ese día", "Que el spread es bajo"], c: 1, exp: "Confluencia = los 3 timeframes apuntan en la misma dirección. Esto indica que los distintos tipos de participantes del mercado (largo, mediano y corto plazo) están alineados. Es la señal más fuerte del sistema." }, { q: "¿Por qué se opera a las 8:10am hora México?", ops: ["Porque el broker Exness solo está disponible esa hora", "Porque es la hora con menos noticias del día", "Es la apertura de la sesión NY — máximo volumen y dirección del oro", "Para coincidir con la sesión de Tokio"], c: 2, exp: "8:10am México = apertura NY. Es cuando los grandes fondos institucionales americanos se posicionan. El oro genera su movimiento más fuerte y predecible del día en ese momento." }] },
    ]
  },
  {
    id: "l9", etapa: 4, num: "4.3", title: "Psicología del Trader", icon: "🧠", xp: 130,
    content: [
      { type: "text", title: "El enemigo más peligroso: tú mismo", body: "Estadística real: el 80% de los traders fracasa. No por falta de estrategia — por PSICOLOGÍA.\n\nLas 3 emociones que destruyen traders:\n\n😰 MIEDO — Cierras antes del TP porque 'el precio podría regresar'\n🤑 CODICIA — Mueves el TP para ganar más, terminas perdiendo\n🙏 ESPERANZA — Quitas el SL esperando que el precio regrese\n\nCiclo100x resuelve las 3 con un mecanismo simple: te alejas de la pantalla." },
      { type: "pairquiz", pairs: [{ term: "Miedo", def: "Cerrar antes del TP por temor a perder lo ganado" }, { term: "Codicia", def: "Mover el TP para intentar ganar más, terminando en pérdida" }, { term: "Esperanza", def: "Quitar el Stop Loss esperando que el precio regrese" }, { term: "Día azul", def: "No operar cuando la mente no está clara o hay mal estado de ánimo" }] },
      { type: "text", title: "La solución: automatización + distancia", body: "La solución del Ciclo100x no es 'ser más disciplinado'. Es hacer que la disciplina sea AUTOMÁTICA.\n\n✅ TP y SL se colocan ANTES de abrir el trade\n✅ MetaTrader 5 los ejecuta automáticamente\n✅ Te vas al desayuno físicamente\n✅ Regresas cuando todo ya terminó\n\nNo puedes tener miedo, codicia ni esperanza de algo que no estás viendo. La batalla psicológica se gana antes de comenzar." },
      { type: "quiz", questions: [{ q: "¿Cuál es la solución del Ciclo100x a las emociones del trader?", ops: ["Meditar antes de operar cada día", "Estudiar más análisis técnico avanzado", "Alejarse físicamente de la pantalla — el sistema trabaja solo", "Reducir el tamaño del lote para arriesgar menos"], c: 2, exp: "La solución es estructural, no de fuerza de voluntad. Al alejarte de la pantalla, eliminas la posibilidad de interferir con el sistema. TP y SL automáticos hacen el trabajo." }, { q: "Un trader lleva 5 TP ganados en fila. ¿Cuál es el principal riesgo psicológico?", ops: ["Volverse conservador y dejar de operar", "Codicia — aumentar el lote o abrir múltiples posiciones", "Miedo — cerrar los trades demasiado rápido", "No hay riesgo si todo va bien"], c: 1, exp: "Una racha ganadora activa la CODICIA. 'Si antes ganaba $6, con más lote ganaré $60.' Ese es el momento donde más disciplina se necesita. El sistema es siempre el mismo: 0.01 lotes, mismas reglas." }] },
    ]
  },
];

// ── SECURE COURSE SECTION ─────────────────────────────────────────────────────
// MAJOR BUG FIX: canAdvance logic was evaluated at render time with stale state.
// Now uses a proper check: exercises call onComplete which sets exerciseDone,
// and the advance button reads from fresh state via the key lookup.
function SecCurso({ user }) {
  const courseKey = `ciclo_course_v3_${user?.id || "guest"}`;
  const xpKey = `ciclo_course_xp_${user?.id || "guest"}`;
  const [completedIds, setCompletedIds] = useLocalStorage(courseKey, {});
  const [totalXP, setTotalXP] = useLocalStorage(xpKey, 0);
  const [currentLesson, setCurrentLesson] = useState(null);
  const [contentIdx, setContentIdx] = useState(0);
  const [exerciseDone, setExerciseDone] = useState({});

  const LESSONS = LESSONS_DATA;
  const completedIdsList = Object.keys(completedIds).filter(k => completedIds[k] === "done");

  const etapas = [
    { num: 1, name: "Fundamentos del Trading", desc: "Vocabulario, velas y conceptos esenciales", icon: "📚", color: T.blue },
    { num: 2, name: "El Sistema Ciclo100x", desc: "Entrada perfecta, TP, SL y gestión del riesgo", icon: "🎯", color: T.gold },
    { num: 3, name: "Estructura Financiera", desc: "Las 3 cuentas y la escalera de niveles", icon: "💳", color: T.green },
    { num: 4, name: "Análisis Técnico", desc: "Tendencias, patrones, confluencia y psicología", icon: "📈", color: T.purple },
  ];

  function isUnlocked(lesson) {
    const idx = LESSONS.indexOf(lesson);
    if (idx === 0) return true;
    return completedIdsList.includes(LESSONS[idx - 1].id);
  }

  function markComplete(lessonId, xp) {
    if (completedIds[lessonId] !== "done") {
      setCompletedIds(prev => ({ ...prev, [lessonId]: "done" }));
      setTotalXP(prev => prev + xp);
    }
    setCurrentLesson(null);
    setContentIdx(0);
    setExerciseDone({});
  }

  const overallPct = Math.round((completedIdsList.length / LESSONS.length) * 100);

  // ── LESSON VIEWER ──
  if (currentLesson) {
    const lesson = LESSONS.find(l => l.id === currentLesson);
    if (!lesson) { setCurrentLesson(null); return null; }

    const item = lesson.content[contentIdx];
    const isLast = contentIdx >= lesson.content.length - 1;
    const exerciseKey = `${currentLesson}_${contentIdx}`;

    // Types that require explicit completion before advancing
    const EXERCISE_TYPES = new Set(["quiz", "pairquiz", "fillblank", "candle_builder", "simulator", "risk_calc", "live_chart", "timeframe_sorter", "pattern_recognition"]);
    const needsExercise = EXERCISE_TYPES.has(item?.type);
    // BUG FIX: read from exerciseDone directly — no stale closure issue
    const canAdvance = !needsExercise || !!exerciseDone[exerciseKey];

    function handleExerciseDone() {
      setExerciseDone(prev => ({ ...prev, [exerciseKey]: true }));
    }

    function advance() {
      if (!canAdvance) return;
      if (isLast) markComplete(currentLesson, lesson.xp);
      else setContentIdx(i => i + 1);
    }

    function renderItem(it) {
      if (!it) return null;
      switch (it.type) {
        case "text":
          return (
            <div style={{ ...S.card(), marginBottom: "1.5rem" }}>
              {it.title && <h3 style={{ fontFamily: FONT_DISPLAY, fontSize: "1.2rem", fontWeight: "600", color: T.gold, marginBottom: "0.75rem" }}>{it.title}</h3>}
              {it.body.split("\n").map((line, i) => (
                line.trim() === "" ? <div key={i} style={{ height: "0.5rem" }} /> :
                <p key={i} style={{ color: line.startsWith("•") || line.match(/^\d+️⃣/) ? T.dim2 : "#CCC", fontSize: "0.93rem", lineHeight: 1.75, marginBottom: "0.3rem", fontFamily: FONT_BODY }}>{line}</p>
              ))}
            </div>
          );
        case "chart":
          return (
            <div style={{ ...S.card(), marginBottom: "1.5rem" }}>
              {it.title && <h3 style={{ fontFamily: FONT_DISPLAY, fontSize: "1rem", fontWeight: "500", marginBottom: "1rem", color: T.dim2 }}>{it.title}</h3>}
              <CandleChart candles={it.candles} width={Math.min(560, typeof window !== "undefined" ? window.innerWidth - 80 : 480)} height={200} animate={it.animate !== false} />
            </div>
          );
        case "quiz":         return <MiniQuiz         key={exerciseKey} questions={it.questions} onComplete={handleExerciseDone} />;
        case "pairquiz":    return <PairQuiz          key={exerciseKey} pairs={it.pairs}        onComplete={handleExerciseDone} />;
        case "fillblank":    return <FillBlank         key={exerciseKey} sentences={it.sentences} onComplete={handleExerciseDone} />;
        case "candle_builder": return <CandleBuilder   key={exerciseKey}                          onComplete={handleExerciseDone} />;
        case "simulator":    return <TradeSimulator    key={exerciseKey}                          onComplete={handleExerciseDone} />;
        case "risk_calc":    return <RiskCalcExercise  key={exerciseKey}                          onComplete={handleExerciseDone} />;
        case "live_chart":   return <LiveChart         key={exerciseKey}                          onComplete={handleExerciseDone} />;
        case "timeframe_sorter": return <TimeframeSorter key={exerciseKey}                        onComplete={handleExerciseDone} />;
        case "pattern_recognition": return <PatternRecognition key={exerciseKey}                  onComplete={handleExerciseDone} />;
        default:             return null;
      }
    }

    return (
      <div style={{ maxWidth: 720, margin: "0 auto", padding: "2rem 1.5rem" }}>
        {/* Back button */}
        <button onClick={() => { setCurrentLesson(null); setContentIdx(0); setExerciseDone({}); }}
          style={{ background: "none", border: "none", color: T.dim2, cursor: "pointer", fontFamily: FONT_MONO, fontSize: "0.72rem", marginBottom: "1.5rem", display: "flex", alignItems: "center", gap: "0.4rem", letterSpacing: "0.1em" }}>
          ← VOLVER AL CURSO
        </button>

        <SectionTag text={`Lección ${lesson.num}`} />
        <h2 style={{ ...S.h2, marginBottom: "0.5rem" }}>{lesson.title}</h2>
        <div style={{ display: "flex", gap: "0.5rem", marginBottom: "2rem", alignItems: "center" }}>
          <span style={S.pill(T.gold)}>+{lesson.xp} XP</span>
          <span style={{ fontFamily: FONT_MONO, fontSize: "0.65rem", color: T.dim }}>
            Sección {contentIdx + 1} de {lesson.content.length}
          </span>
        </div>

        {/* Progress bar */}
        <div style={{ height: 2, background: "rgba(37,51,72,0.5)", borderRadius: 2, marginBottom: "2rem", overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${(contentIdx / lesson.content.length) * 100}%`, background: `linear-gradient(90deg,${T.blue},${T.gold})`, borderRadius: 2, transition: "width 0.5s" }} />
        </div>

        {/* Content */}
        {renderItem(item)}

        {/* Navigation */}
        <div style={{ display: "flex", gap: "0.5rem", marginTop: "1.5rem" }}>
          {contentIdx > 0 && (
            <button onClick={() => setContentIdx(i => i - 1)} className="btn-ghost"
              style={S.btn("transparent", T.dim2, { border: `1px solid rgba(212,175,106,0.15)`, flexShrink: 0 })}>
              ← Anterior
            </button>
          )}
          <button onClick={advance} className={canAdvance ? "btn-primary" : ""}
            disabled={!canAdvance}
            style={S.btn(
              canAdvance ? `linear-gradient(135deg,${T.gold},${T.goldDim})` : "rgba(37,51,72,0.4)",
              canAdvance ? T.dark : T.dim,
              { flex: 1, padding: "1rem", fontSize: "1rem", letterSpacing: "0.05em", cursor: canAdvance ? "pointer" : "not-allowed", opacity: canAdvance ? 1 : 0.6 }
            )}>
            {!canAdvance ? "⬆ Completa el ejercicio de arriba" : isLast ? "✓ Completar lección" : "Continuar →"}
          </button>
        </div>
      </div>
    );
  }

  // ── COURSE OVERVIEW ──
  return (
    <div style={{ maxWidth: 820, margin: "0 auto", padding: "2.5rem 1.5rem" }}>
      <SectionTag text="Formación completa" />
      <h2 style={S.h2}>Curso de <span className="gold-text">Trading</span></h2>
      <p style={{ ...S.body, marginBottom: "2rem", fontSize: "1rem" }}>
        Aprende trading desde cero con lecciones interactivas, simuladores y ejercicios prácticos. {LESSONS.length} lecciones · 4 etapas.
      </p>

      {/* Overall progress */}
      <div style={{ ...S.card({ marginBottom: "2rem" }) }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.85rem" }}>
          <span style={{ fontFamily: FONT_MONO, fontSize: "0.65rem", color: T.dim2, letterSpacing: "0.1em" }}>PROGRESO TOTAL</span>
          <span style={{ fontFamily: FONT_MONO, fontSize: "0.85rem", color: T.gold, fontWeight: "600" }}>{completedIdsList.length}/{LESSONS.length} lecciones · {totalXP} XP</span>
        </div>
        <div style={{ background: "rgba(37,51,72,0.4)", borderRadius: 6, height: 8, marginBottom: "0.85rem", overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${overallPct}%`, background: `linear-gradient(90deg,${T.blue},${T.gold},${T.green},${T.purple})`, borderRadius: 6, transition: "width 0.6s" }} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.78rem" }}>
          <span style={{ color: T.dim2, fontFamily: FONT_MONO }}>{overallPct}% completado</span>
          <span style={{ color: T.gold, fontFamily: FONT_MONO }}>⚡ {totalXP} XP</span>
        </div>
      </div>

      {/* Etapas */}
      {etapas.map(et => {
        const etL = LESSONS.filter(l => l.etapa === et.num);
        const etD = etL.filter(l => completedIdsList.includes(l.id)).length;
        return (
          <div key={et.num} style={{ marginBottom: "2rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "1rem" }}>
              <div style={{ background: `${et.color}15`, border: `1px solid ${et.color}33`, borderRadius: 10, padding: "0.5rem 0.85rem", fontFamily: FONT_MONO, fontWeight: "600", fontSize: "0.72rem", color: et.color, flexShrink: 0, letterSpacing: "0.05em" }}>
                {et.icon} ETAPA {et.num}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: FONT_DISPLAY, fontWeight: "600", fontSize: "1rem" }}>{et.name}</div>
                <div style={{ fontSize: "0.78rem", color: T.dim2, fontFamily: FONT_BODY }}>{et.desc}</div>
              </div>
              <div style={{ fontFamily: FONT_MONO, fontSize: "0.75rem", color: etD === etL.length ? et.color : T.dim, flexShrink: 0 }}>{etD}/{etL.length}</div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {etL.map(lesson => {
                const unlocked = isUnlocked(lesson);
                const done = completedIdsList.includes(lesson.id);
                return (
                  <button key={lesson.id}
                    onClick={() => { if (unlocked) { setCurrentLesson(lesson.id); setContentIdx(0); setExerciseDone({}); } }}
                    className={unlocked ? "card-hover" : ""}
                    style={{ background: done ? `${et.color}08` : unlocked ? `linear-gradient(135deg,${T.d2},${T.d1})` : T.d1, border: `1px solid ${done ? et.color + "33" : unlocked ? "rgba(212,175,106,0.1)" : "rgba(255,255,255,0.03)"}`, borderRadius: 14, padding: "1rem 1.25rem", display: "flex", alignItems: "center", gap: "1rem", cursor: unlocked ? "pointer" : "not-allowed", textAlign: "left", opacity: unlocked ? 1 : 0.4, transition: "all 0.2s" }}>
                    <div style={{ width: 36, height: 36, borderRadius: "50%", background: done ? `linear-gradient(135deg,${et.color},${et.color}88)` : unlocked ? `${et.color}15` : "rgba(37,51,72,0.3)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: done ? "0.85rem" : "1.1rem", flexShrink: 0, border: `1px solid ${done ? et.color + "55" : unlocked ? et.color + "33" : "rgba(255,255,255,0.05)"}` }}>
                      {done ? "✓" : unlocked ? lesson.icon : "🔒"}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap", marginBottom: "0.15rem" }}>
                        <span style={{ fontFamily: FONT_DISPLAY, fontWeight: "600", fontSize: "0.95rem", color: done ? T.white : unlocked ? T.white : T.dim }}>
                          {lesson.num}. {lesson.title}
                        </span>
                        {done && <span style={{ fontFamily: FONT_MONO, fontSize: "0.62rem", color: et.color }}>+{lesson.xp}XP</span>}
                      </div>
                      <div style={{ fontSize: "0.75rem", color: T.dim, fontFamily: FONT_MONO, letterSpacing: "0.04em" }}>
                        {done ? "✓ Completada" : unlocked ? `${lesson.content.length} secciones · incluye ejercicios` : "Completa la lección anterior"}
                      </div>
                    </div>
                    {unlocked && !done && <span style={{ color: et.color, fontSize: "1rem", flexShrink: 0 }}>→</span>}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}

      {completedIdsList.length >= LESSONS.length && (
        <div style={{ background: `linear-gradient(135deg, ${T.d2}, ${T.d3})`, border: `1px solid ${T.gold}33`, borderRadius: 18, padding: "2.5rem", textAlign: "center" }}>
          <div style={{ fontSize: "3rem", marginBottom: "0.75rem" }}>🏆</div>
          <div className="gold-text" style={{ fontFamily: FONT_DISPLAY, fontWeight: "600", fontSize: "1.5rem", marginBottom: "0.4rem" }}>¡Curso completado al 100%!</div>
          <div style={{ color: T.dim2, fontSize: "0.9rem", fontFamily: FONT_BODY }}>Has ganado <strong style={{ color: T.gold }}>{totalXP} XP</strong> y dominas el Ciclo100x. Estás listo para operar.</div>
        </div>
      )}
    </div>
  );
}
// ── INICIO ─────────────────────────────────────────────────────────────────────
function SecInicio({ user, setSec }) {
  const courseKey = `ciclo_course_v3_${user?.id || "guest"}`;
  const xpKey = `ciclo_course_xp_${user?.id || "guest"}`;
  const [completedIds] = useLocalStorage(courseKey, {});
  const [xp] = useLocalStorage(xpKey, 0);
  const completedLessons = Object.keys(completedIds).filter(k => completedIds[k] === "done");

  return (
    <div style={S.pg}>
      {/* Hero */}
      <div style={{ textAlign: "center", padding: "3rem 0 2rem", position: "relative" }} className="fade-up">
        <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-60%)", width: 500, height: 500, background: `radial-gradient(circle,${T.gold}05 0%,transparent 70%)`, pointerEvents: "none" }} />

        <div style={{ fontFamily: FONT_MONO, fontSize: "0.6rem", letterSpacing: "0.55em", color: T.gold, opacity: 0.7, marginBottom: "1.25rem", textTransform: "uppercase" }}>
          Bienvenido de vuelta, {user.name.split(" ")[0]}
        </div>

        <h1 style={{ ...S.h1, color: T.white, marginBottom: "0.5rem" }}>
          CICLO<span className="gold-text">100X</span>
        </h1>
        <div style={{ fontFamily: FONT_DISPLAY, fontSize: "1.2rem", color: T.dim2, fontStyle: "italic", fontWeight: "300", marginBottom: "0.75rem" }}>
          Academy
        </div>

        <div className="ornament" style={{ width: 100, margin: "0 auto 2rem" }} />

        <p style={{ color: T.dim2, fontSize: "1rem", maxWidth: 460, margin: "0 auto 2rem", lineHeight: 1.75, fontFamily: FONT_BODY }}>
          Tu nivel actual: <span style={{ color: T.gold, fontFamily: FONT_MONO, fontWeight: "600" }}>Nivel {user.nivel}</span>
        </p>

        {/* Stats */}
        <div style={{ display: "flex", justifyContent: "center", gap: "1.25rem", flexWrap: "wrap", marginBottom: "3rem" }} className="fade-up-d1">
          {[["🎓", completedLessons.length, "Lecciones"], ["⚡", xp, "XP Total"], ["📈", `Nv. ${user.nivel}`, "Actual"]].map(([ic, n, l]) => (
            <div key={l} style={{ textAlign: "center", ...S.card({ padding: "1.25rem 1.75rem", minWidth: 110 }) }}>
              <div style={{ fontSize: "1.5rem", marginBottom: "0.35rem" }}>{ic}</div>
              <div style={{ color: T.gold, fontSize: "1.5rem", fontWeight: "700", fontFamily: FONT_MONO, lineHeight: 1 }}>{n}</div>
              <div style={{ color: T.dim, fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: "0.12em", fontFamily: FONT_MONO, marginTop: "0.35rem" }}>{l}</div>
            </div>
          ))}
        </div>

        {/* CTAs */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: "1rem", maxWidth: 700, margin: "0 auto" }} className="fade-up-d2">
          {[
            ["📚", "Curso Trading", "curso_general", "Aprende los fundamentos del trading desde cero", T.blue],
            ["🎯", "Ciclo100x",    "curso",          "El sistema completo paso a paso con ejercicios", T.gold],
            ["📓", "Bitácora",     "bitacora",       "Registra tus operaciones y aprende de cada trade", T.green],
            ["🧠", "Quiz",         "quiz",           "Pon a prueba tus conocimientos del sistema", T.purple],
          ].map(([ic, t, s, d, color]) => (
            <div key={s} className="card-hover" style={{ ...S.card({ cursor: "pointer", textAlign: "left", borderTop: `2px solid ${color}33`, padding: "1.25rem" }), borderLeft: `none` }} onClick={() => setSec(s)}>
              <div style={{ fontSize: "1.6rem", marginBottom: "0.5rem" }}>{ic}</div>
              <div style={{ fontFamily: FONT_DISPLAY, fontWeight: "600", marginBottom: "0.3rem", fontSize: "1rem" }}>{t}</div>
              <div style={{ color: T.dim2, fontSize: "0.84rem", lineHeight: 1.5, fontFamily: FONT_BODY }}>{d}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── TRADING ────────────────────────────────────────────────────────────────────
function SecTrading() {
  return (
    <div style={S.pg}>
      <SectionTag text="01 — Fundamentos" />
      <h2 style={S.h2}>¿Qué es el <span className="gold-text">Trading?</span></h2>
      <p style={{ ...S.body, marginBottom: "2.5rem", fontSize: "1rem" }}>
        Conceptos básicos explicados desde cero — como si nunca hubieras escuchado la palabra "trading".
      </p>

      <div style={{ ...S.card({ borderLeft: `3px solid ${T.gold}`, marginBottom: "1.5rem" }) }}>
        <div style={{ color: T.gold, fontFamily: FONT_DISPLAY, fontWeight: "600", marginBottom: "0.65rem", fontSize: "1.05rem" }}>📦 La analogía de las naranjas</div>
        <p style={{ ...S.body }}>Compras naranjas a $1 y las vendes a $1.50. Ganaste $0.50. El trading funciona igual — pero con <strong style={{ color: T.white }}>oro, divisas o acciones</strong>, en segundos, desde tu computadora.</p>
      </div>

      <GoldDivider />
      <SectionTag text="Glosario esencial" />

      <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem", marginBottom: "2.5rem" }}>
        {[
          ["📊", "Vela / Candlestick", "Cada barra en el gráfico representa el movimiento del precio. Verde = precio subió. Roja = precio bajó."],
          ["📏", "Pip", "Unidad mínima de movimiento de precio. Con 0.01 lotes en XAUUSD, cada pip vale $0.01."],
          ["🎯", "Take Profit (TP)", "El precio donde tu operación se cierra automáticamente y cobras la ganancia."],
          ["🛑", "Stop Loss (SL)", "El precio donde tu operación se cierra para limitar la pérdida máxima. Tu seguro de vida."],
          ["📦", "Lote", "La cantidad del activo que compras/vendes. 0.01 lotes es la cantidad mínima."],
          ["⚡", "Apalancamiento", "Controla posiciones grandes con poco capital. Exness ofrece 1:2000."],
          ["📈", "Win Rate", "Porcentaje de operaciones ganadoras. Ciclo100x tiene 80-90%."],
          ["💹", "Spread", "Diferencia entre precio de compra y venta. Ciclo100x lo cubre con el 0.06 extra de RR."],
          ["🏦", "Broker", "Empresa que te conecta al mercado. Ciclo100x usa Exness."],
          ["📰", "ForexFactory", "Página gratuita con calendario de noticias económicas. Revisarla cada mañana es obligatorio."],
        ].map(([ic, t, d]) => (
          <div key={t} className="card-hover" style={{ ...S.card({ display: "flex", gap: "1.1rem", alignItems: "flex-start", padding: "1.1rem 1.25rem" }) }}>
            <span style={{ fontSize: "1.4rem", flexShrink: 0 }}>{ic}</span>
            <div>
              <div style={{ fontFamily: FONT_DISPLAY, fontWeight: "600", color: T.gold, marginBottom: "0.25rem", fontSize: "0.95rem" }}>{t}</div>
              <div style={{ ...S.body, fontSize: "0.88rem" }}>{d}</div>
            </div>
          </div>
        ))}
      </div>

      <GoldDivider />
      <SectionTag text="Sesiones del mercado" />
      <div style={S.g3}>
        {[
          ["🌏", "Sesión Tokyo", "12am–9am México", "Movimiento moderado.", "#6688AA"],
          ["🌍", "Sesión Londres", "3am–12pm México", "Alta actividad.", T.blue],
          ["🌎", "Sesión Nueva York", "8am–5pm México", "MÁXIMA actividad. Aquí opera Ciclo100x.", T.gold],
        ].map(([ic, n, h, d, c]) => (
          <div key={n} className="card-hover" style={{ ...S.card({ borderTop: `2px solid ${c}33` }) }}>
            <div style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>{ic}</div>
            <div style={{ fontFamily: FONT_DISPLAY, fontWeight: "600", color: c, marginBottom: "0.25rem", fontSize: "0.95rem" }}>{n}</div>
            <div style={{ fontFamily: FONT_MONO, fontSize: "0.72rem", color: T.dim, marginBottom: "0.5rem" }}>{h}</div>
            <div style={{ ...S.body, fontSize: "0.85rem" }}>{d}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── ESTRATEGIA ─────────────────────────────────────────────────────────────────
function SecEstrategia() {
  const [calc, setCalc] = useState({ capital: 10, tp: 15, st: 4, cuenta: "normal" });
  const [res, setRes] = useState(null);
  function calcular() {
    const tp = parseFloat(calc.tp) || 0, st = parseFloat(calc.st) || 0, cap = parseFloat(calc.capital) || 10;
    const tpv = cap * 0.666, g = tp * tpv, p = st * cap, n = g - p;
    const wr = tp + st > 0 ? ((tp / (tp + st)) * 100).toFixed(1) : 0;
    const bl = calc.cuenta === "normal" ? 15 : 10;
    setRes({ g, p, n, wr, stR: Math.max(0, bl - st), bl, estado: st >= 7 ? "🛑 PARAR" : n >= 0 ? "✅ Positivo" : "⚠️ Negativo" });
  }

  return (
    <div style={S.pg}>
      <SectionTag text="02 — La entrada" />
      <h2 style={S.h2}>La estrategia en <span className="gold-text">5 pasos</span></h2>

      <div style={{ display: "flex", flexDirection: "column", gap: "1rem", marginBottom: "2.5rem" }}>
        {[
          { n: "01", ic: "📰", t: "Revisa ForexFactory", c: T.red, d: "Antes de las 8:05am. Si hay noticias rojas antes de las 8:30am hora México → NO operas ese día.", ex: "🔴 Bandera roja = no operas ese día" },
          { n: "02", ic: "📊", t: "Analiza el gráfico de 4H", c: T.gold, d: "Abre MT5 y mira XAUUSD en 4H. ¿La última vela es verde (sube) o roja (baja)?", ex: "Verde = alcista · Rojo = bajista" },
          { n: "03", ic: "🔍", t: "Confirma en 2H y 1H", c: T.gold, d: "¿Las velas son del mismo color que el 4H? Las 3 deben coincidir. Si alguna no coincide → no operas. Si tienes duda → no operas.", ex: "¿Duda? → NO operas. La duda es un NO automático." },
          { n: "04", ic: "🎯", t: "Entra en 1M a las 8:10am", c: T.green, d: "Confluencia confirmada → bajas a 1M y te unes a esa dirección. TP = 666 pips ($6.66) · SL = 1000 pips ($10). 0.01 lotes por cada $10 de capital.", ex: "TP 666 pips = +$6.66 · SL 1000 pips = -$10" },
          { n: "05", ic: "🍳", t: "Haz el desayuno", c: T.blue, d: "Te alejas físicamente de la pantalla. La operación se gestiona sola. Regresas a las 8:30am, ves el resultado y lo anotas. Día terminado.", ex: "Duración promedio: 5-15 minutos" },
        ].map(p => (
          <div key={p.n} className="card-hover" style={{ ...S.card({ display: "flex", gap: "1.5rem", borderLeft: `3px solid ${p.c}44` }) }}>
            <div style={{ textAlign: "center", flexShrink: 0 }}>
              <div style={{ color: p.c, fontFamily: FONT_MONO, fontSize: "2rem", fontWeight: "700", lineHeight: 1, opacity: 0.2 }}>{p.n}</div>
              <div style={{ fontSize: "1.5rem" }}>{p.ic}</div>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: FONT_DISPLAY, fontWeight: "600", fontSize: "1rem", marginBottom: "0.4rem", color: T.white }}>{p.t}</div>
              <div style={{ ...S.body, fontSize: "0.88rem", marginBottom: "0.5rem" }}>{p.d}</div>
              <span style={S.pill(p.c)}>{p.ex}</span>
            </div>
          </div>
        ))}
      </div>

      <GoldDivider />
      <SectionTag text="Herramienta" />
      <h3 style={{ ...S.h3, marginBottom: "1.25rem" }}>Calculadora del mes</h3>

      <div style={{ ...S.card({ marginBottom: "1.25rem" }) }}>
        <div style={S.g2}>
          {[["Capital ($)", "capital"], ["TP del mes", "tp"], ["ST del mes", "st"]].map(([l, k]) => (
            <div key={k}><label style={{ ...S.lbl, marginBottom: "0.4rem" }}>{l}</label><input style={S.inp()} type="number" value={calc[k]} onChange={e => setCalc({ ...calc, [k]: e.target.value })} /></div>
          ))}
          <div><label style={{ ...S.lbl, marginBottom: "0.4rem" }}>Cuenta</label><select style={S.inp()} value={calc.cuenta} onChange={e => setCalc({ ...calc, cuenta: e.target.value })}><option value="normal">Normal (15 SL)</option><option value="agresiva">Agresiva (10 SL)</option></select></div>
        </div>
        <button onClick={calcular} className="btn-primary" style={S.btn(`linear-gradient(135deg,${T.gold},${T.goldDim})`, T.dark, { width: "100%", marginTop: "1.25rem" })}>Calcular</button>
      </div>

      {res && <div style={S.g3}>
        {[
          [`+$${res.g.toFixed(2)}`, "Ganancia bruta", T.green],
          [`-$${res.p.toFixed(2)}`, "Pérdida SL", T.red],
          [`${res.n >= 0 ? "+" : ""}$${res.n.toFixed(2)}`, "Neto del mes", res.n >= 0 ? T.green : T.red],
          [`${res.wr}%`, "Win Rate", T.white],
          [`${res.stR}/${res.bl}`, "ST restantes", T.gold],
          [res.estado, "Estado", res.estado.includes("✅") ? T.green : res.estado.includes("🛑") ? T.red : T.orange],
        ].map(([v, l, c]) => (
          <div key={l} style={{ ...S.card({ textAlign: "center", padding: "1.1rem" }) }}>
            <div style={{ color: c, fontSize: "1.5rem", fontWeight: "700", fontFamily: FONT_MONO, marginBottom: "0.25rem" }}>{v}</div>
            <div style={{ color: T.dim, fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: "0.1em", fontFamily: FONT_MONO }}>{l}</div>
          </div>
        ))}
      </div>}

      <GoldDivider />
      <SectionTag text="Tabla de Lotes — Capital vs Ganancia por TP" />
      <p style={{ ...S.body, marginBottom: "1.25rem", fontSize: "0.9rem" }}>
        Con 1000 pips de SL y RR de 0.66, así escala tu ganancia por TP según el capital que operas:
      </p>
      <div style={{ borderRadius: 14, overflow: "hidden", border: `1px solid rgba(212,175,106,0.12)`, marginBottom: "0.5rem" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", padding: "0.7rem 1.25rem", background: "rgba(30,42,60,0.8)", fontSize: "0.6rem", letterSpacing: "0.2em", textTransform: "uppercase", color: T.dim, fontFamily: FONT_MONO }}>
          <span>Capital</span><span>Lotes</span><span>TP (0.66 RR)</span>
        </div>
        {[
          ["$10",        "0.01",  "$6.6",       true],
          ["$20",        "0.02",  "$13",         true],
          ["$40",        "0.04",  "$26",         true],
          ["$100",       "0.10",  "$66",         false],
          ["$200",       "0.20",  "$132",        false],
          ["$500",       "0.50",  "$333",        false],
          ["$1,000",     "1",     "$666",        false],
          ["$2,500",     "2.5",   "$1,666",      false],
          ["$5,000",     "5",     "$3,333",      false],
          ["$10,000",    "10",    "$6,666",      false],
          ["$25,000",    "25",    "$16,666",     false],
          ["$50,000",    "50",    "$33,333",     false],
          ["$100,000",   "100",   "$66,666",     false],
          ["$200,000",   "200",   "$133,333",    false],
          ["$500,000",   "500",   "$333,333",    false],
          ["$1,000,000", "1,000", "$666,666",    false],
          ["$2,000,000", "2,000", "$1,666,666",  false],
        ].map(([cap, lotes, rr, highlight], i) => (
          <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", padding: "0.6rem 1.25rem", borderTop: `1px solid rgba(255,255,255,0.04)`, background: highlight ? `${T.green}10` : i % 2 === 0 ? "rgba(15,24,40,0.4)" : "transparent", alignItems: "center" }}>
            <span style={{ fontFamily: FONT_MONO, fontSize: "0.88rem", color: highlight ? T.green : T.white, fontWeight: highlight ? "700" : "400" }}>{cap}</span>
            <span style={{ fontFamily: FONT_MONO, fontSize: "0.88rem", color: highlight ? T.green : T.dim2 }}>{lotes}</span>
            <span style={{ fontFamily: FONT_MONO, fontSize: "0.88rem", color: highlight ? T.green : T.gold, fontWeight: highlight ? "700" : "400" }}>{rr}</span>
          </div>
        ))}
      </div>
      <p style={{ fontFamily: FONT_MONO, fontSize: "0.65rem", color: T.dim, letterSpacing: "0.08em" }}>🟢 Niveles de inicio del Ciclo100x · Las filas verdes = donde comenzamos</p>
    </div>
  );
}

// ── CUENTAS ────────────────────────────────────────────────────────────────────
function SecCuentas() {
  return (
    <div style={S.pg}>
      <SectionTag text="03 — Estructura" />
      <h2 style={S.h2}>3 cuentas. <span className="gold-text">3 objetivos.</span></h2>
      <p style={{ ...S.body, marginBottom: "2rem", fontSize: "1rem" }}>Las 3 cuentas hacen el mismo trade, el mismo día, a la misma hora. Lo que cambia son las reglas de acumulación y retiro.</p>

      <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem", marginBottom: "2.5rem" }}>
        {[
          { emoji: "🔵", name: "NORMAL", sub: "La tortuga", color: T.blue, desc: "Crece lento pero con raíces profundas. Se acelera con depósitos del 25% de la Cajero.", stats: [["Blindaje", "15 SL antes de subir"], ["Velocidad", "Conservadora"], ["Recibe", "25% de retiros de Cajero"]] },
          { emoji: "🔴", name: "AGRESIVA", sub: "El motor", color: T.red, desc: "Sube de nivel al doble de velocidad. Es el motor principal y marca el ritmo para la Cajero.", stats: [["Blindaje", "10 SL antes de subir"], ["Velocidad", "Rápida"], ["Marca el ritmo", "Para Cajero"]] },
          { emoji: "💰", name: "CAJERO", sub: "La distribuidora", color: T.gold, desc: "Su función es darte dinero para gastar. Capital base intocable = nivel × 10 SL. Sube con la Agresiva.", stats: [["Capital base", "Nivel actual × 10 SL"], ["Al bolsillo", "75% de cada retiro"], ["A Normal", "25% de cada retiro"]] },
        ].map(c => (
          <div key={c.name} style={{ background: `linear-gradient(135deg, ${T.d2}, ${T.d1})`, border: `1px solid ${c.color}22`, borderRadius: 18, padding: "1.75rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.85rem", marginBottom: "0.85rem" }}>
              <span style={{ fontSize: "1.85rem" }}>{c.emoji}</span>
              <div>
                <div style={{ fontFamily: FONT_DISPLAY, fontWeight: "700", fontSize: "1.2rem", color: c.color }}>{c.name}</div>
                <div style={{ color: T.dim, fontSize: "0.8rem", fontStyle: "italic", fontFamily: FONT_BODY }}>{c.sub}</div>
              </div>
            </div>
            <p style={{ color: T.dim2, fontSize: "0.9rem", lineHeight: 1.7, marginBottom: "1.1rem", fontFamily: FONT_BODY }}>{c.desc}</p>
            {c.stats.map(([k, v]) => (
              <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "0.45rem 0", borderTop: `1px solid rgba(255,255,255,0.04)`, fontSize: "0.84rem" }}>
                <span style={{ color: T.dim }}>{k}</span><span style={{ color: T.white, fontWeight: "600" }}>{v}</span>
              </div>
            ))}
          </div>
        ))}
      </div>

      <div style={{ ...S.card({ borderLeft: `3px solid ${T.gold}44`, fontFamily: FONT_MONO, fontSize: "0.85rem", lineHeight: 2.3 }) }}>
        <div style={{ color: T.red }}>🔴 AGRESIVA sube de nivel</div>
        <div style={{ color: T.dim, paddingLeft: "1.5rem" }}>↓ avisa a la Cajero que también suba</div>
        <div style={{ color: T.gold }}>💰 CAJERO genera retiros crecientes</div>
        <div style={{ color: T.dim, paddingLeft: "1.5rem" }}>↓ 75% al bolsillo · 25% a Normal</div>
        <div style={{ color: T.blue }}>🔵 NORMAL recibe depósitos y crece acelerada</div>
        <div style={{ color: T.green, paddingLeft: "1.5rem" }}>✅ Sistema autosuficiente — sin dinero externo</div>
      </div>
    </div>
  );
}

// ── NIVELES ────────────────────────────────────────────────────────────────────
function SecNiveles() {
  return (
    <div style={S.pg}>
      <SectionTag text="04 — Progresión" />
      <h2 style={S.h2}>La escalera de <span className="gold-text">niveles</span></h2>

      <div style={{ ...S.card({ marginBottom: "1.75rem", borderLeft: `3px solid ${T.green}44` }) }}>
        <div style={{ fontFamily: FONT_DISPLAY, fontWeight: "600", color: T.green, marginBottom: "0.5rem", fontSize: "1rem" }}>🛡️ ¿Cómo funciona el blindaje?</div>
        <p style={{ ...S.body, fontSize: "0.9rem" }}>Antes de subir al Nivel 0, acumulas $300 = $20 × 15 SL. Si el nuevo nivel tiene rachas malas, cubres todas las pérdidas con el acumulado. Si el nivel falla, bajas al anterior y reinicias — ya lo conoces.</p>
      </div>

      <div style={{ borderRadius: 16, overflow: "hidden", border: `1px solid rgba(212,175,106,0.12)`, marginBottom: "1.75rem" }}>
        <div style={{ display: "grid", gridTemplateColumns: "0.7fr 1fr 1fr 1.1fr 1.1fr", padding: "0.75rem 1.25rem", background: "rgba(30,42,60,0.6)", fontSize: "0.58rem", letterSpacing: "0.18em", textTransform: "uppercase", color: T.dim, fontFamily: FONT_MONO }}>
          <span>Nivel</span><span>Capital</span><span>TP/Op</span><span>Meta Normal</span><span>Meta Agresiva</span>
        </div>
        {NIVELES.map((n, i) => (
          <div key={n.n} style={{ display: "grid", gridTemplateColumns: "0.7fr 1fr 1fr 1.1fr 1.1fr", padding: "0.7rem 1.25rem", borderTop: `1px solid rgba(255,255,255,0.04)`, background: i % 2 === 0 ? "rgba(15,24,40,0.4)" : "transparent", alignItems: "center" }}>
            <span style={{ background: `${T.gold}12`, color: T.gold, padding: "0.2rem 0.55rem", borderRadius: 6, fontSize: "0.78rem", fontFamily: FONT_MONO, display: "inline-block", fontWeight: "600", border: `1px solid ${T.gold}22` }}>{n.n}</span>
            <span style={{ fontFamily: FONT_MONO, fontSize: "0.85rem", color: T.white }}>{n.c}</span>
            <span style={{ fontFamily: FONT_MONO, fontSize: "0.85rem", color: T.green }}>${(parseFloat(n.c.replace(/[$,]/g, "")) * 0.666).toFixed(2)}</span>
            <span style={{ fontFamily: FONT_MONO, fontSize: "0.85rem", color: T.gold }}>{n.ac}</span>
            <span style={{ fontFamily: FONT_MONO, fontSize: "0.85rem", color: T.goldDim }}>{n.aa}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── REGLAS ────────────────────────────────────────────────────────────────────
function SecReglas() {
  const reglas = [
    { n:"01", ic:"🧠", t:"Mente clara y consciente",      d:"Entra al mercado solo con la mente 100% despejada. Si tienes algo que resolver, duda o mal humor — ese día no operas.",           c:T.blue },
    { n:"02", ic:"📰", t:"Revisar noticias",               d:"Revisa ForexFactory antes de las 8:05am. Bandera roja antes de las 8:30am = no operas ese día. Sin excepciones.",                 c:T.red },
    { n:"03", ic:"🖥️", t:"Lugar y herramientas 100% en orden", d:"Tu computadora, conexión, MT5, cuenta — todo listo ANTES de las 8:05am. Prepararte tarde crea errores.",                   c:T.gold },
    { n:"04", ic:"🎯", t:"Verificar Entrada, SL y TP",    d:"Antes de abrir el trade: confirma el precio de entrada, que el TP esté en 666 pips y el SL en 1000 pips. Doble check.",           c:T.gold },
    { n:"05", ic:"⏳", t:"Esperar el retroceso",           d:"Si el precio ya corrió lejos de tu zona, espera. Ve si da un retroceso para entrar en mejor punto. No persigas el precio.",       c:T.purple },
    { n:"06", ic:"✅", t:"Aceptar una equivocación",       d:"Si te equivocas — acéptalo y deja de hacerlo. No refuerces el error. Un SL no es fracaso, es parte del sistema.",                 c:T.green },
    { n:"07", ic:"🔒", t:"Confía en que se da",           d:"El plan funciona. La estadística está de tu lado. No modifiques el trade por impulso. Deja que el sistema haga su trabajo.",       c:T.gold },
    { n:"08", ic:"📌", t:"Poner TP66 y SL desde el principio", d:"Coloca el TP y SL ANTES de abrir la operación, no después. Una vez abierto, no los muevas.",                                 c:T.gold },
    { n:"09", ic:"🔍", t:"Ser obvio, lógico y honesto 100%", d:"Si tienes que convencerte de que la señal es buena — no lo es. La entrada correcta es obvia. Si no es obvia, no entras.",     c:T.white },
    { n:"10", ic:"🍳", t:"Dejar correr sin emociones",    d:"Abre el trade, pon el TP y SL, y aléjate físicamente. Haz el desayuno. No mires la pantalla. Las emociones destruyen operaciones.", c:T.green },
    { n:"11", ic:"1️⃣", t:"Solo 1 operación por día",     d:"Una operación a las 8:10am. Si se cierra — ya terminaste el día. No hay segunda oportunidad ni 'recuperar' pérdidas.",              c:T.red },
    { n:"12", ic:"🙈", t:"No mirar los números",          d:"Ver el P&L en tiempo real daña la psicología y la confianza. No sabes si el trade está en -$3 o +$5 — y eso es exactamente lo correcto.", c:T.blue },
    { n:"13", ic:"✔️", t:"Entrar con confirmaciones correctas", d:"Las 3 velas (4H, 2H, 1H) deben coincidir en color. No entres con 2 de 3. No entres con duda. Solo cuando es obvio.",      c:T.gold },
    { n:"14", ic:"🕐", t:"Un horario y respetarlo",       d:"8:10am hora México. Siempre. Ni a las 8:05 ni a las 8:15. El timing es parte del sistema, no una sugerencia.",                    c:T.gold },
    { n:"15", ic:"📵", t:"Cero distracciones",            d:"Durante el análisis y apertura del trade: sin celular, sin música fuerte, sin conversaciones. Necesitas concentración total.",       c:T.red },
    { n:"16", ic:"📊", t:"Solo 1 estrategia",             d:"Confluencia 1H y 30M (o 4H, 2H, 1H según tu versión). No mezcles estrategias. No busques 'mejoras'. El sistema ya está probado.", c:T.purple },
    { n:"17", ic:"🚫", t:"Si el precio no toca tu zona, no hay trade", d:"Tienes una zona de entrada. Si el precio no llega — no entras. No te lances al mercado porque 'se ve bien'.",       c:T.red },
    { n:"18", ic:"🔴", t:"Cuando 1H y 30M no coinciden, no hay trade", d:"Las dos velas deben ser del mismo color. Una verde y una roja = señal débil = no operas ese día.",                   c:T.red },
    { n:"19", ic:"⏰", t:"Si no se deciden antes de las 8:20, no hay trade", d:"Si a las 8:20am las velas aún no están claras o siguen cambiando — ese día no operas. El tiempo límite existe.", c:T.orange },
    { n:"20", ic:"🚶", t:"No mirar la operación moverse",d:"Una vez abierto el trade: cierra el gráfico o aléjate. Ver el precio moverse activa emociones que rompen el sistema.",              c:T.green },
  ];

  return (
    <div style={S.pg}>
      <SectionTag text="05 — Disciplina" />
      <h2 style={S.h2}>Las <span className="gold-text">20 reglas</span> de oro</h2>
      <p style={{ ...S.body, marginBottom: "2rem", fontSize: "1rem" }}>
        Estas no son sugerencias — son las reglas que separan a los traders que ganan de los que pierden. Apréndalas, imprímelas, ponlas frente a ti.
      </p>

      <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginBottom: "2.5rem" }}>
        {reglas.map(r => (
          <div key={r.n} className="card-hover" style={{ ...S.card({ display: "flex", gap: "1rem", alignItems: "flex-start", padding: "1rem 1.25rem", borderLeft: `3px solid ${r.c}44` }) }}>
            <div style={{ flexShrink: 0, textAlign: "center", minWidth: 36 }}>
              <div style={{ fontFamily: FONT_MONO, fontSize: "0.58rem", color: r.c, opacity: 0.5, marginBottom: "0.15rem", letterSpacing: "0.1em" }}>{r.n}</div>
              <div style={{ fontSize: "1.2rem" }}>{r.ic}</div>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: FONT_DISPLAY, fontWeight: "600", color: T.white, fontSize: "0.95rem", marginBottom: "0.25rem" }}>{r.t}</div>
              <div style={{ ...S.body, fontSize: "0.86rem" }}>{r.d}</div>
            </div>
          </div>
        ))}
      </div>

      <GoldDivider />
      <SectionTag text="Causas de un SL" />

      <div style={S.g2}>
        {[
          { ic: "🧠", t: "Mente", c: T.red, d: "Operaste con mente nublada. 100% evitable.", ev: true },
          { ic: "📊", t: "Velas", c: T.red, d: "No había confluencia real. Evitable.", ev: true },
          { ic: "📰", t: "Noticia", c: T.orange, d: "Evento no detectado en ForexFactory. Mejorable.", ev: true },
          { ic: "🌊", t: "Mercado", c: T.green, d: "Todo correcto, el mercado fue contra. Aceptable.", ev: false },
        ].map(r => (
          <div key={r.t} className="card-hover" style={{ ...S.card({ borderTop: `2px solid ${r.c}33` }) }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.5rem" }}>
              <span style={{ fontSize: "1.3rem" }}>{r.ic}</span>
              <span style={S.pill(r.ev ? T.red : T.green)}>{r.ev ? "Evitable" : "Aceptable"}</span>
            </div>
            <div style={{ fontFamily: FONT_DISPLAY, fontWeight: "600", color: r.c, marginBottom: "0.3rem", fontSize: "0.95rem" }}>{r.t}</div>
            <div style={{ ...S.body, fontSize: "0.85rem" }}>{r.d}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── RUTINA ────────────────────────────────────────────────────────────────────
function SecRutina() {
  return (
    <div style={S.pg}>
      <SectionTag text="06 — Tu día" />
      <h2 style={S.h2}>La rutina <span className="gold-text">matutina</span></h2>

      <div style={{ position: "relative", marginBottom: "2.5rem" }}>
        <div style={{ position: "absolute", left: 56, top: 0, bottom: 0, width: 1, background: `linear-gradient(to bottom, transparent, ${T.gold}20, transparent)` }} />
        {[
          { h: "7:30", t: "Despertar + tomar agua", d: "Empezar el día con calma.", sp: false },
          { h: "7:35", t: "Baño", d: "Prepararse mentalmente.", sp: false },
          { h: "7:50", t: "Café ☕", d: "Encender la computadora.", sp: false },
          { h: "8:05", t: "MT5 + ForexFactory", d: "¿Hay noticias rojas antes de las 8:30am? → No operas.", sp: false },
          { h: "8:10", t: "Analizar y operar 🎯", d: "4H → 2H → 1H → ¿coinciden? → 1M → trade.", sp: true },
          { h: "8:15", t: "Hacer el desayuno 🍳", d: "Alejarte de la pantalla. La operación trabaja sola.", sp: true },
          { h: "8:30", t: "Ver resultado", d: "TP ✅ o SL ❌ — anotar en bitácora.", sp: false },
          { h: "8:37", t: "✅ Día terminado", d: "El resto del día es completamente tuyo.", sp: false },
        ].map((r, i) => (
          <div key={i} style={{ display: "flex", gap: "1.5rem", alignItems: "flex-start", padding: "1rem 0" }}>
            <div style={{ fontFamily: FONT_MONO, color: T.gold, fontSize: "0.78rem", width: 46, textAlign: "right", flexShrink: 0, paddingTop: 4, opacity: 0.8 }}>{r.h}</div>
            <div style={{ width: 12, height: 12, borderRadius: "50%", background: r.sp ? T.green : T.gold, flexShrink: 0, marginTop: 5, position: "relative", zIndex: 1, boxShadow: r.sp ? `0 0 12px ${T.green}55` : "none" }} />
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: FONT_DISPLAY, fontWeight: "600", marginBottom: "0.2rem", fontSize: "0.95rem" }}>{r.t}</div>
              <div style={{ ...S.body, fontSize: "0.85rem" }}>{r.d}</div>
            </div>
          </div>
        ))}
      </div>

      <GoldDivider />
      <SectionTag text="El semáforo del día" />

      <div style={S.g2}>
        {[
          { ic: "🟢", t: "Día verde", c: T.green, d: "Todo coincide, sin noticias, mente clara. Operas con confianza." },
          { ic: "🔵", t: "Día azul", c: T.blue, d: "Mente no clara o mal día personal. No operas." },
          { ic: "🔴", t: "Día rojo", c: T.red, d: "Noticias de alto impacto antes de las 8:30am. No operas." },
          { ic: "⚫", t: "Día negro", c: T.dim2, d: "Fin de semana o mercado cerrado. Descanso." },
        ].map(r => (
          <div key={r.t} className="card-hover" style={{ ...S.card({ borderLeft: `3px solid ${r.c}44` }) }}>
            <div style={{ fontSize: "1.5rem", marginBottom: "0.4rem" }}>{r.ic}</div>
            <div style={{ fontFamily: FONT_DISPLAY, fontWeight: "600", color: r.c, marginBottom: "0.3rem", fontSize: "0.95rem" }}>{r.t}</div>
            <div style={{ ...S.body, fontSize: "0.85rem" }}>{r.d}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── PROYECCION ─────────────────────────────────────────────────────────────────
function SecProyeccion({ user }) {
  const nivelActual = user?.nivel || "X";
  const nivelIdx = NIVELES.findIndex(n => n.n === nivelActual);
  const [tpMes, setTpMes] = useState(15);
  const [slMes, setSlMes] = useState(4);

  // Proyecta cuántos meses para subir de nivel en Normal (15 SL blindaje)
  function mesesParaSubir(nivelData) {
    const capital = parseFloat(nivelData.c.replace(/[$,]/g, ""));
    const tp = capital * 0.666;
    const meta = parseFloat(nivelData.ac.replace(/[$,]/g, ""));
    const netMes = (tpMes * tp) - (slMes * capital);
    if (netMes <= 0) return "∞";
    return Math.ceil(meta / netMes);
  }

  const hitos = NIVELES.slice(Math.max(0, nivelIdx), Math.min(NIVELES.length, nivelIdx + 6));
  let mesAcum = 0;
  const proyeccion = hitos.map((niv, i) => {
    const m = i === 0 ? 0 : mesesParaSubir(NIVELES[nivelIdx + i - 1]);
    if (m !== "∞") mesAcum += (i === 0 ? 0 : Number(m));
    const capital = parseFloat(niv.c.replace(/[$,]/g, ""));
    const tp = capital * 0.666;
    const retiroCajero = (tpMes * tp * 0.75).toFixed(0);
    return { ...niv, meses: mesAcum, retiroCajero };
  });

  return (
    <div style={S.pg}>
      <SectionTag text="07 — El futuro" />
      <h2 style={S.h2}>Tu proyección <span className="gold-text">personalizada</span></h2>
      <p style={{ ...S.body, marginBottom: "1.5rem", fontSize: "1rem" }}>
        Basada en tu nivel actual: <span style={{ color: T.gold, fontFamily: FONT_MONO, fontWeight: "600" }}>Nivel {nivelActual}</span>. Ajusta los parámetros para ver tu camino real.
      </p>

      {/* Controles */}
      <div style={{ ...S.card({ marginBottom: "2rem" }), display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.25rem" }}>
        <div>
          <label style={{ ...S.lbl }}>TP por mes (promedio)</label>
          <input type="range" min={5} max={22} value={tpMes} onChange={e => setTpMes(+e.target.value)}
            style={{ width: "100%", accentColor: T.gold }} />
          <div style={{ fontFamily: FONT_MONO, color: T.gold, fontSize: "1.1rem", fontWeight: "700", textAlign: "center", marginTop: "0.35rem" }}>{tpMes} TP</div>
        </div>
        <div>
          <label style={{ ...S.lbl }}>SL por mes (promedio)</label>
          <input type="range" min={0} max={7} value={slMes} onChange={e => setSlMes(+e.target.value)}
            style={{ width: "100%", accentColor: T.red }} />
          <div style={{ fontFamily: FONT_MONO, color: T.red, fontSize: "1.1rem", fontWeight: "700", textAlign: "center", marginTop: "0.35rem" }}>{slMes} SL</div>
        </div>
        <div style={{ gridColumn: "1/-1", background: "rgba(37,51,72,0.3)", borderRadius: 10, padding: "0.75rem 1rem", display: "flex", justifyContent: "space-between", fontFamily: FONT_MONO, fontSize: "0.8rem" }}>
          <span style={{ color: T.dim }}>Win Rate mensual estimado</span>
          <span style={{ color: tpMes/(tpMes+slMes) >= 0.8 ? T.green : T.gold, fontWeight: "700" }}>
            {Math.round((tpMes/(tpMes+slMes))*100)}%
          </span>
        </div>
      </div>

      {/* Proyección por nivel */}
      <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginBottom: "2rem" }}>
        {proyeccion.map((niv, i) => {
          const capital = parseFloat(niv.c.replace(/[$,]/g, ""));
          const tp = capital * 0.666;
          const netMes = (tpMes * tp) - (slMes * capital);
          return (
            <div key={niv.n} className="card-hover" style={{ ...S.card({ display: "flex", gap: "1.1rem", alignItems: "center", borderLeft: `3px solid ${i === 0 ? T.gold : T.green}44` }) }}>
              <div style={{ flexShrink: 0, textAlign: "center", minWidth: 80 }}>
                <div style={{ fontFamily: FONT_MONO, fontSize: "0.65rem", color: T.dim, marginBottom: "0.15rem" }}>
                  {i === 0 ? "HOY" : `Mes ~${niv.meses}`}
                </div>
                <div style={{ background: i === 0 ? `${T.gold}20` : `${T.green}15`, border: `1px solid ${i === 0 ? T.gold : T.green}44`, borderRadius: 8, padding: "0.3rem 0.6rem" }}>
                  <span style={{ color: i === 0 ? T.gold : T.green, fontWeight: "700", fontSize: "0.88rem", fontFamily: FONT_MONO }}>Nv. {niv.n}</span>
                </div>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem" }}>
                  <div>
                    <div style={{ fontFamily: FONT_DISPLAY, fontWeight: "600", fontSize: "0.95rem" }}>Capital: {niv.c}</div>
                    <div style={{ color: T.dim2, fontSize: "0.78rem", fontFamily: FONT_MONO, marginTop: "0.1rem" }}>TP/op: ${tp.toFixed(2)} · Meta acum.: {niv.ac}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ color: netMes >= 0 ? T.green : T.red, fontWeight: "700", fontFamily: FONT_MONO, fontSize: "1rem" }}>
                      {netMes >= 0 ? "+" : ""}${netMes.toFixed(0)}/mes
                    </div>
                    <div style={{ color: T.gold, fontSize: "0.75rem", fontFamily: FONT_MONO }}>🏦 Cajero: ${niv.retiroCajero}/mes</div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ ...S.card({ border: `1px solid ${T.gold}33`, background: `linear-gradient(135deg, ${T.goldGlow}, rgba(15,24,40,0.5))`, textAlign: "center", padding: "2rem 1.75rem" }) }}>
        <div style={{ fontFamily: FONT_MONO, fontSize: "0.6rem", color: T.dim2, letterSpacing: "0.3em", marginBottom: "0.5rem" }}>PROYECCIÓN HISTÓRICA SISTEMA BASE — NIVEL 7</div>
        <div style={{ color: T.gold, fontSize: "3rem", fontWeight: "300", lineHeight: 1, fontFamily: FONT_DISPLAY }}>$112,000</div>
        <div style={{ fontFamily: FONT_DISPLAY, fontWeight: "500", fontSize: "1rem", margin: "0.4rem 0 0.25rem", color: T.white }}>al mes al bolsillo</div>
        <div style={{ color: T.dim, fontSize: "0.78rem", fontFamily: FONT_MONO }}>Capital $5,000 · 15 TP/mes · 4 SL/mes</div>
      </div>

      <div style={{ ...S.card({ marginTop: "1.25rem", borderLeft: `3px solid ${T.red}44` }) }}>
        <div style={{ fontFamily: FONT_DISPLAY, fontWeight: "600", color: T.red, marginBottom: "0.4rem", fontSize: "0.95rem" }}>⚠️ Advertencia honesta</div>
        <p style={{ ...S.body, fontSize: "0.88rem" }}>Esta proyección asume disciplina constante. La realidad tendrá meses malos, rachas de SL, días azules. Eso no rompe el sistema — solo retrasa los hitos. <strong style={{ color: T.white }}>La dirección no cambia. Solo el tiempo.</strong></p>
      </div>
    </div>
  );
}

// ── QUIZ ───────────────────────────────────────────────────────────────────────
function SecQuiz({ user, onScoreUpdate }) {
  const [qstarted, setQstarted] = useState(false); const [qcat, setQcat] = useState("todo"); const [qlist, setQlist] = useState([]); const [qi, setQi] = useState(0); const [score, setScore] = useState(0); const [sel, setSel] = useState(null); const [qfin, setQfin] = useState(false);

  function startQuiz(cat) { const pool = cat === "todo" ? [...PREGUNTAS] : PREGUNTAS.filter(p => p.cat === cat); setQlist([...pool].sort(() => Math.random() - 0.5)); setQi(0); setScore(0); setSel(null); setQfin(false); setQcat(cat); setQstarted(true); }
  function answer(idx) { if (sel !== null) return; setSel(idx); } // FIX: don't increment score here, next() handles it
  function next() {
    const isCorrect = sel === qlist[qi].c;
    const newScore = score + (isCorrect ? 1 : 0);
    if (qi + 1 >= qlist.length) {
      setQfin(true);
      const pct = Math.round((newScore / qlist.length) * 100);
      const ns = { ...user, quizScores: [...(user.quizScores || []), { cat: qcat, score: newScore, total: qlist.length, pct, date: new Date().toISOString() }] };
      const users = DB.getUsers(); DB.saveUsers(users.map(u => u.id === user.id ? ns : u)); DB.saveSession(ns); onScoreUpdate(ns);
      setScore(newScore);
    } else { setScore(newScore); setQi(i => i + 1); setSel(null); }
  }

  return (
    <div style={S.pg}>
      <SectionTag text="08 — Aprende" />
      <h2 style={S.h2}>Quiz <span className="gold-text">interactivo</span></h2>

      {!qstarted && (<>
        <p style={{ ...S.body, marginBottom: "2rem", fontSize: "1rem" }}>20 preguntas sobre trading y el Ciclo100x. Pon a prueba lo que aprendiste.</p>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
          <button className="btn-primary" style={S.btn(`linear-gradient(135deg,${T.gold},${T.goldDim})`, T.dark, { width: "100%", padding: "1rem", fontSize: "1rem", letterSpacing: "0.06em" })} onClick={() => startQuiz("todo")}>🚀 Todo — 20 preguntas (recomendado)</button>
          {[["trading", "📚 Solo Trading básico"], ["ciclo", "🎯 Solo Ciclo100x"], ["cuentas", "💳 Solo Las 3 Cuentas"], ["niveles", "📈 Solo Niveles"], ["psicologia", "🧠 Solo Psicología"]].map(([cat, label]) => (
            <button key={cat} className="btn-ghost" style={S.btn("transparent", T.dim2, { border: `1px solid rgba(212,175,106,0.12)`, width: "100%", padding: "0.8rem" })} onClick={() => startQuiz(cat)}>{label} ({PREGUNTAS.filter(p => p.cat === cat).length} preguntas)</button>
          ))}
        </div>
      </>)}

      {qstarted && !qfin && qlist.length > 0 && (() => {
        const p = qlist[qi]; const ok = sel === p.c;
        return (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1.1rem", fontSize: "0.82rem" }}>
              <span style={{ color: T.dim, fontFamily: FONT_MONO, fontSize: "0.7rem" }}>Pregunta {qi + 1} de {qlist.length}</span>
              <span style={{ color: T.gold, fontFamily: FONT_MONO, fontSize: "0.7rem" }}>{score} correctas</span>
            </div>
            <div style={{ background: "rgba(37,51,72,0.4)", borderRadius: 4, height: 4, marginBottom: "1.5rem", overflow: "hidden" }}>
              <div style={{ background: `linear-gradient(90deg,${T.gold},${T.goldBright})`, height: "100%", width: `${(qi / qlist.length) * 100}%`, transition: "width 0.4s" }} />
            </div>
            <div style={{ ...S.card({ marginBottom: "1.25rem" }) }}>
              <p style={{ fontFamily: FONT_DISPLAY, fontSize: "1.1rem", lineHeight: 1.6, margin: 0, fontWeight: "400" }}>{p.q}</p>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem", marginBottom: "1.1rem" }}>
              {p.ops.map((op, i) => {
                let bg = "rgba(24,32,48,0.6)", border = "rgba(212,175,106,0.1)", color = T.dim2;
                if (sel !== null) { if (i === p.c) { bg = `${T.green}12`; border = T.green + "55"; color = T.green; } else if (i === sel && i !== p.c) { bg = `${T.red}12`; border = T.red + "55"; color = T.red; } }
                return (
                  <button key={i} onClick={() => answer(i)} className={sel === null ? "quiz-opt" : ""} style={{ background: bg, border: `1px solid ${border}`, borderRadius: 12, padding: "0.85rem 1.1rem", color, textAlign: "left", cursor: sel === null ? "pointer" : "default", fontSize: "0.92rem", fontFamily: FONT_BODY, display: "flex", gap: "0.75rem", alignItems: "center" }}>
                    <span style={{ fontFamily: FONT_MONO, fontSize: "0.72rem", color: border === "rgba(212,175,106,0.1)" ? T.dim : border, flexShrink: 0, opacity: 0.85 }}>{sel !== null && i === p.c ? "✓" : sel === i && i !== p.c ? "✗" : String.fromCharCode(65 + i)}</span>{op}
                  </button>
                );
              })}
            </div>
            {sel !== null && (<>
              <div style={{ background: ok ? `${T.green}08` : `${T.red}08`, border: `1px solid ${ok ? T.green : T.red}33`, borderRadius: 12, padding: "1rem 1.1rem", marginBottom: "0.85rem" }}>
                <div style={{ fontSize: "0.65rem", color: ok ? T.green : T.red, textTransform: "uppercase", letterSpacing: "0.18em", marginBottom: "0.3rem", fontFamily: FONT_MONO }}>{ok ? "✓ Correcto" : "✗ Incorrecto"}</div>
                <p style={{ color: T.dim2, fontSize: "0.9rem", lineHeight: 1.65, margin: 0, fontFamily: FONT_BODY }}>{p.exp}</p>
              </div>
              <button className="btn-primary" style={S.btn(`linear-gradient(135deg,${T.gold},${T.goldDim})`, T.dark, { width: "100%", padding: "0.9rem" })} onClick={next}>{qi + 1 >= qlist.length ? "Ver resultados →" : "Siguiente →"}</button>
            </>)}
          </div>
        );
      })()}

      {qfin && (() => {
        const pct = Math.round((score / qlist.length) * 100);
        const emoji = pct >= 90 ? "🏆" : pct >= 75 ? "💪" : pct >= 60 ? "📚" : "🔄";
        return (
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: "4rem", marginBottom: "0.5rem" }}>{emoji}</div>
            <div className="gold-text" style={{ fontSize: "4rem", fontWeight: "300", fontFamily: FONT_DISPLAY, lineHeight: 1 }}>{pct}%</div>
            <div style={{ fontFamily: FONT_DISPLAY, fontWeight: "500", fontSize: "1.15rem", marginTop: "0.5rem", marginBottom: "0.35rem" }}>{pct >= 90 ? "¡Dominas el Ciclo100x!" : pct >= 75 ? "¡Muy bien!" : pct >= 60 ? "Sigue practicando" : "Estudia más la guía"}</div>
            <div style={{ color: T.dim2, fontSize: "0.88rem", marginBottom: "2rem", fontFamily: FONT_BODY }}>{score} de {qlist.length} correctas</div>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
              <button className="btn-primary" style={S.btn(`linear-gradient(135deg,${T.gold},${T.goldDim})`, T.dark, { width: "100%", padding: "0.9rem" })} onClick={() => startQuiz(qcat)}>🔄 Intentar de nuevo</button>
              <button className="btn-ghost" style={S.btn("transparent", T.dim2, { border: `1px solid rgba(212,175,106,0.12)`, width: "100%", padding: "0.8rem" })} onClick={() => setQstarted(false)}>← Elegir categoría</button>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

// ── BITÁCORA DE TRADES ────────────────────────────────────────────────────────
function SecBitacora({ user }) {
  const storageKey = `ciclo_bitacora_${user?.id || "guest"}`;
  const [trades, setTrades] = useLocalStorage(storageKey, []);
  const [form, setForm] = useState({ fecha: new Date().toISOString().split("T")[0], direccion: "BUY", resultado: "TP", causa: "", notas: "", nivel: user?.nivel || "X" });
  const [showForm, setShowForm] = useState(false);
  const set = (k) => (v) => setForm(f => ({ ...f, [k]: v }));

  function guardar() {
    const nuevo = { ...form, id: Date.now(), creadoEn: new Date().toISOString() };
    setTrades(prev => [nuevo, ...prev]);
    setShowForm(false);
    setForm({ fecha: new Date().toISOString().split("T")[0], direccion: "BUY", resultado: "TP", causa: "", notas: "", nivel: user?.nivel || "X" });
  }

  function eliminar(id) { setTrades(prev => prev.filter(t => t.id !== id)); }

  const tpCount = trades.filter(t => t.resultado === "TP").length;
  const slCount = trades.filter(t => t.resultado === "SL").length;
  const winRate = trades.length > 0 ? Math.round((tpCount / trades.length) * 100) : 0;

  return (
    <div style={S.pg}>
      <SectionTag text="Registro personal" />
      <h2 style={S.h2}>Mi <span className="gold-text">Bitácora</span></h2>
      <p style={{ ...S.body, marginBottom: "1.5rem", fontSize: "1rem" }}>
        Registra cada operación. Saber el porqué de cada SL es lo que convierte la experiencia en aprendizaje.
      </p>

      {/* Stats */}
      {trades.length > 0 && (
        <div style={{ ...S.g3, marginBottom: "1.75rem" }}>
          {[
            [tpCount, "TP Ganados", T.green, "🏆"],
            [slCount, "SL Perdidos", T.red, "💸"],
            [`${winRate}%`, "Win Rate", winRate >= 80 ? T.green : winRate >= 60 ? T.gold : T.red, "📊"],
            [trades.length, "Total ops", T.blue, "📋"],
          ].map(([v, l, c, ic]) => (
            <div key={l} style={{ ...S.card({ textAlign: "center", padding: "1.1rem", borderTop: `2px solid ${c}33` }) }}>
              <div style={{ fontSize: "1.3rem", marginBottom: "0.2rem" }}>{ic}</div>
              <div style={{ color: c, fontWeight: "700", fontSize: "1.5rem", fontFamily: FONT_MONO }}>{v}</div>
              <div style={{ color: T.dim, fontSize: "0.62rem", textTransform: "uppercase", letterSpacing: "0.1em", fontFamily: FONT_MONO, marginTop: "0.2rem" }}>{l}</div>
            </div>
          ))}
        </div>
      )}

      {/* Botón agregar */}
      {!showForm && (
        <button onClick={() => setShowForm(true)} className="btn-primary"
          style={S.btn(`linear-gradient(135deg,${T.gold},${T.goldDim})`, T.dark, { width: "100%", padding: "1rem", marginBottom: "1.5rem", fontSize: "0.95rem" })}>
          + Registrar operación de hoy
        </button>
      )}

      {/* Formulario */}
      {showForm && (
        <div style={{ ...S.card({ marginBottom: "1.5rem", border: `1px solid ${T.gold}33` }) }}>
          <SectionTag text="Nueva operación" />
          <div style={S.g2}>
            <div>
              <label style={S.lbl}>Fecha</label>
              <input type="date" value={form.fecha} onChange={e => set("fecha")(e.target.value)} style={S.inp()} />
            </div>
            <div>
              <label style={S.lbl}>Nivel operado</label>
              <select value={form.nivel} onChange={e => set("nivel")(e.target.value)} style={S.inp()}>
                {NIVELES.map(n => <option key={n.n} value={n.n}>Nivel {n.n} — {n.c}</option>)}
              </select>
            </div>
            <div>
              <label style={S.lbl}>Dirección</label>
              <select value={form.direccion} onChange={e => set("direccion")(e.target.value)} style={S.inp()}>
                <option value="BUY">📈 BUY (Compra)</option>
                <option value="SELL">📉 SELL (Venta)</option>
              </select>
            </div>
            <div>
              <label style={S.lbl}>Resultado</label>
              <select value={form.resultado} onChange={e => set("resultado")(e.target.value)} style={S.inp()}>
                <option value="TP">✅ TP — Ganancia</option>
                <option value="SL">❌ SL — Pérdida</option>
                <option value="BE">⚖️ BE — Empate</option>
                <option value="NOOP">⏭️ No operé</option>
              </select>
            </div>
          </div>
          {form.resultado === "SL" && (
            <div style={{ marginTop: "0.75rem" }}>
              <label style={S.lbl}>Causa del SL (obligatorio para aprender)</label>
              <select value={form.causa} onChange={e => set("causa")(e.target.value)} style={S.inp()}>
                <option value="">Selecciona la causa...</option>
                <option value="mente">🧠 Mente — Operé sin estar al 100%</option>
                <option value="velas">📊 Velas — No había confluencia real</option>
                <option value="noticia">📰 Noticia — Evento no detectado</option>
                <option value="mercado">🌊 Mercado — Todo correcto, el mercado fue contra</option>
              </select>
            </div>
          )}
          {form.resultado === "NOOP" && (
            <div style={{ marginTop: "0.75rem" }}>
              <label style={S.lbl}>¿Por qué no operaste?</label>
              <select value={form.causa} onChange={e => set("causa")(e.target.value)} style={S.inp()}>
                <option value="">Selecciona...</option>
                <option value="noticias">📰 Noticias rojas</option>
                <option value="dia_azul">🔵 Día azul — Mente no clara</option>
                <option value="sin_confluencia">📊 Sin confluencia</option>
                <option value="sin_zona">🚫 Precio no llegó a mi zona</option>
                <option value="tarde">⏰ Se decidió después de las 8:20</option>
              </select>
            </div>
          )}
          <div style={{ marginTop: "0.75rem" }}>
            <label style={S.lbl}>Notas / aprendizaje (opcional)</label>
            <textarea value={form.notas} onChange={e => set("notas")(e.target.value)} placeholder="¿Qué aprendiste hoy? ¿Qué harías diferente?" rows={2}
              style={{ ...S.inp(), resize: "vertical", lineHeight: 1.6 }} />
          </div>
          <div style={{ display: "flex", gap: "0.75rem", marginTop: "1rem" }}>
            <button onClick={guardar} className="btn-primary"
              style={S.btn(`linear-gradient(135deg,${T.gold},${T.goldDim})`, T.dark, { flex: 1 })}>
              Guardar operación
            </button>
            <button onClick={() => setShowForm(false)} className="btn-ghost"
              style={S.btn("transparent", T.dim2, { border: `1px solid rgba(212,175,106,0.15)` })}>
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Lista de trades */}
      {trades.length === 0 && !showForm && (
        <div style={{ textAlign: "center", color: T.dim, padding: "3rem", fontFamily: FONT_MONO, fontSize: "0.85rem", border: `1px dashed rgba(212,175,106,0.15)`, borderRadius: 16 }}>
          Sin operaciones registradas aún.<br />
          <span style={{ fontSize: "0.75rem", opacity: 0.6 }}>Empieza a registrar desde hoy — tu yo del futuro te lo agradecerá.</span>
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
        {trades.map(t => {
          const niv = NIVELES.find(n => n.n === t.nivel);
          const capital = niv ? parseFloat(niv.c.replace(/[$,]/g, "")) : 10;
          const ganancia = t.resultado === "TP" ? (capital * 0.666).toFixed(2) : t.resultado === "SL" ? `-${capital.toFixed(2)}` : "0.00";
          const colRes = t.resultado === "TP" ? T.green : t.resultado === "SL" ? T.red : T.dim2;
          return (
            <div key={t.id} style={{ ...S.card({ padding: "0.9rem 1.1rem" }), display: "flex", gap: "1rem", alignItems: "flex-start", borderLeft: `3px solid ${colRes}55` }}>
              <div style={{ flexShrink: 0, textAlign: "center", minWidth: 52 }}>
                <div style={{ fontFamily: FONT_MONO, fontSize: "0.6rem", color: T.dim }}>{t.fecha}</div>
                <div style={{ fontSize: "1.3rem", marginTop: "0.15rem" }}>
                  {t.resultado === "TP" ? "✅" : t.resultado === "SL" ? "❌" : t.resultado === "BE" ? "⚖️" : "⏭️"}
                </div>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.35rem", marginBottom: "0.25rem" }}>
                  <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                    <span style={S.pill(t.direccion === "BUY" ? T.green : T.red)}>{t.direccion}</span>
                    <span style={S.pill(T.blue)}>Nv. {t.nivel}</span>
                    {t.causa && <span style={S.pill(T.orange)}>{t.causa}</span>}
                  </div>
                  <span style={{ fontFamily: FONT_MONO, fontSize: "0.88rem", color: colRes, fontWeight: "700" }}>
                    {t.resultado === "TP" ? `+$${ganancia}` : t.resultado === "SL" ? `$${ganancia}` : t.resultado}
                  </span>
                </div>
                {t.notas && <div style={{ color: T.dim2, fontSize: "0.8rem", fontFamily: FONT_BODY, fontStyle: "italic" }}>{t.notas}</div>}
              </div>
              <button onClick={() => eliminar(t.id)} style={{ background: "none", border: "none", color: T.dim, cursor: "pointer", fontSize: "0.8rem", flexShrink: 0, opacity: 0.5 }}>✕</button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── CURSO GENERAL DE TRADING ──────────────────────────────────────────────────
// 3 etapas completas basadas en el índice de la imagen
const CURSO_GENERAL_DATA = [
  // ════════════════ ETAPA 1: QUÉ ES EL TRADING ════════════════
  {
    id:"cg1", etapa:1, num:"1.1", title:"¿Qué es el Trading?", icon:"📊", xp:50,
    content:[
      { type:"text", title:"La definición más honesta", body:"Trading es la actividad de comprar y vender instrumentos financieros — divisas, metales, acciones, índices — con el objetivo de obtener una ganancia del movimiento del precio.\n\nNo es magia. No es apostar. Es leer el mercado, entender hacia dónde va el precio en un momento dado, y tomar una posición. Como cualquier oficio, tiene reglas, herramientas y una curva de aprendizaje." },
      { type:"text", title:"La analogía de las naranjas", body:"Imagina que compras naranjas en el mercado mayorista a $1 el kilo porque sabes que el precio va a subir. Al día siguiente las vendes a $1.50. Ganaste $0.50 por kilo.\n\nTrading es exactamente eso — pero con oro, divisas o acciones, en segundos, desde tu computadora, sin necesidad de bodega, transporte ni empleados.\n\nLa clave: NO estás produciendo nada. Estás aprovechando el movimiento natural del precio." },
      { type:"text", title:"¿Por qué sube y baja el precio?", body:"Todo precio en el mundo obedece a la ley de oferta y demanda:\n\n📈 Si más gente quiere COMPRAR → el precio SUBE\n📉 Si más gente quiere VENDER → el precio BAJA\n\nEn los mercados financieros esto ocurre en milisegundos, impulsado por:\n• Bancos centrales (Fed, BCE, Banco de México)\n• Fondos de inversión institucionales\n• Noticias económicas (inflación, empleo, PIB)\n• Traders minoristas como tú\n\nEl mercado del oro mueve más de $100 mil millones AL DÍA. Los grandes jugadores son los bancos y fondos. Nosotros nos montamos en su corriente." },
      { type:"quiz", questions:[
        { q:"¿Qué es el trading en su esencia?", ops:["Adivinar el precio futuro","Comprar y vender para aprovechar movimientos de precio","Solo para matemáticos e ingenieros","Un juego de azar regulado"], c:1, exp:"Trading es aprovechar el movimiento del precio con análisis y estrategia. No es adivinanza — tiene reglas, herramientas y probabilidades medibles." },
        { q:"¿Qué hace que el precio de un activo suba?", ops:["Que el broker decida subirlo","Que haya más compradores que vendedores","Que pasen días sin operaciones","Que el gobierno lo ordene"], c:1, exp:"Oferta y demanda. Cuando hay más gente queriendo comprar que vender, el precio sube. Cuando hay más vendedores, el precio cae. Así funciona cualquier mercado del mundo." },
      ]},
    ]
  },
  {
    id:"cg2", etapa:1, num:"1.2", title:"¿Cómo funciona el Trading?", icon:"⚙️", xp:55,
    content:[
      { type:"text", title:"El proceso de una operación", body:"Cada operación de trading sigue este proceso:\n\n1. ANÁLISIS → Estudias el gráfico y decides la dirección (¿sube o baja?)\n2. ENTRADA → Abres una posición de compra (BUY) o venta (SELL)\n3. GESTIÓN → El precio se mueve. Tu TP o SL se activan automáticamente\n4. CIERRE → La operación termina. Ganas o pierdes\n5. REGISTRO → Anotas el resultado y el porqué\n\nTodo esto puede durar desde segundos hasta días dependiendo del tipo de trader que seas." },
      { type:"text", title:"¿Qué es una posición BUY y una SELL?", body:"En trading puedes ganar tanto cuando el precio SUBE como cuando BAJA:\n\n📈 BUY (Comprar / Long): Apuestas a que el precio va a SUBIR. Si sube, ganas. Si baja, pierdes.\n\n📉 SELL (Vender / Short): Apuestas a que el precio va a BAJAR. Si baja, ganas. Si sube, pierdes.\n\nEsto es diferente al comercio normal donde solo ganas cuando algo sube. En trading tienes oportunidades en ambas direcciones, todos los días.\n\nEl sistema Ciclo100x puede operar BUY o SELL según la dirección de las velas." },
      { type:"text", title:"¿Cómo se gana y cómo se pierde?", body:"Tu ganancia o pérdida depende de 3 factores:\n\n1. DIRECCIÓN: ¿Acertaste hacia dónde iba el precio?\n2. DISTANCIA: ¿Cuántos pips se movió el precio?\n3. TAMAÑO DE LOTE: ¿Cuánto capital pusiste en juego?\n\nEjemplo con Ciclo100x:\n• Capital: $10 · Lote: 0.01\n• El precio se mueve 666 pips a tu favor → ganas $6.66 (TP)\n• El precio se mueve 1000 pips en contra → pierdes $10 (SL)\n\nEl sistema está diseñado para que la suma de tus ganancias supere ampliamente tus pérdidas." },
      { type:"quiz", questions:[
        { q:"¿Qué significa abrir una posición SELL?", ops:["Comprar un activo esperando que suba","Vender esperando que el precio baje para ganar","Cerrar una operación ganadora","Solicitar un retiro al broker"], c:1, exp:"SELL o 'Short' significa que ganas cuando el precio BAJA. Si vendes a 2350 y el precio cae a 2344, esa diferencia es tu ganancia. Puedes hacer dinero en mercados bajistas también." },
        { q:"¿De qué depende tu ganancia en cada operación?", ops:["Solo de la dirección que elijas","Del tamaño del lote únicamente","De la dirección, distancia recorrida y tamaño del lote","Del broker que uses"], c:2, exp:"Tu P&L (ganancia o pérdida) = dirección correcta × pips recorridos × valor del lote. Por eso el Ciclo100x especifica exactamente 0.01 lotes y 666 pips de TP — para hacer la ganancia predecible." },
      ]},
    ]
  },
  {
    id:"cg3", etapa:1, num:"1.3", title:"¿Quiénes participan en el Trading?", icon:"👥", xp:50,
    content:[
      { type:"text", title:"Los jugadores del mercado", body:"El mercado financiero tiene diferentes tipos de participantes, cada uno con objetivos distintos:\n\n🏦 BANCOS CENTRALES: Los más poderosos. Controlan las tasas de interés y la oferta monetaria. Sus decisiones mueven el mercado por días.\n\n🏢 BANCOS COMERCIALES Y FONDOS: JP Morgan, Goldman Sachs, fondos de pensión. Manejan billones de dólares. Sus movimientos crean las tendencias que seguimos.\n\n🏭 EMPRESAS MULTINACIONALES: Compran y venden divisas por necesidades de negocio (exportar/importar). Volumen alto pero no especulativo.\n\n👤 TRADERS MINORISTAS: Tú. Representamos el 5% del volumen total. No podemos mover el mercado — pero podemos montarnos en la corriente de los grandes." },
      { type:"text", title:"El 'dinero inteligente' vs el trader promedio", body:"Los institucionales (bancos y fondos) tienen:\n• Algoritmos que ejecutan miles de operaciones por segundo\n• Análisis macroeconómico de equipos de 100 personas\n• Acceso a datos antes que el mercado público\n\n¿Cómo competimos contra eso? NO competimos. Nos montamos en su corriente.\n\nCuando los institucionales deciden que el oro va a subir, lo compran en grandes volúmenes. Eso mueve el precio. Nuestro trabajo es DETECTAR esa dirección y unirnos a ella, no ir en contra.\n\nEso es exactamente lo que hace el Ciclo100x: leer las velas para saber qué están haciendo los grandes." },
      { type:"quiz", questions:[
        { q:"¿Qué porcentaje del volumen del mercado representan los traders minoristas?", ops:["50%","30%","Cerca del 5%","20%"], c:2, exp:"Los traders minoristas representamos aproximadamente el 5% del volumen. Los bancos e institucionales mueven el 95% restante. Por eso no intentamos ir contra ellos — nos montamos en su corriente." },
        { q:"¿Cuál es la estrategia correcta del trader minorista frente a los institucionales?", ops:["Operar en contra de los institucionales para ser contrario","Ignorar completamente sus movimientos","Detectar hacia dónde van los grandes y seguir su dirección","Operar solo en horas donde los institucionales no están activos"], c:2, exp:"Los institucionales mueven el mercado. Si detectamos su dirección y nos sumamos, aprovechamos su fuerza. Ir en contra de la corriente institucional es como nadar contra la marea." },
      ]},
    ]
  },
  {
    id:"cg4", etapa:1, num:"1.4", title:"Pares de Activos y el Oro", icon:"🥇", xp:55,
    content:[
      { type:"text", title:"¿Qué son los pares de activos?", body:"En trading siempre compras UNA cosa y vendes OTRA al mismo tiempo. Por eso se llaman 'pares'.\n\nEjemplos:\n• EUR/USD → Compras Euros, vendes Dólares (o viceversa)\n• GBP/JPY → Compras Libras, vendes Yenes\n• XAU/USD → Compras Oro (Gold), vendes Dólares\n\nEl precio del par muestra cuánto vale la primera moneda en términos de la segunda. Si EUR/USD = 1.08, significa que 1 Euro vale 1.08 Dólares.\n\nEl Ciclo100x opera exclusivamente XAUUSD — Oro vs Dólar americano." },
      { type:"text", title:"¿Por qué el Oro (XAUUSD)?", body:"El oro es el activo favorito del Ciclo100x por razones concretas:\n\n🥇 LIQUIDEZ EXTREMA: Se mueven más de $100 billones diarios. Puedes entrar y salir sin problemas.\n\n📈 TENDENCIAS CLARAS: El oro tiende a moverse en tendencias largas y limpias, perfectas para confluencia de velas.\n\n⏰ APERTURA NY: A las 8:10am México el oro hace su movimiento más predecible y fuerte del día — exactamente cuando operamos.\n\n📊 ANÁLISIS TÉCNICO EFECTIVO: El oro respeta muy bien los soportes, resistencias y confluencias de velas japonesas.\n\n🔄 OPERA 5 DÍAS: Lunes a viernes, sin interrupciones de fin de semana dentro de la semana laboral." },
      { type:"quiz", questions:[
        { q:"¿Qué representa el par XAUUSD?", ops:["Dólar australiano vs Dólar americano","Precio del Oro en Dólares americanos","Euro vs Dólar con apalancamiento","Índice del mercado americano"], c:1, exp:"XAU es el código ISO del Oro (del latín Aurum). USD es el Dólar americano. XAUUSD = cuántos dólares cuesta 1 onza de oro. Si XAUUSD = 2340, una onza de oro cuesta $2,340 USD." },
        { q:"¿Por qué el Ciclo100x elige operar Oro y no otra divisa?", ops:["Porque es el único activo que Exness permite","Por su alta liquidez, tendencias claras y el movimiento fuerte en apertura NY","Porque tiene menos riesgo que otras divisas","Porque el oro no puede bajar de precio"], c:1, exp:"El oro tiene liquidez masiva, tiende a moverse en tendencias limpias, y hace su movimiento más predecible justo en la apertura de Nueva York (8:10am México). Es el activo ideal para el sistema." },
      ]},
    ]
  },
  {
    id:"cg5", etapa:1, num:"1.5", title:"Herramientas del Trader", icon:"🛠️", xp:60,
    content:[
      { type:"text", title:"Las 3 herramientas esenciales", body:"Para operar el Ciclo100x necesitas exactamente 3 herramientas:\n\n1. 📊 METATRADER 5 (MT5)\nLa plataforma de trading. Es donde ves el gráfico, abres operaciones y colocas el TP y SL. Es gratuita y se descarga en minutos desde el broker.\n\n2. 📰 FOREXFACTORY.COM\nEl calendario de noticias económicas. Lo revisas cada mañana antes de las 8:05am. Si hay eventos de impacto alto (bandera roja) antes de las 8:30am → no operas ese día.\n\n3. 🏦 EXNESS (Broker)\nDonde tienes tu dinero depositado. Es el intermediario entre tú y el mercado. El Ciclo100x usa Exness por su confiabilidad, spreads bajos y apalancamiento hasta 1:2000." },
      { type:"text", title:"¿Qué es un Broker y cómo elegirlo?", body:"El broker es la empresa que te conecta al mercado financiero. Sin broker, no puedes operar.\n\nFunciones del broker:\n• Custodia tu dinero\n• Ejecuta tus órdenes de compra/venta\n• Te da acceso al gráfico y plataforma\n• Cobra el spread (diferencia entre precio compra/venta)\n\n¿Por qué Exness?\n✅ Regulado internacionalmente\n✅ Spreads muy bajos en XAUUSD\n✅ Retiros rápidos (mismo día)\n✅ Apalancamiento hasta 1:2000\n✅ Cuenta desde $10 de capital\n✅ Plataforma MT5 integrada\n\nIMPORTANTE: Usa el broker del sistema. Cambiar de broker puede cambiar los spreads y afectar el resultado." },
      { type:"pairquiz", pairs:[
        { term:"MetaTrader 5", def:"Plataforma donde ves el gráfico y ejecutas las operaciones" },
        { term:"ForexFactory", def:"Calendario de noticias económicas que revisas cada mañana" },
        { term:"Exness", def:"El broker donde tienes tu dinero y que conecta al mercado" },
        { term:"Spread", def:"Comisión del broker: diferencia entre precio de compra y venta" },
      ]},
    ]
  },
  {
    id:"cg6", etapa:1, num:"1.6", title:"MetaTrader 5 — Primeros pasos", icon:"💻", xp:65,
    content:[
      { type:"text", title:"Cómo instalar y configurar MT5", body:"Paso a paso para tener MT5 listo:\n\n1. Ve a exness.com → Descarga MetaTrader 5\n2. Instala el programa (Windows o Mac con Wine)\n3. Abre MT5 → Archivo → Abrir cuenta\n4. Selecciona Exness → Ingresa tus credenciales de cuenta\n5. En el panel de 'Símbolos', busca XAUUSD y agrégalo\n6. Abre el gráfico de XAUUSD\n7. Configura la vista de velas japonesas (no líneas)\n\nEn el celular: descarga 'MetaTrader 5' de la App Store o Google Play → mismas credenciales → mismo proceso." },
      { type:"text", title:"Cómo colocar un trade en MT5", body:"Para abrir una operación en MT5:\n\n1. Haz clic derecho en el gráfico → Nueva Orden\n   (O presiona F9)\n\n2. Configura:\n   • Símbolo: XAUUSD\n   • Volumen: 0.01 lotes (siempre)\n   • Tipo: Mercado (ejecución inmediata)\n   • Stop Loss: precio actual ± 1000 pips\n   • Take Profit: precio actual ± 666 pips\n   • Dirección: BUY si velas verdes / SELL si velas rojas\n\n3. Click en 'Comprar' o 'Vender'\n\n4. Verifica en el panel 'Terminal' que la orden se abrió correctamente con tu TP y SL visibles\n\n5. Cierra el gráfico. Listo." },
      { type:"text", title:"Cómo leer el gráfico en MT5", body:"El gráfico de MT5 muestra el precio a lo largo del tiempo:\n\n🕐 TEMPORALIDADES (Timeframes):\nEn la barra superior verás: M1, M5, M15, M30, H1, H2, H4, D1...\n• M = Minutos · H = Horas · D = Días\n• El Ciclo100x usa: H4 → H2 → H1 → M1\n\n📊 TIPOS DE GRÁFICO:\n• Velas japonesas ✅ (las que usamos)\n• Barras OHLC\n• Línea\n\nPara cambiar a velas: Menú Ver → Barra de herramientas → Tipo de gráfico → Velas japonesas\n\n🔍 CÓMO LEER EL PRECIO ACTUAL:\nArriba a la derecha del gráfico ves el precio actual en tiempo real. También en el panel 'Cotizaciones' (Market Watch)." },
      { type:"quiz", questions:[
        { q:"¿En qué orden analiza los timeframes el Ciclo100x en MT5?", ops:["M1 → H1 → H4","D1 → H4 → H1","H4 → H2 → H1 → M1","H1 → M30 → M1"], c:2, exp:"H4 → H2 → H1 → M1. Empiezas en el timeframe mayor (4H) para ver la tendencia grande, luego confirmas en 2H y 1H, y finalmente entras en 1M a las 8:10am cuando hay confluencia." },
        { q:"¿Qué tamaño de lote usa el Ciclo100x?", ops:["1 lote estándar","0.10 lotes","0.001 micro lote","0.01 lotes por cada $10 de capital"], c:3, exp:"0.01 lotes por cada $10 de capital. Con $10 = 0.01 lotes. Con $20 = 0.02 lotes. Esta proporción mantiene el riesgo constante independientemente del nivel." },
      ]},
    ]
  },
  {
    id:"cg7", etapa:1, num:"1.7", title:"PsicoTrading Parte 1 — La Mentalidad Base", icon:"🧘", xp:60,
    content:[
      { type:"text", title:"El enemigo más peligroso", body:"Estadística verificada: el 80% de los traders minoristas pierde dinero. Pero NO por falta de estrategia.\n\nLos estudios muestran que la mayoría de los traders fracasados conocen técnicas válidas. El problema es la EJECUCIÓN — específicamente, las decisiones emocionales que desvían del plan.\n\n4 enemigos psicológicos del trader:\n\n😰 MIEDO: Cierras el trade antes del TP porque 'qué tal que regresa'\n🤑 CODICIA: Mueves el TP para ganar más, terminas perdiendo\n🙏 ESPERANZA: Quitas el SL esperando que 'regrese'\n🎲 ILUSIÓN DE CONTROL: Crees que puedes predecir cada movimiento" },
      { type:"text", title:"¿Por qué la mayoría pierde?", body:"El mercado está DISEÑADO para explotar tus emociones:\n\n• El precio hace un pequeño retroceso justo cuando estás en ganancia → activa el MIEDO\n• Ves que 'podría subir más' → activa la CODICIA\n• El precio se va contra ti pero 'seguro regresa' → activa la ESPERANZA\n\nLos institucionales saben que la mayoría reacciona emocionalmente. De hecho, parte de sus ganancias viene de los stops loss de los traders minoristas.\n\nLa solución NO es 'ser más disciplinado'. Nadie puede mantener disciplina perfecta bajo presión emocional constante.\n\nLa solución es ESTRUCTURAL: un sistema que elimine la posibilidad de decidir emocionalmente. Eso es el Ciclo100x." },
      { type:"quiz", questions:[
        { q:"¿Cuál es la principal razón por la que los traders fracasan?", ops:["Usar el broker equivocado","No tener suficiente capital inicial","Decisiones emocionales que desvían del plan","No conocer análisis técnico avanzado"], c:2, exp:"El 80% que pierde conoce técnicas válidas. Fracasan porque el miedo, codicia y esperanza los sacan del plan. La solución estructural (sistema automático + alejarse de la pantalla) es más poderosa que la fuerza de voluntad." },
        { q:"¿Cuál es la solución real a las emociones en trading?", ops:["Meditar 1 hora antes de cada sesión","Reducir el capital para que importe menos","Un sistema con reglas automáticas que elimine la posibilidad de decidir emocionalmente","Operar solo cuando estás seguro al 100%"], c:2, exp:"La fuerza de voluntad se agota. La solución es estructural: TP y SL automáticos + alejarse físicamente. No puedes sentir miedo o codicia de algo que no estás viendo." },
      ]},
    ]
  },
  // ════════════════ ETAPA 2: CONCEPTOS TÉCNICOS ════════════════
  {
    id:"cg8", etapa:2, num:"2.1", title:"Velas Japonesas — El lenguaje del mercado", icon:"🕯️", xp:70,
    content:[
      { type:"text", title:"¿Qué es una vela japonesa?", body:"Una vela japonesa es la representación visual del movimiento del precio durante un período de tiempo.\n\nCada vela contiene 4 datos:\n📌 APERTURA (Open): Precio al inicio del período\n📌 CIERRE (Close): Precio al final del período\n📌 MÁXIMO (High): Precio más alto alcanzado\n📌 MÍNIMO (Low): Precio más bajo alcanzado\n\nEl CUERPO de la vela va de Apertura a Cierre.\nLas MECHAS (sombras) van del cuerpo al Máximo y Mínimo.\n\nSi el precio SUBIÓ → vela VERDE (cierre > apertura)\nSi el precio BAJÓ → vela ROJA (cierre < apertura)" },
      { type:"chart", title:"Tendencia alcista — 5 velas verdes consecutivas", candles:[
        { open:2300, high:2312, low:2295, close:2308, label:"1" },
        { open:2308, high:2325, low:2305, close:2320, label:"2" },
        { open:2320, high:2338, low:2316, close:2334, label:"3" },
        { open:2334, high:2350, low:2330, close:2346, label:"4" },
        { open:2346, high:2362, low:2342, close:2358, label:"5" },
      ], animate:true },
      { type:"text", title:"¿Por qué usamos velas y no otro tipo de gráfico?", body:"Existen 3 tipos de gráficos en MT5:\n\n📈 LÍNEA: Solo muestra el precio de cierre. Muy simple, pierde información.\n\n📊 BARRAS OHLC: Muestra los 4 datos pero es difícil de leer rápidamente.\n\n🕯️ VELAS JAPONESAS: Muestra los 4 datos con colores claros. De un vistazo sabes si los compradores o vendedores ganaron ese período.\n\nLas velas japonesas fueron inventadas en el siglo XVII por comerciantes de arroz japoneses. Han funcionado por 300 años porque reflejan la psicología del mercado de forma visual.\n\nEn Ciclo100x: si las velas de 4H, 2H y 1H son todas del MISMO COLOR → hay confluencia → puedes operar." },
      { type:"candle_builder" },
    ]
  },
  {
    id:"cg9", etapa:2, num:"2.2", title:"Pips, Lotes y el Valor del Dinero", icon:"💰", xp:70,
    content:[
      { type:"text", title:"¿Qué es un pip?", body:"Un pip (Percentage in Point) es la unidad más pequeña de movimiento del precio.\n\nEn XAUUSD:\n• El precio se muestra así: 2,340.50\n• Si el precio pasa de 2,340.50 a 2,341.50 → se movió 100 pips (1 punto completo)\n• Si pasa de 2,340.50 a 2,340.51 → se movió 1 pip\n\nEn el Ciclo100x:\n• TP = 666 pips → Ganancia de $6.66 (con 0.01 lotes)\n• SL = 1,000 pips → Pérdida de $10.00 (con 0.01 lotes)\n\nCada pip con 0.01 lotes en XAUUSD vale exactamente $0.01" },
      { type:"text", title:"¿Qué es un lote?", body:"El lote es la cantidad del activo que compras o vendes en cada operación.\n\nTipos de lote en XAUUSD:\n• Lote estándar (1.0): 100 onzas de oro — cada pip vale $1.00\n• Mini lote (0.10): 10 onzas — cada pip vale $0.10\n• Micro lote (0.01): 1 onza — cada pip vale $0.01\n\nEl Ciclo100x usa 0.01 lotes por cada $10 de capital.\n\nEjemplos:\n• $10 → 0.01 lotes → TP = $6.66 · SL = $10\n• $100 → 0.10 lotes → TP = $66 · SL = $100\n• $1,000 → 1.00 lote → TP = $666 · SL = $1,000\n\nLa proporción siempre es: capital × 0.666 = ganancia por TP" },
      { type:"risk_calc" },
    ]
  },
  {
    id:"cg10", etapa:2, num:"2.3", title:"Apalancamiento — El arma de doble filo", icon:"⚡", xp:75,
    content:[
      { type:"text", title:"¿Qué es el apalancamiento?", body:"El apalancamiento te permite controlar una posición MUCHO más grande que tu capital real.\n\nEjemplo sin apalancamiento:\nTienes $1,000. Compras $1,000 en oro. Si el oro sube 1% → ganas $10.\n\nEjemplo CON apalancamiento 1:100:\nTienes $1,000. Controlas $100,000 en oro. Si el oro sube 1% → ganas $1,000 (100% de tu capital).\n\nExness ofrece hasta 1:2000. El Ciclo100x usa apalancamiento, pero de forma conservadora — 0.01 lotes por $10 de capital limita el riesgo por operación al 100% del capital (SL = $10 con $10 de capital)." },
      { type:"text", title:"El arma de doble filo", body:"El apalancamiento amplifica TANTO las ganancias como las pérdidas:\n\n✅ A tu favor: Ganas 10x, 100x o más de lo que ganarías sin apalancamiento\n❌ En contra: También puedes perder 10x, 100x más\n\nPor eso el SL (Stop Loss) es OBLIGATORIO. Sin SL con apalancamiento alto, una operación mala puede borrar toda tu cuenta.\n\nEl Ciclo100x gestiona esto perfectamente:\n• Siempre 0.01 lotes por $10 — riesgo máximo del 100% del capital de esa cuenta\n• SL obligatorio en cada trade — el sistema te protege automáticamente\n• Nunca más de 1 trade al día — sin acumulación de riesgo\n\nEl apalancamiento usado correctamente es tu mayor ventaja. Usado sin sistema, es tu mayor riesgo." },
      { type:"quiz", questions:[
        { q:"Con apalancamiento 1:100 y $100 de capital, ¿cuánto controlas en el mercado?", ops:["$100","$1,000","$10,000","$100,000"], c:2, exp:"Apalancamiento 1:100 = controlas 100 veces tu capital. $100 × 100 = $10,000 de posición. Eso significa que cada movimiento de 1% en el precio = $100 de ganancia o pérdida." },
        { q:"¿Por qué el apalancamiento sin Stop Loss es peligroso?", ops:["Porque el broker puede cerrarte la cuenta","Porque amplifica tanto las pérdidas como las ganancias, pudiendo borrar la cuenta en una sola operación","Porque solo funciona en mercados bajistas","No es peligroso si tienes experiencia"], c:1, exp:"El apalancamiento multiplica resultados en ambas direcciones. Sin SL, una posición de 1 lote puede perder $1,000 por cada 1,000 pips adversos. El SL es la red de seguridad que hace el apalancamiento manejable." },
      ]},
    ]
  },
  {
    id:"cg11", etapa:2, num:"2.4", title:"Temporalidades — Cómo ver el mercado en capas", icon:"⏱️", xp:70,
    content:[
      { type:"text", title:"¿Qué es una temporalidad?", body:"Una temporalidad (o timeframe) es el período de tiempo que representa CADA vela en el gráfico.\n\nSi estás en H4 (4 horas):\n→ Cada vela = 4 horas de movimiento del precio\n→ El gráfico muestra semanas o meses\n→ Ves la tendencia GRANDE\n\nSi estás en M1 (1 minuto):\n→ Cada vela = 1 minuto de movimiento\n→ El gráfico muestra horas\n→ Ves movimientos MUY cortos\n\nEl mismo activo puede verse diferente en cada temporalidad. En H4 puede verse alcista, pero en M1 puede estar en un pequeño retroceso. Necesitas ver AMBAS perspectivas." },
      { type:"text", title:"Las temporalidades del Ciclo100x", body:"El sistema usa 4 temporalidades en orden:\n\n🔎 H4 (4 horas): La tendencia macro. ¿El mercado está en tendencia alcista o bajista en los últimos días?\n\n🔎 H2 (2 horas): La confirmación intermedia. ¿La tendencia de 4H sigue vigente?\n\n🔎 H1 (1 hora): La confirmación final. ¿Las últimas horas también van en la misma dirección?\n\n🎯 M1 (1 minuto): La ejecución. Una vez confirmados los 3 anteriores, bajas a M1 a las 8:10am para encontrar el mejor precio de entrada.\n\nRegla de oro: Los 3 primeros deben ser del MISMO COLOR. Si no coinciden → no hay trade ese día." },
      { type:"timeframe_sorter" },
    ]
  },
  {
    id:"cg12", etapa:2, num:"2.5", title:"Análisis Técnico — Leer el gráfico", icon:"📈", xp:80,
    content:[
      { type:"text", title:"¿Qué es el análisis técnico?", body:"El análisis técnico es el estudio de los gráficos históricos del precio para predecir movimientos futuros.\n\nSe basa en 3 principios:\n\n1. EL PRECIO LO DESCUENTA TODO: Toda la información disponible (noticias, datos económicos, psicología del mercado) ya está reflejada en el precio.\n\n2. EL PRECIO SE MUEVE EN TENDENCIAS: Una vez que el precio establece una dirección, tiende a seguir esa dirección más de lo que la abandona.\n\n3. LA HISTORIA SE REPITE: Los patrones de comportamiento del precio se repiten porque la psicología humana es consistente." },
      { type:"text", title:"Tendencias: el concepto más importante", body:"Una tendencia es la dirección predominante del precio durante un período.\n\n📈 TENDENCIA ALCISTA:\n• Cada máximo es más alto que el anterior\n• Cada mínimo es más alto que el anterior\n• Los compradores están en control\n→ En Ciclo100x: velas de 4H, 2H y 1H son VERDES → operas BUY\n\n📉 TENDENCIA BAJISTA:\n• Cada máximo es más bajo que el anterior\n• Cada mínimo es más bajo que el anterior\n• Los vendedores están en control\n→ En Ciclo100x: velas de 4H, 2H y 1H son ROJAS → operas SELL\n\n➡️ TENDENCIA LATERAL:\n• El precio oscila entre dos niveles sin dirección clara\n→ En Ciclo100x: no hay confluencia → no operas ese día" },
      { type:"pattern_recognition" },
    ]
  },
  {
    id:"cg13", etapa:2, num:"2.6", title:"Soportes y Resistencias", icon:"🧱", xp:75,
    content:[
      { type:"text", title:"¿Qué es un soporte?", body:"Un soporte es un nivel de precio donde el mercado ha rebotado hacia ARRIBA múltiples veces.\n\nEs como un 'piso' del mercado. Cuando el precio llega a ese nivel, los compradores actúan con fuerza y evitan que el precio caiga más.\n\n¿Por qué funciona?\nLos grandes jugadores (institucionales) tienen órdenes de compra colocadas en esos niveles. Cuando el precio llega ahí, se ejecutan esas órdenes masivas y el precio rebota.\n\nEjemplo: Si el oro ha tocado 2,300 tres veces y siempre ha subido desde ahí → 2,300 es un soporte fuerte.\n\nImportante: Los soportes NO son infalibles. Pueden romperse. Por eso siempre necesitas confirmación de velas + hora correcta." },
      { type:"text", title:"¿Qué es una resistencia?", body:"Una resistencia es un nivel de precio donde el mercado ha rebotado hacia ABAJO múltiples veces.\n\nEs como un 'techo' del mercado. Los vendedores actúan con fuerza cada vez que el precio llega ahí.\n\nCuando una resistencia se rompe → se convierte en soporte.\nCuando un soporte se rompe → se convierte en resistencia.\n\nEsto se llama 'cambio de polarity' y es uno de los conceptos más poderosos del análisis técnico.\n\nEn el Ciclo100x no buscamos activamente soportes y resistencias para entrar — usamos la confluencia de velas. Pero entender estos niveles te da CONTEXTO del mercado, que es invaluable para interpretar mejor las señales." },
      { type:"quiz", questions:[
        { q:"¿Qué sucede cuando un soporte fuerte se rompe hacia abajo?", ops:["Se convierte automáticamente en una resistencia","El precio siempre regresa a ese nivel rápidamente","El mercado deja de funcionar en ese nivel","El broker ajusta los spreads en ese nivel"], c:0, exp:"Cambio de polaridad: soporte roto → ahora es resistencia. Los compradores que compraron ahí ahora tienen pérdidas y quieren salir en su precio de entrada (el antiguo soporte = nuevo techo)." },
        { q:"¿Por qué un nivel de soporte funciona repetidamente?", ops:["Por superstición de los traders","Los institucionales tienen órdenes de compra colocadas en esos niveles","El precio tiene 'memoria' mágica","El broker fija el precio en esos niveles"], c:1, exp:"Los niveles de soporte funcionan porque los institucionales tienen órdenes pendientes ahí. Cuando el precio llega, esas órdenes masivas se ejecutan y empujan el precio hacia arriba — creando el rebote que vemos." },
      ]},
    ]
  },
  {
    id:"cg14", etapa:2, num:"2.7", title:"Análisis Fundamental", icon:"📰", xp:65,
    content:[
      { type:"text", title:"¿Qué es el análisis fundamental?", body:"El análisis fundamental estudia los factores económicos, políticos y sociales que afectan el precio de un activo.\n\nPara el oro (XAUUSD), los factores fundamentales principales son:\n\n🏦 DECISIONES DE LA FED: Si la Fed sube tasas → el dólar se fortalece → el oro baja (y viceversa)\n\n📊 DATOS DE INFLACIÓN (CPI): Inflación alta → el oro sube como refugio de valor\n\n💼 DATOS DE EMPLEO (NFP): Empleo fuerte → dólar fuerte → oro bajo (potencialmente)\n\n⚠️ TENSIONES GEOPOLÍTICAS: Guerras, crisis → inversores compran oro como refugio\n\n💵 FORTALEZA DEL DÓLAR (DXY): Relación inversa — dólar fuerte = oro débil (generalmente)" },
      { type:"text", title:"Fundamental vs Técnico — ¿Cuál usamos?", body:"Hay dos escuelas de pensamiento:\n\n📊 TÉCNICOS: 'Todo está en el gráfico. Los fundamentales ya están descontados en el precio. Solo necesitas el análisis técnico.'\n\n📰 FUNDAMENTALES: 'El precio se mueve por noticias y datos económicos. El análisis técnico es solo ruido.'\n\nLa realidad: ambos son importantes pero para diferentes propósitos.\n\nEl Ciclo100x usa principalmente análisis TÉCNICO (confluencia de velas) pero respeta los fundamentales de una manera específica: ForexFactory.\n\nEn vez de estudiar economía profundamente, simplemente EVITAMOS operar cuando hay noticias de alto impacto. Eso es gestión de riesgo fundamental básica y efectiva.\n\nSimple. Poderoso. Replicable." },
      { type:"quiz", questions:[
        { q:"¿Cómo usa el Ciclo100x el análisis fundamental?", ops:["Estudia profundamente la economía americana cada día","Ignora completamente las noticias","Revisa ForexFactory para evitar operar en horas de noticias de alto impacto","Solo opera en días de anuncio de la Fed"], c:2, exp:"El Ciclo100x usa una gestión de riesgo fundamental simple y efectiva: revisar ForexFactory cada mañana. Si hay evento de alto impacto antes de las 8:30am → no operas ese día. Sin necesidad de estudiar economía profunda." },
      ]},
    ]
  },
  {
    id:"cg15", etapa:2, num:"2.8", title:"Entrada, Stop Loss y Take Profit", icon:"🎯", xp:80,
    content:[
      { type:"text", title:"Los 3 elementos de toda operación", body:"Toda operación de trading tiene exactamente 3 elementos de precio:\n\n1. 🎯 PRECIO DE ENTRADA: El precio donde abres la operación. En el Ciclo100x es el precio de mercado a las 8:10am.\n\n2. 🛑 STOP LOSS (SL): El precio donde la operación se cierra automáticamente para LIMITAR la pérdida. Es obligatorio. Nunca operes sin SL.\nEn Ciclo100x: 1,000 pips del precio de entrada → pérdida máxima = tu capital operativo.\n\n3. ✅ TAKE PROFIT (TP): El precio donde la operación se cierra automáticamente para ASEGURAR la ganancia.\nEn Ciclo100x: 666 pips del precio de entrada → ganancia = 66.6% del capital operativo.\n\nEsas son las únicas 3 cosas que debes colocar. MetaTrader hace el resto." },
      { type:"text", title:"¿Por qué el TP es menor que el SL en pips?", body:"A primera vista parece contraproducente: arriesgas 1,000 pips para ganar 666 pips. Eso es RR de 0.66:1.\n\nPero hay que ver el contexto COMPLETO:\n\n• Win Rate histórico del Ciclo100x: ~85%\n• En 100 operaciones: 85 TP, 15 SL\n• Ganancias: 85 × $6.66 = $566.10\n• Pérdidas: 15 × $10 = $150\n• Ganancia neta: $416.10\n\nEl ratio RR puede ser menor a 1 si el win rate lo compensa ampliamente. Y el win rate se mantiene alto porque el sistema solo opera cuando hay confluencia perfecta.\n\nNo entrades = no hay SL. Eso es el 80-90% de los días." },
      { type:"quiz", questions:[
        { q:"¿Para qué sirve el Stop Loss en una operación?", ops:["Para limitar la ganancia máxima","Para cerrar automáticamente la operación y limitar la pérdida máxima","Para notificar al broker de tu intención","Para pausar la operación temporalmente"], c:1, exp:"El SL es tu red de seguridad. Cierra la operación automáticamente cuando el precio llega a un nivel predefinido, limitando tu pérdida máxima. Sin SL, una operación mala puede borrar toda tu cuenta." },
        { q:"¿Por qué el Ciclo100x tiene un RR menor a 1 (TP < SL en pips) y aún así es rentable?", ops:["Porque el SL rara vez se activa","Porque un win rate de ~85% más que compensa el menor RR","Porque los pips no representan dinero real","Porque el broker devuelve parte de los SL"], c:1, exp:"La matemática es simple: 85 TP × $6.66 = $566 de ganancias vs 15 SL × $10 = $150 de pérdidas. Resultado neto positivo de $416 en 100 operaciones. El alto win rate compensa el menor RR por operación." },
      ]},
    ]
  },
  {
    id:"cg16", etapa:2, num:"2.9", title:"Gestión de Riesgo — La base de todo", icon:"🛡️", xp:85,
    content:[
      { type:"text", title:"¿Qué es la gestión de riesgo?", body:"La gestión de riesgo es el conjunto de reglas que determinan CUÁNTO puedes perder en cada operación y en total.\n\nSin gestión de riesgo, un trader con buena estrategia puede quebrar igual porque:\n• Una mala racha de 5 SL seguidos borra la cuenta si arriesga el 20% por trade\n• Con gestión de riesgo del 100% de capital por cuenta, 5 SL en la cuenta Nivel X = -$50, pero sigues teniendo las cuentas Agresiva y Cajero\n\nLa gestión de riesgo del Ciclo100x:\n✅ 0.01 lotes por $10 → riesgo fijo proporcional\n✅ 1 sola operación por día\n✅ 3 cuentas separadas → el riesgo de una no afecta las otras\n✅ 7 SL en un mes = para el resto del mes\n✅ Sube de nivel SOLO con blindaje completo" },
      { type:"text", title:"La regla del 7 SL y el blindaje", body:"7 SL EN UN MES = PARAS EL RESTO DEL MES.\n\n¿Por qué exactamente 7?\n• Un mes promedio tiene ~22 días de trading\n• 7 SL = ~32% de los días con pérdida\n• Estadísticamente, 7+ SL en un mes indica algo anormal (mercado raro, mente no clara, racha mala)\n• Parar protege el capital Y la psicología\n\nEL BLINDAJE antes de subir de nivel:\n• Normal: necesita acumular 15 SL del nuevo nivel en la cuenta\n• Agresiva: necesita acumular 10 SL del nuevo nivel\n• Ejemplo: Nivel X ($10) → Nivel 0 ($20) → necesitas $300 acumulados\n\nSi el nuevo nivel tiene una racha de 15 SL seguidos → el blindaje los cubre todos. Nunca subes a ciegas." },
      { type:"quiz", questions:[
        { q:"¿Qué significa la regla de los 7 SL en el Ciclo100x?", ops:["Puedes operar máximo 7 días al mes","Si tienes 7 SL en un mes, paras el resto del mes","Debes tener 7 TP antes de poder tener 1 SL","El sistema permite máximo 7 operaciones seguidas"], c:1, exp:"7 SL en un mes = fin del mes operativo. Paras aunque queden 2 semanas. Esta regla protege tanto el capital como la psicología. Una racha de 7+ SL indica condiciones anormales que no deben seguir siendo operadas." },
      ]},
    ]
  },
  {
    id:"cg17", etapa:2, num:"2.10", title:"PsicoTrading Parte 2 — Las etapas del trader", icon:"🧠", xp:70,
    content:[
      { type:"text", title:"Las 4 etapas del trader", body:"Todo trader pasa por estas etapas. Conocerlas te ayuda a ubicarte y saber qué esperar:\n\n1️⃣ INCOMPETENCIA INCONSCIENTE\n'No sé que no sé.' El principiante cree que es fácil. Opera sin sistema, sin reglas. Pierde dinero sin entender por qué.\n\n2️⃣ INCOMPETENCIA CONSCIENTE\n'Sé que no sé.' Entiende que el trading tiene reglas. Empieza a estudiar. Aún comete errores pero ya sabe por qué pierde. Esta etapa es donde la mayoría abandona.\n\n3️⃣ COMPETENCIA CONSCIENTE\n'Sé que sé, pero tengo que concentrarme.' Sigue el sistema correctamente cuando está atento. Empieza a ganar consistentemente. Necesita disciplina activa.\n\n4️⃣ COMPETENCIA INCONSCIENTE\n'Simplemente funciona.' El sistema es automático. Las reglas son hábitos. Las emociones ya no interfieren. Es el objetivo final." },
      { type:"text", title:"¿Dónde estás y qué necesitas?", body:"Identificar tu etapa te da claridad:\n\n🔴 Etapa 1 → Lo que necesitas: PARAR de operar con dinero real. Estudiar el sistema. Entender el 'porqué' de cada regla.\n\n🟡 Etapa 2 → Lo que necesitas: CONSISTENCIA. Seguir el sistema aunque no lo entiendas todo. La práctica construye confianza. Un SL no es fracaso — es información.\n\n🟢 Etapa 3 → Lo que necesitas: AUTOMATIZACIÓN. Hacer que las reglas sean hábitos. Usar herramientas (MT5, TP/SL automáticos) para reducir decisiones manuales.\n\n🏆 Etapa 4 → Lo que necesitas: MANTENER. No cambiar el sistema porque un 'gurú' tiene otro método. No escalar antes de tiempo. Proteger lo que funciona.\n\nEl Ciclo100x está diseñado para llevarte de Etapa 1 a Etapa 3 con estructura, y de 3 a 4 con tiempo y repetición." },
      { type:"pairquiz", pairs:[
        { term:"Incompetencia Inconsciente", def:"No sé que no sé — el principiante que cree que es fácil" },
        { term:"Incompetencia Consciente", def:"Sé que no sé — estudiando pero aún cometiendo errores" },
        { term:"Competencia Consciente", def:"Sé que sé — gana pero necesita concentración activa" },
        { term:"Competencia Inconsciente", def:"El sistema es automático — las reglas son hábitos" },
      ]},
    ]
  },
  // ════════════════ ETAPA 3: PLAN DE TRADING ════════════════
  {
    id:"cg18", etapa:3, num:"3.1", title:"¿Qué es un Plan de Trading?", icon:"📋", xp:80,
    content:[
      { type:"text", title:"Por qué necesitas un plan escrito", body:"Un plan de trading es tu constitución como trader. Es el documento que define EXACTAMENTE cómo operas, cuándo operas, cuánto arriesgas y qué haces en cada escenario.\n\nEl 95% de los traders no tiene un plan escrito. El 95% de los traders pierde dinero. La correlación no es coincidencia.\n\nSin plan:\n• Cada día decides qué hacer de nuevo (consume energía mental)\n• Las emociones llenan el vacío donde deberían estar las reglas\n• No puedes mejorar porque no sabes qué estás haciendo exactamente\n\nCon plan:\n• Las decisiones ya están tomadas antes de abrir el gráfico\n• Las emociones no tienen espacio para interferir\n• Puedes revisar, medir y mejorar con datos reales" },
      { type:"text", title:"Los componentes de un plan de trading", body:"Un plan de trading completo incluye:\n\n1. 🎯 ACTIVO: ¿Qué operas? (XAUUSD)\n2. ⏰ HORARIO: ¿Cuándo operas? (8:10am México)\n3. 📊 SEÑAL DE ENTRADA: ¿Qué confirma tu entrada? (Confluencia 4H+2H+1H)\n4. 🛑 GESTIÓN DE RIESGO: ¿Cuánto pierdes máximo? (SL = capital operativo)\n5. ✅ TOMA DE GANANCIAS: ¿Cuándo sales? (TP = 666 pips automático)\n6. ❌ REGLAS DE NO OPERAR: ¿Cuándo NO entras? (Noticias, duda, 7 SL)\n7. 📖 REGISTRO: ¿Cómo documentas? (Bitácora)\n8. 📅 REVISIÓN: ¿Cuándo evalúas? (Mensual y trimestral)\n\nEl Ciclo100x ya tiene todos estos elementos definidos. Tu trabajo es seguirlo." },
      { type:"quiz", questions:[
        { q:"¿Cuál es el beneficio más importante de tener un plan de trading escrito?", ops:["Garantiza que nunca perderás","Las decisiones están tomadas antes de abrir el gráfico — las emociones no pueden interferir","Impresiona a otros traders","Permite operar sin estudiar el mercado"], c:1, exp:"Las emociones llenan el vacío donde debería haber reglas. Un plan escrito elimina las decisiones en el momento — que es exactamente cuando las emociones están más activas. Las reglas reemplazan los impulsos." },
      ]},
    ]
  },
  {
    id:"cg19", etapa:3, num:"3.2", title:"Reglas Irrompibles del Trading", icon:"⚖️", xp:85,
    content:[
      { type:"text", title:"Las reglas que nunca se rompen", body:"Las reglas irrompibles son las que, si las rompes, ya no estás operando el sistema — estás improvisando. Y la improvisación en trading siempre pierde a largo plazo.\n\nReglas irrompibles del Ciclo100x:\n\n🔒 Nunca operes sin TP y SL colocados ANTES de abrir el trade\n🔒 Nunca muevas el SL para alejarlo cuando el precio va contra ti\n🔒 Nunca abras más de 1 operación por día\n🔒 Nunca operes si no hay confluencia en los 3 timeframes\n🔒 Nunca operes si hay noticias rojas antes de las 8:30am\n🔒 Para el mes si llegas a 7 SL\n🔒 No subas de nivel sin el blindaje completo" },
      { type:"text", title:"¿Por qué las reglas existen?", body:"Cada regla del Ciclo100x existe por una razón específica basada en experiencia real:\n\n'No muevas el SL': Porque la esperanza de que 'seguro regresa' ha borrado cuentas enteras. El SL está ahí por definición — si lo mueves, el sistema deja de protegerte.\n\n'Solo 1 operación por día': Porque 'recuperar' una pérdida haciendo una segunda operación emocional es la causa #1 de rachas de SL. El mercado mañana seguirá ahí.\n\n'Para el mes en 7 SL': Porque después del SL #6 o #7 ya no estás pensando claramente. La psicología está dañada. Seguir operando en ese estado multiplica las pérdidas.\n\nNo rompas una regla porque 'esta vez es diferente'. Nunca lo es." },
      { type:"quiz", questions:[
        { q:"¿Por qué nunca debes mover el Stop Loss para alejarlo cuando el precio va contra ti?", ops:["Porque el broker te penaliza","Porque convierte una pérdida controlada en una potencialmente ilimitada, eliminando la protección del sistema","Porque MT5 no lo permite","Porque el spread aumenta cuando mueves el SL"], c:1, exp:"El SL es tu única protección contra pérdidas catastróficas. Moverlo en base a esperanza ('seguro regresa') ha borrado cuentas enteras. El SL está ahí por una razón — si lo mueves, el sistema ya no te protege." },
        { q:"¿Por qué el sistema prohíbe abrir una segunda operación para 'recuperar' una pérdida?", ops:["Porque el broker cobra comisión doble","Porque la segunda operación suele ser emocional y aumenta las pérdidas en lugar de recuperarlas","Porque MT5 no permite dos operaciones simultáneas","Por restricciones legales en México"], c:1, exp:"El trading de recuperación ('revenge trading') es emocional por definición — operas con mente dañada por la pérdida anterior. Estadísticamente, estas operaciones pierden más de lo que recuperan. El mercado estará mañana." },
      ]},
    ]
  },
  {
    id:"cg20", etapa:3, num:"3.3", title:"El Journal — Tu herramienta de mejora", icon:"📓", xp:80,
    content:[
      { type:"text", title:"¿Qué es un journal de trading?", body:"Un journal (bitácora) de trading es el registro de CADA operación que realizas, incluyendo:\n\n• Fecha y hora\n• Dirección (BUY/SELL)\n• Precio de entrada, TP y SL\n• Resultado (TP ganado / SL perdido / No operé)\n• CAUSA del resultado\n• Notas de aprendizaje\n\nEs la herramienta más subutilizada del trading y la más poderosa para mejorar.\n\nSin journal: cada semana cometes los mismos errores porque no los registraste\nCon journal: después de 30 días puedes ver exactamente qué días de la semana tienes más SL, qué tipo de error cometes más, qué condiciones producen más TP" },
      { type:"text", title:"La importancia de registrar los SL", body:"El SL no es el problema. El problema es no saber POR QUÉ fue un SL.\n\nHay 4 tipos de SL:\n\n🧠 MENTE: Operaste sin estar al 100%. 100% evitable.\n📊 VELAS: No había confluencia real — fuiste demasiado optimista. Evitable.\n📰 NOTICIA: Había un evento que no detectaste. Mejorable.\n🌊 MERCADO: Hiciste todo perfectamente y el mercado fue contra ti. Aceptable. Parte del negocio.\n\nRegistrar esto durante 3 meses te dirá:\n• Si el 80% de tus SL son de 'Mente' → el problema es psicológico, no técnico\n• Si el 70% son de 'Velas' → estás operando sin suficiente confluencia\n• Si el 90% son de 'Mercado' → tu sistema funciona, la mala racha es estadística normal\n\nSin ese dato, estás ciego." },
      { type:"text", title:"Cómo usar la Bitácora de esta app", body:"La sección de Bitácora de esta academia te permite:\n\n✅ Registrar cada operación o no-operación del día\n✅ Seleccionar la causa del SL (para aprender del error)\n✅ Agregar notas de aprendizaje\n✅ Ver tu win rate acumulado en tiempo real\n✅ Rastrear tu progreso por nivel\n\nHábito recomendado:\nCada día DESPUÉS de que el trade se cierre (aunque estés en el desayuno, cuando regreses) → abre la Bitácora → registra el resultado y la causa.\n\n30 segundos por día. Un año de datos invaluables.\n\nVe a la sección 'Bitácora' en el menú para empezar." },
      { type:"quiz", questions:[
        { q:"¿Qué tipo de SL es el único que no puedes haber evitado?", ops:["SL por Mente","SL por Velas mal analizadas","SL por Mercado (todo correcto, el mercado fue contra ti)","SL por Noticia no revisada"], c:2, exp:"El SL por Mercado es el único 100% aceptable. Hiciste todo bien — análisis, confluencia, ForexFactory — pero el mercado fue contra ti. Es parte de cualquier sistema probabilístico. Los otros 3 tipos son evitables con disciplina." },
      ]},
    ]
  },
  {
    id:"cg21", etapa:3, num:"3.4", title:"PsicoTrading Parte 3 — La identidad del trader ganador", icon:"🏆", xp:90,
    content:[
      { type:"text", title:"El cambio de identidad", body:"El mayor salto en trading no ocurre cuando aprendes una nueva estrategia. Ocurre cuando cambias tu IDENTIDAD:\n\nDe: 'Soy alguien que intenta hacer trading'\nA: 'Soy un trader con un sistema probado'\n\nEste cambio de identidad cambia las decisiones automáticamente:\n• Un trader con sistema NO abre una segunda operación emocional — porque 'los traders con sistema no hacen eso'\n• Un trader con sistema NO mueve el SL — porque 'eso no es lo que hacemos'\n• Un trader con sistema NO opera en día azul — porque 'mi identidad no incluye eso'\n\nLas reglas dejan de ser restricciones y se vuelven parte de quién eres." },
      { type:"text", title:"Acepta la incertidumbre — el mayor regalo del trading", body:"El trading bien entendido te enseña algo que la mayoría de las personas nunca aprende:\n\nPuedes hacer ABSOLUTAMENTE TODO BIEN y aún así perder en una operación específica. Y eso está bien.\n\nEl éxito en trading no se mide operación por operación. Se mide en series de 100, 200, 500 operaciones.\n\nCon 85% de win rate:\n• En 10 operaciones puedes tener 4 SL (estadísticamente posible)\n• En 100 operaciones tendrás ~85 TP (estadísticamente predecible)\n\nAceptar la incertidumbre a corto plazo mientras confías en la certeza a largo plazo es la mentalidad del trader ganador.\n\nNo te juzgues por un SL. Júzgate por si seguiste el sistema." },
      { type:"text", title:"Tu compromiso final", body:"Llegaste al final del Curso General de Trading.\n\nAhora sabes:\n✅ Qué es el trading y cómo funciona\n✅ Qué son los pares, el oro, los pips y los lotes\n✅ Cómo instalar MT5 y colocar un trade\n✅ Cómo leer velas japonesas y temporalidades\n✅ Qué son soportes, resistencias y tendencias\n✅ Cómo funciona la gestión de riesgo\n✅ Por qué la psicología es más importante que la estrategia\n✅ Cómo hacer un plan y un journal\n\nEl siguiente paso: el Curso Ciclo100x (🎯 en el menú).\n\nAhí aprenderás el sistema específico, la estructura de 3 cuentas, los niveles y cómo ejecutar cada operación paso a paso.\n\n¡Nos vemos ahí!" },
      { type:"quiz", questions:[
        { q:"¿Cómo debe medirse el éxito en trading según la mentalidad del trader ganador?", ops:["Operación por operación — cada trade cuenta igual","Por el resultado de la última semana","En series de 100+ operaciones — el sistema predice el resultado agregado, no el individual","Solo cuando los números son positivos"], c:2, exp:"Una sola operación no define nada. Con 85% de win rate, puedes tener 4 SL seguidos por estadística pura. El sistema es predecible a largo plazo — no a corto. El trader ganador evalúa el proceso, no el resultado individual." },
      ]},
    ]
  },
];

function SecCursoGeneral({ user }) {
  const courseKey = `ciclo_general_v1_${user?.id || "guest"}`;
  const xpKey    = `ciclo_general_xp_${user?.id || "guest"}`;
  const [completedIds, setCompletedIds] = useLocalStorage(courseKey, {});
  const [totalXP, setTotalXP]           = useLocalStorage(xpKey, 0);
  const [currentLesson, setCurrentLesson] = useState(null);
  const [contentIdx, setContentIdx]       = useState(0);
  const [exerciseDone, setExerciseDone]   = useState({});

  const LESSONS = CURSO_GENERAL_DATA;
  const completedIdsList = Object.keys(completedIds).filter(k => completedIds[k] === "done");

  const etapas = [
    { num:1, name:"Fundamentos del Trading", desc:"Qué es, cómo funciona y quiénes participan", icon:"📚", color:T.blue },
    { num:2, name:"Conceptos y Herramientas", desc:"Velas, pips, lotes, análisis técnico y gestión de riesgo", icon:"🛠️", color:T.gold },
    { num:3, name:"Plan de Trading y Psicología", desc:"Tu plan, reglas irrompibles, journal y mentalidad ganadora", icon:"🏆", color:T.green },
  ];

  function isUnlocked(lesson) {
    const idx = LESSONS.indexOf(lesson);
    if (idx === 0) return true;
    return completedIdsList.includes(LESSONS[idx - 1].id);
  }

  function markComplete(lessonId, xp) {
    if (completedIds[lessonId] !== "done") {
      setCompletedIds(prev => ({ ...prev, [lessonId]: "done" }));
      setTotalXP(prev => prev + xp);
    }
    setCurrentLesson(null); setContentIdx(0); setExerciseDone({});
  }

  const overallPct = Math.round((completedIdsList.length / LESSONS.length) * 100);

  if (currentLesson) {
    const lesson = LESSONS.find(l => l.id === currentLesson);
    if (!lesson) { setCurrentLesson(null); return null; }

    const item = lesson.content[contentIdx];
    const isLast = contentIdx >= lesson.content.length - 1;
    const exerciseKey = `${currentLesson}_${contentIdx}`;
    const EXERCISE_TYPES = new Set(["quiz","pairquiz","fillblank","candle_builder","simulator","risk_calc","live_chart","timeframe_sorter","pattern_recognition"]);
    const needsExercise = EXERCISE_TYPES.has(item?.type);
    const canAdvance = !needsExercise || !!exerciseDone[exerciseKey];

    function handleExerciseDone() { setExerciseDone(prev => ({ ...prev, [exerciseKey]: true })); }
    function advance() {
      if (!canAdvance) return;
      if (isLast) markComplete(currentLesson, lesson.xp);
      else setContentIdx(i => i + 1);
    }

    function renderItem(it) {
      if (!it) return null;
      switch (it.type) {
        case "text": return (
          <div style={{ ...S.card(), marginBottom: "1.5rem" }}>
            {it.title && <h3 style={{ fontFamily: FONT_DISPLAY, fontSize: "1.2rem", fontWeight: "600", color: T.gold, marginBottom: "0.75rem" }}>{it.title}</h3>}
            {it.body.split("\n").map((line, i) => (
              line.trim() === "" ? <div key={i} style={{ height: "0.5rem" }} /> :
              <p key={i} style={{ color: line.startsWith("•") || line.match(/^\d+️⃣/) || line.match(/^[✅❌🔒🔎🎯📌]/) ? T.dim2 : "#CCC", fontSize: "0.93rem", lineHeight: 1.75, marginBottom: "0.3rem", fontFamily: FONT_BODY }}>{line}</p>
            ))}
          </div>
        );
        case "chart": return (
          <div style={{ ...S.card(), marginBottom: "1.5rem" }}>
            {it.title && <h3 style={{ fontFamily: FONT_DISPLAY, fontSize: "1rem", fontWeight: "500", marginBottom: "1rem", color: T.dim2 }}>{it.title}</h3>}
            <CandleChart candles={it.candles} width={Math.min(560, typeof window !== "undefined" ? window.innerWidth - 80 : 480)} height={200} animate={it.animate !== false} />
          </div>
        );
        case "quiz":              return <MiniQuiz         key={exerciseKey} questions={it.questions} onComplete={handleExerciseDone} />;
        case "pairquiz":          return <PairQuiz         key={exerciseKey} pairs={it.pairs}         onComplete={handleExerciseDone} />;
        case "fillblank":         return <FillBlank        key={exerciseKey} sentences={it.sentences} onComplete={handleExerciseDone} />;
        case "candle_builder":    return <CandleBuilder    key={exerciseKey}                           onComplete={handleExerciseDone} />;
        case "simulator":         return <TradeSimulator   key={exerciseKey}                           onComplete={handleExerciseDone} />;
        case "risk_calc":         return <RiskCalcExercise key={exerciseKey}                           onComplete={handleExerciseDone} />;
        case "live_chart":        return <LiveChart        key={exerciseKey}                           onComplete={handleExerciseDone} />;
        case "timeframe_sorter":  return <TimeframeSorter  key={exerciseKey}                           onComplete={handleExerciseDone} />;
        case "pattern_recognition": return <PatternRecognition key={exerciseKey}                       onComplete={handleExerciseDone} />;
        default: return null;
      }
    }

    return (
      <div style={{ maxWidth: 720, margin: "0 auto", padding: "2rem 1.5rem" }}>
        <button onClick={() => { setCurrentLesson(null); setContentIdx(0); setExerciseDone({}); }}
          style={{ background: "none", border: "none", color: T.dim2, cursor: "pointer", fontFamily: FONT_MONO, fontSize: "0.72rem", marginBottom: "1.5rem", display: "flex", alignItems: "center", gap: "0.4rem", letterSpacing: "0.1em" }}>
          ← VOLVER AL CURSO GENERAL
        </button>
        <SectionTag text={`Lección ${lesson.num}`} />
        <h2 style={{ ...S.h2, marginBottom: "0.5rem" }}>{lesson.title}</h2>
        <div style={{ display: "flex", gap: "0.5rem", marginBottom: "2rem", alignItems: "center" }}>
          <span style={S.pill(T.blue)}>+{lesson.xp} XP</span>
          <span style={{ fontFamily: FONT_MONO, fontSize: "0.65rem", color: T.dim }}>Sección {contentIdx + 1} de {lesson.content.length}</span>
        </div>
        <div style={{ height: 2, background: "rgba(37,51,72,0.5)", borderRadius: 2, marginBottom: "2rem", overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${(contentIdx / lesson.content.length) * 100}%`, background: `linear-gradient(90deg,${T.blue},${T.gold})`, borderRadius: 2, transition: "width 0.5s" }} />
        </div>
        {renderItem(item)}
        <div style={{ display: "flex", gap: "0.5rem", marginTop: "1.5rem" }}>
          {contentIdx > 0 && (
            <button onClick={() => setContentIdx(i => i - 1)} className="btn-ghost"
              style={S.btn("transparent", T.dim2, { border: `1px solid rgba(212,175,106,0.15)`, flexShrink: 0 })}>
              ← Anterior
            </button>
          )}
          <button onClick={advance} className={canAdvance ? "btn-primary" : ""}
            disabled={!canAdvance}
            style={S.btn(
              canAdvance ? `linear-gradient(135deg,${T.blue},${T.blue}AA)` : "rgba(37,51,72,0.4)",
              canAdvance ? T.white : T.dim,
              { flex: 1, padding: "1rem", fontSize: "1rem", cursor: canAdvance ? "pointer" : "not-allowed", opacity: canAdvance ? 1 : 0.6 }
            )}>
            {!canAdvance ? "⬆ Completa el ejercicio de arriba" : isLast ? "✓ Completar lección" : "Continuar →"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 820, margin: "0 auto", padding: "2.5rem 1.5rem" }}>
      <SectionTag text="Formación completa" />
      <h2 style={S.h2}>Curso General de <span className="gold-text">Trading</span></h2>
      <p style={{ ...S.body, marginBottom: "2rem", fontSize: "1rem" }}>
        Aprende trading desde cero — qué es, cómo funciona, las herramientas, el análisis técnico y la psicología. {LESSONS.length} lecciones · 3 etapas. <span style={{ color: T.gold }}>Completa este curso antes de pasar al Ciclo100x.</span>
      </p>

      <div style={{ ...S.card({ marginBottom: "2rem" }) }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.85rem" }}>
          <span style={{ fontFamily: FONT_MONO, fontSize: "0.65rem", color: T.dim2, letterSpacing: "0.1em" }}>PROGRESO TOTAL</span>
          <span style={{ fontFamily: FONT_MONO, fontSize: "0.85rem", color: T.blue, fontWeight: "600" }}>{completedIdsList.length}/{LESSONS.length} lecciones · {totalXP} XP</span>
        </div>
        <div style={{ background: "rgba(37,51,72,0.4)", borderRadius: 6, height: 8, marginBottom: "0.85rem", overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${overallPct}%`, background: `linear-gradient(90deg,${T.blue},${T.gold},${T.green})`, borderRadius: 6, transition: "width 0.6s" }} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.78rem" }}>
          <span style={{ color: T.dim2, fontFamily: FONT_MONO }}>{overallPct}% completado</span>
          <span style={{ color: T.blue, fontFamily: FONT_MONO }}>⚡ {totalXP} XP</span>
        </div>
      </div>

      {etapas.map(et => {
        const etL = LESSONS.filter(l => l.etapa === et.num);
        const etD = etL.filter(l => completedIdsList.includes(l.id)).length;
        return (
          <div key={et.num} style={{ marginBottom: "2rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "1rem" }}>
              <div style={{ background: `${et.color}15`, border: `1px solid ${et.color}33`, borderRadius: 10, padding: "0.5rem 0.85rem", fontFamily: FONT_MONO, fontWeight: "600", fontSize: "0.72rem", color: et.color, flexShrink: 0, letterSpacing: "0.05em" }}>
                {et.icon} ETAPA {et.num}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: FONT_DISPLAY, fontWeight: "600", fontSize: "1rem" }}>{et.name}</div>
                <div style={{ fontSize: "0.78rem", color: T.dim2, fontFamily: FONT_BODY }}>{et.desc}</div>
              </div>
              <div style={{ fontFamily: FONT_MONO, fontSize: "0.75rem", color: etD === etL.length ? et.color : T.dim, flexShrink: 0 }}>{etD}/{etL.length}</div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {etL.map(lesson => {
                const unlocked = isUnlocked(lesson);
                const done = completedIdsList.includes(lesson.id);
                return (
                  <button key={lesson.id}
                    onClick={() => { if (unlocked) { setCurrentLesson(lesson.id); setContentIdx(0); setExerciseDone({}); } }}
                    className={unlocked ? "card-hover" : ""}
                    style={{ background: done ? `${et.color}08` : unlocked ? `linear-gradient(135deg,${T.d2},${T.d1})` : T.d1, border: `1px solid ${done ? et.color+"33" : unlocked ? "rgba(212,175,106,0.1)" : "rgba(255,255,255,0.03)"}`, borderRadius: 14, padding: "1rem 1.25rem", display: "flex", alignItems: "center", gap: "1rem", cursor: unlocked ? "pointer" : "not-allowed", textAlign: "left", opacity: unlocked ? 1 : 0.4, transition: "all 0.2s" }}>
                    <div style={{ width: 36, height: 36, borderRadius: "50%", background: done ? `linear-gradient(135deg,${et.color},${et.color}88)` : unlocked ? `${et.color}15` : "rgba(37,51,72,0.3)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: done ? "0.85rem" : "1.1rem", flexShrink: 0, border: `1px solid ${done ? et.color+"55" : unlocked ? et.color+"33" : "rgba(255,255,255,0.05)"}` }}>
                      {done ? "✓" : unlocked ? lesson.icon : "🔒"}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap", marginBottom: "0.15rem" }}>
                        <span style={{ fontFamily: FONT_DISPLAY, fontWeight: "600", fontSize: "0.95rem", color: done ? T.white : unlocked ? T.white : T.dim }}>
                          {lesson.num}. {lesson.title}
                        </span>
                        {done && <span style={{ fontFamily: FONT_MONO, fontSize: "0.62rem", color: et.color }}>+{lesson.xp}XP</span>}
                      </div>
                      <div style={{ fontSize: "0.75rem", color: T.dim, fontFamily: FONT_MONO, letterSpacing: "0.04em" }}>
                        {done ? "✓ Completada" : unlocked ? `${lesson.content.length} secciones · incluye ejercicios` : "Completa la lección anterior"}
                      </div>
                    </div>
                    {unlocked && !done && <span style={{ color: et.color, fontSize: "1rem", flexShrink: 0 }}>→</span>}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}

      {completedIdsList.length >= LESSONS.length && (
        <div style={{ background: `linear-gradient(135deg,${T.d2},${T.d3})`, border: `1px solid ${T.gold}33`, borderRadius: 18, padding: "2.5rem", textAlign: "center" }}>
          <div style={{ fontSize: "3rem", marginBottom: "0.75rem" }}>🎓</div>
          <div className="gold-text" style={{ fontFamily: FONT_DISPLAY, fontWeight: "600", fontSize: "1.5rem", marginBottom: "0.4rem" }}>¡Curso General completado!</div>
          <div style={{ color: T.dim2, fontSize: "0.9rem", fontFamily: FONT_BODY, marginBottom: "1.25rem" }}>Has ganado <strong style={{ color: T.blue }}>{totalXP} XP</strong> y tienes las bases del trading. Ahora estás listo para el sistema.</div>
          <div style={{ fontFamily: FONT_MONO, fontSize: "0.75rem", color: T.gold, letterSpacing: "0.15em" }}>→ Continúa en 🎯 CICLO100X en el menú</div>
        </div>
      )}
    </div>
  );
}

// ── ADMIN PANEL ───────────────────────────────────────────────────────────────
function AdminPanel() {
  const { user: admin } = useAuth();
  const [users, setUsers] = useState([]); const [search, setSearch] = useState(""); const [tab, setTab] = useState("usuarios"); const [msg, setMsg] = useState("");
  useEffect(() => { setUsers(DB.getUsers()); }, []);
  const filtered = users.filter(u => u.username.includes(search.toLowerCase()) || u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase()));
  function toggleActive(uid) { const updated = users.map(u => u.id === uid ? { ...u, active: !u.active } : u); DB.saveUsers(updated); setUsers(updated); }
  const stats = { total: users.length, students: users.filter(u => u.role === "student").length, active: users.filter(u => u.active).length };

  return (
    <div style={S.pg}>
      <SectionTag text="Panel de Control" />
      <h2 style={S.h2}>Administración <span style={{ color: T.red }}>CICLO100X</span></h2>

      {msg && <div style={{ background: `${T.green}10`, border: `1px solid ${T.green}33`, borderRadius: 10, padding: "0.75rem 1rem", marginBottom: "1.25rem", fontSize: "0.82rem", color: T.green, fontFamily: FONT_MONO }}>{msg}</div>}

      <div style={{ ...S.g3, marginBottom: "1.75rem" }}>
        {[["👥", "Total usuarios", stats.total, T.blue], ["🎓", "Estudiantes", stats.students, T.green], ["✅", "Activos", stats.active, T.gold], ["❌", "Inactivos", stats.total - stats.active, T.red]].map(([ic, l, v, c]) => (
          <div key={l} style={{ ...S.card({ textAlign: "center", padding: "1.25rem", borderTop: `2px solid ${c}33` }) }}>
            <div style={{ fontSize: "1.5rem", marginBottom: "0.35rem" }}>{ic}</div>
            <div style={{ color: c, fontWeight: "700", fontSize: "1.6rem", fontFamily: FONT_MONO }}>{v}</div>
            <div style={{ color: T.dim, fontSize: "0.62rem", textTransform: "uppercase", letterSpacing: "0.12em", fontFamily: FONT_MONO, marginTop: "0.25rem" }}>{l}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", background: "rgba(37,51,72,0.3)", borderRadius: 10, padding: 4, marginBottom: "1.5rem" }}>
        {[["usuarios", "👥 Usuarios"], ["actividad", "📊 Actividad"]].map(([t, l]) => (
          <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: "0.5rem", border: "none", borderRadius: 7, cursor: "pointer", fontFamily: FONT_DISPLAY, fontSize: "0.88rem", background: tab === t ? T.red : "transparent", color: tab === t ? T.white : T.dim2, transition: "all 0.2s" }}>{l}</button>
        ))}
      </div>

      {tab === "usuarios" && (<>
        <div style={{ position: "relative", marginBottom: "1.1rem" }}>
          <span style={{ position: "absolute", left: "1rem", top: "50%", transform: "translateY(-50%)", fontSize: "0.9rem", pointerEvents: "none", opacity: 0.4 }}>🔍</span>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar por usuario, nombre o email..." style={S.inp({ paddingLeft: "2.75rem" })} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          {filtered.map(u => (
            <div key={u.id} style={{ ...S.card({ padding: "0.9rem 1.1rem" }), display: "flex", alignItems: "center", gap: "1rem", borderLeft: `3px solid ${u.role === "admin" ? T.red : u.active ? T.green : "rgba(255,255,255,0.05)"}`, opacity: u.active ? 1 : 0.5 }}>
              <Avatar name={u.name} size={38} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                  <span style={{ fontFamily: FONT_DISPLAY, fontWeight: "600", fontSize: "0.95rem" }}>{u.name}</span>
                  <Badge text={u.role === "admin" ? "ADMIN" : "ESTUDIANTE"} color={u.role === "admin" ? T.red : T.blue} />
                  <Badge text={`Nivel ${u.nivel}`} color={T.gold} />
                </div>
                <div style={{ fontSize: "0.73rem", color: T.dim2, fontFamily: FONT_MONO, marginTop: "0.15rem" }}>@{u.username} · {u.email}</div>
              </div>
              <div style={{ display: "flex", gap: "0.4rem", flexShrink: 0 }}>
                {u.id !== admin.id && <button onClick={() => toggleActive(u.id)} className="btn-ghost" style={{ background: "transparent", border: `1px solid rgba(212,175,106,0.15)`, borderRadius: 8, padding: "0.3rem 0.75rem", color: u.active ? T.red : T.green, cursor: "pointer", fontSize: "0.75rem", fontFamily: FONT_MONO }}>{u.active ? "🚫" : "✅"}</button>}
              </div>
            </div>
          ))}
          {!filtered.length && <div style={{ textAlign: "center", color: T.dim, padding: "2.5rem", fontFamily: FONT_MONO, fontSize: "0.85rem" }}>No se encontraron usuarios</div>}
        </div>
      </>)}

      {tab === "actividad" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
          <SectionTag text="Últimos inicios de sesión" />
          {[...users].filter(u => u.lastLogin).sort((a, b) => new Date(b.lastLogin) - new Date(a.lastLogin)).map(u => (
            <div key={u.id} style={{ ...S.card({ padding: "0.85rem 1.1rem" }), display: "flex", alignItems: "center", gap: "0.85rem" }}>
              <Avatar name={u.name} size={34} />
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: FONT_DISPLAY, fontWeight: "600", fontSize: "0.9rem" }}>{u.name}</div>
                <div style={{ fontSize: "0.72rem", color: T.dim2, fontFamily: FONT_MONO }}>@{u.username}</div>
              </div>
              <div style={{ fontSize: "0.72rem", color: T.dim, fontFamily: FONT_MONO }}>{new Date(u.lastLogin).toLocaleDateString("es-MX")}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── APP PRINCIPAL ──────────────────────────────────────────────────────────────
export default function App() {
  const [user, setUser] = useState(null);
  const [sec, setSec] = useState("inicio");
  const [showProfile, setShowProfile] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    DB.initAdmin();
    const session = DB.getSession();
    if (session) { const users = DB.getUsers(); const fresh = users.find(u => u.id === session.id); if (fresh && fresh.active) setUser(fresh); else DB.clearSession(); }
    setLoading(false);
  }, []);

  if (loading) return (
    <div style={{ minHeight: "100vh", background: T.dark, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: "1rem" }}>
      <StyleInjector />
      <div className="gold-text" style={{ fontFamily: FONT_DISPLAY, fontSize: "2.75rem", fontWeight: "300", letterSpacing: "-0.02em" }}>CICLO100X</div>
      <div style={{ fontFamily: FONT_MONO, fontSize: "0.6rem", letterSpacing: "0.55em", color: T.dim2 }}>ACADEMY</div>
    </div>
  );

  if (!user) return (<><StyleInjector /><AuthScreen onAuth={u => { setUser(u); setSec("inicio"); }} /></>);

  return (
    <AuthCtx.Provider value={{ user, setUser }}>
      <StyleInjector />
      <div style={S.app}>
        <Navbar sec={sec} setSec={setSec} user={user} onLogout={() => { DB.clearSession(); setUser(null); }} onProfile={() => setShowProfile(true)} />
        <div style={{ minHeight: "calc(100vh - 48px)" }}>
          {sec === "inicio"        && <SecInicio user={user} setSec={setSec} />}
          {sec === "curso_general"  && <SecCursoGeneral user={user} />}
          {sec === "trading"        && <SecTrading />}
          {sec === "estrategia"     && <SecEstrategia />}
          {sec === "cuentas"        && <SecCuentas />}
          {sec === "niveles"        && <SecNiveles />}
          {sec === "curso"          && <SecCurso user={user} />}
          {sec === "reglas"         && <SecReglas />}
          {sec === "rutina"         && <SecRutina />}
          {sec === "proyeccion"     && <SecProyeccion user={user} />}
          {sec === "bitacora"       && <SecBitacora user={user} />}
          {sec === "quiz"           && <SecQuiz user={user} onScoreUpdate={u => { setUser(u); }} />}
          {sec === "admin"          && user.role === "admin" && <AdminPanel />}
        </div>

        {/* Footer */}
        <footer style={{ borderTop: `1px solid rgba(212,175,106,0.06)`, padding: "2.5rem 1.5rem", textAlign: "center", maxWidth: 900, margin: "0 auto" }}>
          <div className="gold-text" style={{ fontFamily: FONT_DISPLAY, fontSize: "1.5rem", fontWeight: "300", letterSpacing: "0.15em", marginBottom: "0.4rem" }}>CICLO100X ACADEMY</div>
          <p style={{ color: T.dim, fontSize: "0.82rem", fontFamily: FONT_BODY, marginBottom: "0.3rem", fontStyle: "italic" }}>Simple de ejecutar. Inteligente por dentro.</p>
          <p style={{ color: T.dim, margin: 0, fontSize: "0.68rem", fontFamily: FONT_MONO, letterSpacing: "0.12em" }}>XAUUSD · EXNESS MT5 · 0.01 LOTES · 8:10AM · FOREXFACTORY</p>
        </footer>

        {showProfile && <ProfileModal user={user} onClose={() => setShowProfile(false)} onUpdate={u => { setUser(u); DB.saveSession(u); }} />}
      </div>
    </AuthCtx.Provider>
  );
}
