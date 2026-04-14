export default function HomePage() {
  return (
    <div className="flex h-screen w-full flex-col items-center justify-center p-4">
      <h1 className="text-4xl font-bold tracking-tight mb-4">VideoGen Engine</h1>
      <p className="text-muted-foreground mb-8 text-center max-w-lg">
        Generate professional video content from simple text prompts or reference images.
      </p>

      <div className="flex gap-4">
        <a
          href="/dashboard"
          className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2"
        >
          Launch Dashboard
        </a>
      </div>
    </div>
  );
}
