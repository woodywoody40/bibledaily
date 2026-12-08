import { useRef, useState } from 'react';
import { motion as Motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRight,
  BellRing,
  BookOpen,
  CalendarDays,
  Check,
  Clock3,
  CloudUpload,
  Download as DownloadIcon,
  Flame,
  HeartHandshake,
  Menu,
  Palette,
  Quote,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';

const APK_URL = 'https://expo.dev/artifacts/eas/ufNNhN94JG73T5mdwKbJiY.apk';

const NAV_LINKS = [
  { href: '#features', label: '功能' },
  { href: '#rhythm', label: '節奏' },
  { href: '#app-screenshots', label: 'APP 畫面' },
  { href: '#themes', label: '主題' },
  { href: '#download', label: '下載' },
];

const STATS = [
  { value: '365', unit: '天', label: '一年進度，一天一章' },
  { value: '1189', unit: '章', label: '完整讀完一本聖經' },
  { value: '15', unit: '分鐘', label: '安靜下來就夠' },
  { value: '5', unit: '款', label: '莫蘭迪紙感主題' },
];

const FEATURES = [
  {
    icon: CalendarDays,
    title: '365 天進度',
    desc: '開始後，每天一章，一年讀完整本聖經。進度好好存著，不會突然消失。',
  },
  {
    icon: HeartHandshake,
    title: '讀經小隊',
    desc: '邀朋友組隊，互相提醒，也一起看見這一週誰先讀完。',
  },
  {
    icon: CloudUpload,
    title: 'LINE 雲端同步',
    desc: '用 LINE 登入，換手機也不用從頭開始。',
  },
  {
    icon: BellRing,
    title: '溫柔提醒',
    desc: '只在需要時輕輕說一聲，不打斷專注，也不會變成壓力。',
  },
  {
    icon: ShieldCheck,
    title: '進度安心保存',
    desc: '每天的閱讀記錄都留在你的帳號裡，想繼續就隨時接上。',
  },
];

const RHYTHM = [
  {
    icon: CalendarDays,
    title: '閱讀日曆',
    desc: '每天讀完一章，日曆上就亮起一格。回頭看，會發現自己已經走了很遠。',
  },
  {
    icon: Users,
    title: '小隊提醒',
    desc: '朋友組隊後互相提醒，誰漏了、誰補上，讀經不再是一個人默默撐著。',
  },
  {
    icon: Flame,
    title: '連讀不中斷',
    desc: '連續讀經會留下痕跡；中斷了也沒關係，補回來就好。',
  },
];

const TEAM = [
  { role: '產品與內容', name: '木子' },
  { role: '介面與插畫', name: '小恩' },
  { role: '工程與架構', name: '阿民' },
];

const THEMES = [
  {
    name: '晨曦',
    img: '/covers/morning-light.png',
    desc: '晨光裡的安靜開端',
    tone: 'bg-[#D9B9A3]',
    swatch: '#9B887A',
  },
  {
    name: '灰藍',
    img: '/covers/jp-overpass-dusk.png',
    desc: '低飽和的紙感',
    tone: 'bg-[#8B9AA6]',
    swatch: '#66747A',
  },
  {
    name: '大地',
    img: '/covers/olive-garden.png',
    desc: '泥土與葉子的色調',
    tone: 'bg-[#9EA494]',
    swatch: '#707A69',
  },
  {
    name: '海風',
    img: '/covers/jp-seaside-platform.png',
    desc: '讓思緒慢慢沉澱',
    tone: 'bg-[#7D8FA0]',
    swatch: '#536875',
  },
  {
    name: '雨夜',
    img: '/covers/jp-vending-rain.png',
    desc: '雨聲裡的一盞燈',
    tone: 'bg-[#B7A696]',
    swatch: '#8A796D',
  },
];

const APP_SCREENSHOTS = [
  {
    title: '每日首頁',
    desc: '從今日任務、登入同步到年度進度，首頁呈現 APP 的實際入口。',
    img: '/screenshots-app-home.png',
    alt: 'BibleDaily APP 首頁，顯示第 1 天今日任務與年度進度',
  },
  {
    title: '讀經進度',
    desc: '閱讀記錄會保留在日曆裡，今天要讀什麼一眼就能找到。',
    img: '/screenshots-app-reading.png',
    alt: 'BibleDaily APP 讀經進度頁，顯示八月閱讀日曆',
  },
  {
    title: '今日經文',
    desc: '實際閱讀流程直接呈現和合本經文與翻頁進度。',
    img: '/screenshots-app-passage.png',
    alt: 'BibleDaily APP 今日閱讀頁，顯示創世記第一章經文',
  },
  {
    title: '查經書卷',
    desc: '從書卷、章節到經文，查經頁面提供完整瀏覽入口。',
    img: '/screenshots-app-bible.png',
    alt: 'BibleDaily APP 查經頁，顯示舊約書卷清單',
  },
];

function Reveal({ children, className = '', delay = 0, y = 24 }) {
  const reduce = useReducedMotion();
  return (
    <Motion.div
      className={className}
      initial={reduce ? { opacity: 1 } : { opacity: 0, y }}
      whileInView={reduce ? {} : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-70px' }}
      transition={{ duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </Motion.div>
  );
}

function Eyebrow({ children }) {
  return (
    <p className="flex items-center gap-3 text-[13px] font-bold tracking-[0.16em] text-accent-deep">
      <span aria-hidden="true" className="h-px w-8 bg-accent" />
      {children}
    </p>
  );
}

function Navbar() {
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();

  return (
    <Motion.header
      initial={reduce ? { opacity: 1 } : { opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: 'easeOut' }}
      className="sticky top-0 z-50 border-b border-line bg-paper/90 backdrop-blur-xl"
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        <a href="#top" className="flex shrink-0 items-center gap-3">
          <img src="/logo-mark.svg" alt="BibleDaily logo" width={40} height={40} className="h-10 w-10" />
          <span className="leading-tight">
            <span className="block text-[17px] font-bold text-ink">BibleDaily</span>
            <span className="block text-[11px] font-bold tracking-[0.08em] text-ink-soft">
              每日讀經
            </span>
          </span>
        </a>
        <nav className="hidden items-center gap-8 md:flex" aria-label="主要導覽">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-[15px] font-bold text-ink-soft transition-colors hover:text-accent-deep"
            >
              {link.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <a
            href="#download"
            className="hidden h-10 items-center gap-2 rounded-lg border border-line bg-paper-soft px-5 text-[14px] font-bold text-ink transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98] sm:inline-flex"
          >
            <DownloadIcon size={16} strokeWidth={1.6} />
            下載
          </a>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-label={open ? '關閉選單' : '開啟選單'}
            aria-expanded={open}
            aria-controls="mobile-nav"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-paper-soft text-ink md:hidden"
          >
            {open ? <X size={20} strokeWidth={1.6} /> : <Menu size={20} strokeWidth={1.6} />}
          </button>
        </div>
      </div>
      {open && (
        <nav
          id="mobile-nav"
          aria-label="手機版導覽"
          className="border-t border-line bg-paper/95 px-4 pb-5 pt-2 backdrop-blur-xl md:hidden"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="block border-b border-line/70 py-3 text-[15px] font-bold text-ink-soft"
            >
              {link.label}
            </a>
          ))}
        </nav>
      )}
    </Motion.header>
  );
}

function Hero() {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const imgY = useTransform(scrollYProgress, [0, 1], [0, 48]);
  const imgScale = useTransform(scrollYProgress, [0, 1], [1, 1.04]);

  return (
    <section
      ref={ref}
      id="top"
      className="hero-section relative mx-auto grid min-h-[100dvh] max-w-6xl grid-cols-1 items-center gap-12 overflow-hidden px-4 pb-16 pt-24 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 lg:px-8 lg:pb-24"
    >
      <div aria-hidden="true" className="hero-backdrop" />
      <div className="relative z-10">
        <Reveal>
          <Eyebrow>BibleDaily 每日讀經</Eyebrow>
        </Reveal>
        <Reveal delay={0.08}>
          <h1 className="mt-7 text-[44px] font-bold leading-[1.18] tracking-tight text-ink sm:text-6xl lg:text-[66px]">
            把讀經，
            <span className="text-accent-deep">放回每天</span>
          </h1>
        </Reveal>
        <Reveal delay={0.16}>
          <p className="mt-7 max-w-[46ch] text-[17px] font-medium leading-[1.85] text-ink-soft">
            每天十五分鐘，讀一章。沒有追趕，不設壓力，一年後自然讀完整本聖經。
            <span className="mt-2 block font-display text-[19px] font-normal text-accent-deep">
              慢慢讀，也是讀。
            </span>
          </p>
        </Reveal>
        <Reveal delay={0.24}>
          <div className="mt-9 flex flex-wrap gap-3">
            <a
              href={APK_URL}
              className="inline-flex h-12 items-center gap-2 rounded-lg bg-accent-deep px-7 text-[15px] font-bold text-ivory transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
            >
              <DownloadIcon size={18} strokeWidth={1.6} />
              下載 Android APK
              <ArrowRight size={16} strokeWidth={1.6} />
            </a>
            <a
              href="#features"
              className="inline-flex h-12 items-center gap-2 rounded-lg border border-line bg-paper-soft px-6 text-[15px] font-bold text-ink transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
            >
              看看怎麼讀
            </a>
          </div>
        </Reveal>
      </div>
      <Motion.div style={reduce ? undefined : { y: imgY, scale: imgScale }} className="relative z-10">
        <div className="relative">
          <div
            aria-hidden="true"
            className="absolute -inset-3 -z-10 border border-accent/40 lg:-inset-4"
          />
          <div className="screenshot-frame hero-screenshot-window rounded-lg border border-line bg-paper-soft shadow-[0_26px_60px_rgba(92,94,86,0.16)]">
            <img
              src="/screenshots-app-home.png"
              alt="BibleDaily APP 首頁，顯示第 1 天今日任務與年度進度"
              className="app-shot mx-auto"
              fetchPriority="high"
              decoding="async"
            />
          </div>
          <div className="mt-5 grid gap-4 rounded-lg border border-line bg-paper-soft/95 px-5 py-4 shadow-sm sm:grid-cols-[1fr_auto] sm:items-center">
            <div className="flex items-center gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-deep">
                <BookOpen size={18} strokeWidth={1.6} />
              </span>
              <div>
                <p className="text-[13px] font-bold text-ink-soft">今日進度</p>
                <p className="text-[15px] font-bold text-ink">第 1 天 · 今日任務</p>
              </div>
            </div>
            <p className="font-display text-[15px] font-normal text-accent-deep sm:text-right">
              開始今日讀經
            </p>
          </div>
        </div>
      </Motion.div>
    </section>
  );
}

function Stats() {
  return (
    <section className="stats-strip border-y border-line" aria-label="讀經數字">
      <div className="grid grid-cols-2 gap-px bg-line/80 lg:grid-cols-4">
        {STATS.map((item, index) => (
          <Reveal key={item.label} delay={index * 0.05} className="h-full">
            <div className="h-full bg-paper px-6 py-10 lg:px-8 lg:py-14">
              <p className="font-display text-5xl font-normal leading-none text-accent-deep lg:text-6xl">
                {item.value}
                <span className="ml-1 align-middle text-[15px] font-bold text-ink-soft">
                  {item.unit}
                </span>
              </p>
              <p className="mt-4 text-[14px] font-bold text-ink-soft">{item.label}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function FeatureBento() {
  return (
    <section id="features" className="features-section mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-[0.88fr_1.12fr] lg:gap-16">
        <Reveal>
          <div className="lg:sticky lg:top-24">
            <p className="font-display text-[17px] font-normal text-accent-deep">
              功能，是為了讓讀經繼續下去
            </p>
            <h2 className="mt-4 text-3xl font-bold leading-[1.25] tracking-tight text-ink sm:text-4xl lg:text-5xl">
              不是逼自己，
              <br />
              而是每天自然回來
            </h2>
            <p className="mt-5 max-w-[46ch] text-[16px] font-medium leading-[1.8] text-ink-soft">
              BibleDaily 不設計複雜任務，只讓讀經回到生活裡最安穩的位置。
            </p>
            <blockquote className="mt-8 border-l-2 border-accent pl-5">
              <p className="font-display text-2xl font-normal leading-[1.5] text-ink lg:text-3xl">
                「十五分鐘，一章，一天。」
              </p>
              <p className="mt-2 text-[13px] font-bold text-ink-soft">BibleDaily 的節奏</p>
            </blockquote>
          </div>
        </Reveal>
        <div className="divide-y divide-line border-y border-line">
          {FEATURES.map((feature, index) => (
            <Reveal key={feature.title} delay={index * 0.05}>
              <div className="grid gap-4 py-6 sm:grid-cols-[auto_1fr] sm:items-start sm:gap-6 lg:py-7">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-deep">
                  <feature.icon size={20} strokeWidth={1.6} />
                </span>
                <div>
                  <h3 className="text-lg font-bold text-ink">{feature.title}</h3>
                  <p className="mt-2 max-w-[52ch] text-[15px] font-medium leading-[1.75] text-ink-soft">
                    {feature.desc}
                  </p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
      <Reveal className="mt-16">
        <div className="grid overflow-hidden rounded-lg border border-line bg-paper-soft/70 md:grid-cols-[1.12fr_0.88fr]">
          <div className="screenshot-frame feature-screenshot-window bg-paper-soft">
            <img
              src="/screenshots-app-reading.png"
              alt="BibleDaily APP 讀經進度頁，顯示八月閱讀日曆"
              className="app-shot mx-auto"
              loading="lazy"
              decoding="async"
            />
          </div>
          <div className="flex flex-col justify-center gap-3 bg-accent-soft/60 p-7 lg:p-10">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-deep text-ivory">
              <Clock3 size={18} strokeWidth={1.6} />
            </span>
            <h3 className="text-xl font-bold leading-[1.3] text-ink">一天只留十五分鐘</h3>
            <p className="text-[15px] font-medium leading-[1.75] text-ink-soft">
              讀一章，不需要空出一整個晚上。車上、午休、睡前，都能安靜讀完。
            </p>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

function Retention() {
  return (
    <section id="rhythm" className="border-y border-line bg-paper-soft/70">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
          <Reveal>
            <div>
              <Eyebrow>留住讀經的節奏</Eyebrow>
              <h2 className="mt-4 text-3xl font-bold leading-[1.25] tracking-tight text-ink sm:text-4xl lg:text-5xl">
                漏掉一天，
                <br />
                不會歸零
              </h2>
              <p className="mt-5 max-w-[46ch] text-[16px] font-medium leading-[1.8] text-ink-soft">
                讀經最難的不是開始，而是持續。BibleDaily 把每一天都當成可以重新接上的路。
              </p>
            </div>
          </Reveal>
          <div>
            {RHYTHM.map((item, index) => (
              <Reveal
                key={item.title}
                delay={index * 0.08}
                className={index > 0 ? 'border-t border-line/80' : ''}
              >
                <div className="grid gap-5 py-7 sm:grid-cols-[auto_1fr]">
                  <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-accent-soft text-accent-deep">
                    <item.icon size={20} strokeWidth={1.6} />
                  </span>
                  <div>
                    <h3 className="text-lg font-bold text-ink">{item.title}</h3>
                    <p className="mt-2 max-w-[52ch] text-[15px] font-medium leading-[1.75] text-ink-soft">
                      {item.desc}
                    </p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
        <Reveal className="mt-14">
          <div className="grid overflow-hidden rounded-lg border border-line bg-paper-soft md:grid-cols-[1.05fr_0.95fr]">
            <div className="screenshot-frame feature-screenshot-window bg-paper-soft">
              <img
                src="/screenshots-app-passage.png"
                alt="BibleDaily APP 今日閱讀頁，顯示創世記第一章經文"
                className="app-shot mx-auto"
                loading="lazy"
                decoding="async"
              />
            </div>
            <div className="flex flex-col justify-center gap-4 bg-paper-soft p-7 lg:p-10">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-deep text-ivory">
                <Check size={18} strokeWidth={1.6} />
              </span>
              <h3 className="text-xl font-bold leading-[1.3] text-ink">漏讀，可以補回來</h3>
              <p className="text-[15px] font-medium leading-[1.75] text-ink-soft">
                錯過一章，不代表中斷整個計畫。把空下來的日子補上，進度還是完整的。
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function AppScreenshots() {
  return (
    <section id="app-screenshots" className="border-y border-line bg-ivory">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <Reveal>
          <div className="max-w-3xl">
            <Eyebrow>APP 實際畫面</Eyebrow>
            <h2 className="mt-4 text-3xl font-bold leading-[1.25] tracking-tight text-ink sm:text-4xl lg:text-5xl">
              你看到的，就是實際使用中的 BibleDaily
            </h2>
            <p className="mt-5 max-w-[52ch] text-[16px] font-medium leading-[1.8] text-ink-soft">
              以下畫面直接取自目前的 Expo APP build，包含首頁、閱讀進度、今日經文與查經書卷。沒有重新繪製，也沒有用宣傳 mockup 代替。
            </p>
          </div>
        </Reveal>
        <div className="app-screenshot-grid mt-12 grid grid-cols-2 gap-5 lg:grid-cols-4 lg:gap-6">
          {APP_SCREENSHOTS.map((screen, index) => (
            <Reveal key={screen.title} delay={index * 0.06}>
              <article className="app-screenshot-card overflow-hidden rounded-lg border border-line bg-paper shadow-[0_16px_36px_rgba(0,0,0,0.22)]">
                <div className="screenshot-frame app-screenshot-window bg-paper-soft px-3 pt-3">
                  <img
                    src={screen.img}
                    alt={screen.alt}
                    className="app-shot mx-auto"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <div className="border-t border-line px-4 py-4">
                  <h3 className="text-[15px] font-bold text-ink">{screen.title}</h3>
                  <p className="mt-1.5 text-[13px] font-medium leading-[1.65] text-ink-soft">{screen.desc}</p>
                  <a
                    href={screen.img}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex items-center gap-1 text-[12px] font-bold text-accent-deep transition-colors hover:text-ink"
                  >
                    開啟完整畫面
                    <ArrowRight size={13} strokeWidth={1.8} />
                  </a>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Team() {
  return (
    <section id="team" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_1fr] lg:items-end lg:gap-20">
        <Reveal>
          <p className="font-display text-3xl font-normal leading-[1.5] text-accent-deep sm:text-4xl">
            一本書，三個人，慢慢做
          </p>
        </Reveal>
        <Reveal delay={0.08}>
          <p className="text-[16px] font-medium leading-[1.8] text-ink-soft">
            BibleDaily 由三個朋友一起製作，想把讀經變回生活裡一件安穩的小事。
          </p>
        </Reveal>
      </div>
      <div className="mt-12 grid grid-cols-1 border-y border-line sm:grid-cols-3 sm:divide-x sm:divide-line">
        {TEAM.map((member) => (
          <div
            key={member.name}
            className="flex items-center justify-between gap-4 border-b border-line px-2 py-6 last:border-b-0 sm:block sm:border-b-0 sm:py-10 sm:text-center"
          >
            <p className="text-[15px] font-bold text-ink">{member.name}</p>
            <p className="text-[13px] font-bold text-ink-soft">{member.role}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Themes() {
  return (
    <section id="themes" className="themes-section border-t border-line bg-paper-soft/70">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <Reveal>
          <div className="max-w-3xl">
            <Eyebrow>紙感主題</Eyebrow>
            <h2 className="mt-4 text-3xl font-bold leading-[1.25] tracking-tight text-ink sm:text-4xl lg:text-5xl">
              讀經，也可以換一種風景
            </h2>
            <p className="mt-5 max-w-[52ch] text-[16px] font-medium leading-[1.8] text-ink-soft">
              五種莫蘭迪紙感主題，配合時間與心情切換，讓每天讀到的經文都有不同的氛圍。
            </p>
          </div>
        </Reveal>
        <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-5 lg:gap-5">
          {THEMES.map((theme, index) => (
            <Reveal
              key={theme.name}
              delay={(index % 5) * 0.05}
              className={index === THEMES.length - 1 ? 'col-span-2 h-full md:col-span-1' : 'h-full'}
            >
              <article className="group h-full overflow-hidden rounded-lg border border-line bg-paper">
                <div
                  className="theme-swatch"
                  style={{ '--theme-swatch': theme.swatch, '--theme-image': `url("${theme.img}")` }}
                  role="img"
                  aria-label={`${theme.name} 主題色`}
                >
                  <span aria-hidden="true" />
                </div>
                <div className="p-5">
                  <div className="flex items-center gap-2">
                    <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${theme.tone}`} />
                    <h3 className="text-[15px] font-bold text-ink">{theme.name}</h3>
                  </div>
                  <p className="mt-1.5 text-[13px] font-medium leading-[1.6] text-ink-soft">
                    {theme.desc}
                  </p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Download() {
  return (
    <section id="download" className="download-section mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
      <Reveal>
        <div className="grid overflow-hidden rounded-lg border border-line bg-paper-soft/70 md:grid-cols-[1.05fr_0.95fr]">
          <div className="flex flex-col justify-center p-7 lg:p-12">
            <h2 className="mt-5 text-3xl font-bold leading-[1.25] tracking-tight text-ink sm:text-4xl">
              準備好，就從今天開始
            </h2>
            <p className="mt-5 max-w-[46ch] text-[16px] font-medium leading-[1.8] text-ink-soft">
              Android 版本下載 APK 後，用 LINE 登入，進度就會跟著你的帳號同步。
            </p>
            <a
              href={APK_URL}
              className="mt-8 inline-flex h-12 w-fit items-center gap-2 rounded-lg bg-accent-deep px-7 text-[15px] font-bold text-ivory transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
            >
              <DownloadIcon size={18} strokeWidth={1.6} />
              下載 Android APK
              <ArrowRight size={16} strokeWidth={1.6} />
            </a>
            <details className="mt-8 max-w-[430px] rounded-lg border border-line bg-paper-soft p-5">
              <summary className="cursor-pointer list-none text-[15px] font-bold text-ink">
                查看 Android 安裝方式
              </summary>
              <ol className="mt-4 space-y-3 text-[14px] font-medium leading-[1.7] text-ink-soft">
                <li className="flex gap-3">
                  <span className="font-display text-accent-deep">一</span>
                  下載 APK 檔案
                </li>
                <li className="flex gap-3">
                  <span className="font-display text-accent-deep">二</span>
                  允許安裝未知來源
                </li>
                <li className="flex gap-3">
                  <span className="font-display text-accent-deep">三</span>
                  用 LINE 登入，開始第一天
                </li>
              </ol>
            </details>
          </div>
          <div className="feature-screenshot-window screenshot-frame bg-paper-soft">
            <img
              src="/screenshots-app-bible.png"
              alt="BibleDaily APP 查經頁，顯示舊約書卷清單"
              className="app-shot mx-auto"
              loading="lazy"
              decoding="async"
            />
          </div>
        </div>
      </Reveal>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <a href="#top" className="flex items-center gap-3">
          <img src="/logo-mark.svg" alt="BibleDaily logo" width={40} height={40} className="h-10 w-10" />
          <div>
            <p className="text-[15px] font-bold text-ink">BibleDaily</p>
            <p className="text-[13px] font-medium text-ink-soft">每日讀經，一年讀完整本聖經</p>
          </div>
        </a>
        <nav className="flex flex-wrap gap-5 text-[14px] font-bold" aria-label="頁尾導覽">
          <a href="/privacy.html" className="text-ink-soft transition-colors hover:text-accent-deep">
            隱私權政策
          </a>
          <a
            href="/delete-account.html"
            className="text-ink-soft transition-colors hover:text-accent-deep"
          >
            刪除帳號
          </a>
        </nav>
        <p className="text-[13px] font-medium text-ink-soft">© 2026 BibleDaily</p>
      </div>
    </footer>
  );
}

export default function App() {
  return (
    <div className="min-h-[100dvh] bg-paper text-ink">
      <Navbar />
      <main>
        <Hero />
        <Stats />
        <FeatureBento />
        <Retention />
        <AppScreenshots />
        <Team />
        <Themes />
        <Download />
      </main>
      <Footer />
    </div>
  );
}
