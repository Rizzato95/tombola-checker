export default defineNuxtConfig({
  compatibilityDate: "2025-07-15",
  devtools: { enabled: false },
  ssr: false,
  app: { head: { title: "Tombola Checker", htmlAttrs: { lang: "it" } } },
  css: ["~/assets/main.css"],
  typescript: {
    strict: true,
    tsConfig: { compilerOptions: { noUncheckedIndexedAccess: false } },
  },
});
