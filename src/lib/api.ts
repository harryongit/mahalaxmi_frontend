import axios, { AxiosError } from "axios";
import {
  getUserToken,
  getAdminToken,
  saveUserSession,
  clearUserSession,
  updateStoredUserDetails,
  notifyUserSessionExpired,
  notifyAdminSessionExpired,
} from "./storage";

export {
  getUserToken,
  getAdminToken,
  saveUserSession,
  clearUserSession,
  updateStoredUserDetails,
  notifyUserSessionExpired,
  notifyAdminSessionExpired,
};

// Production Server API: "https://server.ambabaimahalaxmi.com/api/v1"
// Local Dev API: "http://localhost:8000/api/v1"
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "https://server.ambabaimahalaxmi.com/api/v1";

/**
 * Standard API envelope returned by the backend for every 2xx response:
 *   { success: true, message: string, data: T }
 * and for failures (raised as ApiError):
 *   { success: false, message: string, errors?: any }
 */
export interface ApiEnvelope<T = any> {
  success: boolean;
  message: string;
  data: T;
  errors?: any;
}

/** Normalized error thrown by every API call. `message` is the server's human-readable text. */
export class ApiError extends Error {
  status: number;
  errors?: any;
  constructor(message: string, status: number, errors?: any) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

function normalizeError(err: any): ApiError {
  if (err instanceof ApiError) return err;
  const resp = (err as AxiosError)?.response;
  if (resp) {
    const data: any = resp.data || {};
    const message =
      data?.message ||
      data?.detail ||
      (typeof data === "string" ? data : null) ||
      (err as AxiosError)?.message ||
      "Request failed";
    return new ApiError(message, resp.status, data?.errors);
  }
  if ((err as AxiosError)?.request) {
    return new ApiError("Network error. Please check your connection.", 0);
  }
  return new ApiError(err?.message || "Something went wrong", 0);
}

function isEndpointAdmin(url?: string): boolean {
  if (!url) return false;
  return (
    url.includes("/admin") ||
    url.includes("/enquiries/admin") ||
    url.includes("/devotees")
  );
}

function getAppropriateToken(url?: string): string | null {
  if (typeof window === "undefined") return null;
  const isAdmin =
    isEndpointAdmin(url) ||
    window.location.pathname.startsWith("/admin");
  return isAdmin ? getAdminToken() : getUserToken();
}

function handle401Error(url?: string) {
  if (typeof window === "undefined") return;
  const isAdmin =
    isEndpointAdmin(url) ||
    window.location.pathname.startsWith("/admin");
  if (isAdmin) {
    notifyAdminSessionExpired();
  } else {
    notifyUserSessionExpired();
  }
}

/** Raw client: returns the full envelope; errors become ApiError. */
export const rawClient = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
});

rawClient.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = getAppropriateToken(config.url);
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

rawClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const normErr = normalizeError(error);
    if (normErr.status === 401) {
      handle401Error(error?.config?.url);
    }
    return Promise.reject(normErr);
  }
);

/** Public client: automatically unwraps `data` from the envelope so callers get the payload directly. */
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
});

apiClient.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = getAppropriateToken(config.url);
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => {
    const body = response.data;
    if (body && typeof body === "object" && "success" in body && "data" in body) {
      if (body.data === null || body.data === undefined) {
        response.data = { message: body.message, success: body.success };
      } else if (typeof body.data === "object" && !Array.isArray(body.data)) {
        if (!("message" in body.data) && body.message) {
          body.data.message = body.message;
        }
        if (!("success" in body.data) && "success" in body) {
          body.data.success = body.success;
        }
        response.data = body.data;
      } else {
        response.data = body.data;
      }
    }
    return response;
  },
  (error) => {
    const normErr = normalizeError(error);
    if (normErr.status === 401) {
      handle401Error(error?.config?.url);
    }
    return Promise.reject(normErr);
  }
);

function authHeaders(url?: string): Record<string, string> {
  const token = getAppropriateToken(url);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/**
 * Low-level request. Resolves with the unwrapped `data` payload and rejects with an `ApiError`
 * whose `.message` is the server's personalized message (also available on `.status` / `.errors`).
 */
export async function apiFetch<T>(
  endpoint: string,
  options: { method?: string; body?: any; headers?: any } = {}
): Promise<T> {
  const url = endpoint.startsWith("http") ? endpoint : `${API_BASE_URL}${endpoint}`;
  try {
    const response = await apiClient.request({
      url,
      method: (options.method || "GET") as any,
      data:
        options.body !== undefined
          ? typeof options.body === "string"
            ? JSON.parse(options.body)
            : options.body
          : undefined,
      headers: { ...authHeaders(url), ...options.headers },
    });
    return response.data as T;
  } catch (err: any) {
    if (err?.status === 401) {
      handle401Error(url);
    }
    throw err;
  }
}

/**
 * Request that returns the FULL envelope `{ success, message, data }` so the caller can
 * display the server's personalized success message.
 */
export async function apiRequest<T = any>(
  endpoint: string,
  method: string = "GET",
  body?: any
): Promise<ApiEnvelope<T>> {
  const url = endpoint.startsWith("http") ? endpoint : `${API_BASE_URL}${endpoint}`;
  const response = await rawClient.request({
    url,
    method: method as any,
    data: body,
    headers: authHeaders(url),
  });
  return response.data as ApiEnvelope<T>;
}

export const authApi = {
  requestOtp: (phoneNumber: string) =>
    apiFetch<{ message: string; otp?: string }>('/auth/request-otp', {
      method: 'POST',
      body: { phone_number: phoneNumber },
    }),
  login: async (phoneNumber: string, otp?: string, name?: string) => {
    const payload: any = { phone_number: phoneNumber };
    if (otp && otp.trim()) payload.otp = otp.trim();
    if (name && name.trim()) payload.name = name.trim();

    const data = await apiFetch<{
      message: string;
      user_id?: number | string;
      access_token: string;
      token_type?: string;
      user?: any;
      is_new_user?: boolean;
    }>('/auth/login', {
      method: 'POST',
      body: payload,
    });
    if (typeof window !== "undefined" && data?.access_token) {
      saveUserSession(data.access_token, data.user || { id: data.user_id, mobile: phoneNumber, name });
    }
    return data;
  },
  logout: () => {
    clearUserSession();
  },
};

export const userApi = {
  getMe: () => apiFetch<any>('/users/me'),
  getProfile: () => apiFetch<any>('/users/me'),
  updateMe: async (data: any) => {
    const res = await apiFetch<any>('/users/me', { method: 'PUT', body: data });
    if (res) {
      updateStoredUserDetails(res);
    }
    return res;
  },
  updateProfile: async (data: any) => {
    const res = await apiFetch<any>('/users/me', { method: 'PUT', body: data });
    if (res) {
      updateStoredUserDetails(res);
    }
    return res;
  },
  getStats: () => apiFetch<any>('/users/me/stats'),
};

export const adminUserApi = {
  getUsers: () => apiFetch<any[]>('/devotees'),
  updateStatus: (userId: string, status: string) =>
    apiFetch<any>(`/admin/users/${userId}/status`, {
      method: 'PATCH',
      body: { status },
    }),
};

export const adminDashboardApi = {
  getState: () => apiFetch<any>('/admin/dashboard/state'),
};

export const adminBookingApi = {
  getAllBookings: () => apiFetch<any[]>('/bookings/'),
  updateStatus: (bookingRef: string, status: string) =>
    apiFetch<any>(`/bookings/${bookingRef}/status`, { method: 'PATCH', body: { paymentStatus: status } }),
};

export const bookingApi = {
  createBooking: (payload: any) =>
    apiFetch<any>('/bookings/', { method: 'POST', body: payload }),
  getUserBookings: () =>
    apiFetch<any[]>('/bookings/me'),
  getInvoiceUrl: (bookingRef: string) =>
    `${API_BASE_URL}/bookings/${bookingRef}/invoice`,
};

export const paymentApi = {
  createOrder: (amount: number) =>
    apiFetch<{ order_id: string; amount: number; currency: string; key_id?: string }>('/payments/create-order', {
      method: 'POST',
      body: { amount },
    }),
  getOrderStatus: (orderId: string) =>
    apiFetch<{
      order_id: string;
      paid: boolean;
      status: string;
      payment_id?: string | null;
      method?: string | null;
      failure_reason?: string | null;
    }>(`/payments/order-status/${encodeURIComponent(orderId)}`),
  verifySignature: (payload: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature?: string }) =>
    apiFetch<{ status: string; message: string }>('/payments/verify', {
      method: 'POST',
      body: payload,
    }),
};

/** Closes any active/stalled Razorpay Checkout overlay so confirmation UI is immediately visible. */
export function closeRazorpayOverlay(instance?: any): void {
  if (typeof window === "undefined") return;
  try {
    instance?.close?.();
  } catch {
    /* ignore */
  }
  try {
    document
      .querySelectorAll(".razorpay-container, iframe.razorpay-checkout-frame")
      .forEach((el) => el.remove());
    document.body.style.overflow = "";
    document.documentElement.style.overflow = "";
  } catch {
    /* ignore */
  }
}

export interface GalleryItem {
  id: number;
  url: string;
  media_type: "image" | "video";
  title?: string | null;
  category?: string | null;
  is_active: boolean;
  created_at?: string | null;
}

export function getMediaUrl(url: string | null | undefined): string {
  if (!url) return "";
  if (
    url.startsWith("http://") ||
    url.startsWith("https://") ||
    url.startsWith("blob:") ||
    url.startsWith("data:")
  ) {
    return url;
  }
  const backendOrigin = API_BASE_URL.replace(/\/api\/v1\/?$/, "");
  const cleanPath = url.startsWith("/") ? url : `/${url}`;
  return `${backendOrigin}${cleanPath}`;
}

export interface DonationItem {
  id: number;
  name: string | null;
  amount: number;
  purpose: string | null;
  date: string | null;
  payment_id: string | null;
  phone: string | null;
  status?: string | null;
  failure_reason?: string | null;
}

export interface DonationStats {
  total_amount: number;
  total_count: number;
  recent_donations: DonationItem[];
}

export interface EventItem {
  id: number | string;
  title?: string;
  name?: string;
  from_date?: string;
  to_date?: string;
  date?: string;
  time?: string;
  description?: string;
  image?: string;
  images?: string[] | null;
  tag?: string;
  deity?: string;
  note?: string;
  highlights?: string[];
  is_expired?: boolean;
  start_datetime?: string | null;
  end_datetime?: string | null;
}

export interface TestimonialItem {
  id: number;
  name: string | null;
  role: string | null;
  text: string | null;
  puja_name?: string | null;
  service_id?: number | null;
  booking_id?: number | null;
  booking_ref?: string | null;
  user_id?: number | null;
  rating?: number;
  source?: "user" | "admin" | string;
  status?: "pending" | "approved" | "rejected" | string;
  published: boolean;
  created_at?: string | null;
}

export const contentApi = {
  getGallery: async (category?: string): Promise<GalleryItem[]> => {
    // Public landing page & gallery without token
    const url =
      category && category.toLowerCase() !== "all"
        ? `${API_BASE_URL}/content/gallery?category=${encodeURIComponent(category)}`
        : `${API_BASE_URL}/content/gallery`;
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
    });
    if (!res.ok) {
      throw new Error("Failed to fetch gallery");
    }
    const json = await res.json();
    return (json?.data || json) as GalleryItem[];
  },
  getEvents: () => apiFetch<EventItem[]>('/content/events'),
  getFestivalDates: () => apiFetch<any[]>('/content/festival-dates'),
  getTestimonials: (pujaName?: string, serviceId?: number) => {
    const params = new URLSearchParams();
    if (pujaName) params.set('puja_name', pujaName);
    if (serviceId !== undefined && serviceId !== null) params.set('service_id', String(serviceId));
    const qs = params.toString();
    return apiFetch<TestimonialItem[]>(qs ? `/content/testimonials?${qs}` : '/content/testimonials');
  },
  getMyTestimonials: () => apiFetch<TestimonialItem[]>('/content/testimonials/me'),
  getSettings: () => apiFetch<any>('/content/settings'),
  getDonations: (limit?: number) =>
    apiFetch<DonationItem[]>(limit ? `/content/donations?limit=${limit}` : '/content/donations'),
  getDonationStats: () =>
    apiFetch<DonationStats>('/content/donations/stats'),
  createDonation: (data: any) => apiFetch<DonationItem>('/content/donations', { method: 'POST', body: data }),
  sendDonationWhatsApp: (donationId: number | string, phoneNumber?: string) =>
    apiFetch<{ success: boolean; message: string; donation_id: number; dispatched: boolean }>(
      `/content/donations/${donationId}/send-whatsapp`,
      { method: 'POST', body: phoneNumber ? { phone_number: phoneNumber } : {} }
    ),
  createTestimonial: (data: any) => apiFetch<any>('/content/testimonials', { method: 'POST', body: data }),
};

export const serviceApi = {
  getServices: (category?: string) =>
    apiFetch<any[]>(category ? `/services/?category=${encodeURIComponent(category)}` : '/services/'),
  getService: (ident: string | number) => apiFetch<any>(`/services/${ident}`),
  getCategories: () => apiFetch<any[]>('/services/categories/'),
  getAddOns: (category?: string) =>
    apiFetch<any[]>(category && category.toLowerCase() !== 'all' ? `/services/addons/?category=${encodeURIComponent(category)}` : '/services/addons/'),
};

export const enquiryApi = {
  respondToEnquiry: (id: string | number, reply: string) =>
    apiFetch<any>(`/enquiries/admin/${id}/respond`, { method: 'PATCH', body: { admin_reply: reply } }),
};

export const ALLOWED_IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "webp"];
export const ALLOWED_IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_IMAGE_UPLOAD_MB = 3;
export const MAX_IMAGE_UPLOAD_BYTES = MAX_IMAGE_UPLOAD_MB * 1024 * 1024;
export const IMAGE_UPLOAD_HINT =
  "Allowed formats: JPG, JPEG, PNG, WEBP · Max size: 3 MB per image";

const TARGET_COMPRESSED_IMAGE_BYTES = 850 * 1024; // Keep safely below 1 MB reverse-proxy body limit

function validateImageFormat(file: File): void {
  const ext = (file.name.split(".").pop() || "").toLowerCase();
  const mime = (file.type || "").toLowerCase();
  const validExt = ALLOWED_IMAGE_EXTENSIONS.includes(ext);
  const validMime = mime ? ALLOWED_IMAGE_MIME_TYPES.includes(mime) : true;
  if (!validExt || !validMime) {
    throw new ApiError(
      `Unsupported format for "${file.name}". Please upload JPG, JPEG, PNG, or WEBP (max ${MAX_IMAGE_UPLOAD_MB} MB).`,
      400
    );
  }
}

async function compressImageForUpload(
  file: File,
  targetBytes: number = TARGET_COMPRESSED_IMAGE_BYTES
): Promise<File> {
  if (typeof window === "undefined" || file.size <= targetBytes) {
    return file;
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Failed to decode image for compression"));
      el.src = objectUrl;
    });

    const origW = img.naturalWidth || img.width;
    const origH = img.naturalHeight || img.height;
    if (!origW || !origH) return file;

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    const baseName = file.name.replace(/\.[^.]+$/, "") || "image";
    const isJpeg = (file.type || "").toLowerCase() === "image/jpeg";
    const mimeOrder: Array<{ mime: string; ext: string }> = isJpeg
      ? [{ mime: "image/jpeg", ext: "jpg" }]
      : [
          { mime: "image/webp", ext: "webp" },
          { mime: "image/jpeg", ext: "jpg" },
        ];

    const toBlob = (mime: string, quality: number) =>
      new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, quality));

    const maxDims = [1920, 1600, 1280, 1024, 800];
    const qualities = [0.85, 0.76, 0.68, 0.58, 0.48];
    let bestFile: File | null = null;

    for (const maxDim of maxDims) {
      const scale = Math.min(1, maxDim / Math.max(origW, origH));
      const targetW = Math.max(1, Math.round(origW * scale));
      const targetH = Math.max(1, Math.round(origH * scale));
      canvas.width = targetW;
      canvas.height = targetH;
      ctx.clearRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);

      for (const fmt of mimeOrder) {
        for (const q of qualities) {
          const blob = await toBlob(fmt.mime, q);
          if (!blob || blob.size === 0) continue;

          // Ensure canvas actually encoded the requested target format
          const actualMime = (blob.type || "").toLowerCase();
          if (actualMime && actualMime !== fmt.mime) continue;

          const candidate = new File([blob], `${baseName}.${fmt.ext}`, {
            type: fmt.mime,
            lastModified: Date.now(),
          });
          if (!bestFile || candidate.size < bestFile.size) {
            bestFile = candidate;
          }
          if (candidate.size <= targetBytes) {
            return candidate;
          }
        }
      }
    }

    return bestFile && bestFile.size < file.size ? bestFile : file;
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export const adminContentApi = {
  uploadImage: async (file: File) => {
    validateImageFormat(file);

    const processedFile = await compressImageForUpload(file);
    if (processedFile.size > MAX_IMAGE_UPLOAD_BYTES) {
      const sizeMb = (processedFile.size / (1024 * 1024)).toFixed(2);
      throw new ApiError(
        `Image "${file.name}" (${sizeMb} MB) exceeds the ${MAX_IMAGE_UPLOAD_MB} MB limit. Please choose a smaller JPG/PNG/WEBP.`,
        413
      );
    }

    const formData = new FormData();
    formData.append('file', processedFile);

    const token = getAdminToken();

    let response: Response;
    try {
      response = await fetch(`${API_BASE_URL}/admin/content/upload`, {
        method: 'POST',
        body: formData,
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
    } catch {
      throw new ApiError(
        `Upload failed: server rejected the request or network connection was interrupted. Ensure the image is JPG, JPEG, PNG, or WEBP under ${MAX_IMAGE_UPLOAD_MB} MB.`,
        413
      );
    }

    let resJson: any = null;
    try {
      resJson = await response.json();
    } catch {
      /* ignore parse errors (e.g. HTML 413 page from reverse proxy) */
    }

    if (!response.ok) {
      if (response.status === 401) {
        notifyAdminSessionExpired();
      }
      if (response.status === 413) {
        throw new ApiError(
          resJson?.message ||
            resJson?.detail ||
            `Image "${file.name}" is too large for the server (413). Maximum allowed size is ${MAX_IMAGE_UPLOAD_MB} MB (JPG, JPEG, PNG, WEBP).`,
          413,
          resJson?.errors
        );
      }
      const message =
        resJson?.message ||
        resJson?.detail ||
        `Upload failed (HTTP ${response.status}). Please ensure the image is JPG, JPEG, PNG, or WEBP under ${MAX_IMAGE_UPLOAD_MB} MB.`;
      throw new ApiError(message, response.status, resJson?.errors);
    }

    const dataObj = resJson?.data || resJson;
    return {
      success: resJson?.success ?? true,
      message: resJson?.message || dataObj?.message || "Image uploaded successfully",
      url: dataObj?.url || resJson?.url,
      filename: dataObj?.filename || resJson?.filename,
      data: dataObj,
    };
  },

  getEvents: () => apiFetch<EventItem[]>('/admin/content/events'),
  createEvent: (data: any) => apiFetch<any>('/admin/content/events', { method: 'POST', body: data }),
  updateEvent: (id: string | number, data: any) => apiFetch<any>(`/admin/content/events/${id}`, { method: 'PUT', body: data }),
  deleteEvent: (id: string | number) => apiFetch<any>(`/admin/content/events/${id}`, { method: 'DELETE' }),

  createService: (data: any) => apiFetch<any>('/admin/content/services', { method: 'POST', body: data }),
  updateService: (id: string | number, data: any) => apiFetch<any>(`/admin/content/services/${id}`, { method: 'PUT', body: data }),
  deleteService: (id: string | number) => apiFetch<any>(`/admin/content/services/${id}`, { method: 'DELETE' }),

  getGallery: () => apiFetch<GalleryItem[]>('/admin/content/gallery'),
  createGalleryImage: (data: { url: string; media_type?: string; title?: string; category?: string }) =>
    apiFetch<GalleryItem>('/admin/content/gallery', { method: 'POST', body: data }),
  uploadGalleryFile: async (file: File, title?: string, category?: string): Promise<GalleryItem> => {
    const formData = new FormData();
    formData.append('file', file);
    if (title) formData.append('title', title);
    if (category) formData.append('category', category);

    const token = getAdminToken();

    let response: Response;
    try {
      response = await fetch(`${API_BASE_URL}/admin/content/gallery/upload`, {
        method: 'POST',
        body: formData,
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
    } catch {
      throw new ApiError(
        "Upload failed: file may exceed the server size limit (413) or network connection was interrupted.",
        413
      );
    }

    if (!response.ok) {
      if (response.status === 401) {
        notifyAdminSessionExpired();
      }
      let message =
        response.status === 413
          ? "File is too large for the server (413 Request Entity Too Large). Please upload a smaller file."
          : `Upload failed (HTTP ${response.status})`;
      try {
        const errData = await response.json();
        message = errData?.message || errData?.detail || message;
      } catch { /* ignore parse errors */ }
      throw new ApiError(message, response.status);
    }
    const json = await response.json();
    return (json?.data || json) as GalleryItem;
  },
  toggleGalleryStatus: (id: string | number) =>
    apiFetch<GalleryItem>(`/admin/content/gallery/${id}/toggle`, { method: 'PATCH' }),
  deleteGalleryImage: (id: string | number) =>
    apiFetch<any>(`/admin/content/gallery/${id}`, { method: 'DELETE' }),

  getDonations: (q?: string) =>
    apiFetch<DonationItem[]>(q ? `/admin/content/donations?q=${encodeURIComponent(q)}` : '/admin/content/donations'),
  createDonation: (data: Partial<DonationItem>) =>
    apiFetch<DonationItem>('/admin/content/donations', { method: 'POST', body: data }),
  updateDonation: (id: string | number, data: Partial<DonationItem>) =>
    apiFetch<DonationItem>(`/admin/content/donations/${id}`, { method: 'PUT', body: data }),
  deleteDonation: (id: string | number) =>
    apiFetch<any>(`/admin/content/donations/${id}`, { method: 'DELETE' }),
  sendDonationWhatsApp: (id: string | number, phoneNumber?: string) =>
    apiFetch<{ success: boolean; message: string; dispatched: boolean }>(
      `/admin/content/donations/${id}/send-whatsapp`,
      { method: 'POST', body: phoneNumber ? { phone_number: phoneNumber } : {} }
    ),
  getAddOns: (category?: string) =>
    apiFetch<any[]>(category && category.toLowerCase() !== 'all' ? `/admin/content/addons?category=${encodeURIComponent(category)}` : '/admin/content/addons'),
  createAddOn: (data: any) =>
    apiFetch<any>('/admin/content/addons', { method: 'POST', body: data }),
  updateAddOn: (id: string | number, data: any) =>
    apiFetch<any>(`/admin/content/addons/${id}`, { method: 'PUT', body: data }),
  toggleAddOnStatus: (id: string | number, is_active: boolean) =>
    apiFetch<any>(`/admin/content/addons/${id}/status?is_active=${is_active}`, { method: 'PATCH' }),
  deleteAddOn: (id: string | number) =>
    apiFetch<any>(`/admin/content/addons/${id}`, { method: 'DELETE' }),
  getTestimonials: () =>
    apiFetch<TestimonialItem[]>('/admin/content/testimonials'),
  createTestimonial: (data: Partial<TestimonialItem>) =>
    apiFetch<TestimonialItem & { message?: string }>('/admin/content/testimonials', { method: 'POST', body: data }),
  updateTestimonial: (id: string | number, data: Partial<TestimonialItem>) =>
    apiFetch<TestimonialItem & { message?: string }>(`/admin/content/testimonials/${id}`, { method: 'PUT', body: data }),
  approveTestimonial: (id: string | number) =>
    apiFetch<TestimonialItem & { message?: string }>(`/admin/content/testimonials/${id}/approve`, { method: 'PATCH' }),
  rejectTestimonial: (id: string | number) =>
    apiFetch<TestimonialItem & { message?: string }>(`/admin/content/testimonials/${id}/reject`, { method: 'PATCH' }),
  toggleTestimonialStatus: (id: string | number) =>
    apiFetch<TestimonialItem & { message?: string }>(`/admin/content/testimonials/${id}/toggle`, { method: 'PATCH' }),
  deleteTestimonial: (id: string | number) =>
    apiFetch<any>(`/admin/content/testimonials/${id}`, { method: 'DELETE' }),
};

export interface WhatsAppTemplateInfo {
  key: string;
  template_name: string;
  title: string;
  category: string;
  audience: string;
  language: string;
  header_type: string;
  button_label: string;
  footer?: string;
  trigger: string;
  body_template: string;
  variables: { index: string; label: string; sample: string }[];
  stats: {
    sent: number;
    failed: number;
    skipped: number;
    total: number;
    last_sent_at?: string | null;
  };
}

export interface WhatsAppLogEntry {
  id: number;
  recipient_phone: string;
  recipient_name?: string | null;
  recipient_role: "customer" | "admin" | string;
  template_name: string;
  message_type: string;
  language_code?: string | null;
  reference_id?: string | null;
  rendered_message: string;
  variables: Record<string, any>;
  status: "sent" | "failed" | "skipped" | string;
  meta_message_id?: string | null;
  error_detail?: string | null;
  created_at?: string | null;
}

export interface WhatsAppOverviewResponse {
  meta_configured: boolean;
  admin_phone: string;
  stats: {
    total_templates: number;
    total_messages: number;
    sent_count: number;
    failed_count: number;
    skipped_count: number;
    customer_messages: number;
    admin_messages: number;
  };
  templates: WhatsAppTemplateInfo[];
  logs: WhatsAppLogEntry[];
}

export const adminWhatsAppApi = {
  getOverview: () => apiFetch<WhatsAppOverviewResponse>('/admin/whatsapp/overview'),
};

export interface AdminNotificationItem {
  key: string;
  category: 'booking' | 'testimonial' | 'enquiry' | 'donation' | 'whatsapp' | string;
  title: string;
  message: string;
  href: string;
  severity: 'info' | 'success' | 'warning' | 'error' | string;
  timestamp_label: string;
  is_read: boolean;
  action_required: boolean;
}

export interface AdminNotificationsResponse {
  unread_count: number;
  total_count: number;
  pending_testimonials: number;
  open_enquiries: number;
  whatsapp_failures: number;
  items: AdminNotificationItem[];
}

export const adminNotificationsApi = {
  getAll: () => apiFetch<AdminNotificationsResponse>('/admin/notifications'),
  markRead: (keys: string[]) =>
    apiFetch<AdminNotificationsResponse>('/admin/notifications/read', {
      method: 'POST',
      body: { keys },
    }),
  markAllRead: () =>
    apiFetch<AdminNotificationsResponse>('/admin/notifications/read-all', {
      method: 'POST',
    }),
};

