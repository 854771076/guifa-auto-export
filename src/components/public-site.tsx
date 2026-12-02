"use client";
import { configData, navigationItems } from "@/lib/site-config";
import { SocialIcon } from "@/components/social-icons";
import { LanguageContext, translator, useT, loadLocale } from "@/lib/i18n";
import { useState, useEffect, useRef, useContext, createContext } from "react";
import { useModalFocus } from "@/lib/use-modal-focus";
import Link from "next/link";
import IntentLink from "./intent-link";
import {
  Search,
  ChevronRight,
  ArrowRight,
  MapPin,
  Gauge,
  Fuel,
  Menu,
  X,
  Phone,
  MessageCircle,
  Globe,
  ShieldCheck,
  Truck,
  ClipboardCheck,
  Check,
  Copy,
  ChevronLeft,
} from "lucide-react";
import type { RecordRow } from "@/lib/resources";
const NamingContext = createContext<Record<string, string>>({});
type Data = Record<string, RecordRow[]>;
const langs: Record<string, string> = {
  en: "English",
  zh: "中文",
  ru: "Русский",
  es: "Español",
  ar: "العربية",
  fr: "Français",
};
const navText: Record<string, string[]> = {
  en: [
    "Home",
    "Vehicles",
    "Auto Parts",
    "About Us",
    "How to Buy",
    "Inquiry",
    "FAQ",
  ],
  zh: ["首页", "车辆", "汽车配件", "关于我们", "购车流程", "询盘", "常见问题"],
  ru: [
    "Главная",
    "Автомобили",
    "Запчасти",
    "О нас",
    "Как купить",
    "Запрос",
    "FAQ",
  ],
  es: [
    "Inicio",
    "Vehículos",
    "Repuestos",
    "Nosotros",
    "Cómo comprar",
    "Consulta",
    "FAQ",
  ],
  ar: [
    "الرئيسية",
    "السيارات",
    "قطع الغيار",
    "من نحن",
    "كيفية الشراء",
    "استفسار",
    "الأسئلة",
  ],
  fr: [
    "Accueil",
    "Véhicules",
    "Pièces auto",
    "À propos",
    "Comment acheter",
    "Demande",
    "FAQ",
  ],
};
const paths = [
  "/",
  "/cars",
  "/parts",
  "/about",
  "/process",
  "/inquiry",
  "/faq",
];
function safeUrl(s: string) {
  return /^(https?:\/\/|tel:|mailto:)/i.test(s || "") ? s : "#";
}
export default function PublicSite({
  route,
  records: r,
  initialCatalog,
  search,
  children,
  contentOnly = false,
}: {
  children?: React.ReactNode;
  contentOnly?: boolean;
  route: string;
  search: Record<string, string>;
  records: Data;
  initialCatalog: { items: RecordRow[]; total: number } | null;
}) {
  const inheritedLanguage = useContext(LanguageContext);
  const searchParams = new URLSearchParams(search);
  const [lang, setLang] = useState("en");
  const [languageBusy, setLanguageBusy] = useState(false);
  const [localized, setLocalized] = useState<Record<string, any>>({});
  async function changeLanguage(next: string) {
    setLanguageBusy(true);
    const page = route === "/" ? "home" : route.slice(1);
    try {
      const [, content] = await Promise.all([
        loadLocale(next),
        !children &&
        next !== "en" &&
        ["home", "about", "faq", "process"].includes(page)
          ? fetch(
              "/api/content?" + new URLSearchParams({ lang: next, page }),
            ).then(async (r) => {
              if (!r.ok) throw Error("Language unavailable");
              return (await r.json()).content;
            })
          : Promise.resolve(null),
      ]);
      if (content)
        setLocalized((previous) => ({
          ...previous,
          [next + "-" + page]: content,
        }));
      setLang(next);
      localStorage.setItem("car-language", next);
    } catch {
      setLang("en");
    } finally {
      setLanguageBusy(false);
    }
  }
  const [menu, setMenu] = useState(false);
  const [qr, setQr] = useState<RecordRow | null>(null);
  const [news, setNews] = useState<any>(null);
  useModalFocus(Boolean(qr || news), ".public-modal");
  const [keyword, setKeyword] = useState(searchParams.get("q") || "");
  const [brand, setBrand] = useState(searchParams.get("brand") || "");
  const [body, setBody] = useState(searchParams.get("body") || "");
  const [fuel, setFuel] = useState(searchParams.get("fuel") || "");
  const [sort, setSort] = useState(searchParams.get("sort") || "newest");
  const [limit, setLimit] = useState(20);
  const [catalog, setCatalog] = useState<{
    items: RecordRow[];
    total: number;
  } | null>(initialCatalog);
  const [catalogBusy, setCatalogBusy] = useState(false);
  const firstCatalogEffect = useRef(true);
  const [catalogError, setCatalogError] = useState("");
  const [faqCategory, setFaqCategory] = useState("");
  useEffect(() => {
    const l = contentOnly
      ? inheritedLanguage
      : localStorage.getItem("car-language");
    if (l && langs[l]) void changeLanguage(l);
  }, [inheritedLanguage]);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);
  useEffect(() => {
    if (children || !route.startsWith("/cars")) return;
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({
      q: keyword,
      brand,
      body,
      fuel,
      sort,
    }))
      if (v && !(k === "sort" && v === "newest")) p.set(k, v);
    history.replaceState(null, "", route + (p.size ? "?" + p : ""));
    setLimit(20);
  }, [keyword, brand, body, fuel, sort, route]);
  useEffect(() => {
    if (!qr && !news) return;
    const fn = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setQr(null);
        setNews(null);
      }
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [qr, news]);
  const t = translator(lang);
  const site = configData(r.settings, "site");
  const naming = configData(r.settings, "naming");
  const footer = configData(r.settings, "footer");
  const labels = paths.map((_, i) =>
    naming[navigationItems[i].key]
      ? t(naming[navigationItems[i].key])
      : navText[lang][i],
  );
  const contact = r.settings.find((x) => x.id === "contact")?.data || {};
  const translated = (name: string) =>
    localized[`${lang}-${name}`] ||
    r.translations.find((x) => x.id === `${lang}-${name}`)?.data.content;
  const home =
    (lang !== "en" && translated("home")) ||
    r.pages.find((x) => x.id === "home")?.data ||
    {};
  const about =
    (lang !== "en" && translated("about")) ||
    r.pages.find((x) => x.id === "about")?.data ||
    {};
  const rows = (name: string) =>
    (lang !== "en" && Array.isArray(translated(name))
      ? translated(name).map((data: any) => ({ id: String(data.id), data }))
      : r[name] || []) as RecordRow[];
  const carId = route.split("/")[2];
  const car = route.startsWith("/cars/")
    ? r.vehicles.find((x) => x.id === carId)
    : undefined;
  const category = r.categories.find((x) => x.id === carId);
  useEffect(() => {
    if (children || !route.startsWith("/cars") || car) return;
    if (firstCatalogEffect.current && initialCatalog) {
      firstCatalogEffect.current = false;
      return;
    }
    firstCatalogEffect.current = false;
    const abort = new AbortController();
    setCatalogBusy(true);
    if (limit === 20) setCatalog(null);
    setCatalogError("");
    const timer = setTimeout(async () => {
      try {
        const p = new URLSearchParams({
          q: keyword,
          category: category?.id || "",
          brand,
          body,
          fuel,
          sort,
          offset: String(limit - 20),
          limit: "20",
        });
        const response = await fetch("/api/catalog?" + p, {
          signal: abort.signal,
        });
        if (!response.ok)
          throw Error("Unable to load inventory. Please try again.");
        const data = await response.json();
        if (!abort.signal.aborted)
          setCatalog((previous) => ({
            items:
              limit === 20
                ? data.items
                : [...(previous?.items || []), ...data.items],
            total: data.total,
          }));
      } catch (e) {
        if (!abort.signal.aborted)
          setCatalogError(
            e instanceof Error ? e.message : "Unable to load inventory",
          );
      } finally {
        if (!abort.signal.aborted) setCatalogBusy(false);
      }
    }, 180);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [keyword, brand, body, fuel, sort, limit, category?.id, route, car?.id]);
  const title =
    route === "/cars"
      ? t(naming.cars || naming.productPlural || "Vehicles")
      : category?.data.title || labels[paths.indexOf(route)] || "";
  let cars = r.vehicles.filter(
    (v) =>
      (!category || v.category_id === category.id) &&
      (!keyword ||
        `${v.data.brand} ${v.data.model}`
          .toLowerCase()
          .includes(keyword.toLowerCase())) &&
      (!brand || v.data.brand === brand) &&
      (!body || v.data.category === body) &&
      (!fuel || v.data.fuel === fuel),
  );
  if (sort === "price-low" || sort === "price-high")
    cars = [...cars].sort(
      (a, b) =>
        (Number(
          a.data.priceSort ||
            parseInt(a.data.priceDisplay?.replace(/\D/g, "") || "0"),
        ) -
          Number(
            b.data.priceSort ||
              parseInt(b.data.priceDisplay?.replace(/\D/g, "") || "0"),
          )) *
        (sort === "price-high" ? -1 : 1),
    );
  if (sort === "mileage")
    cars = [...cars].sort(
      (a, b) =>
        parseInt(a.data.mileage || "0") - parseInt(b.data.mileage || "0"),
    );
  const totalCars = catalog?.total ?? cars.length;
  if (catalog) cars = catalog.items;
  const socials = (position: string) =>
    r.contacts
      .filter(
        (x) => !x.data.positions?.length || x.data.positions.includes(position),
      )
      .filter(
        (x, _, all) =>
          position !== "floating" ||
          x.id ===
            (
              all.find(
                (c) => c.data.kind === x.data.kind && c.data.isDefault,
              ) || all.find((c) => c.data.kind === x.data.kind)
            )?.id,
      )
      .map((x) =>
        x.data.kind === "wechat" ? (
          <button
            key={x.id}
            className="social"
            data-channel="wechat"
            title={x.data.title || "WeChat"}
            aria-label={x.data.title || "WeChat"}
            onClick={() => setQr(x)}
          >
            <SocialIcon kind="wechat" />
            <span>{x.data.value || x.data.title}</span>
          </button>
        ) : (
          <a
            key={x.id}
            data-channel={x.data.kind}
            aria-label={x.data.title || x.data.kind}
            className="social"
            href={safeUrl(
              x.data.url ||
                (x.data.kind === "whatsapp"
                  ? "https://wa.me/" + String(x.data.value).replace(/\D/g, "")
                  : x.data.kind === "phone"
                    ? "tel:" + x.data.value
                    : x.data.kind === "email"
                      ? "mailto:" + x.data.value
                      : ""),
            )}
            target={
              ["phone", "email"].includes(x.data.kind) ? undefined : "_blank"
            }
            rel="noopener noreferrer"
            title={x.data.title}
          >
            <SocialIcon kind={x.data.kind} />
            <span>{x.data.value || x.data.title || x.data.kind}</span>
          </a>
        ),
      );
  return (
    <LanguageContext.Provider value={lang}>
      <NamingContext.Provider value={naming}>
        <>
          {!contentOnly && (
            <>
              <a href="#main" className="skip">
                {t("Skip to content")}
              </a>
              <header className="site-header">
                <div className="container header-inner">
                  <Link className="logo" href="/">
                    {site.logo ? (
                      <img
                        src={site.logo}
                        alt={site.siteName || "Roadora Auto"}
                      />
                    ) : (
                      <b>{site.shortName || site.siteName}</b>
                    )}
                  </Link>
                  <button
                    className="mobile-menu icon-button"
                    aria-label="Toggle navigation"
                    onClick={() => setMenu(!menu)}
                  >
                    <Menu />
                  </button>
                  <div className="header-socials">{socials("header")}</div>
                  <nav className={menu ? "open" : ""}>
                    {paths.map((p, i) => (
                      <div className="nav-item" key={p}>
                        <Link
                          onClick={() => setMenu(false)}
                          className={
                            route === p ||
                            (p === "/cars" && route.startsWith(p))
                              ? "active"
                              : ""
                          }
                          prefetch={true}
                          href={p}
                        >
                          {labels[i]}
                        </Link>
                        {p === "/cars" && (
                          <div className="nav-dropdown">
                            {r.categories.map((c) => (
                              <Link
                                prefetch={true}
                                key={c.id}
                                href={"/cars/" + c.id}
                              >
                                {t(c.data.title)}
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </nav>
                  <select
                    aria-label="Language"
                    className="language"
                    value={lang}
                    disabled={languageBusy}
                    aria-busy={languageBusy}
                    onChange={(e) => void changeLanguage(e.target.value)}
                  >
                    {Object.entries(langs).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
              </header>
            </>
          )}
          {children || (
            <main id="main" data-route={route}>
              {route === "/" ? (
                <>
                  <section
                    className="hero"
                    style={{
                      backgroundImage: `linear-gradient(90deg,rgba(6,17,35,.83),rgba(6,17,35,.15)),url(${home.hero?.bgImage || ""})`,
                    }}
                  >
                    <div className="container">
                      <span className="eyebrow">{site.siteName}</span>
                      <h1>
                        {home.hero?.title ||
                          "Global exporters and dealers of new and used cars"}
                      </h1>
                      <p>{home.hero?.subtitle}</p>
                      <Link className="button" href="/cars">
                        {home.hero?.cta || "Explore vehicles"}
                        <ArrowRight size={18} />
                      </Link>
                      <form action="/cars" className="hero-search">
                        <Search />
                        <input
                          aria-label="Search vehicles"
                          name="q"
                          placeholder={t("Search brand, model...")}
                        />
                        <button>{t("Search")}</button>
                      </form>
                    </div>
                  </section>
                  <section className="container stats">
                    {home.stats?.map((s: any) => (
                      <div key={s.id}>
                        <strong>{s.value}</strong>
                        <span>{s.label}</span>
                      </div>
                    ))}
                  </section>
                  <section className="container section">
                    <div className="section-head">
                      <div>
                        <span className="eyebrow">{t("OUR INVENTORY")}</span>
                        <h2>
                          {t(
                            "Featured " + (naming.productPlural || "Vehicles"),
                          )}
                        </h2>
                      </div>
                      <Link href="/cars">
                        {t("View all vehicles")}
                        <ArrowRight size={16} />
                      </Link>
                    </div>
                    <div className="car-grid">
                      {r.vehicles
                        .filter((x) => x.data.featured)
                        .slice(0, 8)
                        .map((x) => (
                          <CarCard key={x.id} row={x} />
                        ))}
                    </div>
                  </section>
                  <section className="soft section">
                    <div className="container">
                      <h2>{t("One-stop Vehicle Export Services")}</h2>
                      <div className="feature-grid">
                        {home.features?.map((f: any, i: number) => (
                          <article className="feature" key={f.id}>
                            {
                              [
                                <Search key="s" />,
                                <ShieldCheck key="q" />,
                                <ClipboardCheck key="c" />,
                                <Truck key="t" />,
                              ][i % 4]
                            }
                            <h3>{f.title}</h3>
                            <p>{f.description}</p>
                          </article>
                        ))}
                      </div>
                    </div>
                  </section>
                  <CTA />
                </>
              ) : car ? (
                <CarDetail row={car} contacts={<>{socials("inquiry")}</>} />
              ) : route.startsWith("/cars") ? (
                <>
                  <PageHead title={title || "Vehicles"} />
                  <section className="container section inventory">
                    <div className="category-tabs">
                      <Link
                        className={!category ? "selected" : ""}
                        href="/cars"
                      >
                        {t("All Vehicles")}
                      </Link>
                      {r.categories.map((c) => (
                        <Link
                          className={category?.id === c.id ? "selected" : ""}
                          key={c.id}
                          href={"/cars/" + c.id}
                        >
                          {t(c.data.title)}
                        </Link>
                      ))}
                    </div>
                    <div className="filter-panel">
                      <div className="sort-row">
                        <span>{t("Sort by")}</span>
                        <select
                          aria-label="Sort vehicles"
                          value={sort}
                          onChange={(e) => setSort(e.target.value)}
                        >
                          <option value="newest">{t("Newest")}</option>
                          <option value="price-low">{t("Price ↑")}</option>
                          <option value="price-high">{t("Price ↓")}</option>
                          <option value="mileage">{t("Low Mileage")}</option>
                        </select>
                        <span className="result-count">
                          {totalCars}
                          {t("vehicles")}
                        </span>
                      </div>
                      <div className="filters">
                        <label className="search-field">
                          <Search size={18} />
                          <input
                            aria-label="Search brand, model"
                            placeholder={t("Search brand, model...")}
                            value={keyword}
                            onChange={(e) => setKeyword(e.target.value)}
                          />
                        </label>
                        {[
                          [
                            "All Brands",
                            brand,
                            setBrand,
                            r.brands.map((x) => x.data.title),
                          ],
                          [
                            "All Types",
                            body,
                            setBody,
                            r.body_types.map((x) => x.data.title),
                          ],
                          [
                            "All Fuel Types",
                            fuel,
                            setFuel,
                            r.fuels.map((x) => x.data.title),
                          ],
                        ].map(([label, value, set, options]: any) => (
                          <select
                            key={label}
                            aria-label={label}
                            value={value}
                            onChange={(e) => set(e.target.value)}
                          >
                            <option value="">{t(label)}</option>
                            {options.map((x: string) => (
                              <option key={x}>{t(x)}</option>
                            ))}
                          </select>
                        ))}
                      </div>
                    </div>
                    <div className="car-grid">
                      {cars.slice(0, limit).map((x) => (
                        <CarCard key={x.id} row={x} />
                      ))}
                    </div>
                    {!cars.length && (
                      <div className="empty">
                        <Search size={40} />
                        <h2>{t("No vehicles found")}</h2>
                        <p>{t("Try another brand or clear your filters.")}</p>
                        <button
                          onClick={() => {
                            setKeyword("");
                            setBrand("");
                            setBody("");
                            setFuel("");
                          }}
                        >
                          {t("Clear filters")}
                        </button>
                      </div>
                    )}
                    {catalogError && (
                      <p role="alert" className="error">
                        {catalogError}
                      </p>
                    )}
                    {limit < totalCars && (
                      <div className="center">
                        <button
                          className="button"
                          disabled={catalogBusy}
                          onClick={() => setLimit(limit + 20)}
                        >
                          {t("Load more")}
                        </button>
                      </div>
                    )}
                  </section>
                </>
              ) : route === "/about" ? (
                <>
                  <PageHead title={navText[lang][3]} />
                  <section className="container section">
                    <div className="about-grid">
                      <div>
                        <span className="eyebrow">{site.siteName}</span>
                        <h2>{about.about?.title}</h2>
                        <p>{about.about?.description1}</p>
                        <p>{about.about?.description2}</p>
                      </div>
                      <img
                        className="rounded"
                        width={720}
                        height={480}
                        src={about.about?.image}
                        alt="Automotive export team"
                      />
                    </div>
                    <h2 className="section-title">
                      {about.about?.galleryTitle}
                    </h2>
                    <div className="gallery-grid">
                      {["galleryImage1", "galleryImage2", "galleryImage3"].map(
                        (k) =>
                          about.about?.[k] && (
                            <img
                              key={k}
                              src={about.about[k]}
                              alt="Vehicle warehouse"
                              loading="lazy"
                            />
                          ),
                      )}
                    </div>
                    <h2 className="section-title">{t("Our Core Values")}</h2>
                    <div className="feature-grid">
                      {about.values?.map((v: any) => (
                        <article className="feature" key={v.id}>
                          <ShieldCheck />
                          <h3>{v.title}</h3>
                          <p>{v.description}</p>
                        </article>
                      ))}
                    </div>
                    <h2 className="section-title">{t("Company News")}</h2>
                    <div className="news-grid">
                      {(lang === "en" && r.news.length
                        ? r.news.map((x) => x.data)
                        : about.news || about.records || []
                      ).map((n: any, i: number) => (
                        <button
                          key={n.id || i}
                          className="news-card"
                          onClick={() => setNews(n)}
                        >
                          {(n.image || n.coverImage || n.images?.[0]?.url) && (
                            <img
                              src={
                                n.image || n.coverImage || n.images?.[0]?.url
                              }
                              alt=""
                              loading="lazy"
                            />
                          )}
                          <small>
                            {String(
                              n.date || n.publishedAt || n.createdAt || "",
                            ).slice(0, 10)}
                          </small>
                          <h3>{n.title}</h3>
                          <p>{n.summary || n.description}</p>
                          <span>{t("Read more →")}</span>
                        </button>
                      ))}
                    </div>
                  </section>
                  <CTA />
                </>
              ) : route === "/process" ? (
                <>
                  <PageHead
                    title={navText[lang][4]}
                    subtitle="A simple, transparent process from selection to delivery."
                  />
                  <section className="container section process-list">
                    {rows("process").map((x, i) => (
                      <article key={x.id}>
                        <span>{String(i + 1).padStart(2, "0")}</span>
                        <div>
                          <h2>{x.data.title}</h2>
                          <p>{x.data.description}</p>
                        </div>
                        <Check />
                      </article>
                    ))}
                  </section>
                  <CTA />
                </>
              ) : route === "/faq" ? (
                <>
                  <PageHead
                    title={t("Frequently Asked Questions")}
                    subtitle="Everything you need to know about buying and exporting vehicles."
                  />
                  <section className="container section faq-layout">
                    <aside>
                      <button
                        className={!faqCategory ? "selected" : ""}
                        onClick={() => setFaqCategory("")}
                      >
                        {t("All Questions")}
                      </button>
                      {[
                        ...new Set(rows("faq").map((x) => x.data.category)),
                      ].map((c) => (
                        <button
                          key={c}
                          className={faqCategory === c ? "selected" : ""}
                          onClick={() => setFaqCategory(c)}
                        >
                          {String(c).replaceAll("-", " ")}
                        </button>
                      ))}
                    </aside>
                    <div>
                      {rows("faq")
                        .filter(
                          (x) =>
                            !faqCategory || x.data.category === faqCategory,
                        )
                        .map((x) => (
                          <details key={x.id}>
                            <summary>{x.data.question}</summary>
                            <p>{x.data.answer}</p>
                          </details>
                        ))}
                    </div>
                  </section>
                  <CTA />
                </>
              ) : route === "/inquiry" ? (
                <>
                  <PageHead
                    title={navText[lang][5]}
                    subtitle="Tell us what you need. Our team will help you find the right vehicle."
                  />
                  <section className="container section inquiry-layout">
                    <Inquiry
                      initialVehicle={searchParams.get("vehicle") || ""}
                      carId={searchParams.get("carId") || ""}
                      initialMessage={searchParams.get("message") || ""}
                    />
                    <aside className="contact-panel">
                      <h2>{t("Contact Us")}</h2>
                      {socials("inquiry")}
                      <p>
                        <MapPin size={17} />
                        {contact.address}
                      </p>
                      <h3>{t("Business Hours")}</h3>
                      <p>{contact.workHoursWeekday}</p>
                      <p>{contact.workHoursSaturday}</p>
                      <p>{contact.workHoursSunday}</p>
                    </aside>
                  </section>
                </>
              ) : route === "/parts" ? (
                <>
                  <PageHead
                    title={navText[lang][2]}
                    subtitle="Quality parts for your vehicle. Search by product name or OEM number."
                  />
                  <section className="container section">
                    <label className="search-field">
                      <Search />
                      <input
                        aria-label="Search parts"
                        placeholder={t("Search name, OEM number...")}
                        value={keyword}
                        onChange={(e) => setKeyword(e.target.value)}
                      />
                    </label>
                    {r.parts.length ? (
                      <div className="car-grid">
                        {r.parts
                          .filter((x) =>
                            JSON.stringify(x.data)
                              .toLowerCase()
                              .includes(keyword.toLowerCase()),
                          )
                          .map((x) => (
                            <article className="car-card" key={x.id}>
                              {x.data.images?.[0]?.url && (
                                <img
                                  src={x.data.images[0].url}
                                  alt={x.data.name}
                                />
                              )}
                              <div className="card-body">
                                <h3>{x.data.name}</h3>
                                <p>{x.data.oemNumber}</p>
                                <Link
                                  className="button"
                                  href={
                                    "/inquiry?vehicle=" +
                                    encodeURIComponent(x.data.name)
                                  }
                                >
                                  {t("Inquire")}
                                </Link>
                              </div>
                            </article>
                          ))}
                      </div>
                    ) : (
                      <div className="empty">
                        <ClipboardCheck size={44} />
                        <h2>{t("No parts available")}</h2>
                        <p>
                          {t(
                            "Send us your model or OEM number and we will help you source the right part.",
                          )}
                        </p>
                        <Link className="button" href="/inquiry">
                          {t("Contact us")}
                        </Link>
                      </div>
                    )}
                  </section>
                </>
              ) : (
                <>
                  <PageHead
                    title={
                      r.pages.find((x) => x.id === route.slice(1))?.data
                        .title || "Page"
                    }
                  />
                  <article className="container section prose">
                    {r.pages.find((x) => x.id === route.slice(1))?.data.body}
                  </article>
                </>
              )}
            </main>
          )}
          {!contentOnly && (
            <>
              <footer>
                <div className="container footer-grid">
                  <div>
                    <Link className="footer-brand" href="/">
                      {site.siteName || "Roadora Auto"}
                    </Link>
                    <p>
                      {t(footer.tagline)}
                      <br />
                      {t(footer.description)}
                    </p>
                  </div>
                  <div>
                    <h3>{t(footer.vehiclesHeading)}</h3>
                    {r.categories.map((c) => (
                      <Link prefetch={true} key={c.id} href={"/cars/" + c.id}>
                        {t(c.data.title)}
                      </Link>
                    ))}
                    <Link href="/parts">{labels[2]}</Link>
                  </div>
                  <div>
                    <h3>{t(footer.contactHeading)}</h3>
                    {socials("footer")}
                    <p>{contact.address}</p>
                  </div>
                </div>
                <div className="container footer-bottom">
                  <span>{site.copyright || "© 2026 Roadora Auto"}</span>
                  <div>
                    {(footer.links || []).map(
                      (link: { label: string; href: string }, i: number) => (
                        <Link
                          key={i}
                          href={
                            link.href.startsWith("/") &&
                            !link.href.startsWith("//")
                              ? link.href
                              : safeUrl(link.href)
                          }
                        >
                          {t(link.label)}
                        </Link>
                      ),
                    )}
                  </div>
                </div>
              </footer>
              <div className="floating-contacts">{socials("floating")}</div>
            </>
          )}
          {(qr || news) && (
            <div
              className="modal-backdrop"
              onClick={() => {
                setQr(null);
                setNews(null);
              }}
            >
              <section
                className="public-modal"
                role="dialog"
                aria-modal="true"
                aria-label={qr ? "WeChat contact" : news?.title}
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  autoFocus
                  className="icon-button modal-close"
                  aria-label="Close dialog"
                  onClick={() => {
                    setQr(null);
                    setNews(null);
                  }}
                >
                  <X />
                </button>
                {qr ? (
                  <>
                    <h2>{qr.data.title || "WeChat"}</h2>
                    {qr.data.qrCode && (
                      <img
                        className="qr"
                        src={qr.data.qrCode}
                        alt="WeChat QR code"
                      />
                    )}
                    <p>{qr.data.value}</p>
                  </>
                ) : (
                  <>
                    <h2>{news.title}</h2>
                    <p className="prose">
                      {news.content ||
                        news.body ||
                        news.description ||
                        news.summary}
                    </p>
                    {news.images?.map((im: any, i: number) => (
                      <img
                        key={i}
                        src={typeof im === "string" ? im : im.url}
                        alt={news.title}
                      />
                    ))}
                  </>
                )}
              </section>
            </div>
          )}
        </>
      </NamingContext.Provider>
    </LanguageContext.Provider>
  );
}
function PageHead({ title, subtitle }: { title: string; subtitle?: string }) {
  const t = useT();
  const naming = useContext(NamingContext);
  return (
    <section className="page-head">
      <div className="container">
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
    </section>
  );
}
function CTA() {
  const t = useT();
  const naming = useContext(NamingContext);
  return (
    <section className="cta">
      <div className="container">
        <div>
          <h2>{t("Ready to find your next vehicle?")}</h2>
          <p>{t("Talk to our team for availability, pricing and shipping.")}</p>
        </div>
        <Link className="button white" href="/inquiry">
          {t("Send an Inquiry")}
          <ArrowRight size={18} />
        </Link>
      </div>
    </section>
  );
}
function CarCard({ row }: { row: RecordRow }) {
  const t = useT();
  const naming = useContext(NamingContext);
  const c = row.data;
  return (
    <IntentLink className="car-card" href={"/cars/" + row.id}>
      <div className="car-photo">
        {c.images?.[0]?.url ? (
          <img
            src={c.images[0].url}
            alt={`${c.brand} ${c.model}`}
            loading="lazy"
          />
        ) : (
          <div className="image-placeholder">{t("Vehicle image")}</div>
        )}
        <span className="fuel-badge">{t(c.fuel)}</span>
        {c.featured && <span className="featured-badge">{t("Featured")}</span>}
      </div>
      <div className="card-body">
        <h3>
          {c.brand} {c.model} {c.year}
        </h3>
        <div className="car-meta">
          <span>
            <MapPin size={13} />
            {c.location || "China"}
          </span>
          <span>
            <Gauge size={13} />
            {c.mileage || "—"}
          </span>
          <span>
            <Fuel size={13} />
            {t(c.fuel)}
          </span>
        </div>
        <div className="price-row">
          <strong>{c.priceDisplay || "Price on request"}</strong>
          <small>{t("EXW Price")}</small>
        </div>
      </div>
    </IntentLink>
  );
}
function CarDetail({
  row,
  contacts,
}: {
  row: RecordRow;
  contacts: React.ReactNode;
}) {
  const t = useT();
  const naming = useContext(NamingContext);
  const c = row.data;
  const [photo, setPhoto] = useState(0);
  const [group, setGroup] = useState("all");
  const [lightbox, setLightbox] = useState(false);
  useModalFocus(lightbox, ".lightbox");
  const [copied, setCopied] = useState(false);
  const images = (c.images || []).filter((x: any) => x.url);
  const gallery = images.filter(
    (x: any) => group === "all" || x.type === group,
  );
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(false);
      if (e.key === "ArrowRight")
        setPhoto((i) => (i + 1) % Math.max(images.length, 1));
      if (e.key === "ArrowLeft")
        setPhoto((i) => (i + images.length - 1) % Math.max(images.length, 1));
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [images.length]);
  const name = `${c.brand} ${c.model} ${c.year}`;
  return (
    <section className="container section">
      <div className="breadcrumbs">
        <Link href="/">{t("Home")}</Link>
        <ChevronRight size={14} />
        <Link href="/cars">{t("Vehicles")}</Link>
        <ChevronRight size={14} />
        {name}
      </div>
      <div className="detail-grid">
        <div>
          <div className="detail-photo">
            <button
              className="image-open"
              aria-label="Enlarge vehicle photo"
              onClick={() => setLightbox(true)}
            >
              {images[photo] && <img src={images[photo].url} alt={name} />}
            </button>
            <button
              className="gallery-prev icon-button"
              aria-label="Previous photo"
              onClick={() =>
                setPhoto(
                  (photo + images.length - 1) % Math.max(images.length, 1),
                )
              }
            >
              <ChevronLeft />
            </button>
            <button
              className="gallery-next icon-button"
              aria-label="Next photo"
              onClick={() => setPhoto((photo + 1) % Math.max(images.length, 1))}
            >
              <ChevronRight />
            </button>
            <span className="photo-count">
              {photo + 1} / {images.length}
            </span>
          </div>
          <div className="thumbnails">
            {images.map((im: any, i: number) => (
              <button
                aria-label={`Photo ${i + 1}`}
                className={i === photo ? "selected" : ""}
                key={i}
                onClick={() => setPhoto(i)}
              >
                <img src={im.url} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        </div>
        <div className="detail-summary">
          <span className="eyebrow">
            {row.category_id?.toUpperCase()}
            {t("VEHICLE")}
          </span>
          <h1>{name}</h1>
          <p>{c.subtitle}</p>
          <div className="detail-price">
            {c.priceDisplay || "Price on request"}
            <small>{t("EXW Price")}</small>
          </div>
          <div className="summary-specs">
            {[
              ["Year", c.year],
              ["Mileage", c.mileage],
              ["Fuel Type", c.fuel],
              ["Transmission", c.transmission],
              ["Location", c.location],
              ["Body Type", c.category],
            ].map(([k, v]) => (
              <div key={k}>
                <span>{t(k)}</span>
                <strong>{v || "—"}</strong>
              </div>
            ))}
          </div>
          <Link
            className="button full"
            href={`/inquiry?carId=${row.id}&vehicle=${encodeURIComponent(name)}`}
          >
            {t("Place Order")}
            <ArrowRight size={18} />
          </Link>
          <div className="detail-contacts">{contacts}</div>
          <button
            className="text-button"
            onClick={async () => {
              await navigator.clipboard.writeText(location.href);
              setCopied(true);
            }}
          >
            <Copy size={15} />
            {copied ? "Link copied" : "Share vehicle"}
          </button>
        </div>
      </div>
      <nav className="detail-tabs">
        <a href="#overview">{t("Overview")}</a>
        <a href="#configuration">{t("Configuration")}</a>
        <a href="#gallery">{t("Gallery")}</a>
      </nav>
      <section id="overview">
        <h2>{t((naming.productSingular || "Vehicle") + " Overview")}</h2>
        <p>{c.subtitle || name}</p>
        <p>
          {t(
            "Contact our team to confirm availability, vehicle condition and export arrangements.",
          )}
        </p>
      </section>
      <section id="configuration" className="section">
        <h2>{t("Configuration")}</h2>
        <div className="configuration">
          {Object.entries({
            Brand: c.brand,
            Model: c.model,
            Year: c.year,
            Mileage: c.mileage,
            Fuel: c.fuel,
            Transmission: c.transmission,
            Engine: c.engine,
            "Body Type": c.category,
            "Exterior Color": c.color,
            "Interior Color": c.interiorColor,
            "Drive Type": c.driveType,
            Steering: c.steering,
            Displacement: c.displacement,
            "Production Date": c.productionDate,
            "Registration Date": c.registrationDate,
            Location: c.location,
          }).map(([k, v]) => (
            <div key={k}>
              <span>{t(k)}</span>
              <strong>{v || "—"}</strong>
            </div>
          ))}
        </div>
      </section>
      <section id="gallery">
        <div className="section-head">
          <h2>{t((naming.productSingular || "Vehicle") + " Gallery")}</h2>
          <div className="category-tabs">
            {["all", "exterior", "interior"].map((x) => (
              <button
                key={x}
                className={group === x ? "selected" : ""}
                onClick={() => setGroup(x)}
              >
                {t(x)}
              </button>
            ))}
          </div>
        </div>
        <div className="gallery-grid">
          {gallery.map((im: any, i: number) => (
            <button
              className="image-open"
              key={i}
              aria-label={`Enlarge gallery photo ${i + 1}`}
              onClick={() => {
                setPhoto(images.indexOf(im));
                setLightbox(true);
              }}
            >
              <img src={im.url} alt={`${name} ${im.type}`} loading="lazy" />
            </button>
          ))}
        </div>
      </section>
      <section className="section">
        <h2>{t("Inquire About This Vehicle")}</h2>
        <Inquiry initialVehicle={name} carId={row.id} />
      </section>
      {lightbox && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Vehicle photo gallery"
        >
          <button
            autoFocus
            className="icon-button modal-close"
            aria-label="Close gallery"
            onClick={() => setLightbox(false)}
          >
            <X />
          </button>
          <button
            className="icon-button"
            aria-label="Previous image"
            onClick={() =>
              setPhoto((photo + images.length - 1) % images.length)
            }
          >
            <ChevronLeft />
          </button>
          {images[photo] && <img src={images[photo].url} alt={name} />}
          <button
            className="icon-button"
            aria-label="Next image"
            onClick={() => setPhoto((photo + 1) % images.length)}
          >
            <ChevronRight />
          </button>
        </div>
      )}
    </section>
  );
}
function Inquiry({
  initialVehicle = "",
  carId = "",
  initialMessage = "",
}: {
  initialVehicle?: string;
  carId?: string;
  initialMessage?: string;
}) {
  const t = useT();
  const naming = useContext(NamingContext);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  const [success, setSuccess] = useState(false);
  const [key] = useState(() => crypto.randomUUID());
  return (
    <form
      className="inquiry-form"
      data-ready={ready}
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setResult("");
        const form = new FormData(e.currentTarget);
        try {
          const res = await fetch("/api/inquiry", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...Object.fromEntries(form),
              carId,
              idempotencyKey: key,
            }),
          });
          const j = await res.json();
          if (!res.ok) throw Error(j.error);
          setSuccess(true);
          setResult(
            "Thank you! Your inquiry has been received. Our team will contact you shortly.",
          );
        } catch (err) {
          setResult(
            err instanceof Error
              ? err.message
              : "Unable to send. Please try again.",
          );
        } finally {
          setBusy(false);
        }
      }}
    >
      {success ? (
        <div className="success-message" role="status">
          <Check />
          <h3>{t("Inquiry sent")}</h3>
          <p>{t(result)}</p>
        </div>
      ) : (
        <>
          <div className="form-grid">
            <label>
              {t("Your Name")}
              <input disabled={!ready} name="name" maxLength={120} />
            </label>
            <label>
              {t("Email Address *")}
              <input
                disabled={!ready}
                name="email"
                type="email"
                required
                maxLength={254}
              />
            </label>
            <label>
              {t("Phone Number")}
              <input disabled={!ready} name="phone" maxLength={100} />
            </label>
            <label>
              {t("WhatsApp")}
              <input disabled={!ready} name="whatsapp" maxLength={100} />
            </label>
            <label>
              {t(naming.productSingular || "Vehicle")}
              <input
                disabled={!ready}
                name="vehicle"
                defaultValue={initialVehicle}
                maxLength={300}
              />
            </label>
            <label>
              {t("WeChat")}
              <input disabled={!ready} name="wechat" maxLength={100} />
            </label>
          </div>
          <label>
            {t("Your Message *")}
            <textarea
              disabled={!ready}
              name="message"
              defaultValue={initialMessage}
              required
              minLength={10}
              maxLength={5000}
              rows={5}
              placeholder={t(
                "Tell us your preferred model, quantity and destination...",
              )}
            />
          </label>
          <details>
            <summary>{t("Additional information")}</summary>
            <div className="form-grid">
              <label>
                {t("Country")}
                <input disabled={!ready} name="country" maxLength={100} />
              </label>
              <label>
                {t("Company")}
                <input disabled={!ready} name="company" maxLength={150} />
              </label>
              <label>
                {t("Budget")}
                <input disabled={!ready} name="budget" maxLength={100} />
              </label>
            </div>
          </details>
          <label className="honeypot" aria-hidden>
            {t("Website")}
            <input
              disabled={!ready}
              name="website"
              tabIndex={-1}
              autoComplete="off"
            />
          </label>
          <p className="muted">
            {t("By submitting, you agree to our")}
            <Link href="/privacy">{t("Privacy Policy")}</Link>.
          </p>
          {result && (
            <p className="error" role="alert">
              {result}
            </p>
          )}
          <button className="button" disabled={busy || !ready}>
            {t(busy ? "Sending…" : "Send Inquiry")}
            <ArrowRight size={17} />
          </button>
        </>
      )}
    </form>
  );
}
