// import axios from "axios";

// const axiosClient = axios.create({
//   baseURL: "http://localhost:8081/api",
//   headers: {
//     "Content-Type": "application/json",
//   },
// });

// export const BACKEND_ORIGIN = (() => {
//   const base = axiosClient.defaults.baseURL || "";
//   if (/^https?:\/\//i.test(base)) {
//     try {
//       return new URL(base).origin;
//     } catch {
//       return "";
//     }
//   }
//   return "";
// })();

// export function resolveImageUrl(rawUrl) {
//   if (typeof rawUrl !== "string") return "";
//   const trimmed = rawUrl.trim();
//   if (!trimmed || trimmed === "null" || trimmed === "undefined") return "";
//   if (/^[a-zA-Z]:[\\/]/.test(trimmed) || trimmed.startsWith("file://")) {
//     return "";
//   }
//   if (/^(data:image\/|blob:)/i.test(trimmed)) return trimmed;

//   if (/^https?:\/\//i.test(trimmed)) {
//     if (typeof window !== "undefined" && BACKEND_ORIGIN) {
//       try {
//         const parsed = new URL(trimmed);
//         if (
//           parsed.origin === window.location.origin &&
//           parsed.pathname.startsWith("/uploads/")
//         ) {
//           return `${BACKEND_ORIGIN}${parsed.pathname}${parsed.search}`;
//         }
//       } catch {
//         // Giữ nguyên URL gốc nếu không parse được
//       }
//     }
//     return trimmed;
//   }

//   const normalized = trimmed.replace(/\\/g, "/");
//   if (normalized.startsWith("/uploads/") || normalized.startsWith("/api/")) {
//     return `${BACKEND_ORIGIN}${normalized}`;
//   }
//   if (normalized.startsWith("uploads/") || normalized.startsWith("api/")) {
//     return `${BACKEND_ORIGIN}/${normalized}`;
//   }
//   return normalized.startsWith("/") ? normalized : `/${normalized}`;
// }

// const PUBLIC_PREFIXES = ["/storefront", "/public", "/auth"];

// axiosClient.interceptors.request.use((config) => {
//   const url = config.url || "";
//   const isPublicEndpoint = PUBLIC_PREFIXES.some((prefix) =>
//     url.startsWith(prefix),
//   );

//   // Để trình duyệt tự set Content-Type kèm boundary khi gửi FormData (upload ảnh)
//   if (config.data instanceof FormData && config.headers) {
//     if (typeof config.headers.delete === "function") {
//       config.headers.delete("Content-Type");
//     } else {
//       delete config.headers["Content-Type"];
//     }
//   }

//   const rawToken = localStorage.getItem("flower_token");
//   const token = rawToken
//     ? rawToken
//         .trim()
//         .replace(/^"|"$/g, "")
//         .replace(/^Bearer\s+/i, "")
//     : "";

//   if (token && token !== "null" && token !== "undefined" && !isPublicEndpoint) {
//     config.headers.Authorization = `Bearer ${token}`;
//   }

//   return config;
// });

// axiosClient.interceptors.response.use(
//   (response) => response,
//   (error) => {
//     const status = error.response?.status;
//     const url = error.config?.url || "";
//     const isPublicEndpoint = PUBLIC_PREFIXES.some((prefix) =>
//       url.startsWith(prefix),
//     );

//     // Nếu token cũ hết hạn hoặc không hợp lệ gây 401, xóa đồng bộ cả token lẫn thông tin user
//     // if (status === 401 && !isPublicEndpoint) {
//     //   localStorage.removeItem('flower_token');
//     //   localStorage.removeItem('flower_user');
//     //   if (!window.location.pathname.startsWith('/login')) {
//     //     window.location.href = '/login';
//     //   }
//     // }
//     if (status === 401 && !isPublicEndpoint) {
//       console.error(
//         "401 DEBUG:",
//         url,
//         error.response?.data,
//         "| hasToken:",
//         Boolean(localStorage.getItem("flower_token")),
//       );
//     }
//     return Promise.reject(error);
//   },
// );

// export default axiosClient;

import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8081/api";

const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

axiosClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token"); // đổi nếu Key trong Local Storage khác
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default axiosClient;