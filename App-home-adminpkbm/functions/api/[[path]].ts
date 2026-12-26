interface Env { BACKEND_ORIGIN: string; }

export const onRequest: PagesFunction<Env> = async (context) => {
  const origin = context.env.BACKEND_ORIGIN?.replace(/\/$/, "");
  if (!origin) {
    return Response.json({ error: "BACKEND_ORIGIN belum dikonfigurasi di Cloudflare Pages." }, { status: 503 });
  }

  const pathValue = context.params.path;
  const path = Array.isArray(pathValue) ? pathValue.join("/") : (pathValue ?? "");
  const incoming = new URL(context.request.url);
  const target = `${origin}/api/${path}${incoming.search}`;
  const headers = new Headers(context.request.headers);
  headers.delete("host");
  headers.delete("content-length");

  return fetch(target, {
    method: context.request.method,
    headers,
    body: ["GET", "HEAD"].includes(context.request.method) ? undefined : context.request.body,
    redirect: "manual"
  });
};
