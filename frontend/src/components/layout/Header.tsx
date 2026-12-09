
import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";

import {
  ShieldCheck,
  LayoutDashboard,
  Database,
  Menu,
  X,
} from "lucide-react";

const navigationItems = [
  {
    label: "Produktversionen",
    to: "/product-versions",
    end: false,
    icon: LayoutDashboard,
  },
  {
    label: "Datenquellen",
    to: "/data-sources",
    end: false,
    icon: Database,
  },
];

export function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const location = useLocation();

  // Mobiles Menü bei einem Routenwechsel schließen
  useEffect(() => {
    setIsMenuOpen(false);
  }, [location.pathname]);

  // Mobiles Menü mit Escape schließen
  useEffect(() => {
    if (!isMenuOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMenuOpen]);

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-slate-100">

      {/* Skip-Link */}

      <a
        href="#main-content"
        className="
          sr-only
          focus:not-sr-only
          focus:absolute focus:left-4 focus:top-2 focus:z-[60]
          focus:rounded-lg focus:bg-white focus:px-4 focus:py-2
          focus:font-medium focus:text-blue-700 focus:shadow-lg
          focus-visible:outline-none
          focus-visible:ring-2 focus-visible:ring-blue-600
        "
      >
        Zum Inhalt springen
      </a>

      <div className="
        relative  flex h-16 w-full
        items-center justify-between gap-4
        px-4 sm:px-6 lg:px-8
        md:h-24
      ">

        {/* Brand */}

        <NavLink
          to="/"
          onClick={() => setIsMenuOpen(false)}
          aria-label="EOL und OSV Dashboard – Startseite"
          className="
            group flex shrink-0 items-center gap-3
            rounded-lg
            focus-visible:outline-none
            focus-visible:ring-2 focus-visible:ring-blue-600
            focus-visible:ring-offset-2
          "
        >
          <span className="
            flex size-10 items-center justify-center
            rounded-xl bg-blue-600 text-white shadow-sm
            transition-colors group-hover:bg-blue-700
          ">
            <ShieldCheck size={23} aria-hidden="true" />
          </span>

          <span>
            <span className="
              block text-sm font-bold leading-5
              tracking-tight text-slate-900
            ">
              EOL &amp; OSV
            </span>

            <span className="block text-xs text-slate-500">
              Dashboard
            </span>
          </span>
        </NavLink>

        {/* Navigation */}

        <nav
          id="main-navigation"
          aria-label="Hauptnavigation"
          className={`
            ${
              isMenuOpen
                ? "absolute left-0 right-0 top-full mt-2 grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 shadow-lg"
                : "hidden"
            }
            md:static md:ml-auto md:mt-0 md:flex
            md:h-full md:items-stretch md:gap-0
            md:rounded-none md:border-0 md:bg-transparent
            md:p-0 md:shadow-none
          `}
        >
          {navigationItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setIsMenuOpen(false)}
                className={({ isActive }) =>
                  `
                    flex min-h-[88px] w-full flex-col
                    items-center justify-center gap-1.5
                    border-b-[3px] px-4 py-3
                    text-sm transition-colors
                    motion-reduce:transition-none
                    focus-visible:outline-none
                    focus-visible:ring-2
                    focus-visible:ring-blue-600
                    focus-visible:ring-inset

                    md:h-24 md:min-h-0 md:w-auto
                    md:min-w-[124px] md:px-6 md:py-0

                    ${
                      isActive
                        ? "border-blue-600 bg-white text-blue-700"
                        : "border-transparent text-slate-600 hover:bg-white/70 hover:text-blue-700"
                    }
                  `
                }
              >
                <Icon
                  size={21}
                  strokeWidth={1.7}
                  aria-hidden="true"
                />

                <span className="font-medium">
                  {item.label}
                </span>
              </NavLink>
            );
          })}
        </nav>

        {/* Mobile menu toggle */}

        <button
          ref={menuButtonRef}
          type="button"
          onClick={() => setIsMenuOpen((open) => !open)}
          aria-label={
            isMenuOpen
              ? "Navigation schließen"
              : "Navigation öffnen"
          }
          aria-expanded={isMenuOpen}
          aria-controls="main-navigation"
          className="
            inline-flex size-10 shrink-0
            items-center justify-center rounded-lg
            text-slate-600 transition-colors
            hover:bg-white hover:text-slate-900
            focus-visible:outline-none
            focus-visible:ring-2 focus-visible:ring-blue-600
            focus-visible:ring-offset-2
            md:hidden
          "
        >
          {isMenuOpen ? (
            <X size={21} aria-hidden="true" />
          ) : (
            <Menu size={21} aria-hidden="true" />
          )}
        </button>
      </div>
    </header>
  );
}
