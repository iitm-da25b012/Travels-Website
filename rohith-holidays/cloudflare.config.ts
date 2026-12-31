import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "travels-website",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-13",
    compatibilityFlags: ["nodejs_compat", "nodejs_compat_populate_process_env"],
    observability: {
      enabled: true,
    },
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      ADMIN_EMAIL: bindings.text("tejuramesh0906@gmail.com"),
      NEXT_PUBLIC_SITE_URL: bindings.text(
        "https://rohith-holidays.your-subdomain.workers.dev"
      ),
      NEXT_PUBLIC_SUPABASE_ANON_KEY: bindings.text(
        "sb_publishable_Byc-wzxv_Ei6wMr6BTqfXg_uQjpkuoc"
      ),
      NEXT_PUBLIC_SUPABASE_URL: bindings.text(
        "https://ggudbovowgisrwhsgity.supabase.co"
      ),
    },
  }),
});
