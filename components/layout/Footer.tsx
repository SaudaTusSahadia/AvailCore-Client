import Link from "next/link";
import { ArrowUpRight, Mail, MapPin } from "lucide-react";
import { FaFacebookF, FaInstagram, FaLinkedinIn } from "react-icons/fa6";
import { Logo } from "@/components/ui/Logo";

const quickLinks = [
  { label: "Home", href: "/" },
  { label: "Browse services", href: "/services" },
  { label: "How it works", href: "/how-it-works" },
  { label: "Why AvailCore", href: "/why-seatnest" },
  { label: "About AvailCore", href: "/about" },
];

const providerLinks = [
  { label: "Join as a provider", href: "/register" },
  { label: "Provider login", href: "/login" },
  { label: "Help centre", href: "/contact" },
  { label: "Terms of Service", href: "/terms" },
  { label: "Privacy Policy", href: "/privacy" },
];

export default function Footer() {
  return (
    <footer className="relative overflow-hidden bg-[#061326] text-blue-100/80">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-32 size-80 rounded-full bg-blue-500/10 blur-3xl"
      />
      <div className="container-page relative py-12 sm:py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.3fr_.7fr_.8fr_1fr]">
          <div>
            <Logo inverted />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-blue-100/65">
              Trusted local professionals, transparent prices and a booking that actually shows up on time. Home
              services, finally on schedule.
            </p>
            <div className="mt-5 flex gap-2">
              {[
                { Icon: FaFacebookF, label: "Facebook" },
                { Icon: FaInstagram, label: "Instagram" },
                { Icon: FaLinkedinIn, label: "LinkedIn" },
              ].map(({ Icon, label }) => (
                <a
                  key={label}
                  href="#"
                  aria-label={label}
                  className="grid size-9 place-items-center rounded-full border border-white/10 bg-white/5 text-blue-100/80 transition hover:border-blue-300/40 hover:bg-white/10 hover:text-white"
                >
                  <Icon className="size-3.5" aria-hidden />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-[0.8125rem] font-bold tracking-wide text-white">Explore</h3>
            <ul className="mt-4 space-y-3 text-sm">
              {quickLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="transition hover:text-white">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-[0.8125rem] font-bold tracking-wide text-white">For providers</h3>
            <ul className="mt-4 space-y-3 text-sm">
              {providerLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="transition hover:text-white">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-[0.8125rem] font-bold tracking-wide text-white">Get in touch</h3>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 size-4 shrink-0 text-blue-300" aria-hidden />
                <a href="mailto:support@availcore.com" className="transition hover:text-white">
                  support@availcore.com
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 size-4 shrink-0 text-blue-300" aria-hidden />
                <span>Gulshan Avenue, Dhaka 1212, Bangladesh</span>
              </li>
            </ul>
            <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold text-white">
              <Link href="/services" className="inline-flex items-center gap-1.5 transition hover:text-blue-200">
                Book a service
                <ArrowUpRight className="size-4" aria-hidden />
              </Link>
              <Link href="/contact" className="inline-flex items-center gap-1.5 transition hover:text-blue-200">
                Contact us
                <ArrowUpRight className="size-4" aria-hidden />
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-11 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-blue-100/50 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 AvailCore. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link href="/terms" className="transition hover:text-white">
              Terms
            </Link>
            <Link href="/privacy" className="transition hover:text-white">
              Privacy
            </Link>
            <Link href="/contact" className="transition hover:text-white">
              Contact
            </Link>
            <span className="font-mono text-[0.6875rem] uppercase tracking-[0.14em]">Made for everyday homes in Dhaka</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
