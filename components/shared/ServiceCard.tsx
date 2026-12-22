
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

type ServiceCardProps = {
  title: string;
  description: string;
  price: number;
  category: string;
  icon: string;
};

export default function ServiceCard({
  title,
  description,
  price,
  category,
  icon,
}: ServiceCardProps) {
  return (
    <div className="bg-white border border-gray-100 rounded-2xl p-6 hover:shadow-lg transition group">

      <div className="w-14 h-14 bg-blue-50 rounded-xl flex items-center justify-center text-3xl">
        {icon}
      </div>

      <p className="text-sm text-blue-700 font-semibold mt-5">
        {category}
      </p>

      <h3 className="text-xl font-bold text-gray-900 mt-2">
        {title}
      </h3>

      <p className="text-gray-500 text-sm mt-3 leading-relaxed">
        {description}
      </p>

      <div className="flex items-center justify-between mt-6 pt-5 border-t border-gray-100">

        <div>
          <p className="text-xs text-gray-400">Starting from</p>
          <p className="text-lg font-bold text-gray-900">
            ৳{price}
          </p>
        </div>

        <Link
          href="/services"
          className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center group-hover:bg-blue-700 group-hover:text-white transition"
          aria-label={`Explore ${title}`}
        >
          <ArrowUpRight size={20} />
        </Link>

      </div>
    </div>
  );
}
