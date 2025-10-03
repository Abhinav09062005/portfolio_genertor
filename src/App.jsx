import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { BrowserRouter, Routes, Route, Link, useNavigate, useLocation } from "react-router-dom";

/**
 * GROUP-2 : Portfolio Builder — Single-file React App
 * - React + React Router DOM
 * - Tailwind CSS utility classes
 * - useState + useEffect throughout
 * - Editor page (form + sidebar)
 * - Preview page (two-column, live updates)
 * - Section toggles, theme (color+font), image upload
 * - Save as PDF (via print dialog) & shareable link (state encoded in URL)
 */

/***** THEME / CONTEXT *****/
const defaultState = {
  profile: {
    name: "",
    title: "",
    summary: "",
    email: "",
    phone: "",
    location: "",
    website: "",
    avatar: "", // data URL
  },
  skills: ["JavaScript", "React", "Tailwind CSS"],
  experience: [
    { company: "Acme Corp", role: "Frontend Developer", period: "2023–Present", details: "Building modern UI with React and Tailwind." },
  ],
  projects: [
    { name: "Portfolio Builder", link: "", tech: "React, Tailwind", blurb: "Interactive resume/portfolio editor with live preview." },
  ],
  certifications: ["AWS Cloud Practitioner", "Scrum Master"],
  social: {
    github: "",
    linkedin: "",
    twitter: "",
  },
  sections: {
    summary: true,
    skills: true,
    experience: true,
    projects: true,
    certifications: true,
    social: true,
  },
  theme: {
    hue: 212, // blue-ish
    font: "inter",
    density: "normal", // compact | normal | spacious
  },
};

const fonts = {
  inter: "font-sans",
  serif: "font-serif",
  mono: "font-mono",
};

const densities = {
  compact: "leading-tight tracking-tight",
  normal: "leading-normal",
  spacious: "leading-relaxed",
};

const AppContext = createContext(null);
const useApp = () => useContext(AppContext);

function Provider({ children }) {
  const [state, setState] = useState(() => {
    // hydrate from localStorage if available
    try {
      const raw = localStorage.getItem("pb.state");
      return raw ? JSON.parse(raw) : defaultState;
    } catch {
      return defaultState;
    }
  });

  useEffect(() => {
    localStorage.setItem("pb.state", JSON.stringify(state));
  }, [state]);

  // dynamic CSS vars
  const cssVars = useMemo(() => ({
    "--pb-hue": state.theme.hue,
  }), [state.theme.hue]);

  // URL <-> state syncing for share links
  const encodeState = () => {
    try {
      return btoa(unescape(encodeURIComponent(JSON.stringify(state))));
    } catch {
      return "";
    }
  };
  const decodeState = (raw) => {
    try {
      return JSON.parse(decodeURIComponent(escape(atob(raw))));
    } catch {
      return null;
    }
  };

  const importFromUrl = (raw) => {
    const decoded = decodeState(raw);
    if (decoded) setState(decoded);
  };

  const value = { state, setState, encodeState, importFromUrl };

  return (
    <AppContext.Provider value={value}>
      <div style={cssVars} className="min-h-screen bg-neutral-50 text-neutral-900 [--pb:oklch(60%_0.21_var(--pb-hue))]">
        {children}
      </div>
    </AppContext.Provider>
  );
}

/***** UTIL COMPONENTS *****/
const Shell = ({ children }) => (
  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 print:px-0">
    <header className="mb-6 print:hidden">
      <nav className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[--pb] text-white font-bold">PB</span>
          <Link to="/" className="text-lg font-semibold">Portfolio Builder</Link>
        </div>
        <div className="flex gap-2">
          <NavButton to="/edit" label="Editor" />
          <NavButton to="/preview" label="Preview" variant="primary" />
        </div>
      </nav>
    </header>
    {children}
  </div>
);

function NavButton({ to, label, variant = "ghost" }) {
  const base = "px-4 py-2 rounded-xl text-sm border transition hover:shadow";
  const styles =
    variant === "primary"
      ? "bg-[--pb] text-white border-[--pb] hover:brightness-95"
      : "bg-white border-neutral-200 hover:bg-neutral-50";
  return (
    <Link to={to} className={`${base} ${styles}`}>
      {label}
    </Link>
  );
}

const SectionTitle = ({ children }) => (
  <h2 className="text-base font-semibold text-neutral-700 mt-6 mb-2">{children}</h2>
);

/***** EDITOR PAGE *****/
function EditorPage() {
  const { state, setState, encodeState } = useApp();
  const nav = useNavigate();
  const [split, setSplit] = useState(true); // side-by-side live preview

  const onAvatar = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setState((s) => ({ ...s, profile: { ...s.profile, avatar: reader.result } }));
    };
    reader.readAsDataURL(file);
  };

  const update = (path, value) => {
    setState((s) => {
      const clone = structuredClone(s);
      // simple dot-path setter
      const keys = path.split(".");
      let cur = clone;
      for (let i = 0; i < keys.length - 1; i++) cur = cur[keys[i]];
      cur[keys.at(-1)] = value;
      return clone;
    });
  };

  const addItem = (key, empty) => setState((s) => ({ ...s, [key]: [...s[key], empty] }));
  const removeItem = (key, idx) => setState((s) => ({ ...s, [key]: s[key].filter((_, i) => i !== idx) }));

  const share = () => {
    const data = encodeState();
    const url = `${location.origin}${location.pathname}#/preview?data=${data}`;
    navigator.clipboard?.writeText(url);
    alert("Shareable preview link copied to clipboard!\n\n" + url);
  };

  return (
    <Shell>
      <div className={`grid ${split ? "lg:grid-cols-2" : "grid-cols-1"} gap-6`}>
        <div className="bg-white rounded-2xl shadow-sm border border-neutral-200 p-4">
          <div className="flex items-center justify-between gap-4 mb-3">
            <h1 className="text-xl font-semibold">Editor</h1>
            <div className="flex items-center gap-2">
              <button onClick={() => setSplit(!split)} className="px-3 py-1.5 rounded-lg text-sm border bg-white hover:bg-neutral-50">{split ? "Single View" : "Split View"}</button>
              <button onClick={() => window.print()} className="px-3 py-1.5 rounded-lg text-sm border bg-white hover:bg-neutral-50">Save as PDF</button>
              <button onClick={share} className="px-3 py-1.5 rounded-lg text-sm border bg-white hover:bg-neutral-50">Share Link</button>
              <button onClick={() => nav("/preview")} className="px-3 py-1.5 rounded-lg text-sm bg-[--pb] text-white border border-[--pb] hover:brightness-95">Open Preview</button>
            </div>
          </div>

          {/* FORM */}
          <SectionTitle>Profile</SectionTitle>
          <div className="grid sm:grid-cols-2 gap-3">
            <Text label="Name" value={state.profile.name} onChange={(v) => update("profile.name", v)} />
            <Text label="Title" value={state.profile.title} onChange={(v) => update("profile.title", v)} />
            <Text label="Email" value={state.profile.email} onChange={(v) => update("profile.email", v)} />
            <Text label="Phone" value={state.profile.phone} onChange={(v) => update("profile.phone", v)} />
            <Text label="Location" value={state.profile.location} onChange={(v) => update("profile.location", v)} />
            <Text label="Website" value={state.profile.website} onChange={(v) => update("profile.website", v)} />
            <div className="col-span-full">
              <label className="text-sm text-neutral-700">Summary</label>
              <textarea value={state.profile.summary} onChange={(e) => update("profile.summary", e.target.value)} className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[--pb]" rows={3} placeholder="A short professional summary..." />
            </div>
            <div className="col-span-full">
              <label className="text-sm text-neutral-700">Profile Picture</label>
              <input type="file" accept="image/*" onChange={onAvatar} className="mt-1 block w-full text-sm" />
            </div>
          </div>

          <SectionTitle>Skills</SectionTitle>
          <TagEditor tags={state.skills} onChange={(tags) => setState((s) => ({ ...s, skills: tags }))} />

          <SectionTitle>Experience</SectionTitle>
          <ListEditor
            items={state.experience}
            render={(item, idx, setItem) => (
              <div className="grid sm:grid-cols-2 gap-3">
                <Text label="Company" value={item.company} onChange={(v) => setItem({ ...item, company: v })} />
                <Text label="Role" value={item.role} onChange={(v) => setItem({ ...item, role: v })} />
                <Text label="Period" value={item.period} onChange={(v) => setItem({ ...item, period: v })} />
                <div className="sm:col-span-2">
                  <Text label="Details" value={item.details} onChange={(v) => setItem({ ...item, details: v })} multiline />
                </div>
              </div>
            )}
            onAdd={() => addItem("experience", { company: "", role: "", period: "", details: "" })}
            onRemove={(i) => removeItem("experience", i)}
          />

          <SectionTitle>Projects</SectionTitle>
          <ListEditor
            items={state.projects}
            render={(item, idx, setItem) => (
              <div className="grid sm:grid-cols-2 gap-3">
                <Text label="Name" value={item.name} onChange={(v) => setItem({ ...item, name: v })} />
                <Text label="Link" value={item.link} onChange={(v) => setItem({ ...item, link: v })} />
                <Text label="Tech" value={item.tech} onChange={(v) => setItem({ ...item, tech: v })} />
                <div className="sm:col-span-2">
                  <Text label="Blurb" value={item.blurb} onChange={(v) => setItem({ ...item, blurb: v })} multiline />
                </div>
              </div>
            )}
            onAdd={() => addItem("projects", { name: "", link: "", tech: "", blurb: "" })}
            onRemove={(i) => removeItem("projects", i)}
          />

          <SectionTitle>Certifications</SectionTitle>
          <TagEditor tags={state.certifications} onChange={(tags) => setState((s) => ({ ...s, certifications: tags }))} placeholder="Add a certification and press Enter" />

          <SectionTitle>Social Links</SectionTitle>
          <div className="grid sm:grid-cols-3 gap-3">
            <Text label="GitHub" value={state.social.github} onChange={(v) => update("social.github", v)} placeholder="https://github.com/username" />
            <Text label="LinkedIn" value={state.social.linkedin} onChange={(v) => update("social.linkedin", v)} placeholder="https://linkedin.com/in/username" />
            <Text label="Twitter/X" value={state.social.twitter} onChange={(v) => update("social.twitter", v)} placeholder="https://x.com/username" />
          </div>
        </div>

        {/* SIDEBAR + LIVE PREVIEW */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-neutral-200 p-4">
            <h3 className="text-lg font-semibold mb-3">Sections & Theme</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              {/* Section toggles */}
              <div>
                <p className="text-sm font-medium text-neutral-700 mb-2">Toggle Sections</p>
                <div className="space-y-2">
                  {Object.entries(state.sections).map(([key, val]) => (
                    <ToggleRow
                      key={key}
                      label={capitalize(key)}
                      enabled={val}
                      onChange={(v) => setState((s) => ({ ...s, sections: { ...s.sections, [key]: v } }))}
                    />
                  ))}
                </div>
              </div>

              {/* Theme */}
              <div>
                <p className="text-sm font-medium text-neutral-700 mb-2">Theme</p>
                <div className="space-y-3">
                  <label className="text-sm text-neutral-700">Accent Hue: <span className="font-semibold" style={{ color: `oklch(60% 0.21 ${state.theme.hue})` }}>{state.theme.hue}</span></label>
                  <input type="range" min={0} max={360} value={state.theme.hue} onChange={(e) => setState((s) => ({ ...s, theme: { ...s.theme, hue: Number(e.target.value) } }))} className="w-full" />
                  <div className="grid grid-cols-3 gap-2">
                    <Select label="Font" value={state.theme.font} onChange={(v) => setState((s) => ({ ...s, theme: { ...s.theme, font: v } }))} options={[{value:"inter",label:"Sans"},{value:"serif",label:"Serif"},{value:"mono",label:"Mono"}]} />
                    <Select label="Density" value={state.theme.density} onChange={(v) => setState((s) => ({ ...s, theme: { ...s.theme, density: v } }))} options={[{value:"compact",label:"Compact"},{value:"normal",label:"Normal"},{value:"spacious",label:"Spacious"}]} />
                    <button onClick={() => setState(defaultState)} className="self-end px-3 py-2 rounded-xl text-sm border bg-white hover:bg-neutral-50">Reset</button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {split && (
            <div className="bg-white rounded-2xl shadow-sm border border-neutral-200 p-4">
              <h3 className="text-lg font-semibold mb-3">Live Preview</h3>
              <PortfolioPreview embedded />
            </div>
          )}
        </div>
      </div>
    </Shell>
  );
}

/***** PREVIEW PAGE *****/
function useQuery() {
  const { search } = useLocation();
  return useMemo(() => new URLSearchParams(search), [search]);
}

function PreviewPage() {
  const { importFromUrl } = useApp();
  const q = useQuery();

  useEffect(() => {
    const data = q.get("data");
    if (data) importFromUrl(data);
  }, [q]);

  return (
    <Shell>
      <div className="bg-white border border-neutral-200 rounded-2xl shadow-sm p-2 sm:p-6">
        <PortfolioPreview />
      </div>
    </Shell>
  );
}

function Pill({ children }) {
  return <span className="inline-block rounded-full border border-neutral-300 px-3 py-1 text-xs">{children}</span>;
}

function PortfolioPreview({ embedded = false }) {
  const { state } = useApp();
  const { profile, skills, experience, projects, certifications, social, sections, theme } = state;
  const font = fonts[theme.font] || fonts.inter;
  const spacing = densities[theme.density] || densities.normal;

  return (
    <div className={`${font} ${spacing} print:bg-white`}>
      <div className={`grid grid-cols-1 lg:grid-cols-3 gap-6 ${embedded ? "" : "print:gap-3"}`}>
        {/* LEFT COLUMN */}
        <aside className="lg:col-span-1 space-y-4">
          <div className="flex items-center gap-4">
            <div className="h-24 w-24 rounded-2xl bg-neutral-100 overflow-hidden border border-neutral-200">
              {profile.avatar ? (
                <img src={profile.avatar} alt="avatar" className="h-full w-full object-cover" />
              ) : (
                <div className="h-full w-full grid place-content-center text-neutral-400 text-xs">No Image</div>
              )}
            </div>
            <div>
              <h1 className="text-2xl font-bold">{profile.name || "Your Name"}</h1>
              <p className="text-sm text-neutral-600">{profile.title || "Your Title"}</p>
            </div>
          </div>

          <div className="border-t border-neutral-200 pt-3">
            <p className="text-sm"><strong className="text-neutral-700">Email:</strong> {profile.email || "—"}</p>
            <p className="text-sm"><strong className="text-neutral-700">Phone:</strong> {profile.phone || "—"}</p>
            <p className="text-sm"><strong className="text-neutral-700">Location:</strong> {profile.location || "—"}</p>
            {profile.website && (
              <p className="text-sm truncate"><strong className="text-neutral-700">Website:</strong> <a className="underline" href={profile.website}>{profile.website}</a></p>
            )}
          </div>

          {sections.social && (social.github || social.linkedin || social.twitter) && (
            <div>
              <h3 className="text-sm font-semibold text-neutral-700 mb-1">Social</h3>
              <div className="flex flex-wrap gap-2">
                {social.github && <Pill>GitHub: {social.github}</Pill>}
                {social.linkedin && <Pill>LinkedIn: {social.linkedin}</Pill>}
                {social.twitter && <Pill>Twitter: {social.twitter}</Pill>}
              </div>
            </div>
          )}
        </aside>

        {/* RIGHT COLUMN */}
        <main className="lg:col-span-2 space-y-6">
          {sections.summary && profile.summary && (
            <section>
              <h3 className="text-sm font-semibold text-neutral-700 mb-1">Summary</h3>
              <div className="rounded-xl border border-neutral-200 p-4 bg-neutral-50/60">{profile.summary}</div>
            </section>
          )}

          {sections.skills && skills?.length > 0 && (
            <section>
              <h3 className="text-sm font-semibold text-neutral-700 mb-2">Skills</h3>
              <div className="flex flex-wrap gap-2">
                {skills.map((s, i) => (
                  <span key={i} className="px-3 py-1 rounded-full text-xs border border-neutral-200 bg-white">{s}</span>
                ))}
              </div>
            </section>
          )}

          {sections.experience && experience?.length > 0 && (
            <section>
              <h3 className="text-sm font-semibold text-neutral-700 mb-2">Experience</h3>
              <div className="space-y-3">
                {experience.map((e, i) => (
                  <div key={i} className="rounded-xl border border-neutral-200 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-medium">{e.role || "Role"} • <span className="text-[--pb]">{e.company || "Company"}</span></p>
                      <span className="text-xs text-neutral-500">{e.period || "—"}</span>
                    </div>
                    {e.details && <p className="text-sm mt-1 text-neutral-700">{e.details}</p>}
                  </div>
                ))}
              </div>
            </section>
          )}

          {sections.projects && projects?.length > 0 && (
            <section>
              <h3 className="text-sm font-semibold text-neutral-700 mb-2">Projects</h3>
              <div className="space-y-3">
                {projects.map((p, i) => (
                  <div key={i} className="rounded-xl border border-neutral-200 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-medium">{p.name || "Project"}</p>
                      {p.link && (
                        <a href={p.link} className="text-xs underline" target="_blank" rel="noreferrer">{p.link}</a>
                      )}
                    </div>
                    {(p.tech || p.blurb) && (
                      <p className="text-sm mt-1 text-neutral-700">{[p.tech, p.blurb].filter(Boolean).join(" — ")}</p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {sections.certifications && certifications?.length > 0 && (
            <section>
              <h3 className="text-sm font-semibold text-neutral-700 mb-2">Certifications</h3>
              <ul className="list-disc pl-5 text-sm text-neutral-800">
                {certifications.map((c, i) => <li key={i}>{c}</li>)}
              </ul>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}

/***** SMALL INPUT COMPONENTS *****/
function Text({ label, value, onChange, placeholder = "", multiline = false }) {
  return (
    <label className="block">
      <span className="text-sm text-neutral-700">{label}</span>
      {multiline ? (
        <textarea value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[--pb]" rows={3} />
      ) : (
        <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[--pb]" />
      )}
    </label>
  );
}

function Select({ label, value, onChange, options }) {
  return (
    <label className="block">
      <span className="text-sm text-neutral-700">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[--pb]">
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </label>
  );
}

function ToggleRow({ label, enabled, onChange }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm">{label}</span>
      <button
        onClick={() => onChange(!enabled)}
        role="switch"
        aria-checked={enabled}
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition border ${enabled ? "bg-[--pb] border-[--pb]" : "bg-neutral-200 border-neutral-300"}`}
      >
        <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${enabled ? "translate-x-6" : "translate-x-1"}`} />
      </button>
    </div>
  );
}

function TagEditor({ tags, onChange, placeholder = "Add a skill and press Enter" }) {
  const [input, setInput] = useState("");
  const add = () => {
    const t = input.trim();
    if (!t) return;
    onChange([...(tags || []), t]);
    setInput("");
  };
  const remove = (i) => onChange(tags.filter((_, idx) => idx !== i));
  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-2">
        {tags?.map((t, i) => (
          <span key={i} className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs border border-neutral-300 bg-white">
            {t}
            <button onClick={() => remove(i)} className="text-neutral-500 hover:text-neutral-800">×</button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} placeholder={placeholder} className="flex-1 rounded-xl border border-neutral-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[--pb]" />
        <button onClick={add} className="px-3 py-2 rounded-xl text-sm border bg-white hover:bg-neutral-50">Add</button>
      </div>
    </div>
  );
}

function ListEditor({ items, render, onAdd, onRemove }) {
  return (
    <div className="space-y-3">
      {items.map((item, idx) => (
        <div key={idx} className="rounded-2xl border border-neutral-200 p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-neutral-700">Item {idx + 1}</span>
            <button onClick={() => onRemove(idx)} className="px-2 py-1 rounded-lg text-xs border bg-white hover:bg-neutral-50">Remove</button>
          </div>
          {render(item, idx, (updated) => {
            const clone = [...items];
            clone[idx] = updated;
            // parent will handle via setState in onChange wrappers
          })}
        </div>
      ))}
      <button onClick={onAdd} className="px-3 py-2 rounded-xl text-sm border bg-white hover:bg-neutral-50">Add Item</button>
    </div>
  );
}

/***** HELPERS *****/
const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/***** ROUTER WRAPPER *****/
export default function App() {
  return (
    <BrowserRouter>
      <Provider>
        <Routes>
          <Route path="/" element={<EditorPage />} />
          <Route path="/edit" element={<EditorPage />} />
          <Route path="/preview" element={<PreviewPage />} />
        </Routes>
      </Provider>
    </BrowserRouter>
  );
}
