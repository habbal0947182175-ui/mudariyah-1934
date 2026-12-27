import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { TroopEmblem } from './TroopEmblem';

interface PublicHeaderProps {
  troopName: string;
  logoUrl?: string;
  isAdmin: boolean;
  onOpenAdmin: () => void;
}

const NAV_LINKS = [
  { href: '#about', label: 'عن الفوج' },
  { href: '#history', label: 'التاريخ' },
  { href: '#activities', label: 'الأنشطة' },
  { href: '#news', label: 'الأخبار' },
  { href: '#gallery', label: 'المعرض' },
];

export function PublicHeader({ troopName, logoUrl, isAdmin, onOpenAdmin }: PublicHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-[#FFF8EF]/95 backdrop-blur-sm border-b border-[#E4D5C3]">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 h-16 sm:h-20 flex items-center justify-between gap-8">
        {/* Zone 1: Brand mark (single-line) */}
        <a
          href="#top"
          translate="no"
          className="notranslate flex items-center gap-3 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8F1D24]"
        >
          <TroopEmblem logoUrl={logoUrl} size="sm" />
          <span className="font-display text-lg sm:text-xl font-bold text-[#8F1D24] tracking-normal">
            {troopName}
          </span>
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="التنقل الرئيسي"
          className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#422D32]"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#8F1D24] hover:text-[#8F1D24] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8F1D24]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {isAdmin ? (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="hidden sm:inline-flex items-center justify-center px-5 py-2 bg-[#8F1D24] text-[#FFF8EF] text-sm font-medium hover:bg-[#6D1419] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4B2672]"
            >
              لوحة الإدارة
            </button>
          ) : (
            <a
              href="#contact"
              className="hidden sm:inline-flex items-center justify-center px-5 py-2 bg-[#8F1D24] text-[#FFF8EF] text-sm font-medium hover:bg-[#6D1419] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4B2672]"
            >
              تواصل معنا
            </a>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
            aria-expanded={mobileOpen}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 text-[#8F1D24] hover:bg-[#F7EEE2] transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <nav
          aria-label="قائمة الجوال"
          className="lg:hidden bg-[#FFF8EF] border-t border-[#E4D5C3] px-5 py-4"
        >
          <div className="flex flex-col divide-y divide-[#E4D5C3]/70">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="py-3 text-base font-medium text-[#24161A] hover:text-[#8F1D24] transition-colors"
              >
                {item.label}
              </a>
            ))}
            <a
              href="#contact"
              onClick={() => setMobileOpen(false)}
              className="py-3 text-base font-medium text-[#24161A] hover:text-[#8F1D24] transition-colors"
            >
              التواصل
            </a>
            {isAdmin && (
              <div className="pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAdmin();
                  }}
                  className="w-full py-3 bg-[#8F1D24] text-[#FFF8EF] text-sm font-medium hover:bg-[#6D1419] transition-colors cursor-pointer"
                >
                  لوحة الإدارة
                </button>
              </div>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
