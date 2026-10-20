// The search page is a client component, so its metadata lives here.
export const metadata = {
  title: "Search",
  description: "Search videos, channels, communities and people on YouToo.",
  alternates: { canonical: "/search" },
  robots: { index: false, follow: true },
};

export default function SearchLayout({ children }) {
  return children;
}
