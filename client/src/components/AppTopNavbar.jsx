import { useMemo, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import BrandLogo from "./BrandLogo.jsx";
import { Badge, Button } from "./ui.jsx";
import { cls } from "../lib/utils.js";
import { SYSTEM_NAME } from "../lib/appMeta.js";

function getInitials(user) {
  return (user?.fullName || "User")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function pathMatches(to, pathname) {
  return pathname === to || pathname.startsWith(`${to}/`);
}

function NavbarSearch({ query, onQueryChange, results, onSelect, mobile = false }) {
  return (
    <div className={cls("relative", mobile ? "md:hidden" : "hidden md:block md:flex-1 md:px-4 lg:px-8")}>
      <div className="flex w-full items-center gap-3 rounded-full border border-[color:var(--line)] bg-white/86 px-4 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.82)]">
        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">Search</span>
        <input
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Jump to a page"
          className="w-full bg-transparent text-sm text-[color:var(--text)] outline-none placeholder:text-[color:var(--muted)]"
        />
      </div>

      {query.trim() && results.length > 0 ? (
        <div className="absolute left-0 right-0 top-[calc(100%+0.6rem)] z-40 rounded-[24px] border border-[color:var(--line)] bg-white p-3 shadow-[0_20px_40px_rgba(108,138,228,0.16)]">
          <div className="grid gap-2">
            {results.map((item) => (
              <button
                key={item.to}
                type="button"
                onClick={() => onSelect(item.to)}
                className="rounded-[18px] px-4 py-3 text-left transition hover:bg-[color:var(--warm)]"
              >
                <p className="text-sm font-semibold text-slate-900">{item.label}</p>
                <p className="mt-1 text-xs text-slate-500">{item.hint}</p>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default function AppTopNavbar({ user, page, navItems, logout }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");

  const searchItems = useMemo(() => {
    const baseItems = [
      ...navItems,
      { to: "/profile", label: "Profile", hint: "Account details" },
      { to: "/change-password", label: "Change Password", hint: "Security settings" },
    ];

    const seen = new Set();
    const uniqueItems = baseItems.filter((item) => {
      if (!item?.to || seen.has(item.to)) return false;
      seen.add(item.to);
      return true;
    });

    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return [];

    return uniqueItems.filter((item) =>
      [item.label, item.hint, item.to].filter(Boolean).join(" ").toLowerCase().includes(normalizedQuery)
    );
  }, [navItems, query]);

  function handleSelect(to) {
    navigate(to);
    setQuery("");
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[color:var(--line)] bg-[rgba(249,250,251,0.9)] backdrop-blur-xl">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 xl:px-10">
        <div className="flex flex-col gap-3 py-3">
          <div className="flex items-center gap-3">
            <Link to="/dashboard" className="flex min-w-0 items-center gap-3">
              <BrandLogo compact />
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[color:var(--accent-deep)]">
                  {SYSTEM_NAME}
                </p>
                <div className="flex flex-wrap items-center gap-2 text-sm text-[color:var(--muted)]">
                  <span className="font-semibold text-[color:var(--text)]">{page.section}</span>
                  <span className="hidden sm:inline">/</span>
                  <span className="truncate">{page.title}</span>
                </div>
              </div>
            </Link>

            <NavbarSearch
              query={query}
              onQueryChange={setQuery}
              results={searchItems}
              onSelect={handleSelect}
            />

            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMenuOpen((current) => !current)}
                className="inline-flex rounded-full border border-[color:var(--line-strong)] bg-white/86 px-4 py-2 text-sm font-semibold text-[color:var(--text)] transition hover:border-[color:var(--brand)] md:hidden"
              >
                {menuOpen ? "Close" : "Menu"}
              </button>

              <div className="hidden lg:block">
                {user?.role === "PARENT" ? <Badge tone="green">{user?.role}</Badge> : null}
              </div>

              <details className="relative">
                <summary className="list-none cursor-pointer rounded-full border border-[color:var(--line-strong)] bg-white/88 px-3 py-2 shadow-[0_8px_20px_rgba(108,138,228,0.08)] transition hover:border-[color:var(--brand)]">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[color:var(--highlight)] text-sm font-bold text-[color:var(--brand-deep)]">
                      {getInitials(user)}
                    </div>
                    <div className="hidden min-w-0 text-left sm:block">
                      <p className="truncate text-sm font-semibold text-[color:var(--text)]">{user?.fullName}</p>
                      <p className="truncate text-xs text-[color:var(--muted)]">{user?.email}</p>
                    </div>
                  </div>
                </summary>
                <div className="absolute right-0 top-[calc(100%+0.75rem)] z-40 w-72 max-w-[calc(100vw-2rem)] rounded-[24px] border border-[color:var(--line-strong)] bg-white p-4 shadow-[0_20px_40px_rgba(108,138,228,0.14)]">
                  <p className="text-sm font-semibold text-[color:var(--text)]">{user?.fullName}</p>
                  <p className="mt-1 text-xs text-[color:var(--muted)]">{user?.email}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Badge tone="blue">{user?.role}</Badge>
                  </div>
                  <div className="mt-4 grid gap-2">
                    <Link to="/profile">
                      <Button variant="secondary" className="w-full justify-center">
                        My profile
                      </Button>
                    </Link>
                    <Link to="/change-password">
                      <Button variant="secondary" className="w-full justify-center">
                        Change password
                      </Button>
                    </Link>
                    <Button className="w-full justify-center" onClick={logout}>
                      Logout
                    </Button>
                  </div>
                </div>
              </details>
            </div>
          </div>

          <NavbarSearch
            query={query}
            onQueryChange={setQuery}
            results={searchItems}
            onSelect={handleSelect}
            mobile
          />

          <div className={cls(menuOpen ? "block" : "hidden", "md:block")}>
            <nav className="flex gap-2 overflow-x-auto pb-1">
              {navItems.map((item) => {
                const active = pathMatches(item.to, location.pathname);
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={cls(
                      "whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-semibold transition",
                      active
                        ? "bg-white text-slate-900 shadow-[0_8px_20px_rgba(108,138,228,0.12)]"
                        : "text-slate-600 hover:bg-white/80 hover:text-slate-900"
                    )}
                  >
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </div>
      </div>
    </header>
  );
}
