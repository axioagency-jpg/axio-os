// ═══════════════════════════════════════════════════════════════
// AXIO OS — Server-Sent Events helper for streaming agent runs
// ═══════════════════════════════════════════════════════════════

export function sseStream(
  producer: (send: (obj: unknown) => void) => Promise<void>,
): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      const send = (obj: unknown) => {
        if (closed) return;
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));
      };
      try {
        await producer(send);
      } catch (e) {
        send({ type: "error", text: (e as Error)?.message || String(e) });
      } finally {
        send({ type: "end" });
        closed = true;
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache, no-transform",
      connection: "keep-alive",
      "x-accel-buffering": "no",
    },
  });
}
