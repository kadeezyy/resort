const PASSWORD_REQUEST_HEADERS = { "WWW-Authenticate": 'Basic realm="Resort booking", charset="UTF-8"' };

export async function isLoggedIn(request: Request, login: string, password: string): Promise<boolean> {
  const expected = `Basic ${toBase64(`${login}:${password}`)}`;
  const received = request.headers.get("Authorization") ?? "";

  // Fingerprints are compared instead of the values, so the answer time tells nothing about the password.
  return (await fingerprintOf(received)) === (await fingerprintOf(expected));
}

export function askForPassword(): Response {
  return new Response(null, { status: 401, headers: PASSWORD_REQUEST_HEADERS });
}

/** btoa alone does not accept letters outside Latin. */
function toBase64(text: string): string {
  return btoa(String.fromCharCode(...new TextEncoder().encode(text)));
}

async function fingerprintOf(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return new Uint8Array(digest).join();
}
