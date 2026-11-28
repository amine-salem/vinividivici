import type { components } from "@/src/lib/api/schema";

const API_BASE = "/api/v1";

export async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.detail || "Something went wrong");
  }

  return res.json();
}

// Exact types from Amine's contract
type ServiceList = components["schemas"]["ServiceList"];
type ProjectPage = components["schemas"]["ProjectPage"];
type ProjectDetail = components["schemas"]["ProjectDetail"];

export async function getServices(lang: string) {
  return apiFetch<ServiceList>(`/services?lang=${lang}`);
}

export async function getProjects(lang: string, page: number = 1, pageSize: number = 20) {
  return apiFetch<ProjectPage>(`/projects?lang=${lang}&page=${page}&page_size=${pageSize}`);
}

export async function getProject(slug: string, lang: string) {
  return apiFetch<ProjectDetail>(`/projects/${slug}?lang=${lang}`);
}

// Add this at the bottom of frontend/lib/api.ts

type InquiryCreate = {
  name: string;
  phone: string;
  email: string | null;
  service_slug: string | null;
  message: string;
  lang: string;
  website: string; // Honeypot
};

export async function submitInquiry(data: InquiryCreate, idempotencyKey: string) {
  // TEMPORARY FAKE SUCCESS FOR TESTING
  console.log("Form Data Submitted:", data);
  return { status: "received" };
  /*return apiFetch<{ status: string }>("/inquiries", {
    method: "POST",
    headers: {
      "Idempotency-Key": idempotencyKey, // Prevents duplicates
    },
    body: JSON.stringify(data),
  });*/
}