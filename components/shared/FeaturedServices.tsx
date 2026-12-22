
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import ServiceCard from "@/components/shared/ServiceCard";

const services = [
  {
    title: "Home Cleaning",
    description: "Professional cleaning services to keep your home fresh and spotless.",
    price: 800,
    category: "Home Care",
    icon: "🧹",
  },
  {
    title: "Plumbing",
    description: "Reliable plumbing solutions for leaks, repairs and installations.",
    price: 500,
    category: "Repair",
    icon: "🔧",
  },
  {
    title: "Electrical Repair",
    description: "Safe and professional electrical maintenance and repair.",
    price: 600,
    category: "Repair",
    icon: "⚡",
  },
  {
    title: "AC Servicing",
    description: "Keep your air conditioner running smoothly with expert care.",
    price: 1000,
    category: "Maintenance",
    icon: "❄️",
  },
  {
    title: "Painting",
    description: "Give your home a fresh look with professional painting.",
    price: 1500,
    category: "Home Improvement",
    icon: "🎨",
  },
  {
    title: "Appliance Repair",
    description: "Get help with everyday household appliance problems.",
    price: 700,
    category: "Repair",
    icon: "🛠️",
  },
];

export default function FeaturedServices() {
  return (
    <section className="py-24 bg-gray-50">
      <div className="max-w-7xl mx-auto px-5 md:px-8">

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-12">

          <div>
            <p className="text-blue-700 font-semibold text-sm">
              WHAT WE OFFER
            </p>

            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mt-3">
              Explore Our Services
            </h2>

            <p className="text-gray-500 mt-3 max-w-xl">
              Find reliable professionals for all your home service needs.
            </p>
          </div>

          <Link
            href="/services"
            className="inline-flex items-center gap-2 text-blue-700 font-semibold hover:gap-3 transition-all"
          >
            View All Services
            <ArrowRight size={18} />
          </Link>

        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((service) => (
            <ServiceCard
              key={service.title}
              {...service}
            />
          ))}
        </div>

      </div>
    </section>
  );
}
