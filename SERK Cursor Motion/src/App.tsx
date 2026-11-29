import { useEffect, useRef, useState, type MouseEvent } from "react";

type Page = "home" | "products" | "gallery";

const A = "/assets/";
const images = {
  team: `${A}a185d.png`,
  construction: `${A}f0389.png`,
  pos: `${A}67fc1.png`,
  doctor: `${A}3dcb9.png`,
  reception: `${A}97e24.png`,
  warehouse: `${A}a0aed.png`,
  sculpture: `${A}97604.png`,
  landscape: `${A}5e0d1.png`,
};

function usePointerMotion(rootRef: React.RefObject<HTMLDivElement | null>, motionKey: string) {
  const haloRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const halo = haloRef.current;
    if (!root || !halo) return;

    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const coarse = matchMedia("(pointer: coarse)");
    if (reduced.matches || coarse.matches) return;

    const target = { x: innerWidth / 2, y: innerHeight / 2 };
    const current = { ...target };
    const tiltTarget = { x: 0, y: 0 };
    const tiltCurrent = { x: 0, y: 0 };
    let activeTilt: HTMLElement | null = null;
    let smoothScroll = scrollY;
    let visible = 0;
    let raf = 0;

    const move = (event: PointerEvent) => {
      target.x = event.clientX;
      target.y = event.clientY;
      root.style.setProperty("--pointer-x", `${event.clientX / innerWidth - 0.5}`);
      root.style.setProperty("--pointer-y", `${event.clientY / innerHeight - 0.5}`);
      visible = 1;
      halo.style.opacity = "1";

      const card = (event.target as Element)?.closest<HTMLElement>("[data-depth]");
      const tilt = (event.target as Element)?.closest<HTMLElement>("[data-tilt]");
      if (activeTilt && activeTilt !== tilt) {
        activeTilt.style.setProperty("--rx", "0deg");
        activeTilt.style.setProperty("--ry", "0deg");
      }
      root.querySelectorAll<HTMLElement>("[data-depth]").forEach((item) => {
        if (item !== card) {
          item.style.setProperty("--px", "0px");
          item.style.setProperty("--py", "0px");
        }
      });
      if (card) {
        const rect = card.getBoundingClientRect();
        const depth = Number(card.dataset.depth || 8);
        card.style.setProperty("--px", `${((event.clientX - rect.left) / rect.width - 0.5) * depth}px`);
        card.style.setProperty("--py", `${((event.clientY - rect.top) / rect.height - 0.5) * depth}px`);
      }
      if (tilt) {
        const rect = tilt.getBoundingClientRect();
        activeTilt = tilt;
        tiltTarget.x = ((event.clientY - rect.top) / rect.height - 0.5) * -7;
        tiltTarget.y = ((event.clientX - rect.left) / rect.width - 0.5) * 7;
      } else {
        activeTilt = null;
        tiltTarget.x = 0;
        tiltTarget.y = 0;
      }
    };
    const leave = () => {
      visible = 0;
      halo.style.opacity = "0";
      root.querySelectorAll<HTMLElement>("[data-depth]").forEach((item) => {
        item.style.setProperty("--px", "0px");
        item.style.setProperty("--py", "0px");
      });
      if (activeTilt) {
        activeTilt.style.setProperty("--rx", "0deg");
        activeTilt.style.setProperty("--ry", "0deg");
      }
      activeTilt = null;
      tiltTarget.x = 0;
      tiltTarget.y = 0;
    };
    const tick = () => {
      current.x += (target.x - current.x) * 0.16;
      current.y += (target.y - current.y) * 0.16;
      tiltCurrent.x += (tiltTarget.x - tiltCurrent.x) * 0.12;
      tiltCurrent.y += (tiltTarget.y - tiltCurrent.y) * 0.12;
      smoothScroll += (scrollY - smoothScroll) * 0.08;
      halo.style.transform = `translate3d(${current.x}px, ${current.y}px, 0) translate3d(-50%, -50%, 0) scale(${visible ? 1 : 0.72})`;
      root.style.setProperty("--global-rx", `${(current.y / innerHeight - 0.5) * -8}deg`);
      root.style.setProperty("--global-ry", `${(current.x / innerWidth - 0.5) * 10}deg`);
      if (activeTilt) {
        activeTilt.style.setProperty("--rx", `${tiltCurrent.x}deg`);
        activeTilt.style.setProperty("--ry", `${tiltCurrent.y}deg`);
      }
      root.querySelectorAll<HTMLElement>("[data-float]").forEach((item) => {
        const speed = Number(item.dataset.float || 0.05);
        item.style.setProperty("--scroll-depth", `${smoothScroll * speed}px`);
      });
      raf = requestAnimationFrame(tick);
    };

    root.addEventListener("pointermove", move, { passive: true });
    root.addEventListener("pointerleave", leave);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerleave", leave);
    };
  }, [rootRef, motionKey]);

  return haloRef;
}

function useScrollReveal(rootRef: React.RefObject<HTMLDivElement | null>, motionKey: string) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const items = root.querySelectorAll<HTMLElement>(".motion-reveal");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      items.forEach((item) => item.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => {
        if (entry.isIntersecting) {
          (entry.target as HTMLElement).classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      }),
      { rootMargin: "0px 0px -12% 0px", threshold: 0.08 },
    );
    items.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, [rootRef, motionKey]);
}

function Header({ page, navigate }: { page: Page; navigate: (page: Page) => void }) {
  const link = (target: Page, label: string) => (
    <button className={page === target ? "is-active" : ""} onClick={() => navigate(target)}>
      {label}
    </button>
  );

  return (
    <header className={`site-header ${page === "home" ? "home-header" : ""}`}>
      <div className="utility">
        <span>About Us</span><span>Partners</span>
        {link("gallery", "Gallery")}<span>Insights</span>
        <span className="utility-contact">serktechgroup@gmail.com&nbsp;&nbsp;&nbsp; +251 999 911 192</span>
      </div>
      <div className="nav-shell">
        <button className="brand" onClick={() => navigate("home")} aria-label="SERK home">
          SERK <small>TECHNOLOGIES GROUP</small>
        </button>
        <nav aria-label="Primary navigation">
          {link("home", "Home")}
          {link("products", "Products")}
          <button>Industries</button><button>Services</button><button>Ventures</button>
        </nav>
        <a className="button light" href="mailto:serktechgroup@gmail.com">Discuss your project <span>→</span></a>
      </div>
    </header>
  );
}

function Footer({ navigate }: { navigate: (page: Page) => void }) {
  return (
    <footer>
      <div className="footer-top"><strong>SERK</strong><p>Technology with purpose.<br />Innovation with integrity.</p></div>
      <div className="footer-grid">
        <div><b>VISIT US</b><p>Mekelle, Tigray, Ethiopia<br />Enterprise Technology & Systems</p><a className="social" href="https://linkedin.com" target="_blank" rel="noreferrer">in →</a></div>
        <div><b>EXPLORE</b><button onClick={() => navigate("home")}>Home</button><button onClick={() => navigate("products")}>Products</button><span>Industries</span><span>Services</span></div>
        <div><b>COMPANY</b><span>About Us</span><span>Partners & Clients</span><button onClick={() => navigate("gallery")}>Media Gallery</button><span>Insights</span></div>
        <div><b>PLATFORMS</b><span>Construction & AI Estimator</span><span>Hospital Management System</span><span>Finance & Audit Engine</span><span>Smart Retail & POS</span></div>
      </div>
      <div className="copyright">© 2026 SERK Technologies Group. All rights reserved. · Innovation with Integrity</div>
    </footer>
  );
}

function ArrowButton({ children, light = false }: { children: React.ReactNode; light?: boolean }) {
  return <a className={`button ${light ? "light" : "dark"}`} href="mailto:serktechgroup@gmail.com">{children} <span>→</span></a>;
}

function Home({ navigate }: { navigate: (page: Page) => void }) {
  const platforms = ["Serk Construction", "Serk AI Estimator", "Serk Health OS", "Serk Finance", "Serk POS", "Serk Automation", "Segar Ride", "Segar Express", "Visit Tigray"];
  return (
    <div className="home-motion">
      <section className="hero dark-media">
        <img src={images.team} alt="SERK engineering team collaborating in a technology studio" />
        <div className="scrim" />
        <div className="hero-grid" aria-hidden="true" />
        <div className="hero-object" data-float="-0.035" aria-hidden="true">
          <div className="hero-photo-stack">
            <span className="photo-plane plane-one"><img src={images.construction} alt="" /></span>
            <span className="photo-plane plane-two"><img src={images.doctor} alt="" /></span>
          </div>
          <div className="system-cube">
            <span className="cube-face cube-front">SERK<br /><small>SYSTEMS</small></span>
            <span className="cube-face cube-back">23+<br /><small>PLATFORMS</small></span>
            <span className="cube-face cube-right">BUILD</span>
            <span className="cube-face cube-left">THINK</span>
            <span className="cube-face cube-top">CONNECT</span>
            <span className="cube-face cube-bottom">OPERATE</span>
          </div>
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
        </div>
        <div className="hero-content">
          <span className="eyebrow light-text">01 / CONNECTED BY DESIGN</span>
          <h1 className="title-rise">We engineer<br />the systems behind<br />better business.</h1>
          <div className="hero-support"><b>Enterprise technology. Built for your reality.</b><p>From intelligent construction to connected healthcare.<br />One technology family. A stronger way forward.</p></div>
          <div className="actions"><ArrowButton light>Discuss your project</ArrowButton><button className="button light" onClick={() => navigate("products")}>Explore 23+ platforms <span>→</span></button></div>
        </div>
      </section>
      <div className="sector-strip motion-reveal">{[["CONSTRUCTION", "BOQ & AI Estimator"], ["HEALTHCARE", "Hospital & Clinic OS"], ["ENTERPRISE", "Finance, POS & ERP"]].map(([a,b]) => <div key={a}><span>{a}</span><b>{b} →</b></div>)}</div>
      <section className="clients motion-reveal"><span className="eyebrow">TRUSTED ACROSS INDUSTRIES</span><div>{["Zoscales", "innobiz-K", "HIBRET", "sequa", "TEBITA"].map(x => <strong key={x}>{x}</strong>)}</div></section>
      <section id="about" className="about section-pad motion-reveal">
        <div className="split-title"><span className="eyebrow">01 — ABOUT US</span><h2>We build software<br />that thinks ahead.</h2></div>
        <div className="image-pair"><figure className="depth-media wide" data-depth="18" data-tilt><img src={images.team} alt="Engineering team at work" /></figure><div><p>Complex work deserves intelligent systems. We bring AI, engineering and industry knowledge together to solve the operational challenges that hold businesses back.</p><figure className="depth-media" data-depth="14" data-tilt><img src={images.construction} alt="Engineers reviewing construction plans" /></figure></div></div>
        <div className="about-end"><b>Built in Tigray. Engineered for what comes next.</b><a className="button dark" href="#about">Explore our story →</a></div>
      </section>
      <section className="solutions section-pad motion-reveal">
        <span className="eyebrow light-text">02 — OUR SOLUTIONS</span>
        <div className="split-title"><h2>Not just software.<br />A better way to operate.</h2><p>Purpose-built systems.<br />Connected from day one.</p></div>
        <div className="solution-grid">
          <article className="media-card large depth-media" data-depth="16" data-tilt><img src={images.construction} alt="" /><div className="scrim" /><div><span>01</span><h3>Smart industry<br />platforms</h3><p>Construction, healthcare and the sectors that keep our world moving.</p><button onClick={() => navigate("products")}>Explore platforms →</button></div></article>
          <article className="media-card depth-media" data-depth="12" data-tilt><img src={images.pos} alt="" /><div className="scrim" /><div><span>02</span><h3>Finance, POS<br />& automation</h3><p>Connect your numbers, people and workflows.</p><button onClick={() => navigate("products")}>Explore solutions →</button></div></article>
        </div>
      </section>
      <section className="difference motion-reveal">
        <figure className="depth-media" data-depth="15" data-tilt><img src={images.construction} alt="Commercial construction project" /></figure>
        <div className="section-pad"><span className="eyebrow">03 — THE SERK DIFFERENCE</span><h2>Built around<br />your real world.</h2><div className="pillars">{["AI at the core", "Built for your industry", "One connected family", "Tailored to you"].map((x,i)=><div key={x}><span>0{i+1}</span><b>{x}</b><p>Practical intelligence shaped around the way your work gets done.</p></div>)}</div></div>
      </section>
      <section className="directory section-pad motion-reveal">
        <div><span className="eyebrow">04 — OUR ECOSYSTEM</span><h2>Meet the<br />SERK family.</h2><button className="button dark" onClick={()=>navigate("products")}>View full directory →</button></div>
        <div className="directory-list">{platforms.map((x,i)=><button key={x} onClick={()=>navigate("products")}><span>0{i+1}</span><b>{x}</b><em>→</em></button>)}</div>
      </section>
      <section id="insights" className="insights section-pad motion-reveal">
        <div className="insights-heading"><div><span className="eyebrow">05 — PERSPECTIVES</span><h2>Ideas behind<br />the impact.</h2></div><a className="button light" href="#insights">All insights →</a></div>
        <div className="insights-grid">
          <article className="insight-feature depth-media" data-depth="16" data-tilt>
            <figure><img src={images.construction} alt="Engineers reviewing construction drawings" /></figure>
            <span>ENGINEERING / 6 MIN READ</span>
            <h3>From Drawing to Budget:<br />Inside the Serk AI Estimator</h3>
            <a href="#insights">Read more →</a>
          </article>
          <div className="insight-side">
            <article className="depth-media" data-depth="10" data-tilt><figure><img src={images.doctor} alt="Doctor reviewing a digital patient workstation" /></figure><span>HEALTHCARE / 6 MIN READ</span><h3>The Hospital That<br />Runs on Insight</h3><a href="#insights">Read more →</a></article>
            <article className="depth-media" data-depth="10" data-tilt><figure><img src={images.team} alt="SERK engineering team" /></figure><span>ENTERPRISE / 6 MIN READ</span><h3>Close the Books Faster:<br />What AI Really Changes</h3><a href="#insights">Read more →</a></article>
          </div>
        </div>
      </section>
      <section className="cta motion-reveal"><div><span className="eyebrow">THE NEXT CHAPTER STARTS HERE</span><h2>Let’s build something<br />that works.</h2></div><div><p>Tell us what you’re working on.<br />We’ll help you find a practical way forward.</p><ArrowButton light>Discuss your project</ArrowButton></div></section>
    </div>
  );
}

const productGroups = [
  { id: "sector", index: "01 / 03 PLATFORMS", title: "Sector Intelligence", sub: "Purpose-built for complex industries.", hero: ["Serk Construction", "Bring project costs, site activity and reporting into one view.", images.construction], items: [["Serk AI Estimator","Move from drawings to structured quantities and smarter budgets.",images.construction],["Serk Health OS","Connect clinical care, patient records and hospital operations.",images.doctor]] },
  { id: "ai", index: "02 / 03 PLATFORMS", title: "AI & Security Research", sub: "Building intelligence. Protecting trust.", hero: ["AI Research Lab","Applied research for practical enterprise intelligence.",images.sculpture], items: [["Security Intelligence","Safer infrastructure and resilient digital operations.",images.team],["Enterprise Knowledge AI","Turn internal knowledge into accessible insight.",images.sculpture]] },
  { id: "enterprise", index: "03 / 04 PLATFORMS", title: "Enterprise & Operations", sub: "Make the everyday work better.", hero: ["Serk Finance","Connected finance, reporting and audit-ready workflows.",images.team], items: [["Serk POS","A unified view of sales, stock and customer transactions.",images.pos],["Serk Automation","Make repeatable work faster and more reliable.",images.sculpture],["Enterprise ERP","Operations connected around one source of truth.",images.team]] },
  { id: "core", index: "04 / 02 SOLUTIONS", title: "Core Solutions & Integrations", sub: "The architecture behind connected work.", hero: ["Systems Architecture","Design resilient systems that scale with your organization.",images.sculpture], items: [["Custom Integrations","Connect existing tools without disrupting the work.",images.team]] },
  { id: "ventures", index: "05 / 04 VENTURES", title: "Digital Ventures", sub: "New businesses for a changing region.", hero: ["Segar Ride","Technology for accessible local mobility.",images.landscape], items: [["Segar Express","Smarter last-mile delivery.",images.warehouse],["Visit Tigray","A digital window into place and culture.",images.landscape]] },
];

function Products() {
  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  return (
    <>
      <section className="page-intro section-pad"><span className="eyebrow">HOME / PRODUCTS & PLATFORMS</span><h1 className="title-rise">One family.<br />Extraordinary possibilities.</h1><p>23 platforms, ventures and research initiatives. Find the right starting point for your business.</p></section>
      <nav className="category-nav" aria-label="Product categories">{productGroups.map(g=><button key={g.id} onClick={()=>scrollTo(g.id)}>{g.title} <span>0{g.items.length+1}</span></button>)}</nav>
      {productGroups.map((group, groupIndex) => (
        <section id={group.id} className={`product-group section-pad ${groupIndex % 2 ? "tint" : ""}`} key={group.id}>
          <span className="eyebrow">{group.index}</span><h2>{group.title}</h2><p className="group-sub">{group.sub}</p>
          <div className={`featured-product ${groupIndex % 2 ? "reverse" : ""}`}>
            <figure className="depth-media" data-depth="11"><img src={group.hero[2]} alt="" /></figure>
            <div><span className="eyebrow">PRODUCTION / RESEARCH</span><h3>{group.hero[0]}</h3><p>{group.hero[1]}</p><ArrowButton>Explore the platform</ArrowButton><a href="mailto:serktechgroup@gmail.com">Inquire →</a></div>
          </div>
          <div className="product-rows">{group.items.map(([name,desc,image])=><article key={name}><figure className="depth-media" data-depth="7"><img src={image} alt="" /></figure><div><span>PRODUCTION AVAILABLE</span><h3>{name}</h3><p>{desc}</p></div><ArrowButton>Learn more</ArrowButton></article>)}</div>
        </section>
      ))}
    </>
  );
}

const gallery = [
  ["SERK Headquarters & Reception", images.reception, "gallery-wide"],
  ["Software & AI Engineering Studio", images.team, "gallery-medium"],
  ["Hospital Ward & Clinic Deployment", images.doctor, "gallery-small"],
  ["Active Commercial Construction Site", images.construction, "gallery-full"],
  ["Retail & Hospitality POS Counter", images.pos, "gallery-small"],
  ["Materials Warehouse & Logistics Hub", images.warehouse, "gallery-medium"],
  ["SERK Academy & Workshops", images.team, "gallery-medium"],
  ["Client Summits & Strategic Alliances", images.team, "gallery-small"],
];

function Gallery() {
  return (
    <>
      <section className="page-intro section-pad"><span className="eyebrow">HOME / MEDIA GALLERY</span><h1 className="title-rise">The work. The people.<br />The places behind it.</h1><p>A visual look at the environments, communities and industries that shape our work.</p></section>
      <section className="gallery-grid section-pad">{gallery.map(([title,image,size],i)=><figure className={`${size} depth-media`} data-depth={i%2?8:12} key={title}><div><img src={image} alt={title} /></div><figcaption><span>0{i+1}</span><b>{title}</b></figcaption></figure>)}</section>
      <section className="cta"><div><span className="eyebrow">LET’S BUILD WHAT COMES NEXT</span><h2>A story worth sharing.</h2></div><ArrowButton>Submit media asset</ArrowButton></section>
    </>
  );
}

export default function App() {
  const getPage = (): Page => location.hash === "#products" ? "products" : location.hash === "#gallery" ? "gallery" : "home";
  const [page, setPage] = useState<Page>(getPage);
  const rootRef = useRef<HTMLDivElement>(null);
  const haloRef = usePointerMotion(rootRef, page);
  useScrollReveal(rootRef, page);

  useEffect(() => {
    const update = () => setPage(getPage());
    addEventListener("hashchange", update);
    return () => removeEventListener("hashchange", update);
  }, []);

  const navigate = (next: Page) => {
    if (next === page) return scrollTo({ top: 0, behavior: "smooth" });
    location.hash = next;
    setPage(next);
    scrollTo({ top: 0 });
  };
  const hoverHalo = (event: MouseEvent) => {
    const halo = haloRef.current;
    if (!halo) return;
    halo.classList.toggle("halo-active", Boolean((event.target as Element).closest("a,button")));
  };

  return (
    <div ref={rootRef} className="app" onMouseOver={hoverHalo} onMouseOut={hoverHalo}>
      <div ref={haloRef} className="cursor-halo" aria-hidden="true" />
      <Header page={page} navigate={navigate} />
      <main key={page} className="page-enter">
        {page === "home" ? <Home navigate={navigate} /> : page === "products" ? <Products /> : <Gallery />}
      </main>
      <Footer navigate={navigate} />
    </div>
  );
}
