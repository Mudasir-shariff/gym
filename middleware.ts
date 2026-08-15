import { auth } from "@/auth"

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

export default auth((req) => {
  const { nextUrl } = req
  const isLoggedIn = !!req.auth
  const role = req.auth?.user?.role

  const isAuthRoute = nextUrl.pathname.startsWith('/login')
  const isApiAuthRoute = nextUrl.pathname.startsWith('/api/auth')
  const isPublicRoute = nextUrl.pathname === '/'

  if (isApiAuthRoute) {
    return;
  }

  if (isAuthRoute) {
    if (isLoggedIn) {
      // Redirect to appropriate dashboard if already logged in
      if (role === 'OWNER') return Response.redirect(new URL('/owner', nextUrl))
      if (role === 'STAFF') return Response.redirect(new URL('/staff', nextUrl))
      if (role === 'MEMBER') return Response.redirect(new URL('/member', nextUrl))
    }
    return;
  }

  if (!isLoggedIn && !isPublicRoute) {
    return Response.redirect(new URL('/login', nextUrl))
  }

  if (isLoggedIn) {
    // Structural role-based protection
    const path = nextUrl.pathname
    if (path.startsWith('/owner') && role !== 'OWNER') {
      return Response.redirect(new URL(`/${role?.toLowerCase()}`, nextUrl))
    }
    if (path.startsWith('/staff') && role !== 'STAFF' && role !== 'OWNER') { // Often owners can see staff routes, but let's strictly enforce
      // Spec 02 says: "A Staff session cannot load Owner-only management screens"
      // Wait, what if owner visits /staff? Let's strictly redirect to their own home as per spec:
      // "redirect to their own home (/member, /owner, or /staff)"
      if (role !== 'STAFF') {
          return Response.redirect(new URL(`/${role?.toLowerCase()}`, nextUrl))
      }
    }
    if (path.startsWith('/member') && role !== 'MEMBER') {
      return Response.redirect(new URL(`/${role?.toLowerCase()}`, nextUrl))
    }
  }
})

// Optionally, don't invoke Middleware on some paths
export const config = {
  matcher: ['/((?!.+\\.[\\w]+$|_next).*)', '/', '/(api|trpc)(.*)'],
}
