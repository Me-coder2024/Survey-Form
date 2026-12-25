// Only the Firebase web configuration already bundled into the browser.
export function GET() {
  const authDomain = process.env.NEXT_PUBLIC_SAFARI_AUTH_HOST;
  if (!authDomain) return new Response(null, { status: 404 });
  return Response.json(
    {
      authDomain,
      apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}
