
import Link from "next/link";
import { FaFacebookF } from "react-icons/fa";
import { FaInstagramSquare } from "react-icons/fa";
import { FaLinkedin } from "react-icons/fa";

export default function Footer() {
  return (
    <footer className="bg-gray-950 text-gray-300">
      <div className="max-w-7xl mx-auto px-5 md:px-8 py-16">

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-10">

          <div>
            <Link href="/" className="text-2xl font-bold text-white">
              AvailCore<span className="text-blue-400">.</span>
            </Link>

            <p className="text-sm text-gray-400 mt-4 leading-relaxed">
              Find trusted professionals and book quality home services
              with confidence.
            </p>

            <div className="flex gap-4 mt-6">
              <FaFacebookF size={19} />
              <FaInstagramSquare size={19} />
              <FaLinkedin size={19} />
            </div>
          </div>

          <div>
            <h3 className="text-white font-semibold mb-5">Quick Links</h3>
            <div className="flex flex-col gap-3 text-sm">
              <Link href="/" className="hover:text-white">Home</Link>
              <Link href="/services" className="hover:text-white">Services</Link>
              <Link href="/about" className="hover:text-white">About Us</Link>
            </div>
          </div>

          <div>
            <h3 className="text-white font-semibold mb-5">For Providers</h3>
            <div className="flex flex-col gap-3 text-sm">
              <Link href="/register" className="hover:text-white">
                Become a Provider
              </Link>
              <Link href="/login" className="hover:text-white">
                Provider Login
              </Link>
            </div>
          </div>

          <div>
            <h3 className="text-white font-semibold mb-5">Contact</h3>
            <div className="flex flex-col gap-3 text-sm text-gray-400">
              <p>Email: support@availcore.com</p>
              <p>Bangladesh</p>
            </div>
          </div>

        </div>

        <div className="border-t border-gray-800 mt-12 pt-7 text-center text-sm text-gray-500">
          © {new Date().getFullYear()} AvailCore. All rights reserved.
        </div>

      </div>
    </footer>
  );
}
