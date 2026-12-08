import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const ALLOWED_HOSTS = [
  "replicate.delivery",
  "pbxt.replicate.delivery",
  "storage.googleapis.com",
  "images.unsplash.com",
];

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const targetUrl = (searchParams.get("url") || "").trim();
    if (!targetUrl || !targetUrl.startsWith("https://")) {
      return NextResponse.json({ error: "URL inválida" }, { status: 400 });
    }

    const parsed = new URL(targetUrl);
    const isAllowed = ALLOWED_HOSTS.some(
      (h) => parsed.hostname === h || parsed.hostname.endsWith(`.${h}`)
    );
    if (!isAllowed) {
      return NextResponse.json({ error: "Dominio no permitido" }, { status: 403 });
    }

    const upstream = await fetch(targetUrl);
    if (!upstream.ok) {
      return NextResponse.json(
        { error: `Error upstream (${upstream.status})` },
        { status: upstream.status }
      );
    }

    const contentType =
      upstream.headers.get("content-type") || "application/octet-stream";
    const buffer = await upstream.arrayBuffer();

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=3600",
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Error proxy media" },
      { status: 500 }
    );
  }
}
