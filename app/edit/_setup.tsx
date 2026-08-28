import { ThemeToggle } from "@/app/_components/theme-toggle";

/**
 * Shown when the admin environment variables are unset.
 *
 * Reports only whether each variable is set, never its value, and is only ever
 * reachable while the editor is unconfigured — so a live site never uses it to
 * advertise that an editor exists.
 */
export function SetupNotice() {
  const vars = [
    {
      name: "ADMIN_PASSWORD",
      set: Boolean(process.env.ADMIN_PASSWORD),
      required: true,
      note: "The gate. Asked for at /edit before anything can be saved.",
    },
    {
      name: "ADMIN_PATH_TOKEN",
      set: Boolean(process.env.ADMIN_PATH_TOKEN),
      required: false,
      note: "Optional. Adds a second, unguessable URL for the same editor: /edit/<this value>.",
    },
    {
      name: "ADMIN_SESSION_SECRET",
      set: Boolean(process.env.ADMIN_SESSION_SECRET),
      required: false,
      note: "Optional. Signs the session cookie; defaults to a value derived from the password.",
    },
    {
      name: "GITHUB_TOKEN",
      set: Boolean(process.env.GITHUB_TOKEN),
      required: false,
      note: "Needed to SAVE in production — this filesystem is read-only. Fine-grained PAT with Contents: read and write.",
    },
    {
      name: "GITHUB_REPO",
      set: Boolean(process.env.GITHUB_REPO),
      required: false,
      note: "e.g. reverseRAFID/rafid-website",
    },
  ];

  return (
    <div className="wrap setup">
      <div className="topbar">
        <ThemeToggle />
      </div>
      <h1 className="name">Editor not configured</h1>
      <p className="tagline">
        This deployment has no editor because <code>ADMIN_PASSWORD</code> is
        unset. Set it and redeploy, and this page becomes the sign-in form.
      </p>

      {/* Wider than a phone: scrolls in its own box, not the page. */}
      <div className="setup-table-scroll">
        <table className="setup-table">
          <thead>
            <tr>
              <th>Variable</th>
              <th>Status</th>
              <th>What it does</th>
            </tr>
          </thead>
          <tbody>
            {vars.map((item) => (
              <tr key={item.name}>
                <td>
                  <code>{item.name}</code>
                </td>
                <td>
                  <span
                    className={
                      item.set ? "ok" : item.required ? "missing" : "optional"
                    }
                  >
                    {item.set ? "set" : item.required ? "missing" : "not set"}
                  </span>
                </td>
                <td>{item.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="section-title setup-heading">To enable editing on Vercel</h2>
      <ol className="setup-steps">
        <li>
          Vercel dashboard → your project → <strong>Settings</strong> →{" "}
          <strong>Environment Variables</strong>.
        </li>
        <li>
          Add <code>ADMIN_PASSWORD</code> for the Production environment. The
          value is in your local <code>.env.local</code>.
        </li>
        <li>
          Add <code>GITHUB_TOKEN</code> and <code>GITHUB_REPO</code> as well —
          without them the editor loads and previews but cannot save, because
          serverless filesystems are read-only.
        </li>
        <li>
          <strong>Redeploy.</strong> Environment variables are baked in at
          deploy time; adding them does not affect the running deployment.
        </li>
        <li>
          Sign in at <code>/edit</code>. This notice is replaced by the sign-in
          form.
        </li>
      </ol>
    </div>
  );
}
