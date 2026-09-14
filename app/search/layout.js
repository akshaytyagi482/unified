// The search page is a client component, so its metadata lives here.
export const metadata = {
  title: "Search",
  description: "Search videos, channels, clubs and people on YouToo.",
  alternates: { canonical: "/search" },
  robots: { index: false, follow: false },
};

export default function SearchLayout({ children }) {
  return children;
}
