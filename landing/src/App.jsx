import { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform, useInView, AnimatePresence } from 'framer-motion';
import {
  BookOpen, DownloadCloud, Sparkles, Calendar, Flame, Users, Palette,
  Bell, CloudUpload, Bookmark, Award, ShieldCheck, CheckCircle2,
  ArrowRight, Heart, Link, TrendingUp, Zap, Check, Shield, Star, Smartphone
} from 'lucide-react';

const APK_URL = 'https://expo.dev/artifacts/eas/ufNNhN94JG73T5mdwKbJiY.apk';

// ── Background & Effects ──────────────────────────────────────────────────────
function WarmBackground() {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: -1, overflow: 'hidden', background: 'var(--bg)' }}>
      <div style={{ position: 'absolute', top: '-10%', left: '-10%', width: '60vw', height: '60vw', borderRadius: '50%', background: 'radial-gradient(circle, rgba(156,122,109,0.15) 0%, rgba(255,255,255,0) 70%)', filter: 'blur(40px)', animation: 'swoosh 25s infinite alternate ease-in-out' }} />
      <div style={{ position: 'absolute', top: '40%', right: '-15%', width: '60vw', height: '60vw', borderRadius: '50%', background: 'radial-gradient(circle, rgba(139,154,148,0.15) 0%, rgba(255,255,255,0) 70%)', filter: 'blur(60px)', animation: 'swoosh 30s infinite alternate-reverse ease-in-out', animationDelay: '-5s' }} />
      <div style={{ position: 'absolute', bottom: '-20%', left: '10%', width: '70vw', height: '70vw', borderRadius: '50%', background: 'radial-gradient(circle, rgba(123,138,156,0.15) 0%, rgba(255,255,255,0) 70%)', filter: 'blur(50px)', animation: 'swoosh 28s infinite alternate ease-in-out', animationDelay: '-10s' }} />
      <div style={{ position: 'fixed', inset: 0, opacity: 0.04, mixBlendMode: 'multiply', backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 512 512' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")` }} />
    </div>
  );
}

function Counter({ to, duration = 1.5 }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!inView) return;
    let start = 0;
    const step = to / (duration * 60);
    const t = setInterval(() => {
      start = Math.min(start + step, to);
      setVal(Math.floor(start));
      if (start >= to) clearInterval(t);
    }, 1000 / 60);
    return () => clearInterval(t);
  }, [inView, to, duration]);
  return <span ref={ref}>{val.toLocaleString()}</span>;
}

// ── Phone Mockup (Light Glassmorphism) ────────────────────────────────────────
function PhoneMockup({ activeTheme }) {
  const themes = {
    red: { bg: '#FDFBFB', grad: 'linear-gradient(135deg,#9C7A6D,#B8A29A)', text: '#2D1A22', fill: '#9C7A6D' },
    morandi: { bg: '#FAFAF9', grad: 'linear-gradient(135deg,#B8A29A,#D4C9C3)', text: '#4A403C', fill: '#9C7A6D' },
    earth: { bg: '#FFF8F0', grad: 'linear-gradient(135deg,#8C6239,#CEA072)', text: '#3E2A1A', fill: '#8C6239' },
    blue: { bg: '#F0F9FF', grad: 'linear-gradient(135deg,#2464DC,#8AB5F5)', text: '#0B234F', fill: '#2464DC' },
    dark: { bg: '#1A1A1A', grad: 'linear-gradient(135deg,#222,#111)', text: '#F5F5F5', fill: '#B8A29A' },
  };
  const t = themes[activeTheme] || themes.red;

  return (
    <div style={{
      width: 280, height: 600, borderRadius: 44, border: '6px solid #FFF',
      background: t.bg, boxShadow: '0 40px 80px rgba(0,0,0,0.08), inset 0 0 0 1px rgba(0,0,0,0.05)',
      overflow: 'hidden', position: 'relative', flexShrink: 0,
    }}>
      {/* Background Gradient matching the app */}
      <div style={{ position: 'absolute', inset: 0, background: t.grad, opacity: activeTheme === 'dark' ? 0.4 : 1, zIndex: 0, transition: 'background 0.4s' }} />
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.9) 100%)', zIndex: 0, opacity: activeTheme === 'dark' ? 0.1 : 1 }} />

      {/* Dynamic Island Notch */}
      <div style={{ position: 'absolute', top: 12, left: '50%', transform: 'translateX(-50%)', width: 90, height: 26, background: '#111', borderRadius: 20, zIndex: 10, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', paddingRight: 8 }}>
        <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#222' }} />
      </div>

      <div style={{ position: 'relative', zIndex: 1, padding: '48px 16px 16px', display: 'flex', flexDirection: 'column', height: '100%', gap: 12 }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <p style={{ fontSize: 10, color: '#FFF', opacity: 0.9, marginBottom: 4 }}>每日讀經</p>
            <p style={{ fontSize: 24, fontWeight: 900, color: '#FFF', letterSpacing: 1 }}>一年讀完聖經</p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
            <div style={{ background: '#FFF', padding: '6px 14px', borderRadius: 16, boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
              <span style={{ fontSize: 12, fontWeight: 800, color: t.fill }}>Day 22</span>
            </div>
            {/* Freeze ticket counter */}
            <div style={{ background: `${t.fill}20`, border: `1px solid ${t.fill}40`, padding: '3px 10px', borderRadius: 10, display: 'flex', alignItems: 'center', gap: 4 }}>
              <Shield size={10} color={t.fill} />
              <span style={{ fontSize: 11, fontWeight: 800, color: t.fill }}>×2</span>
            </div>
          </div>
        </div>

        {/* Squad Status Bar */}
        <div style={{ background: 'rgba(255,255,255,0.75)', backdropFilter: 'blur(10px)', borderRadius: 16, padding: '10px 14px', border: '1px solid rgba(255,255,255,0.7)', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span style={{ fontSize: 9, fontWeight: 800, color: '#999', letterSpacing: 1.2, textTransform: 'uppercase' }}>讀經小隊</span>
          <div style={{ display: 'flex', gap: 10 }}>
            {[
              { name: '木', done: true, color: '#9C7A6D', me: true },
              { name: '恩', done: true, color: '#8B9A94' },
              { name: '民', done: false, color: '#7B8A9C' },
              { name: '雅', done: false, color: '#6366F1' },
            ].map((m, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <div style={{ width: 6, height: 6, borderRadius: '50%', background: m.done ? '#22C55E' : '#D1D5DB' }} />
                <div style={{ width: 24, height: 24, borderRadius: 6, background: `${m.color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ fontSize: 11, fontWeight: 800, color: m.color }}>{m.name}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Stats Card */}
        <div style={{ background: '#FFF', borderRadius: 24, padding: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 8px 24px rgba(0,0,0,0.06)' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 10 }}>
              <span style={{ fontSize: 38, fontWeight: 900, color: '#111', lineHeight: 1 }}>22</span>
              <span style={{ fontSize: 11, fontWeight: 800, color: t.fill }}>天連續閱讀</span>
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <div>
                <span style={{ fontSize: 15, fontWeight: 800, color: '#111', display: 'block' }}>22</span>
                <span style={{ fontSize: 10, color: '#999', fontWeight: 600 }}>完成</span>
              </div>
              <div style={{ width: 1, background: '#EEE' }} />
              <div>
                <span style={{ fontSize: 15, fontWeight: 800, color: '#111', display: 'block' }}>343</span>
                <span style={{ fontSize: 10, color: '#999', fontWeight: 600 }}>剩餘</span>
              </div>
            </div>
          </div>
          {/* Ring */}
          <div style={{ position: 'relative', width: 64, height: 64 }}>
            <svg width="64" height="64" viewBox="0 0 100 100" style={{ transform: 'rotate(-90deg)' }}>
              <circle cx="50" cy="50" r="40" fill="none" stroke="#F1F5F9" strokeWidth="12" />
              <circle cx="50" cy="50" r="40" fill="none" stroke={t.fill} strokeWidth="12" strokeDasharray="251" strokeDashoffset={251 * (1 - 0.06)} strokeLinecap="round" />
            </svg>
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ fontSize: 10, fontWeight: 800, color: t.fill }}>6.0%</span>
            </div>
          </div>
        </div>

        {/* Heatmap Card */}
        <div style={{ background: '#FFF', borderRadius: 20, padding: 14, flex: 1, boxShadow: '0 8px 24px rgba(0,0,0,0.06)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12 }}>
            <span style={{ fontSize: 13, fontWeight: 800, color: '#111' }}>年度進度</span>
            <span style={{ fontSize: 11, color: '#999', fontWeight: 700 }}>22 / 365</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(14, 1fr)', gap: 3 }}>
            {Array.from({ length: 14 * 6 }).map((_, i) => (
              <div key={i} style={{ aspectRatio: '1/1', borderRadius: 2, background: i < 22 ? t.fill : i === 22 ? `${t.fill}88` : '#EBE6E1', opacity: i < 22 ? 1 : 0.7 }} />
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}

// ── Typography ────────────────────────────────────────────────────────────────
function Heading({ children, gradient = false }) {
  return (
    <motion.h2
      initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }}
      style={{ fontFamily: "var(--serif)", fontSize: 'clamp(32px, 5vw, 56px)', fontWeight: 900, lineHeight: 1.15, marginBottom: 16 }}
      className={gradient ? "text-gradient" : ""}
    >
      {children}
    </motion.h2>
  );
}

function SectionTag({ icon: Icon, text }) {
  return (
    <motion.div initial={{ opacity: 0, scale: 0.9 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }}
      style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: '#FFF', padding: '6px 14px', borderRadius: 999, fontSize: 13, fontWeight: 800, color: 'var(--primary)', boxShadow: '0 4px 12px rgba(156,122,109,0.06)', marginBottom: 20, border: '1px solid rgba(156,122,109,0.1)' }}>
      <Icon size={14} strokeWidth={2.5} />
      {text}
    </motion.div>
  );
}

// ── Sections ──────────────────────────────────────────────────────────────────

function HeroSection() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], ['0%', '30%']);
  const opacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);

  return (
    <section ref={ref} style={{ minHeight: '100svh', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', paddingTop: 80 }}>
      <motion.div style={{ y, opacity, zIndex: 1, maxWidth: 800, textAlign: 'center', padding: '0 24px' }}>

        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.1, type: 'spring', damping: 15 }}
          style={{ width: 100, height: 100, margin: '0 auto 32px', borderRadius: 25, boxShadow: '0 24px 60px rgba(156,122,109,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          <img src="/icon.png" alt="App Logo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: '#fff', border: '1px solid rgba(156,122,109,0.15)', padding: '6px 16px', borderRadius: 999, fontSize: 13, fontWeight: 700, color: 'var(--primary)', marginBottom: 24, boxShadow: '0 8px 16px rgba(156,122,109,0.05)' }}>
          <Sparkles size={14} /> Android 正式版 · 免費下載
        </motion.div>

        <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          style={{ fontFamily: 'var(--serif)', fontSize: 'clamp(56px, 10vw, 110px)', fontWeight: 500, lineHeight: 1.05, letterSpacing: 4, color: 'var(--text-main)', marginBottom: 24, whiteSpace: 'nowrap' }}>
          讀經，也可以<br /><span className="text-gradient">很優雅</span>。
        </motion.h1>

        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
          style={{ fontSize: 'clamp(18px, 2.5vw, 22px)', color: 'var(--text-muted)', lineHeight: 1.6, maxWidth: 540, margin: '0 auto 48px', fontWeight: 500 }}>
          每天只需要 15 分鐘，一年內輕鬆讀完全本聖經。<br />設計精美的排版與團隊激勵機制，讓信仰成為習慣。
        </motion.p>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}
          style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
          <motion.a href={APK_URL} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 10, background: 'var(--text-main)', color: '#fff', padding: '18px 36px', borderRadius: 999, fontSize: 16, fontWeight: 800, textDecoration: 'none', boxShadow: '0 16px 32px rgba(0,0,0,0.15)' }}>
            <DownloadCloud size={20} /> 立即下載 APK
          </motion.a>
          <motion.a href="#features" whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 10, background: '#fff', color: 'var(--text-main)', border: '1px solid rgba(0,0,0,0.08)', padding: '18px 32px', borderRadius: 999, fontSize: 16, fontWeight: 700, textDecoration: 'none', boxShadow: '0 8px 16px rgba(0,0,0,0.03)' }}>
            了解功能 <ArrowRight size={18} />
          </motion.a>
        </motion.div>
      </motion.div>
    </section>
  );
}

function StatsBento() {
  const stats = [
    { n: 365, s: '', l: '完美天數', d: '一整年無縫接軌', icon: Calendar, grid: 'span 2' },
    { n: 1189, s: '', l: '聖經全卷章數', d: '循序漸進', icon: BookOpen, grid: 'span 1' },
    { n: 15, s: 'm', l: '每日平均時長', d: '點滴累積', icon: Zap, grid: 'span 1' },
    { n: 5, s: '', l: '專屬視覺主題', d: '極致美學', icon: Palette, grid: 'span 2' },
  ];
  return (
    <section style={{ padding: '60px 24px' }}>
      <div style={{ maxWidth: 1000, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
        {stats.map((item, i) => (
          <motion.div key={item.l} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: Math.max(0, i * 0.1) }}
            className={`glass-card ${item.grid === 'span 2' ? 'bento-span-2' : ''}`} style={{ padding: '40px 32px', display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: -30, right: -20, opacity: 0.03, transform: 'scale(3)' }}><item.icon size={100} /></div>
            <item.icon size={24} color="var(--primary)" style={{ marginBottom: 24 }} />
            <div style={{ fontFamily: 'var(--serif)', fontSize: 56, fontWeight: 900, color: 'var(--text-main)', lineHeight: 1, marginBottom: 12 }}>
              <Counter to={item.n} />{item.s && <span style={{ fontSize: 24, marginLeft: 4 }}>{item.s}</span>}
            </div>
            <p style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-main)' }}>{item.l}</p>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>{item.d}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

function FeatureGrid() {
  const feats = [
    { i: Calendar, c: '#9C7A6D', t: '365 天計劃', d: '自動運算的每日目標，消除讀經的壓力感，只需照著節奏前進。' },
    { i: Flame, c: '#B8A29A', t: '連讀天數 (Streak)', d: '將信仰化為看得見的熱情，每一次連讀都是精神上的突破。' },
    { i: Users, c: '#8B9A94', t: '團隊共讀', d: '陪伴是最長情的告白。建立小組，用視覺化的進度條互相鼓勵。' },
    { i: Palette, c: '#7B8A9C', t: '五大美學佈景', d: '莫蘭迪的柔美、深邃藍的靜謐。每一天的心情，都有對應的色彩。' },
    { i: Bell, c: '#9A8B94', t: '溫柔提醒', d: '不是煩人的破壞性通知，而是專屬時段的一聲輕喚。' },
    { i: CloudUpload, c: '#8C7A72', t: '雲端同步', d: '透過 LINE 高安全等級登入，進度跟著你在各裝置間穿梭。' },
  ];
  return (
    <section id="features" style={{ padding: '120px 24px', position: 'relative' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 80 }}>
          <SectionTag icon={ShieldCheck} text="CORE EXPERIENCE" />
          <Heading gradient>信仰與設計的融合</Heading>
          <p style={{ fontSize: 18, color: 'var(--text-muted)', maxWidth: 600, margin: '0 auto', lineHeight: 1.7 }}>
            每個像素、每道陰影，只為了讓你在每一天翻開聖經時，感受平靜與喜悅。
          </p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 24 }}>
          {feats.map((f, i) => (
            <motion.div key={f.t} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
              whileHover={{ y: -8, scale: 1.01 }}
              className="glass-card" style={{ padding: '40px 32px', cursor: 'default', transition: 'box-shadow 0.3s' }}>
              <div style={{ width: 56, height: 56, borderRadius: 16, background: `${f.c}1A`, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 24 }}>
                <f.i size={28} color={f.c} strokeWidth={2.5} />
              </div>
              <h3 style={{ fontSize: 20, fontWeight: 900, marginBottom: 12, color: 'var(--text-main)' }}>{f.t}</h3>
              <p style={{ fontSize: 15, color: 'var(--text-muted)', lineHeight: 1.7 }}>{f.d}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ── NEW: Retention Features Showcase ─────────────────────────────────────────
function RetentionSection() {
  const features = [
    {
      icon: Shield,
      color: '#9C7A6D',
      tag: '安息日券',
      title: '中斷了？連勝依然燃燒',
      desc: '連續讀經 7 天自動獲得一張「安息日券」（最多囤積 3 張）。某天太忙沒讀，隔天開啟 APP 時系統會溫柔提示：安息日券已替你保住連勝火把。',
      flow: [
        { step: '01', text: '連續完成 7 天讀經', color: '#9C7A6D' },
        { step: '02', text: '系統彈出：獲得 1 張安息日券 🛡️', color: '#B8A29A' },
        { step: '03', text: '某天忘記讀，隔天打開 APP', color: '#8B9A94' },
        { step: '04', text: '系統告知：已為你保住連勝 🔥', color: '#9C7A6D' },
      ],
    },
    {
      icon: Users,
      color: '#7B8A9C',
      tag: '讀經小隊',
      title: '戳一下隊友，讓他今天讀',
      desc: '首頁加入兵乓球般的「小隊狀態列」，一眼看出隊友今天讀了沒。到了晚上還沒亮綠燈？點按頭像送出「戳一下」，讓對方手機收到友善提醒。',
      flow: [
        { step: '01', text: '首頁顯示隊友讀經燈號 🟢⚪', color: '#7B8A9C' },
        { step: '02', text: '點按未讀隊友頭像送出 Nudge', color: '#6366F1' },
        { step: '03', text: '對方收到：「你的隊友在等你！」', color: '#8B9A94' },
        { step: '04', text: '全隊都亮綠燈 → 完美的一週 ⭐', color: '#F59E0B' },
      ],
    },
  ];

  return (
    <section id="retention" style={{ padding: '120px 24px', background: 'linear-gradient(180deg, transparent 0%, rgba(156,122,109,0.03) 50%, transparent 100%)' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 80 }}>
          <SectionTag icon={Zap} text="RETENTION SYSTEM" />
          <Heading gradient>不再輕言放棄</Heading>
          <p style={{ fontSize: 18, color: 'var(--text-muted)', maxWidth: 560, margin: '0 auto', lineHeight: 1.7 }}>
            三道精心設計的心理安全網，讓每一次「差點放棄」都變成繼續前進的理由。
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
          {features.map((f, fi) => (
            <motion.div key={f.tag}
              initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: fi * 0.2 }}
              className="glass-card"
              style={{ padding: '48px 40px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 48, alignItems: 'center' }}>

              {/* Left — text */}
              <div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: `${f.color}15`, border: `1px solid ${f.color}30`, padding: '5px 14px', borderRadius: 999, marginBottom: 20 }}>
                  <f.icon size={14} color={f.color} />
                  <span style={{ fontSize: 12, fontWeight: 800, color: f.color, letterSpacing: 1 }}>{f.tag}</span>
                </div>
                <h3 style={{ fontFamily: 'var(--serif)', fontSize: 'clamp(24px,3vw,32px)', fontWeight: 900, color: 'var(--text-main)', marginBottom: 16, lineHeight: 1.3 }}>{f.title}</h3>
                <p style={{ fontSize: 16, color: 'var(--text-muted)', lineHeight: 1.8 }}>{f.desc}</p>
              </div>

              {/* Right — flow steps */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {f.flow.map((s, i) => (
                  <motion.div key={i}
                    initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: fi * 0.2 + i * 0.08 }}
                    style={{ display: 'flex', alignItems: 'center', gap: 16, background: '#fff', borderRadius: 16, padding: '14px 20px', boxShadow: '0 4px 16px rgba(0,0,0,0.04)', border: '1px solid rgba(0,0,0,0.04)' }}>
                    <div style={{ width: 32, height: 32, borderRadius: 10, background: `${s.color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <span style={{ fontSize: 11, fontWeight: 900, color: s.color }}>{s.step}</span>
                    </div>
                    <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>{s.text}</span>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function FloatingCardsSection() {
  const [nudged, setNudged] = useState(false);
  const mockMembers = [
    { name: '木子', day: 183, pct: 50.1, streak: 21, c: '#9C7A6D', me: true, done: true },
    { name: '小恩', day: 170, pct: 46.6, streak: 14, c: '#8B9A94', me: false, done: true },
    { name: '阿民', day: 155, pct: 42.5, streak: 8, c: '#7B8A9C', me: false, done: false },
  ];

  return (
    <section id="team" style={{ padding: '120px 24px' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 80, alignItems: 'center' }}>
        <div>
          <SectionTag icon={Users} text="TEAM READING" />
          <Heading>一個人的堅持<br />不如一群人的陪伴</Heading>
          <p style={{ fontSize: 16, lineHeight: 1.8, color: 'var(--text-muted)', marginBottom: 32 }}>
            建立或加入讀經小組。當你透過乾淨的介面看見朋友的「連讀火把」持續燃燒時，會成為你今天翻開這古老書卷最大的動力。
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {['進度視覺化，互相激勵', '一鍵戳一下提醒隊友', '全隊完美一週獲得特殊徽章'].map((t, i) => (
              <motion.div key={i} initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
                style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 15, fontWeight: 700, color: 'var(--text-main)' }}>
                <CheckCircle2 color="var(--primary)" size={20} /> {t}
              </motion.div>
            ))}
          </div>
        </div>

        {/* Interactive Team Card */}
        <div style={{ position: 'relative' }}>
          <div style={{ position: 'absolute', inset: -20, background: 'radial-gradient(circle, rgba(156,122,109,0.1) 0%, transparent 60%)', zIndex: -1 }} />
          <div className="glass-card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: 18, fontWeight: 900 }}>恩典小組</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 12, background: 'rgba(156,122,109,0.1)', color: '#9C7A6D', padding: '4px 10px', borderRadius: 12, fontWeight: 800 }}>3 人</span>
              </div>
            </div>

            {/* Today status dots */}
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '10px 14px', background: 'rgba(0,0,0,0.02)', borderRadius: 12 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: '#999', marginRight: 4 }}>今日</span>
              {mockMembers.map((m, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: m.done ? '#22C55E' : '#D1D5DB' }} />
                  <span style={{ fontSize: 12, fontWeight: 600, color: m.done ? '#16A34A' : '#9CA3AF' }}>{m.name}</span>
                </div>
              ))}
            </div>

            {mockMembers.map((m, i) => (
              <motion.div key={m.name} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.15 }}
                style={{ background: '#fff', padding: 16, borderRadius: 20, display: 'flex', alignItems: 'center', gap: 16, boxShadow: m.me ? '0 12px 24px rgba(156,122,109,0.1)' : '0 4px 12px rgba(0,0,0,0.03)', border: m.me ? '2px solid rgba(156,122,109,0.3)' : '1px solid #f8f8f8' }}>
                {/* Avatar with status dot */}
                <div style={{ position: 'relative' }}>
                  <div style={{ width: 44, height: 44, borderRadius: 14, background: `${m.c}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: m.c, fontSize: 18, fontWeight: 900 }}>
                    {m.name[0]}
                  </div>
                  <div style={{ position: 'absolute', bottom: -2, right: -2, width: 12, height: 12, borderRadius: '50%', background: m.done ? '#22C55E' : '#D1D5DB', border: '2px solid #fff' }} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, alignItems: 'center' }}>
                    <span style={{ fontSize: 14, fontWeight: 800 }}>{m.name} {m.me && <span style={{ color: '#9C7A6D' }}>(你)</span>}</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4, color: '#F5900B' }}><Flame size={14} /> {m.streak}天</span>
                      {/* Nudge button for non-done, non-me */}
                      {!m.done && !m.me && (
                        <motion.button
                          onClick={() => setNudged(true)}
                          whileTap={{ scale: 0.9 }}
                          style={{
                            display: 'flex', alignItems: 'center', gap: 4,
                            background: nudged ? '#F0FDF4' : 'rgba(99,102,241,0.1)',
                            border: nudged ? '1px solid #22C55E' : '1px solid rgba(99,102,241,0.3)',
                            color: nudged ? '#16A34A' : '#6366F1',
                            borderRadius: 8, padding: '4px 8px', fontSize: 11, fontWeight: 700, cursor: 'pointer',
                          }}>
                          <Bell size={11} />
                          {nudged ? '已戳！' : '戳一下'}
                        </motion.button>
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ flex: 1, height: 6, background: '#f0f0f0', borderRadius: 3, overflow: 'hidden' }}>
                      <motion.div initial={{ width: 0 }} whileInView={{ width: `${m.pct}%` }} viewport={{ once: true }} transition={{ duration: 0.8, delay: 0.5 }}
                        style={{ height: '100%', background: m.me ? `linear-gradient(90deg,#9C7A6D,#B8A29A)` : m.c, borderRadius: 3 }} />
                    </div>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, minWidth: 40, textAlign: 'right' }}>{m.pct}%</span>
                  </div>
                </div>
              </motion.div>
            ))}

            {/* Perfect week hint */}
            <AnimatePresence>
              {nudged && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  style={{ background: '#FFFBEB', border: '1.5px solid #FCD34D', borderRadius: 14, padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Star size={16} fill="#F59E0B" color="#F59E0B" />
                  <span style={{ fontSize: 13, fontWeight: 700, color: '#92400E' }}>阿民已收到通知，完美一週快達成！</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

function ThemeShowcase() {
  const [active, setActive] = useState('red');
  const themes = [
    { id: 'red', name: '晨曦暖赤', desc: '充滿溫度的經典設計，如初生的太陽。' },
    { id: 'morandi', name: '莫蘭迪灰', desc: '高級且低飽和的色調，平靜每一刻的時光。' },
    { id: 'earth', name: '大地之音', desc: '木質與泥土的溫潤，回歸最真實的本質。' },
    { id: 'blue', name: '深海靜謐', desc: '如深海般的寧靜，專注於每一次的閱讀。' },
    { id: 'dark', name: '午夜暗光', desc: '為夜晚準備的柔和暗色，不刺眼更舒適。' },
  ];

  return (
    <section id="themes" style={{ padding: '120px 24px' }}>
      <div className="glass-card" style={{ maxWidth: 1100, margin: '0 auto', padding: '60px 40px', display: 'flex', flexWrap: 'wrap', gap: 60, alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.8)' }}>
        <div style={{ flex: '1 1 300px' }}>
          <SectionTag icon={Palette} text="AESTHETIC THEMES" />
          <Heading>主題。<br />隨心所欲</Heading>
          <div style={{ marginTop: 40, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {themes.map(t => (
              <button key={t.id} onClick={() => setActive(t.id)}
                style={{ textAlign: 'left', background: active === t.id ? '#FFF' : 'transparent', border: 'none', padding: '18px 24px', borderRadius: 20, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 16, boxShadow: active === t.id ? '0 12px 32px rgba(0,0,0,0.06)' : 'none', transition: 'all 0.3s' }}>
                <div style={{ width: 20, height: 20, borderRadius: '50%', background: active === t.id ? '#9C7A6D' : '#E5E7EB', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: '0.3s' }}>
                  {active === t.id && <Check size={12} color="#fff" strokeWidth={4} />}
                </div>
                <div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: active === t.id ? '#9C7A6D' : 'var(--text-main)', marginBottom: 4, transition: '0.3s' }}>{t.name}</div>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{t.desc}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
        <PhoneMockup activeTheme={active} />
      </div>
    </section>
  );
}

function DownloadBanner() {
  return (
    <section id="download" style={{ padding: '80px 24px 120px' }}>
      <div style={{ maxWidth: 1000, margin: '0 auto', position: 'relative' }}>
        <div className="glass-card" style={{ padding: '80px 40px', textAlign: 'center', background: 'linear-gradient(135deg, rgba(255,255,255,0.9), rgba(255,255,255,0.1))', border: '1px solid #fff', boxShadow: '0 32px 80px rgba(156,122,109,0.1)' }}>
          <div style={{ width: 80, height: 80, borderRadius: 20, margin: '0 auto 32px', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 16px 32px rgba(156,122,109,0.15)', overflow: 'hidden' }}>
            <img src="/icon.png" style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="icon" />
          </div>
          <Heading>你的第一年讀經計劃</Heading>
          <p style={{ fontSize: 18, color: 'var(--text-muted)', marginBottom: 40, fontWeight: 500 }}>立刻下載 Android 正式版，體驗前所未有的閱讀樂趣。</p>
          <motion.a href={APK_URL} whileHover={{ scale: 1.05, y: -4 }} whileTap={{ scale: 0.95 }}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 12, background: 'linear-gradient(135deg, var(--primary), var(--primary-light))', color: '#fff', fontSize: 18, fontWeight: 900, padding: '20px 48px', borderRadius: 999, textDecoration: 'none', boxShadow: '0 20px 40px rgba(156,122,109,0.3)' }}>
            <DownloadCloud size={24} /> 下載 APK
          </motion.a>
          <p style={{ marginTop: 24, fontSize: 13, color: 'var(--text-muted)', background: 'rgba(255,255,255,0.6)', padding: '6px 16px', borderRadius: 12, display: 'inline-block' }}>iOS 即將推出 · 支援 LINE 登入同步</p>
        </div>
      </div>
    </section>
  );
}

// ── Top Nav ───────────────────────────────────────────────────────────────────
function Navbar() {
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => scrollY.on('change', v => setScrolled(v > 40)), [scrollY]);

  return (
    <motion.nav initial={{ y: -100, x: '-50%' }} animate={{ y: 0, x: '-50%' }} transition={{ duration: 0.6 }}
      style={{
        position: 'fixed', top: 16, left: '50%', zIndex: 100,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        width: 'calc(100% - 32px)', maxWidth: 1000, padding: isMobile ? '12px 16px' : '12px 24px',
        background: scrolled ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.5)',
        backdropFilter: 'blur(24px)', border: '1px solid rgba(255,255,255,0.8)',
        borderRadius: 999, boxShadow: scrolled ? '0 16px 32px rgba(0,0,0,0.06)' : 'none',
        transition: 'background 0.4s, box-shadow 0.4s'
      }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <img src="/icon.png" width={36} height={36} style={{ borderRadius: 10, objectFit: 'cover' }} alt="Logo" />
        <span style={{ fontFamily: 'var(--serif)', fontWeight: 900, fontSize: 18, letterSpacing: 0.5 }}>BibleDaily</span>
      </div>
      <div style={{ display: 'flex', gap: isMobile ? 12 : 32, alignItems: 'center' }}>
        {!isMobile && [['#features', '功能'], ['#retention', '留存機制'], ['#team', '團隊'], ['#themes', '主題']].map(([h, l]) => (
          <a key={h} href={h} style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-muted)', textDecoration: 'none', transition: '0.2s' }}
            onMouseEnter={e => e.target.style.color = 'var(--primary)'} onMouseLeave={e => e.target.style.color = 'var(--text-muted)'}>{l}</a>
        ))}
        <a href="#download" style={{ background: 'var(--text-main)', color: '#fff', padding: isMobile ? '8px 20px' : '10px 24px', borderRadius: 999, fontSize: 14, fontWeight: 800, textDecoration: 'none', transition: '0.2s', whiteSpace: 'nowrap' }}
          onMouseEnter={e => e.target.style.transform = 'scale(1.05)'} onMouseLeave={e => e.target.style.transform = 'scale(1)'}>
          下載
        </a>
      </div>
    </motion.nav>
  );
}

// ── App ───────────────────────────────────────────────────────────────────────
export default function App() {
  return (
    <>
      <WarmBackground />
      <Navbar />
      <HeroSection />
      <StatsBento />
      <FeatureGrid />
      <RetentionSection />
      <FloatingCardsSection />
      <ThemeShowcase />
      <DownloadBanner />

      <footer style={{ padding: '60px 24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 14, borderTop: '1px solid rgba(0,0,0,0.03)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: 16 }}>
          <img src="/icon.png" width={24} height={24} style={{ borderRadius: 6, opacity: 0.6, objectFit: 'cover' }} alt="Logo" />
          <span style={{ fontFamily: 'var(--serif)', fontWeight: 800, opacity: 0.6 }}>BibleDaily</span>
        </div>
        <p>© 2026 BibleDaily | Made with <Heart size={12} color="#9C7A6D" style={{ display: 'inline', verticalAlign: '-1px' }} /> in Taiwan</p>
      </footer>
    </>
  );
}