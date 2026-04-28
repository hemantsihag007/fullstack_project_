import { Link } from "react-router-dom";

export default function AwsFooter() {
  const cols = [
    {
      title: "Get Started",
      links: [
        { label: "Sign up", to: "/signup" },
        { label: "Sign in", to: "/login" },
        { label: "Admin console", to: "/admin/login" },
      ],
    },
    {
      title: "Product",
      links: [
        { label: "Features", to: "/#features" },
        { label: "How it works", to: "/#how" },
        { label: "Pricing", to: "/#pricing" },
      ],
    },
    {
      title: "Resources",
      links: [
        { label: "Knowledge Base", to: "/knowledge-base" },
        { label: "Help & Support", to: "/help" },
        { label: "Contact", to: "/help" },
      ],
    },
    {
      title: "Company",
      links: [
        { label: "About", to: "/" },
        { label: "Terms", to: "/" },
        { label: "Privacy", to: "/" },
      ],
    },
  ];

  return (
    <footer className="aws-subbar mt-12 text-white/85">
      <div className="mx-auto grid max-w-[1400px] grid-cols-2 gap-8 px-4 py-10 sm:grid-cols-4">
        {cols.map((c) => (
          <div key={c.title}>
            <h4 className="mb-3 text-sm font-semibold text-white">{c.title}</h4>
            <ul className="space-y-2 text-sm">
              {c.links.map((l) => (
                <li key={l.label}>
                  <Link to={l.to} className="text-white/75 hover:text-white hover:underline">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="aws-topbar">
        <div className="mx-auto flex max-w-[1400px] flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-white/70 sm:flex-row">
          <p>© {new Date().getFullYear()} ServiceOps Lite. All rights reserved.</p>
          <p>Inspired by enterprise console design.</p>
        </div>
      </div>
    </footer>
  );
}
