export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const code = url.searchParams.get("code");

  if (!code) return new Response("No code", { status: 400 });

  const res = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json",
    },
    body: JSON.stringify({
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      code: code,
    }),
  });

  const data = await res.json();
  const token = data.access_token;
  if (!token) return new Response("Token error: " + JSON.stringify(data), { status: 400 });

  const payload = JSON.stringify({ token: token, provider: "github" });
  const html = `<!DOCTYPE html><html><body><script>
    const receiveMessage = (message) => {
      window.opener.postMessage('authorization:github:success:' + ${JSON.stringify(payload)}, message.origin);
      window.removeEventListener("message", receiveMessage, false);
    };
    window.addEventListener("message", receiveMessage, false);
    window.opener.postMessage("authorizing:github", "*");
  </script></body></html>`;

  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
