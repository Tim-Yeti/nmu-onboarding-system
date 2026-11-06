import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { isGoogleAuthConfigured } from './lib/auth-config';
export const authConfigured = isGoogleAuthConfigured(process.env);
export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [Google],
  session: { strategy: "jwt", maxAge: 60 * 60 * 8 },
  pages: { signIn: "/", error: "/" },
  callbacks: {
    signIn({ profile }) {
      return profile?.email_verified === true;
    },
  },
});
