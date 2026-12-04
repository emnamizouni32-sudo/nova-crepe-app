import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

const secret = new TextEncoder().encode(process.env.JWT_SECRET);

// Pages réservées aux personnes connectées (le rôle est vérifié dans chaque page, côté serveur)
const PAGES_PROTEGEES = ["/dashboard", "/admin", "/menu", "/composer", "/panier", "/commandes", "/profil"];

// Le middleware tourne dans l'Edge Runtime : pas de Prisma ici, on vérifie seulement le jeton.
// Le RÔLE est vérifié plus loin, côté serveur, avec requireRole().
export async function middleware(req: NextRequest) {
  const token = req.cookies.get("session")?.value;

  let isAuth = false;
  if (token) {
    try {
      await jwtVerify(token, secret);
      isAuth = true;
    } catch {
      isAuth = false;
    }
  }

  const { pathname } = req.nextUrl;
  const isAuthPage = pathname === "/login" || pathname === "/register";
  const isProtected = PAGES_PROTEGEES.some((p) => pathname.startsWith(p));

  if (isProtected && !isAuth) {
    return NextResponse.redirect(new URL("/login", req.url));
  }
  if (isAuthPage && isAuth) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/admin/:path*",
    "/menu/:path*",
    "/composer/:path*",
    "/panier/:path*",
    "/commandes/:path*",
    "/profil/:path*",
    "/login",
    "/register",
  ],
};