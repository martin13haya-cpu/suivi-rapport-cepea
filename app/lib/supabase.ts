const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export type AuthSession = {
  access_token: string;
  refresh_token: string;
  user: { id: string; email?: string };
};

export function isSupabaseConfigured() {
  return Boolean(supabaseUrl && supabaseAnonKey);
}

async function authRequest<T>(path: string, body: Record<string, unknown>) {
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Supabase n’est pas configuré.");
  }

  const response = await fetch(`${supabaseUrl}/auth/v1/${path}`, {
    method: "POST",
    headers: {
      apikey: supabaseAnonKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.msg || data.message || "Une erreur d’authentification est survenue.");
  return data as T;
}

export function signIn(email: string, password: string) {
  return authRequest<AuthSession>("token?grant_type=password", { email, password });
}

export function signUp(email: string, password: string, fullName: string) {
  return authRequest<AuthSession | { user: AuthSession["user"]; session: null }>("signup", {
    email,
    password,
    data: { full_name: fullName },
  });
}

export async function supabaseRequest<T>(path: string, options: RequestInit = {}) {
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Supabase n’est pas configuré.");
  }

  const response = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: supabaseAnonKey,
      Authorization: `Bearer ${supabaseAnonKey}`,
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (!response.ok) {
    throw new Error("La requête vers Supabase a échoué.");
  }

  return response.json() as Promise<T>;
}
