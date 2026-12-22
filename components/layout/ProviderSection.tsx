
import Link from "next/link";
import { ArrowRight, BriefcaseBusiness, CalendarCheck, Wallet } from "lucide-react";

const benefits = [
  {
    icon: BriefcaseBusiness,
    title: "Grow Your Business",
    description: "Reach more customers and expand your service business.",
  },
  {
    icon: CalendarCheck,
    title: "Manage Bookings",
    description: "Keep track of customer requests and manage your schedule.",
  },
  {
    icon: Wallet,
    title: "Earn More",
    description: "Turn your professional skills into new earning opportunities.",
  },
];

export default function ProviderSection() {
  return (
    <section className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-5 md:px-8">

        <div className="bg-blue-700 rounded-3xl p-8 md:p-14 text-white">

          <div className="max-w-2xl">
            <span className="text-blue-200 font-semibold text-sm">
              FOR SERVICE PROVIDERS
            </span>

            <h2 className="text-3xl md:text-5xl font-bold mt-4 leading-tight">
              Turn Your Skills Into Opportunities
            </h2>

            <p className="text-blue-100 mt-5 leading-relaxed">
              Join AvailCore, connect with customers, manage your bookings
              and grow your service business.
            </p>

            <Link
              href="/register"
              className="inline-flex items-center gap-2 mt-8 px-7 py-3.5 bg-white text-blue-700 rounded-xl font-semibold hover:bg-blue-50 transition"
            >
              Join as a Provider
              <ArrowRight size={19} />
            </Link>
          </div>

          <div className="grid md:grid-cols-3 gap-8 mt-14">
            {benefits.map((benefit) => {
              const Icon = benefit.icon;

              return (
                <div key={benefit.title}>
                  <Icon size={30} className="text-blue-200" />

                  <h3 className="font-bold text-lg mt-4">
                    {benefit.title}
                  </h3>

                  <p className="text-blue-100 text-sm mt-2 leading-relaxed">
                    {benefit.description}
                  </p>
                </div>
              );
            })}
          </div>

        </div>
      </div>
    </section>
  );
}
