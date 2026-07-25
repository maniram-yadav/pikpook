import NextAuth, { CredentialsSignin } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import GoogleProvider from 'next-auth/providers/google';
import GitHubProvider from 'next-auth/providers/github';
import axios from 'axios';

// Surfaced to the client as `result.code` from `signIn(..., { redirect: false })`
// when the backend rejects login because the account's email isn't verified yet.
class EmailNotVerifiedError extends CredentialsSignin {
  code = 'EMAIL_NOT_VERIFIED';
}

/** Read the `exp` unix timestamp from a JWT payload without full verification. */
function getTokenExpiry(token: string): number | null {
  try {
    const part = token.split('.')[1];
    if (!part) return null;
    const payload = JSON.parse(Buffer.from(part, 'base64url').toString());
    return typeof payload.exp === 'number' ? payload.exp : null;
  } catch {
    return null;
  }
}

// Google/GitHub sign-in is dev-only for now — not wired up for prod yet.
const isProd = process.env.NODE_ENV === 'development';

const authOptions = {
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email:    { label: 'Email',    type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        try {
          const { data } = await axios.post(
            `${process.env.NEXT_PUBLIC_API_URL}/api/auth/login`,
            { email: credentials?.email, password: credentials?.password },
          );
          if (data.success && data.data) {
            return {
              id:           data.data.user.id,
              email:        data.data.user.email,
              name:         data.data.user.name,
              accessToken:  data.data.tokens.accessToken,
              refreshToken: data.data.tokens.refreshToken,
            };
          }
          return null;
        } catch (err) {
          if (axios.isAxiosError(err) && err.response?.data?.error?.code === 'EMAIL_NOT_VERIFIED') {
            throw new EmailNotVerifiedError();
          }
          return null;
        }
      },
    }),
    ...(isProd
      ? []
      : [
          GoogleProvider({
            clientId:     process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
          }),
          GitHubProvider({
            clientId:     process.env.GITHUB_ID!,
            clientSecret: process.env.GITHUB_SECRET!,
          }),
        ]),
  ],

  callbacks: {
    async jwt({ token, user }: { token: any; user: any }) {
      // ── Initial sign-in ──────────────────────────────────────────────────────
      if (user) {
        return {
          ...token,
          accessToken:       user.accessToken,
          refreshToken:      user.refreshToken,
          userId:            user.id,
          accessTokenExpiry: getTokenExpiry(user.accessToken),
        };
      }

      // ── No expiry info (e.g. OAuth provider without backend token) ───────────
      if (!token.accessTokenExpiry) return token;

      // ── Token still valid (keep a 60 s buffer) ──────────────────────────────
      const nowSec = Math.floor(Date.now() / 1000);
      if (nowSec < token.accessTokenExpiry - 60) return token;

      // ── Proactively refresh ──────────────────────────────────────────────────
      try {
        const { data } = await axios.post(
          `${process.env.NEXT_PUBLIC_API_URL}/api/auth/refresh`,
          { refreshToken: token.refreshToken },
        );
        const newAccess = data.data.accessToken;
        return {
          ...token,
          accessToken:       newAccess,
          refreshToken:      data.data.refreshToken ?? token.refreshToken,
          accessTokenExpiry: getTokenExpiry(newAccess),
          error:             undefined,
        };
      } catch {
        // Surface the error so the session callback can expose it to the client
        return { ...token, error: 'RefreshAccessTokenError' as const };
      }
    },

    async session({ session, token }: { session: any; token: any }) {
      session.accessToken  = token.accessToken;
      session.refreshToken = token.refreshToken;
      session.userId       = token.userId;
      session.error        = token.error; // 'RefreshAccessTokenError' | undefined
      return session;
    },
  },

  pages: {
    signIn: '/login',
  },
  // Cloud Run sits behind a proxy with a dynamic *.run.app host — Auth.js v5
  // rejects the request as an untrusted host unless this is set.
  trustHost: true,
  session: {
    strategy: 'jwt' as const,
    // Keep session alive for 7 days (matches refresh token lifetime)
    maxAge: 7 * 24 * 60 * 60,
    // Roll the session on every request so the cookie doesn't expire while active
    updateAge: 60 * 60, // re-issue cookie every hour
  },
  secret: process.env.NEXTAUTH_SECRET,
};

const { handlers } = NextAuth(authOptions);
export const { GET, POST } = handlers;
