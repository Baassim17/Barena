import Script from "next/script";

type CloneData = {
  htmlAttrs: Record<string, string>;
  bodyAttrs: Record<string, string>;
  bodyHtml: string;
  stylesheets: string[];
  externalScripts: string[];
  inlineHeadScripts: string[];
  inlineBodyScripts: string[];
};

export function BarenaShell({ clone }: { clone: CloneData }) {
  return (
    <>
      {clone.stylesheets.map((href) => (
        <link key={href} rel="stylesheet" href={href} />
      ))}

      {clone.inlineHeadScripts
        .filter((script) => !script.includes('n.className+=t+"js"'))
        .map((script, index) => (
        <Script
          key={`head-inline-${index}`}
          id={`head-inline-${index}`}
          strategy="afterInteractive"
        >
          {script}
        </Script>
      ))}

      <div
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: clone.bodyHtml }}
      />

      {clone.externalScripts.map((src) => (
        <Script key={src} src={src} strategy="afterInteractive" />
      ))}

      {clone.inlineBodyScripts.map((script, index) => (
        <Script
          key={`body-inline-${index}`}
          id={`body-inline-${index}`}
          strategy="afterInteractive"
        >
          {`(() => {
            const run = () => {
              if (window.gsap && window.ScrollTrigger && window.CustomEase && window.SplitText && window.InertiaPlugin && window.Draggable) {
                ${script}
                return;
              }
              window.setTimeout(run, 50);
            };
            run();
          })();`}
        </Script>
      ))}
    </>
  );
}
