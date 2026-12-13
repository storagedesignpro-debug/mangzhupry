export interface ApiErrorPayload {
  error?: string;
  blocked?: boolean;
  refinedPrompt?: string;
}

export class StudioApiError extends Error {
  public readonly blocked: boolean;
  public readonly refinedPrompt?: string;

  constructor(message: string, blocked = false, refinedPrompt?: string) {
    super(message);
    this.name = 'StudioApiError';
    this.blocked = blocked;
    this.refinedPrompt = refinedPrompt;
  }
}

const TIMEOUT_ERROR_MSG = 'Server tidak merespons (Timeout atau koneksi terputus).';
const INVALID_JSON_MSG = 'Format respons dari server tidak valid (Gagal memproses JSON).';
const SAFETY_FILTER_MSG =
  'Konten diblokir oleh Filter Keamanan AI. Gunakan deskripsi yang lebih netral.';

/**
 * Strict safe POST helper:
 * - Never calls response.json() directly
 * - Always reads response.text() first
 * - Guards against empty responses (timeout/disconnect)
 * - Wraps JSON.parse inside try...catch
 */
export async function safePostJson<TResponse>(
  url: string,
  payload: Record<string, unknown>
): Promise<TResponse> {
  let response: Response;

  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new StudioApiError(TIMEOUT_ERROR_MSG);
  }

  let rawText = '';
  try {
    rawText = await response.text();
  } catch {
    throw new StudioApiError(TIMEOUT_ERROR_MSG);
  }

  if (!rawText || rawText.trim() === '') {
    throw new StudioApiError(TIMEOUT_ERROR_MSG);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new StudioApiError(INVALID_JSON_MSG);
  }

  const data = parsed as ApiErrorPayload & TResponse;

  if (!response.ok) {
    if (data?.blocked) {
      throw new StudioApiError(
        data.error || SAFETY_FILTER_MSG,
        true,
        data.refinedPrompt
      );
    }

    const message = data?.error || `Terjadi kesalahan server (Status ${response.status}).`;
    if (/safety|blocked|prohibited|filter keamanan/i.test(message)) {
      throw new StudioApiError(SAFETY_FILTER_MSG, true, data.refinedPrompt);
    }

    throw new StudioApiError(message, false, data.refinedPrompt);
  }

  return data;
}
