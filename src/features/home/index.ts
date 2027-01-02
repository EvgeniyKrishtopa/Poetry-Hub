// Public API of the home feature. Every export reaches server-only code, so a client import fails the build.
export { HomeJoinCta } from "./components/HomeJoinCta/HomeJoinCta";
export { HomeSections } from "./components/HomeSections/HomeSections";
export { getHomePageMetadata } from "./metadata/home-page-metadata";
