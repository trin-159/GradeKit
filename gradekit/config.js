// Edit these before you deploy.
module.exports = {
  siteName: "GradeKit",
  // Your real domain, no trailing slash. Used for canonical links and the sitemap.
  siteUrl: "https://gradekit.org",
  contactEmail: "hello@gradekit.org",
  // Paste your AdSense publisher id (ca-pub-XXXXXXXXXXXXXXXX) once you're approved.
  // Leave empty and the site shows no ads and loads no ad scripts.
  adsenseClient: "",
  // Optional: a Google OAuth client ID (from Google Cloud Console) to show an
  // "Add to Google Calendar" button on the schedule page. Leave empty to offer only the
  // .ics download, which works for everyone with no setup.
  googleClientId: "",
  // Accounts (Supabase). Paste your project URL and its anon/publishable key from
  // Supabase > Project Settings > API. The anon key is meant to be public; never
  // put the service_role key here. Leave both empty and the account page says
  // accounts open soon.
  supabaseUrl: "https://gkruvqpxghpkhqikjuol.supabase.co",
  supabaseAnonKey: "sb_publishable_uhv25zw73rHe_cV79VcenQ_kBxsYHYG",
  // Date you last checked every school's scale against its official source.
  scalesCheckedOn: "December 2026",
};
