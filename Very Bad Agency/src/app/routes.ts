import { createBrowserRouter } from "react-router";
import HeroPageExperiment from "./components/HeroPageExperiment";
import AboutPage from "./pages/AboutPage";
import ServicesPage from "./pages/ServicesPage";
import WorksPage from "./pages/WorksPage";
import ContactPage from "./pages/ContactPage";
import SitemapXML from "./pages/SitemapXML";
import NotFound from "./pages/NotFound";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: HeroPageExperiment,
  },
  {
    path: "/about",
    Component: AboutPage,
  },
  {
    path: "/services",
    Component: ServicesPage,
  },
  {
    path: "/works",
    Component: WorksPage,
  },
  {
    path: "/contact",
    Component: ContactPage,
  },
  {
    path: "/sitemap.xml",
    Component: SitemapXML,
  },
  {
    path: "*",
    Component: NotFound,
  },
]);