import {
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react"
import { CheckCircle2, Loader2, Send } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type FormState = {
  name: string
  email: string
  subject: string
  message: string
  productUrl: string
  linkedin: string
  github: string
  /** Honeypot — must stay empty */
  company: string
}

const initial: FormState = {
  name: "",
  email: "",
  subject: "",
  message: "",
  productUrl: "",
  linkedin: "",
  github: "",
  company: "",
}

type Status = "idle" | "submitting" | "success" | "error"

export function ContactForm() {
  const [form, setForm] = useState<FormState>(initial)
  const [status, setStatus] = useState<Status>("idle")
  const [error, setError] = useState<string | null>(null)
  const [warning, setWarning] = useState<string | null>(null)
  const [thanksSent, setThanksSent] = useState(true)

  const update =
    (key: keyof FormState) =>
    (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setForm((prev) => ({ ...prev, [key]: e.target.value }))
      if (status === "error") {
        setStatus("idle")
        setError(null)
      }
    }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (status === "submitting") return

    if (form.company.trim()) {
      setStatus("success")
      setForm(initial)
      return
    }

    setStatus("submitting")
    setError(null)
    setWarning(null)
    setThanksSent(true)

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          subject: form.subject,
          message: form.message,
          productUrl: form.productUrl,
          linkedin: form.linkedin,
          github: form.github,
          company: form.company,
        }),
      })

      const contentType = res.headers.get("content-type") || ""
      const raw = await res.text()

      let payload: {
        ok?: boolean
        error?: string
        warning?: string
        thanksSent?: boolean
      } = {}

      try {
        payload = JSON.parse(raw || "{}")
      } catch {
        throw new Error(
          `Contact API returned ${res.status} (not JSON). ` +
            (typeof window !== "undefined" &&
            window.location.hostname === "localhost"
              ? "Restart `npm run dev` after pulling the latest code."
              : "Redeploy on Vercel so /api/contact is live.")
        )
      }

      if (!contentType.includes("application/json") && !payload.error && !payload.ok) {
        throw new Error(
          `Contact API returned ${res.status} without a usable JSON body. Redeploy on Vercel.`
        )
      }

      if (!res.ok || !payload.ok) {
        throw new Error(
          payload.error || "Could not send your message. Please try again."
        )
      }

      setThanksSent(payload.thanksSent !== false)
      setWarning(payload.warning ?? null)
      setStatus("success")
      setForm(initial)
    } catch (err) {
      setStatus("error")
      setError(
        err instanceof Error
          ? err.message
          : "Could not send your message. Please try again."
      )
    }
  }

  if (status === "success") {
    return (
      <div className="glass-card rounded-2xl p-6 text-center sm:p-8">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/15 text-primary">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h3 className="mb-1.5 text-lg font-semibold text-foreground">Message sent</h3>
        <p className="mx-auto mb-3 max-w-md text-sm text-muted-foreground">
          {thanksSent
            ? "Thanks — your message was delivered, and a confirmation email was sent to you. I usually reply within a day."
            : "Thanks — your message was delivered to my inbox. A confirmation email to you could not be sent."}
        </p>
        {warning && (
          <p className="mx-auto mb-5 max-w-md rounded-lg border border-primary/25 bg-primary/10 px-3 py-2 text-left text-xs text-foreground/90 sm:text-sm">
            {warning}
          </p>
        )}
        {!warning && <div className="mb-5" />}
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setStatus("idle")
            setError(null)
            setWarning(null)
            setThanksSent(true)
          }}
        >
          Send another message
        </Button>
      </div>
    )
  }

  const fieldClass = cn(
    "w-full min-h-11 rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm text-foreground shadow-sm",
    "placeholder:text-muted-foreground/85 outline-none transition-[border-color,box-shadow,background-color] duration-200",
    "hover:border-primary/35 focus:border-primary focus:bg-background focus:ring-2 focus:ring-primary/20",
    "disabled:cursor-not-allowed disabled:opacity-60"
  )

  const labelClass = "mb-1.5 block text-xs font-semibold tracking-wide text-foreground"

  return (
    <form
      onSubmit={onSubmit}
      className="relative glass-card rounded-2xl p-4 sm:p-6"
      noValidate
    >
      <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0" aria-hidden>
        <label htmlFor="contact-company">Company</label>
        <input
          id="contact-company"
          name="company"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={form.company}
          onChange={update("company")}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
        <div>
          <label htmlFor="contact-name" className={labelClass}>
            Name *
          </label>
          <input
            id="contact-name"
            name="name"
            type="text"
            required
            maxLength={80}
            autoComplete="name"
            placeholder="Your name"
            value={form.name}
            onChange={update("name")}
            className={fieldClass}
            disabled={status === "submitting"}
          />
        </div>
        <div>
          <label htmlFor="contact-email" className={labelClass}>
            Email *
          </label>
          <input
            id="contact-email"
            name="email"
            type="email"
            required
            maxLength={120}
            autoComplete="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={update("email")}
            className={fieldClass}
            disabled={status === "submitting"}
          />
        </div>
      </div>

      <div className="mt-3 sm:mt-4">
        <label htmlFor="contact-subject" className={labelClass}>
          Subject *
        </label>
        <input
          id="contact-subject"
          name="subject"
          type="text"
          required
          maxLength={120}
          placeholder="Project idea, collaboration, question…"
          value={form.subject}
          onChange={update("subject")}
          className={fieldClass}
          disabled={status === "submitting"}
        />
      </div>

      <div className="mt-3 sm:mt-4">
        <label htmlFor="contact-message" className={labelClass}>
          Message *
        </label>
        <textarea
          id="contact-message"
          name="message"
          required
          rows={5}
          maxLength={4000}
          placeholder="Tell me a bit about what you need…"
          value={form.message}
          onChange={update("message")}
          className={cn(fieldClass, "min-h-[120px] resize-y")}
          disabled={status === "submitting"}
        />
      </div>

      <div className="mt-5 rounded-xl border border-border bg-secondary/35 p-3 sm:mt-6 sm:p-4">
        <p className="mb-1 text-xs font-semibold tracking-wide text-foreground">
          Your links <span className="font-normal text-muted-foreground">(optional)</span>
        </p>
        <p className="mb-3 text-[11px] text-muted-foreground sm:text-xs">
          Add a product or profile URL if you want — helps me reply faster.
        </p>
        <div className="grid gap-3 sm:grid-cols-1">
          <div>
            <label htmlFor="contact-product" className={labelClass}>
              Product / website
            </label>
            <input
              id="contact-product"
              name="productUrl"
              type="url"
              maxLength={300}
              placeholder="https://yourproduct.com"
              value={form.productUrl}
              onChange={update("productUrl")}
              className={fieldClass}
              disabled={status === "submitting"}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="contact-linkedin" className={labelClass}>
                LinkedIn
              </label>
              <input
                id="contact-linkedin"
                name="linkedin"
                type="url"
                maxLength={300}
                placeholder="https://linkedin.com/in/…"
                value={form.linkedin}
                onChange={update("linkedin")}
                className={fieldClass}
                disabled={status === "submitting"}
              />
            </div>
            <div>
              <label htmlFor="contact-github" className={labelClass}>
                GitHub
              </label>
              <input
                id="contact-github"
                name="github"
                type="url"
                maxLength={300}
                placeholder="https://github.com/…"
                value={form.github}
                onChange={update("github")}
                className={fieldClass}
                disabled={status === "submitting"}
              />
            </div>
          </div>
        </div>
      </div>

      {error && (
        <p
          className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive sm:text-sm"
          role="alert"
        >
          {error}
        </p>
      )}

      <div className="mt-4 flex flex-col gap-2 sm:mt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[11px] text-muted-foreground sm:text-xs">
          You’ll get a short confirmation email after sending.
        </p>
        <Button type="submit" disabled={status === "submitting"} className="w-full sm:w-auto">
          {status === "submitting" ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Sending…
            </>
          ) : (
            <>
              <Send className="mr-2 h-4 w-4" />
              Send message
            </>
          )}
        </Button>
      </div>
    </form>
  )
}
