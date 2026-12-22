import Link from "next/link";
import { ArrowRight, ShieldCheck, Clock, Star } from "lucide-react";

export default function Hero() {
  return (
    <section className="bg-linear-to-br from-blue-50 via-white to-indigo-50">
      <div className="max-w-7xl mx-auto px-5 md:px-8 py-24 md:py-32">

        <div className="max-w-3xl mx-auto text-center">

          <span className="inline-block px-4 py-2 rounded-full bg-blue-100 text-blue-700 text-sm font-semibold mb-6">
            Your Trusted Home Service Platform
          </span>

          <h1 className="text-4xl md:text-6xl font-bold text-gray-900 leading-tight">
            Find the Right Service.
            <span className="text-blue-700"> Book with Confidence.</span>
          </h1>

          <p className="mt-6 text-gray-600 text-lg leading-relaxed max-w-2xl mx-auto">
            Connect with trusted professionals for your everyday needs.
            Discover quality services and book your next appointment
            with just a few clicks.
          </p>

          <div className="mt-9 flex flex-col sm:flex-row justify-center gap-4">

            <Link
              href="/services"
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-blue-700 text-white rounded-xl font-semibold hover:bg-blue-800 transition"
            >
              Explore Services
              <ArrowRight size={19} />
            </Link>

            <Link
              href="/register"
              className="inline-flex items-center justify-center px-7 py-3.5 border border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition"
            >
              Become a Provider
            </Link>

          </div>

          <div className="mt-14 flex flex-wrap justify-center gap-8 text-sm text-gray-600">

            <div className="flex items-center gap-2">
              <ShieldCheck className="text-blue-700" size={20} />
              Trusted Professionals
            </div>

            <div className="flex items-center gap-2">
              <Clock className="text-blue-700" size={20} />
              Easy Booking
            </div>

            <div className="flex items-center gap-2">
              <Star className="text-blue-700" size={20} />
              Quality Services
            </div>

          </div>
        </div>
      </div>
    </section>
  );
}