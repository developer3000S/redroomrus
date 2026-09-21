import { trpc } from "@/lib/trpc";
import { UNAUTHED_ERR_MSG } from '@shared/const';
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { httpBatchLink, TRPCClientError } from "@trpc/client";
import { createRoot } from "react-dom/client";
import superjson from "superjson";
import App from "./App";
import { AuthProvider } from "@/contexts/AuthContext";
// Auth handled by in-app AuthModal (no external redirect)
import "./index.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

// No auto-redirect on UNAUTHORIZED — anonymous users stay on the page.
// Auth is handled by the in-app AuthModal when write operations are attempted.
queryClient.getQueryCache().subscribe(event => {
  if (event.type === "updated" && event.action.type === "error") {
    const error = event.query.state.error;
    // Only log non-auth errors to console
    if (error instanceof TRPCClientError && error.message !== UNAUTHED_ERR_MSG) {
      console.warn("[API Query Info]", error.message);
    }
  }
});

queryClient.getMutationCache().subscribe(event => {
  if (event.type === "updated" && event.action.type === "error") {
    const error = event.mutation.state.error;
    if (error instanceof TRPCClientError && error.message !== UNAUTHED_ERR_MSG) {
      console.warn("[API Mutation Info]", error.message);
    }
  }
});

const trpcClient = trpc.createClient({
  links: [
    httpBatchLink({
      url: "/api/trpc",
      transformer: superjson,
      headers() {
        const saToken = sessionStorage.getItem("__sa_token");
        return saToken ? { "x-sa-token": saToken } : {};
      },
      async fetch(input, init) {
        try {
          const res = await globalThis.fetch(input, {
            ...(init ?? {}),
            credentials: "include",
          });
          
          // Handle rate limiting or non-JSON proxy/server responses safely
          const contentType = res.headers.get("content-type") || "";
          if (!res.ok || (!contentType.includes("application/json") && !contentType.includes("superjson"))) {
            const clone = res.clone();
            const text = await clone.text().catch(() => "");
            if (res.status === 429 || text.includes("Rate exceeded") || text.includes("Too Many Requests")) {
              return new Response(JSON.stringify([{
                result: {
                  data: {
                    json: null,
                    meta: { values: [] }
                  }
                },
                error: {
                  message: "Запрос превысил лимит. Пожалуйста, попробуйте позже.",
                  code: -32000,
                  data: { httpStatus: 429 }
                }
              }]), {
                status: 200,
                headers: { 'Content-Type': 'application/json' }
              });
            }
          }
          return res;
        } catch (err: any) {
          // Return clean offline / network failure response
          return new Response(JSON.stringify([{
            error: {
              message: "Ошибка сети или соединения с сервером.",
              code: -32000,
              data: { httpStatus: 503 }
            }
          }]), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      },
    }),
  ],
});

createRoot(document.getElementById("root")!).render(
  <trpc.Provider client={trpcClient} queryClient={queryClient}>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </QueryClientProvider>
  </trpc.Provider>
);
