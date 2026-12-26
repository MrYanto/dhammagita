const link = "underline underline-offset-4 hover:text-foreground";

export function SiteFooter() {
  return (
    <footer className="border-t border-border/60 px-4 py-8 text-sm text-muted-foreground sm:px-8">
      <p className="max-w-2xl">
        Semua lagu berasal dari YouTube dan tetap milik pencipta serta penyanyinya. Situs ini memakai YouTube API
        Services: <a className={link} href="https://www.youtube.com/t/terms">Ketentuan Layanan YouTube</a> dan{" "}
        <a className={link} href="https://policies.google.com/privacy">Kebijakan Privasi Google</a>.
      </p>
    </footer>
  );
}
