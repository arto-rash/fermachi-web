import Link from "next/link";
import { Avatar } from "@/components/ui";
import { MiniBot } from "@/components/MiniBot";
import { getT } from "@/lib/locale";
import { loginHref, registerHref } from "@/lib/guest";

/**
 * What FermachiAI looks like, for someone who hasn't signed up yet: one real
 * exchange in the same bubbles the live chat uses, with the composer replaced
 * by the sign-in step. Showing the answer is the pitch — a locked empty chat
 * would tell a visitor nothing about whether the assistant is any good.
 *
 * The sample is static copy, deliberately: it must never cost an API call or
 * imply a live session.
 */
export async function GuestAiPreview() {
  const t = await getT();
  const g = t.guest.aiDemo;

  return (
    <div className="mx-auto w-full max-w-3xl">
      {/* Header, same gold identity as the banner that leads here. */}
      <div
        className="rounded-3xl p-5 sm:p-6 flex items-center gap-4 glow-gold mb-5"
        style={{ background: "var(--accent)" }}
      >
        <MiniBot scale={0.72} className="shrink-0" />
        <div className="min-w-0">
          <div className="text-lg font-extrabold text-[var(--on-accent)]">{t.ai.title}</div>
          <div className="text-sm text-[var(--on-accent)]">{t.ai.tagline}</div>
        </div>
      </div>

      {/* The sample exchange, in the live chat's own bubbles. */}
      <div className="space-y-4">
        <div className="flex items-start gap-2.5 justify-end">
          <div className="max-w-[82%] rounded-2xl rounded-br-sm bg-[var(--primary)] px-4 py-2.5 text-sm text-[var(--primary-foreground)]">
            {g.question}
          </div>
        </div>

        <div className="flex items-start gap-2.5 justify-start">
          <Avatar name="AI" color="var(--primary)" size={30} />
          <div className="max-w-[82%] rounded-2xl rounded-bl-sm border border-[var(--border)] bg-[var(--card)] px-4 py-3 text-sm">
            <p>{g.answerIntro}</p>
            <ul className="mt-2 space-y-1.5">
              {g.answerPoints.map((point) => (
                <li key={point} className="flex gap-2">
                  <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--primary)]" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2.5 text-[var(--muted)]">{g.answerOutro}</p>
          </div>
        </div>
      </div>

      {/* Where the composer would be: the one step between them and their own
          questions. Fades out of the conversation so it reads as continuous. */}
      <div className="relative mt-2 pt-10">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-transparent to-[var(--background)]" />
        <div className="card p-5 sm:p-6 text-center">
          <div className="text-base font-bold">{g.lockedTitle}</div>
          <p className="mt-1 text-sm text-[var(--muted)]">{g.lockedBlurb}</p>
          <div className="mt-4 flex flex-col sm:flex-row gap-2 sm:justify-center">
            <Link
              href={registerHref("/ai", "ai")}
              className="btn btn-primary justify-center sm:px-8"
            >
              {t.login.register}
            </Link>
            <Link
              href={loginHref("/ai", "ai")}
              className="btn btn-outline justify-center sm:px-8"
            >
              {t.login.signIn}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
