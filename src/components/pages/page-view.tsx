import type { Page } from "@/lib/database.types";
import { textOn } from "@/lib/colour";

/** The landing page itself, used publicly and as the editor's preview. */
export function PageView({
  page,
}: {
  page: Pick<Page, "title" | "description" | "buttons" | "background" | "accent">;
}) {
  return (
    <div
      className="flex w-full grow flex-col items-center gap-4 px-5 py-12 text-center"
      style={{ background: page.background, color: textOn(page.background) }}
    >
      <span
        aria-hidden
        className="flex size-20 shrink-0 items-center justify-center rounded-full text-[28px] font-medium uppercase"
        style={{ background: page.accent, color: textOn(page.accent) }}
      >
        {page.title.trim().charAt(0)}
      </span>
      <h1 className="max-w-md text-xl font-medium break-words">{page.title}</h1>
      {page.description && (
        <p className="max-w-md whitespace-pre-line break-words">{page.description}</p>
      )}
      <ul className="mt-2 grid w-full max-w-md gap-3">
        {page.buttons.map((button, index) => (
          <li key={index}>
            <a
              // Rows could be written outside the form, so check the scheme again.
              href={/^https?:\/\//i.test(button.url) ? button.url : undefined}
              target="_blank"
              rel="noopener noreferrer nofollow ugc"
              className="block rounded-xl px-5 py-3.5 font-medium break-words transition-opacity hover:opacity-90"
              style={{ background: page.accent, color: textOn(page.accent) }}
            >
              {button.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
