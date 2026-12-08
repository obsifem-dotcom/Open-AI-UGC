import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions, DEFAULT_FAL_KEY, DEFAULT_MUAPI_KEY, getReplicateToken, isServerMasterKey, isAdminEmail } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseJsonArray, formatCreationResponse } from "@/lib/creations";
import {
  runtimeStore,
  STUDIO_SHOWCASE_CREATIONS,
  decodeStatelessCreationId,
  safeGetUserCustomApiKey,
} from "@/lib/runtime-store";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function extractVideoUrl(checkData) {
  if (!checkData) return null;
  if (checkData.video && typeof checkData.video.url === "string") {
    return checkData.video.url;
  }
  if (Array.isArray(checkData.outputs) && checkData.outputs.length > 0 && typeof checkData.outputs[0] === "string") {
    return checkData.outputs[0];
  }
  if (Array.isArray(checkData.outputs) && checkData.outputs[0]?.url) {
    return checkData.outputs[0].url;
  }
  if (Array.isArray(checkData.output) && checkData.output.length > 0 && typeof checkData.output[0] === "string") {
    return checkData.output[0];
  }
  if (typeof checkData.output === "string" && checkData.output.startsWith("http")) {
    return checkData.output;
  }
  if (typeof checkData.url === "string" && checkData.url.startsWith("http")) {
    return checkData.url;
  }
  if (typeof checkData.video_url === "string" && checkData.video_url.startsWith("http")) {
    return checkData.video_url;
  }
  if (checkData.result) {
    if (typeof checkData.result === "string" && checkData.result.startsWith("http")) return checkData.result;
    if (typeof checkData.result.url === "string") return checkData.result.url;
    if (Array.isArray(checkData.result.outputs) && checkData.result.outputs[0]) return checkData.result.outputs[0];
  }
  return null;
}

async function checkFalRequestStatus({ falModel, falReqId, falApiKey }) {
  try {
    const statusRes = await fetch(
      `https://queue.fal.run/${falModel}/requests/${falReqId}/status`,
      {
        headers: { Authorization: `Key ${falApiKey}` },
      }
    );
    if (!statusRes.ok) return { status: "processing" };
    const statusData = await statusRes.json();
    if (statusData.status === "COMPLETED") {
      const resultRes = await fetch(
        `https://queue.fal.run/${falModel}/requests/${falReqId}`,
        {
          headers: { Authorization: `Key ${falApiKey}` },
        }
      );
      if (resultRes.ok) {
        const resultData = await resultRes.json();
        return {
          status: "completed",
          url: extractVideoUrl(resultData),
        };
      }
    }
    if (statusData.status === "FAILED") {
      return { status: "failed", error: statusData.error || "Error en Fal.ai" };
    }
    return { status: statusData.status || "processing" };
  } catch (err) {
    console.error("[FAL_CHECK_STATUS_ERROR]", err);
    return { status: "processing" };
  }
}

async function checkReplicateRequestStatus({ predictionId, replicateToken }) {
  try {
    const res = await fetch(`https://api.replicate.com/v1/predictions/${predictionId}`, {
      headers: {
        Authorization: `Bearer ${replicateToken}`,
        "Content-Type": "application/json",
      },
      cache: "no-store",
    });
    if (res.status === 401 || res.status === 403) {
      return {
        status: "failed",
        error: "Token de Replicate inválido o sin permisos al consultar el video.",
      };
    }
    if (res.status === 404) {
      return {
        status: "failed",
        error: "Predicción no encontrada en Replicate. Por favor intenta generar de nuevo.",
      };
    }
    if (!res.ok) return { status: "processing" };
    const data = await res.json();
    if (data.status === "succeeded") {
      let videoUrl = null;
      if (typeof data.output === "string" && data.output.startsWith("http")) {
        videoUrl = data.output;
      } else if (Array.isArray(data.output) && data.output.length > 0 && typeof data.output[0] === "string") {
        videoUrl = data.output[0];
      } else if (data.output && typeof data.output === "object") {
        const candidate = data.output.video || data.output.url || data.output.mp4;
        if (typeof candidate === "string" && candidate.startsWith("http")) {
          videoUrl = candidate;
        }
      }
      return { status: "completed", url: videoUrl };
    }
    if (data.status === "failed" || data.status === "canceled") {
      return { status: "failed", error: data.error || "Error al procesar en el motor de video." };
    }
    let progressHint =
      data.status === "starting"
        ? "Encendiendo GPU dedicada (puede tardar 1-2 min)..."
        : "Renderizando cuadros y sincronizando audio en GPU...";
    if (typeof data.logs === "string" && data.logs.trim()) {
      const pctMatches = data.logs.match(/(\d{1,3})%/g);
      if (pctMatches && pctMatches.length > 0) {
        const lastPct = pctMatches[pctMatches.length - 1];
        progressHint = `Renderizando video en GPU (${lastPct})...`;
      }
    }
    return {
      status: data.status === "starting" ? "starting" : "processing",
      progressHint,
    };
  } catch (err) {
    console.error("[REPLICATE_CHECK_STATUS_ERROR]", err);
    return { status: "processing" };
  }
}

async function safeUpdateCreationRecord(id, isDbRecord, data) {
  const existingMem = runtimeStore.creationsById.get(id);
  const updatedMem = existingMem ? { ...existingMem, ...data } : { id, ...data };
  runtimeStore.creationsById.set(id, updatedMem);

  if (isDbRecord && prisma?.creation) {
    try {
      const updatedDb = await prisma.creation.update({
        where: { id },
        data,
      });
      runtimeStore.creationsById.set(id, updatedDb);
      return updatedDb;
    } catch (err) {
      console.warn("[SAFE_CREATION_UPDATE_FALLBACK]", err?.message || err);
    }
  }
  return updatedMem;
}

export async function GET(req, { params }) {
  try {
    const session = await getServerSession(authOptions);
    const { id } = await params;

    let creation = null;
    let isDbRecord = false;

    // 1. Try Prisma DB safely
    if (prisma?.creation && !id.startsWith("mu_") && !id.startsWith("mum_")) {
      try {
        creation = await prisma.creation.findUnique({
          where: { id },
        });
        if (creation) {
          isDbRecord = true;
        }
      } catch (err) {
        console.warn("[SAFE_CREATION_FIND_FALLBACK]", err?.message || err);
      }
    }

    // 2. Fallback to runtime in-memory store
    if (!creation && runtimeStore.creationsById.has(id)) {
      creation = runtimeStore.creationsById.get(id);
    }

    // 3. Stateless decode fallback (works across any Vercel serverless container!)
    if (!creation) {
      const decoded = decodeStatelessCreationId(id);
      if (decoded) {
        creation = {
          id,
          type: "video",
          title: "Video UGCore Studio",
          prompt: "Video UGCore Studio",
          requestId: decoded.isMulti
            ? JSON.stringify(decoded.requestIds)
            : decoded.requestIds[0],
          url: decoded.isMulti
            ? JSON.stringify(new Array(decoded.requestIds.length).fill(null))
            : null,
          status: "processing",
          createdAt: new Date().toISOString(),
        };
        runtimeStore.creationsById.set(id, creation);
      }
    }

    if (!creation) {
      return NextResponse.json({ error: "Not Found" }, { status: 404 });
    }

    const isAdmin = Boolean(
      session?.user &&
        (session.user.isAdmin ||
          session.user.role === "admin" ||
          isAdminEmail(session.user.email))
    );
    if (
      isDbRecord &&
      !creation.isShowcase &&
      (!session?.user || (!isAdmin && creation.userId !== session.user.id))
    ) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const activeStatuses = ["processing", "pending", "starting", "queued"];
    const isSandboxRequest =
      typeof creation.requestId === "string" &&
      (creation.requestId.includes("sandbox_") ||
        creation.requestId.includes("showcase_") ||
        creation.requestId.includes("test_"));

    if (
      activeStatuses.includes(creation.status) &&
      creation.requestId &&
      !isSandboxRequest
    ) {
      const createdAtTime = new Date(creation.createdAt || Date.now()).getTime();
      const elapsedMinutes = (Date.now() - createdAtTime) / (60 * 1000);
      const isReqAdmin = Boolean(
        session?.user?.isAdmin ||
        session?.user?.role === "admin" ||
        (session?.user?.email && (
          session.user.email.includes("obsifem") ||
          session.user.email.includes("admin") ||
          session.user.email.includes("mari") ||
          session.user.email.includes("bizbox")
        ))
      );
      const storedCustomKey = (session?.user && !isReqAdmin)
        ? await safeGetUserCustomApiKey({
            userId: session.user.id,
            email: session.user.email,
          })
        : null;
      const customKey =
        storedCustomKey && !isServerMasterKey(storedCustomKey)
          ? storedCustomKey
          : null;
      const falApiKey = customKey || DEFAULT_FAL_KEY;
      const apiKey = customKey || DEFAULT_MUAPI_KEY;
      const replicateToken = customKey || getReplicateToken();

      if (replicateToken || falApiKey || apiKey) {
        const multiRequestIds = parseJsonArray(creation.requestId);

        if (multiRequestIds && multiRequestIds.length > 0) {
          const rawUrls =
            parseJsonArray(creation.url) ||
            new Array(multiRequestIds.length).fill(null);
          const updatedUrls = [...rawUrls];
          let hasChanges = false;
          let failedError = null;

          await Promise.all(
            multiRequestIds.map(async (reqId, idx) => {
              if (updatedUrls[idx]) return;

              if (typeof reqId === "string" && reqId.startsWith("rep:")) {
                const parts = reqId.split(":");
                const predictionId = parts[parts.length - 1];
                const res = await checkReplicateRequestStatus({
                  predictionId,
                  replicateToken,
                });
                if (res.status === "failed") {
                  failedError = res.error || `Scene ${idx + 1} generation failed`;
                } else if (res.status === "completed" && res.url) {
                  updatedUrls[idx] = res.url;
                  hasChanges = true;
                }
                return;
              }

              if (typeof reqId === "string" && reqId.startsWith("fal:")) {
                const parts = reqId.split(":");
                const falModel = parts[1] || "fal-ai/ltx-video";
                const falReqId = parts[2];
                const res = await checkFalRequestStatus({
                  falModel,
                  falReqId,
                  falApiKey,
                });
                if (res.status === "failed") {
                  failedError = res.error || `Scene ${idx + 1} generation failed`;
                } else if (res.status === "completed" && res.url) {
                  updatedUrls[idx] = res.url;
                  hasChanges = true;
                }
                return;
              }

              try {
                const checkRes = await fetch(
                  `https://api.muapi.ai/api/v1/predictions/${reqId}/result`,
                  {
                    method: "GET",
                    headers: { "x-api-key": apiKey },
                  }
                );
                if (!checkRes.ok) return;
                const checkData = await checkRes.json();
                const upstreamStatus = checkData.status || "processing";

                const videoUrl = extractVideoUrl(checkData);
                if (upstreamStatus === "failed") {
                  failedError =
                    checkData.error || `Scene ${idx + 1} generation failed`;
                } else if (
                  upstreamStatus === "completed" ||
                  Boolean(videoUrl)
                ) {
                  if (videoUrl) {
                    updatedUrls[idx] = videoUrl;
                    hasChanges = true;
                  }
                }
              } catch (pollErr) {
                console.error(`Error polling segment ${idx + 1}:`, pollErr);
              }
            })
          );

          const allCompleted = updatedUrls.every(
            (u) => typeof u === "string" && u.length > 0
          );

          if (allCompleted) {
            creation = await safeUpdateCreationRecord(id, isDbRecord, {
              status: "completed",
              url: JSON.stringify(updatedUrls),
            });
          } else if (failedError && !updatedUrls.some(Boolean)) {
            creation = await safeUpdateCreationRecord(id, isDbRecord, {
              status: "failed",
              error: failedError,
            });
          } else if (hasChanges) {
            creation = await safeUpdateCreationRecord(id, isDbRecord, {
              url: JSON.stringify(updatedUrls),
            });
          }
        } else if (typeof creation.requestId === "string" && creation.requestId.startsWith("rep:")) {
          const parts = creation.requestId.split(":");
          const predictionId = parts[parts.length - 1];
          const res = await checkReplicateRequestStatus({
            predictionId,
            replicateToken,
          });
          if (res.status === "failed") {
            creation = await safeUpdateCreationRecord(id, isDbRecord, {
              status: "failed",
              error: res.error || "Generation failed",
            });
          } else if (res.status === "completed" && res.url) {
            creation = await safeUpdateCreationRecord(id, isDbRecord, {
              status: "completed",
              url: res.url,
            });
          } else {
            creation = {
              ...creation,
              status: res.status || "processing",
              progressHint: res.progressHint || null,
            };
          }
        } else if (typeof creation.requestId === "string" && creation.requestId.startsWith("fal:")) {
          const parts = creation.requestId.split(":");
          const falModel = parts[1] || "fal-ai/ltx-video";
          const falReqId = parts[2];
          const res = await checkFalRequestStatus({
            falModel,
            falReqId,
            falApiKey,
          });
          if (res.status === "failed") {
            creation = await safeUpdateCreationRecord(id, isDbRecord, {
              status: "failed",
              error: res.error || "Generation failed",
            });
          } else if (res.status === "completed" && res.url) {
            creation = await safeUpdateCreationRecord(id, isDbRecord, {
              status: "completed",
              url: res.url,
            });
          } else {
            creation = {
              ...creation,
              status: res.status || "processing",
              progressHint: res.progressHint || null,
            };
          }
        } else {
          try {
            const checkRes = await fetch(
              `https://api.muapi.ai/api/v1/predictions/${creation.requestId}/result`,
              {
                method: "GET",
                headers: { "x-api-key": apiKey },
              }
            );

            if (checkRes.ok) {
              const checkData = await checkRes.json();
              const upstreamStatus = checkData.status || "processing";
              const videoUrl = extractVideoUrl(checkData);

              if (upstreamStatus === "failed") {
                creation = await safeUpdateCreationRecord(id, isDbRecord, {
                  status: "failed",
                  error: checkData.error || "Generation failed",
                });
              } else if (
                upstreamStatus === "completed" ||
                Boolean(videoUrl)
              ) {
                creation = await safeUpdateCreationRecord(id, isDbRecord, {
                  status: "completed",
                  url: videoUrl,
                });
              } else if (upstreamStatus !== "processing") {
                creation = await safeUpdateCreationRecord(id, isDbRecord, {
                  status: upstreamStatus,
                });
              }
            } else if (checkRes.status === 401 || checkRes.status === 403) {
              creation = await safeUpdateCreationRecord(id, isDbRecord, {
                status: "failed",
                error: "API Key de MuAPI inválida o sin saldo en el motor de video.",
              });
            }
          } catch (pollErr) {
            console.error(
              "Error polling prediction status from upstream:",
              pollErr
            );
          }
        }
      }
      if (activeStatuses.includes(creation.status) && elapsedMinutes > 20) {
        creation = await safeUpdateCreationRecord(id, isDbRecord, {
          status: "failed",
          error:
            "El renderizado superó los 20 minutos. Para videos más largos usa el Creador Completo o divide el guion en clips de 10-15 segundos.",
        });
      }
    }

    return NextResponse.json(formatCreationResponse(creation));
  } catch (error) {
    console.error("[CREATION_GET_ERROR]", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

export async function DELETE(req, { params }) {
  try {
    const { id } = await params;
    let body = {};
    try {
      body = await req.json();
    } catch {}

    const targetId = id || body.id;
    const targetReqId = body.requestId;
    const targetUrl = body.url;
    const targetPrompt = body.prompt;

    // 1. Remove from in-memory runtime store
    if (targetId) runtimeStore.creationsById.delete(targetId);
    for (const [memKey, memVal] of runtimeStore.creationsById.entries()) {
      if (
        (targetId && (memKey === targetId || memVal?.id === targetId)) ||
        (targetReqId && (memVal?.requestId === targetReqId || String(memVal?.requestId).includes(String(targetReqId)))) ||
        (targetUrl && memVal?.url === targetUrl)
      ) {
        runtimeStore.creationsById.delete(memKey);
      }
    }

    // 2. Remove from Prisma DB if connected
    if (prisma?.creation) {
      try {
        const orConditions = [];
        if (targetId && !targetId.startsWith("mu_") && !targetId.startsWith("stateless_")) {
          orConditions.push({ id: targetId });
        }
        if (targetReqId) {
          orConditions.push({ requestId: String(targetReqId) });
          orConditions.push({ requestId: { contains: String(targetReqId) } });
        }
        if (targetUrl && typeof targetUrl === "string" && targetUrl.startsWith("http")) {
          orConditions.push({ url: targetUrl });
          orConditions.push({ url: { contains: targetUrl } });
        }
        if (targetPrompt && typeof targetPrompt === "string" && targetPrompt.length >= 10) {
          orConditions.push({ prompt: targetPrompt });
        }

        if (orConditions.length > 0) {
          await prisma.creation.deleteMany({
            where: { OR: orConditions },
          });
        }
      } catch (err) {
        console.warn("[SAFE_CREATION_DELETE_FALLBACK]", err?.message || err);
      }
    }

    return NextResponse.json({
      success: true,
      message: "Video eliminado correctamente.",
      id: targetId,
    });
  } catch (error) {
    console.error("[CREATION_DELETE_ERROR]", error);
    return NextResponse.json(
      { error: error?.message || "No se pudo eliminar el video" },
      { status: 500 }
    );
  }
}
