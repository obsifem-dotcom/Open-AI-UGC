import { NextResponse } from "next/server";
import { getReplicateToken } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(req) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file) {
      return NextResponse.json(
        { error: "No se recibió ningún archivo." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const mimeType = file.type || "image/jpeg";
    const fileName = file.name || `upload-${Date.now()}.jpg`;

    // Para imágenes ya optimizadas (< 1.2 MB), devolver Data URI directo:
    // se ve instantáneamente en <img> sin errores 401 y mantiene /api/generate muy por debajo del límite de 4.5 MB de Vercel.
    if (mimeType.startsWith("image/") && buffer.length <= 1_200_000) {
      const dataUrl = `data:${mimeType};base64,${buffer.toString("base64")}`;
      return NextResponse.json({
        url: dataUrl,
        file_id: `img_${Date.now()}`,
        provider: "inline-optimized",
      });
    }

    // Para audios o archivos más grandes, subir a Replicate Files CDN
    const replicateToken = getReplicateToken();
    if (replicateToken) {
      try {
        const repForm = new FormData();
        const blob = new Blob([buffer], { type: mimeType });
        repForm.append("content", blob, fileName);

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 12000);

        const repRes = await fetch("https://api.replicate.com/v1/files", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${replicateToken}`,
          },
          body: repForm,
          signal: controller.signal,
        });
        clearTimeout(timer);

        if (repRes.ok) {
          const repData = await repRes.json();
          const fileUrl = repData?.urls?.get;
          if (typeof fileUrl === "string" && fileUrl.startsWith("http")) {
            return NextResponse.json({
              url: fileUrl,
              file_id: repData.id || `rep_${Date.now()}`,
              provider: "replicate-files",
            });
          }
        }
      } catch (uploadErr) {
        console.warn("[REPLICATE_UPLOAD_ERROR]", uploadErr?.message || uploadErr);
      }
    }

    const dataUrl = `data:${mimeType};base64,${buffer.toString("base64")}`;
    return NextResponse.json({
      url: dataUrl,
      file_id: `local_${Date.now()}`,
      fallback: true,
    });
  } catch (error) {
    console.error("[UPLOAD_ERROR]", error);
    return NextResponse.json(
      { error: error.message || "Error al subir el archivo" },
      { status: 500 }
    );
  }
}
