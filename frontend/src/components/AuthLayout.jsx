import { Link } from "react-router-dom";

const BRAND = "URBAN COUTURE"; // change to "VELOUR" if you keep the images as they are

export default function AuthLayout({ image, imageAlt, title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Image panel: hidden on phones, sticky on desktop so it stays put while the form scrolls */}
      <div className="hidden self-start lg:sticky lg:top-0 lg:block lg:h-screen">
        <img src={image} alt={imageAlt} className="h-full w-full object-cover" />
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center bg-stone-50 px-6 py-8">
        <div className="w-full max-w-md">
          <Link to="/" className="font-display text-xl tracking-[0.25em] text-stone-900">
            {BRAND}
          </Link>

          <h1 className="mt-10 font-display text-4xl text-stone-900">{title}</h1>
          <p className="mt-2 text-sm text-stone-500">{subtitle}</p>

          {children}

          <p className="mt-8 text-sm text-stone-600">{footer}</p>
        </div>
      </div>
    </div>
  );
}