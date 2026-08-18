import { auth } from "@/auth"
import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

// Extend next-auth session types
declare module "next-auth" {
  interface Session {
    user: {
      id: string
      role: string
      memberId: string | null
    }
  }
}

export async function proxy(request: NextRequest) {
  const session = await auth()
  const { nextUrl } = request
  const isLoggedIn = !!session
  const role = session?.user?.role

  const isAuthRoute = nextUrl.pathname.startsWith('/login')
  const isApiAuthRoute = nextUrl.pathname.startsWith('/api/auth')
  const isPublicRoute = nextUrl.pathname === '/'

  if (isApiAuthRoute) {
    return NextResponse.next()
  }

  if (isAuthRoute) {
    if (isLoggedIn) {
      // Redirect to appropriate dashboard if already logged in
      if (role === 'OWNER') return NextResponse.redirect(new URL('/owner', nextUrl))
      if (role === 'STAFF') return NextResponse.redirect(new URL('/staff', nextUrl))
      if (role === 'MEMBER') return NextResponse.redirect(new URL('/member', nextUrl))
    }
    return NextResponse.next()
  }

  if (!isLoggedIn && !isPublicRoute) {
    return NextResponse.redirect(new URL('/login', nextUrl))
  }

  if (isLoggedIn) {
    // Structural role-based protection
    const path = nextUrl.pathname
    if (path.startsWith('/owner') && role !== 'OWNER') {
      return NextResponse.redirect(new URL(`/${role?.toLowerCase()}`, nextUrl))
    }
    // Owner can also access staff routes for member management
    if ((path.startsWith('/staff') || path.startsWith('/members') || path.startsWith('/assisted-checkin') || path.startsWith('/gate') || path.startsWith('/redlist')) && role !== 'STAFF' && role !== 'OWNER') {
      return NextResponse.redirect(new URL(`/${role?.toLowerCase()}`, nextUrl))
    }
    if (path.startsWith('/member') && !path.startsWith('/members') && role !== 'MEMBER') {
      return NextResponse.redirect(new URL(`/${role?.toLowerCase()}`, nextUrl))
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)',
  ],
}
