import { getStore } from "@netlify/blobs";
export const config = { schedule: "15 * * * *" };
export default async function cleanup() {
  const store = getStore({ name: "tombola-rooms", consistency: "strong" });
  for await (const page of store.list({ paginate: true })) {
    for (let i = 0; i < page.blobs.length; i += 10) {
      await Promise.all(
        page.blobs.slice(i, i + 10).map(async ({ key }) => {
          const metadata = await store.getMetadata(key);
          const expires = metadata?.metadata?.expires;
          if (typeof expires === "number" && expires <= Date.now())
            await store.delete(key);
        }),
      );
    }
  }
}
