import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";

export default async function proxy(request: NextRequest) {
   let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // IMPORTANTE: refrescar sesión
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Proteger rutas privadas
  const isLoginRoute = request.nextUrl.pathname === '/auth/login';
  const isRegisterRoute = request.nextUrl.pathname === '/auth/register';
  const isAuthRoute = isLoginRoute || isRegisterRoute;
  const isProtectedRoute = request.nextUrl.pathname.startsWith('/dashboard');

  // Si no está autenticado y trata de acceder a ruta protegida
  if (!user && isProtectedRoute && !isLoginRoute) {
    const url = request.nextUrl.clone();
    url.pathname = '/auth/login';
    return NextResponse.redirect(url);
  }

  // Si está autenticado y trata de acceder a login/register
  if (user && isAuthRoute && !isProtectedRoute) {
    const url = request.nextUrl.clone();
    url.pathname = '/dashboard';
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/leads/:path*',
    '/companies/:path*',
    '/partnerships/:path*',
    '/prospects/:path*',
    // agrega aquí cualquier otra ruta privada principal
  ],
};
