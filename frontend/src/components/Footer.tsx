/*
 * components/Footer.tsx — Attribution bar + PM Accelerator description.
 *
 * The assessment requires: "The weather app should include your name and
 * informational details which provide a description of the PM Accelerator."
 *
 * This footer satisfies that requirement with:
 *   - Builder credit (Hizkiyas Gebregiorgis)
 *   - PM Accelerator one-line description
 *   - Data source attribution
 *
 * Styling: .footer, .footer-credit, .footer-source — App.css § 11
 */

export default function Footer() {
  return (
    <footer className="footer">

      {/* Left: builder name + PM Accelerator description */}
      <span className="footer-credit">
        Built by <strong>Hizkiyas Gebregiorgis</strong>
        {' · '}
        <a
          className="footer-link"
          href="https://www.linkedin.com/company/pm-accelerator"
          target="_blank"
          rel="noopener noreferrer"
          title="PM Accelerator — Product Manager training program"
        >
          PM Accelerator
        </a>
        {' '}— the world's most advanced Product Manager training program,
        helping PMs grow through real-world projects and mentorship.
        {' · '}AI Engineer Intern Assessment
      </span>

      {/* Right: data source attribution */}
      <span className="footer-source">
        Weather · Open-Meteo · Nominatim
      </span>

    </footer>
  )
}
