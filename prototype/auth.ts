import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
export const authConfigured = Boolean(
  process.env.AUTH_GOOGLE_ID &&
  process.env.AUTH_GOOGLE_SECRET &&
  process.env.AUTH_SECRET,
);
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
